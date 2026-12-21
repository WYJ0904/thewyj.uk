import { referenceRate } from './finance-fx.mjs';
import { task32ResourceCatalog } from './task69-catalog.mjs';
import { getEffectiveConfigSnapshot, resolveResourceMultiplierTenths } from './task74-config-runtime.mjs';

const sources = {
  azure: ['https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/', 'https://prices.azure.com/api/retail/prices'],
  cloudflare: ['https://developers.cloudflare.com/workers-ai/platform/pricing/',
    'https://developers.cloudflare.com/r2/pricing/', 'https://developers.cloudflare.com/d1/platform/pricing/'].map(url => url + 'index.md'),
  openai: ['https://developers.openai.com/api/docs/pricing.md', 'https://developers.openai.com/api/docs/pricing'],
  google: ['https://aistudio.google.com/docs/pricing.md', 'https://ai.google.dev/gemini-api/docs/pricing'],
  deepseek: ['https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md',
    'https://api-docs.deepseek.com/quick_start/pricing.md'],
};

export function check(ok, code = 'BILLING_INVALID') {
  if (!ok) throw new Error(code);
}

export const natural = value => Number.isSafeInteger(value) && value >= 0;
export const identifier = value => typeof value === 'string' && /^[A-Za-z0-9._:/-]{1,128}$/.test(value);

function ratio(value) {
  for (const n of [value?.numerator, value?.denominator]) {
    check(typeof n === 'string' && /^[1-9]\d{0,63}$/.test(n), 'INVALID_RATE');
  }
  return [BigInt(value.numerator), BigInt(value.denominator)];
}

async function financeFixing(db, at) {
  const rate = await referenceRate(db, 'USD', 'CNY', new Date(at).toISOString().slice(0, 10), { now: at });
  const [whole, fraction = ''] = rate.rate.split('.');
  return { id: rate.id, source: rate.source, observationDate: rate.rate_timestamp,
    effectiveFrom: Date.parse(rate.fetched_at), validUntil: Date.parse(rate.expires_at),
    numerator: BigInt(whole + fraction).toString(), denominator: String(10n ** BigInt(fraction.length)) };
}

export function resourceRequest(input) {
  const { product, resource, lines, thinking, locale } = input;
  check(['aeris', 'ds'].includes(product) && ['ai', 'storage', 'capacity', 'expansion', 'resource'].includes(resource));
  check(Array.isArray(lines) && lines.length > 0 && lines.length <= 32);
  const items = lines.map(({ provider, service, model, meter, unit, maxUnits, freeUnits = 0 }) => {
    check([provider, service, meter, unit].every(identifier) && (model === null ||
      (typeof model === 'string' && /^@?[A-Za-z0-9._:/-]{1,127}$/.test(model))));
    check(natural(maxUnits) && maxUnits > 0 && natural(freeUnits) && freeUnits <= maxUnits);
    return { provider, service, model, meter, unit, maxUnits, freeUnits };
  });
  if (resource === 'ai') check(identifier(thinking) && items.every(i =>
    i.model && i.model === items[0].model && i.provider === items[0].provider));
  else check(items.every(i => i.model === null));
  const allowance = input.allowanceMicros;
  if (allowance !== undefined) check(natural(allowance) && product === 'aeris' && resource === 'ai'
    && items.every(line => !line.freeUnits));
  return { product, resource, ...(allowance === undefined ? {} : { allowanceMicros: allowance }), lines: items, thinking: resource === 'ai' ? thinking : null,
    locale: ['zh', 'en', 'ja'].includes(locale) ? locale : 'zh' };
}

export async function lockQuote({ db, membershipForBilling, catalog = task32ResourceCatalog, fixing = financeFixing }, subject, request, at) {
  const { product, resource, lines } = request;
  const scopes = lines.map(({ provider, service, model, meter, unit }) =>
    ({ provider, service, model, meter: meter === 'cached_input' ? 'uncached_input' : meter, unit }));
  const prices = await catalog(product, scopes, at);
  check(Array.isArray(prices) && prices.length === lines.length, 'PRICE_UNVERIFIED');
  // Only the trusted catalog can identify an R2 usage hold. A pack never
  // inherits the storage discount from the caller or another line.
  const usageHold = resource === 'expansion' && prices.length === 1 && prices[0].storage?.metered === true
    && scopes[0].provider === 'cloudflare' && scopes[0].service === 'r2' && scopes[0].meter === 'standard_storage';
  const eligible = product === 'aeris' && (usageHold || !['capacity', 'expansion'].includes(resource));
  const member = eligible ? await membershipForBilling(db, subject) : null;
  if (eligible) {
    check(member?.version === 'membership.v1' && member.userId === subject && typeof member.paidMember === 'boolean'
      && Number.isFinite(Date.parse(member.asOf)), 'MEMBERSHIP_UNAVAILABLE');
  }
  const usd = product === 'aeris' && prices.some(p => p.currency === 'USD') ? await fixing(db, at) : null;
  const rates = prices.map((price, i) => {
    const { currency, provider, sourceUrl, snapshotSha256, effectiveFrom, validUntil, retrievedAt, verifiedAt } = price;
    check(price.policy === (product === 'ds' ? 'ds-peak.v1' : 'aeris-cost.v1')
      && Object.entries(scopes[i]).every(([k, v]) => price[k] === v)
      && Object.hasOwn(sources, provider) && sources[provider].includes(sourceUrl)
      && /^[a-f0-9]{64}$/.test(snapshotSha256) && identifier(price.version) && identifier(price.rateId)
      && [effectiveFrom, validUntil, retrievedAt, verifiedAt].every(natural)
      && effectiveFrom <= at && retrievedAt <= verifiedAt && verifiedAt <= at && at < validUntil
      && ['CNY', 'USD'].includes(currency), 'PRICE_UNVERIFIED');
    ratio(price.microsPerUnit);
    const fx = product === 'ds' ? price.fx : currency === 'USD' ? usd : null;
    if (currency === 'USD') {
      check(identifier(fx?.id) && fx.source && fx.observationDate && natural(fx.effectiveFrom)
        && natural(fx.validUntil) && fx.effectiveFrom <= at && at < fx.validUntil, 'FX_UNVERIFIED');
      ratio(fx);
    } else check(fx === null, 'FX_UNVERIFIED');
    return { ...price, fx };
  });
  const configSnap = await getEffectiveConfigSnapshot(db, new Date(at).toISOString());
  const multiplierTenths = resolveResourceMultiplierTenths(configSnap.config, {
    product,
    resource,
    isMember: Boolean(member?.paidMember),
    isMeteredStorage: usageHold,
  });
  const quote = { id: 'billing:' + crypto.randomUUID(), version: 'resource.v1', at, rates, ...request,
    expiresAt: Math.min(at + 900000, ...rates.map(p => Math.min(p.validUntil, p.fx?.validUntil ?? Infinity))),
    membershipAt: member?.asOf ?? null, multiplierTenths,
    configVersion: configSnap.versionNumber, configSha256: configSnap.configSha256 };
  const estimate = calculateQuote(quote, { outcome: 'success', usage: lines.map(line => ({ units: line.maxUnits })) }, true);
  check(estimate.dueMicros <= 1_000_000_000_000_000, 'AMOUNT_OVERFLOW');
  return { ...quote, estimate };
}

