import { calculate, check, identifier, lockQuote, natural, resourceRequest } from './task69-pricing.mjs';
import { describeCharge } from './task69-messages.mjs';

const pending = {
  reserving: ['reserve', 'reserved'], dispatching: ['dispatch', 'dispatched'],
  releasing: ['release', 'released'], settling: ['settle', 'settled'], refunding: ['refund', 'refunded'],
};
const committed = `CASE WHEN state IN ('reserving','reserved','dispatching','dispatched','settling','releasing')
  THEN maximum ELSE collected-refunded END`;
const usage = `SELECT coalesce(sum(${committed}),0) FROM task69_usage WHERE subject=?1 AND product=?2`;

function record(row) {
  return { ...row, quote: JSON.parse(row.quote_json), result: JSON.parse(row.result_json), wallet: JSON.parse(row.wallet_json) };
}

// Only bind verified principals and backend ports. No HTTP handler or client-provided quote.
export function resourceBilling(ports, subject, product) {
  const { db, env, now = Date.now } = ports;
  check(identifier(subject) && ['aeris', 'ds'].includes(product));
  const query = (sql, ...args) => db.prepare(sql).bind(subject, product, ...args);
  const owner = 'subject=?1 AND product=?2 AND operation_id=?3';

  async function policy() {
    const row = await query(`SELECT automatic,limit_micros,revision,(${usage}) AS used
      FROM task69_policy WHERE subject=?1 AND product=?2`).first();
    return { automatic: row ? !!row.automatic : true, limitMicros: row?.limit_micros ?? null,
      revision: row?.revision ?? 0, committedMicros: row?.used ?? 0 };
  }

  const init = () => query('INSERT INTO task69_policy(subject,product) VALUES(?1,?2) ON CONFLICT DO NOTHING').run();

  async function setPolicy({ automatic, limitMicros, revision }) {
    check(typeof automatic === 'boolean' && (limitMicros === null || natural(limitMicros)) && natural(revision));
    await init();
    const changed = await query(`UPDATE task69_policy SET automatic=?3,limit_micros=?4,revision=revision+1
      WHERE subject=?1 AND product=?2 AND revision=?5 RETURNING revision`, +automatic, limitMicros, revision).first();
    check(changed, 'POLICY_CHANGED');
    return policy();
  }

  async function read(id, optional = false) {
    check(identifier(id));
    const row = await query(`SELECT * FROM task69_usage WHERE ${owner}`, id).first();
    check(optional || row, 'NOT_FOUND');
    return row && record(row);
  }

  async function quote({ operationId, orderId, ...input }) {
    check(identifier(operationId) && identifier(orderId));
    const request = resourceRequest({ ...input, product });
    const json = JSON.stringify(request);
    let row = await read(operationId, true);
    if (!row) {
      const at = now();
      const lock = await lockQuote(ports, subject, request, at);
      await init();
      await query(`INSERT INTO task69_usage(subject,product,operation_id,order_id,request_json,quote_json,state,maximum,expires_at,updated_at)
        VALUES(?1,?2,?3,?4,?5,?6,'quoted',?7,?8,?9) ON CONFLICT DO NOTHING`,
        operationId, orderId, json, JSON.stringify(lock), lock.estimate.dueMicros, lock.expiresAt, at).run();
      row = await read(operationId, true);
    }
    check(row && row.order_id === orderId && row.request_json === json, 'CONFLICT');
    return row;
  }

  // Withdraw an unclaimed quote after a policy denial. A concurrent reservation
  // wins the comparison and must still be reconciled through wallet.v1.
  async function declineQuote(id) {
    await query(`UPDATE task69_usage SET state='declined',updated_at=?4
      WHERE ${owner} AND state='quoted'`,id,now()).run();
    return read(id);
  }

  async function reserve(id) {
    const row = await read(id);
    if (row.state !== 'quoted') return row.state === 'reserving' ? recover(id) : row;
    if (now() >= row.expires_at) return expire(id);
    // A single conditional write serializes policy changes and other in-flight holds.
    const changed = await query(`UPDATE task69_usage SET state='reserving',updated_at=?4
      WHERE ${owner} AND state='quoted' AND expires_at>?4 AND (maximum=0 OR EXISTS (
        SELECT 1 FROM task69_policy p WHERE p.subject=?1 AND p.product=?2 AND p.automatic=1
        AND (p.limit_micros IS NULL OR task69_usage.maximum <= p.limit_micros-(${usage}))))
      RETURNING *`, id, now()).first();
    if (changed) return (await drive(record(changed), false)).row;
    const current = await read(id);
    if (current.state !== 'quoted') return current;
    if (now() >= current.expires_at) return expire(id);
    throw new Error((await policy()).automatic ? 'SPENDING_LIMIT' : 'AUTOMATIC_OFF');
  }

  function walletCommand(row, action) {
    const input = { action, subject, operationId: row.operation_id };
    if (action === 'settle') input.amountMicros = row.result.dueMicros;
    if (action === 'reserve') {
      const { resource, lines, thinking } = row.quote;
      Object.assign(input, { orderId: row.order_id, amountMicros: row.maximum, expiresAt: row.expires_at,
        quoteId: row.quote.id, business: resource === 'ai' ? 'model' :
          ['capacity', 'expansion'].includes(resource) ? 'expansion' : 'resource' });
      if (resource === 'ai') Object.assign(input, { modelId: lines[0].model.replace(/^@cf\//, 'cf/'), thinking });
    }
    return input;
  }

  async function wallet(row, action) {
    // Never route DS-native calls through Aeris wallet.v1.
    const port = product === 'aeris' ? ports.walletV1 : ports.dsWallet;
    check(typeof port === 'function', 'WALLET_UNAVAILABLE');
    let value;
    try {
      const cmd = walletCommand(row, action);
      value = await port(env, product === 'aeris' && action === 'reserve' ? { ...cmd, autoInit: true } : cmd);
    } catch (cause) {
      throw new Error('WALLET_UNKNOWN', { cause });
    }
    if (value?.ok === false && value.retryable === false) return value;
    const intent = walletCommand(row, 'reserve');
    check(value?.ok === true && ['operationId', 'orderId', 'quoteId', 'business'].every(k => value[k] === intent[k])
      && natural(value.amountMicros) && natural(value.paidMicros) && natural(value.giftMicros)
      && value.amountMicros === value.paidMicros + value.giftMicros, 'WALLET_UNKNOWN');
    return value;
  }

  async function finish(row, state, receipt) {
    const at = now(), charged = state === 'settled' ? row.result.dueMicros : row.collected;
    const updates = [query(`UPDATE task69_usage SET state=?5,updated_at=?6,wallet_json=coalesce(?7,wallet_json),
      collected=?8,refunded=?9 WHERE ${owner} AND state=?4`, row.operation_id, row.state, state, at,
      receipt ? JSON.stringify(receipt) : null, charged, state === 'refunded' ? charged : 0)];
    if (state === 'settled' && charged > 0) {
      const { title, body } = describeCharge(row.quote.locale, { ...row, state, collected: charged });
      updates.push(query(`INSERT INTO task27_notifications
        (id,user_id,message_type,title,body,event_key,created_at,category,priority,source_event,updated_at)
        SELECT ?4,subject,'system',?5,?6,'task69:'||operation_id,?7,'system','normal','resource_charge',?7
        FROM task69_usage WHERE ${owner} AND collected>0
        ON CONFLICT(user_id,event_key) DO NOTHING`,
        row.operation_id, crypto.randomUUID(), title, body, new Date(at).toISOString()));
    }
    const [update] = await db.batch(updates);
    return { row: await read(row.operation_id), canSend: state === 'dispatched' && update.meta.changes === 1 };
  }

  async function drive(row, retry) {
    const step = pending[row.state];
    if (!step) return { row, canSend: false };
    const [action, target] = step;
    if (!row.maximum) return finish(row, target);
    let receipt = retry || (action === 'release' && now() >= row.expires_at) ? await wallet(row, 'status') : null;
    if (receipt?.state === 'expired' && ['reserving','dispatching','releasing'].includes(row.state))
      return finish(row, 'expired', receipt);
    if (!receipt || (receipt.error === 'NOT_FOUND' && action === 'reserve')
      || (receipt.state === 'reserved' && ['dispatch','release'].includes(action))
      || (receipt.state === 'dispatched' && ['settle','release'].includes(action))
      || (receipt.state === 'settled' && action === 'refund')) {
      if (action === 'reserve' && now() >= row.expires_at && receipt?.error === 'NOT_FOUND') return finish(row, 'expired');
      receipt = await wallet(row, action);
    }
    if (!receipt.ok) {
      if (action === 'reserve' && ['INSUFFICIENT_FUNDS','FORBIDDEN','INVALID'].includes(receipt.error))
        await finish(row, 'declined', receipt);
      throw new Error(receipt.error);
    }
    if (receipt.state === 'expired' && ['reserving','dispatching','releasing'].includes(row.state))
      return finish(row, 'expired', receipt);
    check(receipt.state === target && (target === 'released' ? receipt.amountMicros === 0 :
      receipt.amountMicros === (target === 'settled' || target === 'refunded' ? row.result.dueMicros : row.maximum)),
      'RECONCILE_REQUIRED');
    return finish(row, target, receipt);
  }

  async function transition(row, state, result = row.result) {
    const changed = await query(`UPDATE task69_usage SET state=?5,result_json=?6,updated_at=?7
      WHERE ${owner} AND state=?4 AND (?5!='dispatching' OR expires_at>?7) RETURNING *`,
      row.operation_id, row.state, state, result ? JSON.stringify(result) : null, now()).first();
    if (changed) return drive(record(changed), false);
    const current = await read(row.operation_id);
    if (result) check(current.result_json === JSON.stringify(result), 'CONFLICT');
    return { row: current, canSend: false };
  }

  async function dispatch(id) {
    const row = await read(id);
    if (row.state === 'dispatching') return drive(row, true);
    if (row.state !== 'reserved') return { row, canSend: false };
    if (row.expires_at <= now()) return { row: await expire(id), canSend: false };
    return transition(row, 'dispatching');
  }

  async function settle(id, evidence) {
    const row = await read(id);
    const result = calculate(row.quote, evidence);
    if (row.result) {
      check(row.result_json === JSON.stringify(result), 'CONFLICT');
      return ['settling', 'releasing'].includes(row.state) ? recover(id) : row;
    }
    check(row.state === 'dispatched', 'NOT_DISPATCHED');
    check(result.dueMicros <= row.maximum, 'RECONCILE_REQUIRED');
    return (await transition(row, result.dueMicros ? 'settling' : 'releasing', result)).row;
  }

  async function release(id) {
    const row = await read(id);
    if (row.state === 'releasing') return recover(id);
    if (['released', 'expired'].includes(row.state)) return row;
    check(row.state === 'reserved', 'COST_UNKNOWN');
    return (await transition(row, 'releasing')).row;
  }

  async function expire(id) {
    const row = await read(id);
    if (now() < row.expires_at) return row;
    if (row.state === 'quoted' || (row.state === 'reserved' && !row.maximum)) return (await finish(row, 'expired')).row;
    if (row.state === 'reserved') return release(id);
    if (row.state === 'reserving') return recover(id);
    return row;
  }

  async function refund(id) {
    const row = await read(id);
    if (row.state === 'refunded') return row;
    if (row.state === 'refunding') return recover(id);
    check(row.state === 'settled' && row.collected, 'NOT_SETTLED');
    return (await transition(row, 'refunding')).row;
  }

  async function recover(id) {
    const row = await read(id);
    // Only dispatch() may grant permission to call a supplier.
    check(row.state !== 'dispatching', 'RESUME_DISPATCH');
    return (await drive(row, true)).row;
  }

  async function reconcile(id, evidence) {
    const row = await read(id);
    check(row.result && ['settled','released','refunded'].includes(row.state), 'NOT_FINAL');
    const bill = calculate(row.quote, evidence);
    check(bill.costKind === 'actual' && bill.outcome === row.result.outcome
      && bill.usage.every((u, i) => u.units === row.result.usage[i].units
        && JSON.stringify(u.storage) === JSON.stringify(row.result.usage[i].storage)), 'BILL_MISMATCH');
    const json = JSON.stringify(bill);
    await db.prepare(`INSERT INTO task69_supplier_bill VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(id, json, now()).run();
    const stored = await db.prepare('SELECT bill_json FROM task69_supplier_bill WHERE operation_id=?').bind(id).first();
    check(stored?.bill_json === json, 'BILL_CONFLICT');
    const receipt = row.maximum ? await wallet(row, 'status') : null;
    return { bill, varianceMicros: bill.costMicros - row.result.costMicros,
      walletMatches: !receipt || (receipt.state === row.state && receipt.amountMicros === row.wallet.amountMicros
        && receipt.paidMicros === row.wallet.paidMicros && receipt.giftMicros === row.wallet.giftMicros),
      dueDifferenceMicros: bill.dueMicros - row.collected };
  }

  async function history(locale, limit = 50) {
    check(natural(limit) && limit > 0 && limit <= 100);
    const rows = await query(`SELECT * FROM task69_usage WHERE subject=?1 AND product=?2
      ORDER BY updated_at DESC,operation_id LIMIT ?3`, limit).all();
    return rows.results.map(item => {
      const row = record(item);
      const { quote } = row;
      const result = row.result ?? quote.estimate;
      return { operationId: row.operation_id, state: row.state, at: row.updated_at, product, resource: quote.resource,
        quoteId: quote.id, quotedAt: quote.at, multiplierTenths: quote.multiplierTenths,
        costKind: result.costKind, costMicros: result.costMicros, discountMicros: result.discountMicros,
        dueMicros: result.dueMicros, collectedMicros: row.collected, refundedMicros: row.refunded,
        lines: quote.lines.map(({ provider, model, meter, unit }, i) => ({
          provider, model, meter, unit, units: result.usage[i].units, freeUnits: result.usage[i].freeUnits,
          priceVersion: quote.rates[i].version, currency: quote.rates[i].currency, fx: quote.rates[i].fx,
        })), ...describeCharge(locale, row) };
    });
  }
  return { policy, setPolicy, quote, declineQuote, reserve, dispatch, settle, release, expire, refund, read, recover, reconcile, history };
}