// Sum exact rational CNY micros, rounding up only at the operation boundary.
function total(parts, tenths = 10) {
  let n = 0n, d = 1n;
  for (const [a, b] of parts) {
    n = n * b + a * d;
    d *= b;
  }
  if (n <= 0n) return 0;
  const amount = Number((n * BigInt(tenths) + 10n * d - 1n) / (10n * d));
  check(natural(amount), 'AMOUNT_OVERFLOW');
  return amount;
}

export function calculate(quote, evidence) {
  return calculateQuote(quote, evidence, false);
}

function calculateQuote(quote, { outcome, usage }, estimating) {
  check(['success', 'failed', 'cancelled'].includes(outcome) && Array.isArray(usage) && usage.length === quote.lines.length);
  const costs = [], charges = [];
  const measured = quote.lines.map(({ maxUnits, freeUnits, meter }, i) => {
    const { units, actualMicros, receiptId } = usage[i];
    check(natural(units) && units <= maxUnits, 'USAGE_OUT_OF_RANGE');
    const actual = actualMicros !== undefined;
    if (actual) check(natural(actualMicros) && identifier(receiptId) && (units || !actualMicros));
    else check(outcome === 'success' && receiptId === undefined, 'COST_UNKNOWN');
    const rate = quote.rates[i];
    const [n, d] = ratio(rate.microsPerUnit);
    const [x, y] = rate.fx ? ratio(rate.fx) : [1n, 1n];
    const standard = [n * x, d * y];
    // A metered expansion reserves one bounded byte-time interval. Only a
    // verified storage receipt can reduce that interval, without rounding GB.
    const slice = usage[i].storage;
    let fraction = [1n,1n];
    if (slice !== undefined || (rate.storage?.metered && !rate.storage.enrollment && !estimating)) {
      check(rate.storage?.metered && quote.product==='aeris' && quote.resource==='expansion'
        && maxUnits===1 && !freeUnits && meter==='standard_storage'
        && /^[0-9a-f]{64}$/.test(slice?.evidenceSha256) && typeof slice?.byteMs==='string'
        && /^(0|[1-9][0-9]{0,39})$/.test(slice.byteMs),'METER_UNVERIFIED');
      const bound = BigInt(rate.storage.bytes)*BigInt(rate.storage.remaining);
      check(BigInt(slice.byteMs)<=bound && units===Number(slice.byteMs!=='0'),'METER_OUT_OF_RANGE');
      fraction = [BigInt(slice.byteMs),bound];
    }
    const cost = actual ? [BigInt(actualMicros) * x, y] : [n * x * BigInt(units) * fraction[0], d * y * fraction[1]];
    costs.push(cost);
    const paid = BigInt(Math.max(units - freeUnits, 0));
    const equivalent = meter === 'cached_input' || quote.product === 'ds';
    if (paid && cost[0]) {
      charges.push(equivalent ? [standard[0] * paid, standard[1]] : [cost[0] * paid, cost[1] * BigInt(units)]);
    }
    return { units, ...(slice ? {storage:{byteMs:slice.byteMs,evidenceSha256:slice.evidenceSha256}} : {}), freeUnits: Math.min(units, freeUnits), ...(actual ? { actualMicros, receiptId } : {}) };
  });
  // Task70 shares a single monetary allowance across disjoint token buckets.
  // Subtract before markup and round once, even on fractional token rates.
  if (quote.allowanceMicros) charges.push([-BigInt(quote.allowanceMicros), 1n]);
  const dueMicros = total(charges, quote.multiplierTenths);
  return { outcome, usage: measured, costKind: measured.every(u => u.receiptId) ? 'actual' : 'estimated',
    costMicros: total(costs), discountMicros: total(charges, 20) - dueMicros, dueMicros };
}
