import assert from 'node:assert/strict';
import test from 'node:test';
import { withLocalApp } from '../task40/browser-local.mjs';
import { loginAccount } from '../../functions/_lib/task12-service.mjs';
import { POINTS_BY_ID } from '../../functions/_lib/task26-catalog.mjs';

test('Task82 v2 full HTTP integration: overview, quote, confirm, cache, isolation, failures, export, plans, retention, privacy', async () => {
  let aiCalls = 0;
  let aiMode = 'ok';
  const mockAi = {
    async run(_model, _input) {
      aiCalls += 1;
      if (aiMode === 'throw') throw new Error('simulated_provider_timeout');
      if (aiMode === 'bad_json') return { response: 'not valid json', usage: { prompt_tokens: 100, completion_tokens: 50 } };
      if (aiMode === 'hallucinate_acoustic') {
        return {
          response: JSON.stringify({
            analysis: 'Your pronunciation score is 95%.',
            plan: 'Practice daily.',
            priority_focus: ['speaking'],
            limitations: 'none',
          }),
          usage: { prompt_tokens: 100, completion_tokens: 50 },
        };
      }
      return {
        response: JSON.stringify({
          analysis: 'You attempted graded vocabulary items with partial accuracy. Listening and speaking data are missing.',
          plan: 'Practice the weak vocabulary topics in short spaced reviews.',
          priority_focus: ['vocabulary'],
          limitations: 'Few graded samples; no acoustic assessment recorded.',
        }),
        usage: { prompt_tokens: 180, completion_tokens: 90 },
      };
    },
  };

  await withLocalApp(async ({ db, env, password, after }) => {
    env.TASK82_DIAGNOSIS_ENABLED = 'true';
    env.TASK82_ACTIONS_ENABLED = 'true';
    env.TASK70_AI_ENABLED = 'true';
    env.TASK70_PAID_ENABLED = 'true';
    env.AI = mockAi;

    const learner = 't40learner';
    const otherUser = 't40other';
    const language = 'english';
    const base = '/api/learning/diagnosis';
    const [p1, p2] = [...POINTS_BY_ID.values()].filter((p) => p.language === language).map((p) => p.id);

    async function client(user) {
      const { session } = await loginAccount(db, user, password, new Request(after + '/login'), {
        env,
        passwordPepper: env.WYJ_TASK12_PASSWORD_PEPPER,
        requestId: crypto.randomUUID(),
      });
      assert.ok(session);
      return async (method, path, body, expectedStatus = 200, extraHeaders = {}) => {
        const headers = {
          'X-Session-Token': session,
          Origin: after,
          ...extraHeaders,
        };
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        const res = await fetch(after + path, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const ct = res.headers.get('Content-Type') || '';
        const payload = ct.includes('application/json') ? await res.json() : await res.text();
        assert.equal(res.status, expectedStatus, `${method} ${path} -> ${res.status}: ${typeof payload === 'string' ? payload.slice(0, 200) : JSON.stringify(payload)}`);
        return payload;
      };
    }

    const c1 = await client(learner);
    const c2 = await client(otherUser);

    // 1. Empty state overview (free, zero AI/billing writes)
    const emptyOv = await c1('GET', `${base}/overview?language=${language}&days=30`);
    assert.equal(emptyOv.enabled, true);
    assert.equal(emptyOv.free_statistics, true);
    assert.equal(emptyOv.diagnosis.activity.total_graded_attempts, 0);
    assert.equal(emptyOv.diagnosis.activity.overall_accuracy, null);
    assert.equal(emptyOv.diagnosis.confidence.level, 'none');
    assert.equal(emptyOv.diagnosis.skills.writing.accuracy, null);
    assert.equal(aiCalls, 0);

    // Quote on empty data -> 409 insufficient_data_for_ai
    await c1('POST', `${base}/quote`, { language, locale: 'en', days: 30 }, 409);

    // 2. Seed real graded Task26 answers for learner
    const answer = async (cli, topic, correct = false) => {
      const { question } = await cli('POST', '/api/learning/adaptive/next', { language, knowledge_id: topic, mode: 'adaptive' });
      let ans = 'wrong fixture';
      if (correct) {
        const ticket = await db.prepare('SELECT question_json FROM task26_question_tickets WHERE id=?').bind(question.ticket_id).first();
        ans = JSON.parse(ticket.question_json).answers[0];
      }
      await cli('POST', '/api/learning/events', { event_id: crypto.randomUUID(), ticket_id: question.ticket_id, kind: 'answer_submitted', answer: ans });
    };
    await answer(c1, p1, false);
    await answer(c1, p1, false);
    await answer(c1, p2, true);
    assert.equal(aiCalls, 0);

    // 3. Overview reflects real attempts, Japanese remains isolated
    const ov = await c1('GET', `${base}/overview?language=${language}&days=30&target_level=b1`);
    assert.equal(ov.diagnosis.activity.total_graded_attempts, 3);
    assert.equal(ov.diagnosis.activity.total_graded_errors, 2);
    assert.equal(ov.diagnosis.skills.writing.status, 'no_data');
    assert.equal(ov.diagnosis.level_gap.status, 'current_level_unknown');

    const jaOv = await c1('GET', `${base}/overview?language=japanese&days=30`);
    assert.equal(jaOv.diagnosis.activity.total_graded_attempts, 0);

    // 4. Retention metadata (free, Task71/72 boundary documented)
    const ret = await c1('GET', `${base}/retention?language=${language}`);
    assert.equal(ret.storage_model, 'd1_metadata_excluded_from_task71_shared_quota');
    assert.equal(ret.retention_days, 365);

    // 5. Quote (free, zero AI calls) -> requires confirm: true on generate
    const q1 = await c1('POST', `${base}/quote`, { language, locale: 'en', days: 30 });
    assert.equal(q1.quote.version, 'resource.v1');
    assert.equal(q1.quote.cache_hit, false);
    assert.equal(aiCalls, 0);

    await c1('POST', `${base}/generate`, { language, quote_id: q1.quote.quote_id, operation_id: 'op-noconfirm-1' }, 400);
    assert.equal(aiCalls, 0);

    // 6. Supplier error / hallucination transitions cleanly to review (never auto-retries)
    aiMode = 'hallucinate_acoustic';
    const failRes = await c1('POST', `${base}/generate`, {
      language,
      locale: 'en',
      quote_id: q1.quote.quote_id,
      operation_id: 'op-halluc-001',
      confirm: true,
    }, 202);
    assert.equal(failRes.report_status, 'review');
    assert.equal(aiCalls, 1);

    // Recover endpoint does NOT re-dispatch supplier!
    await c1('POST', `${base}/reports/${failRes.report_id}/recover`, {}, 409);
    assert.equal(aiCalls, 1);

    // Clean up failed review row in isolated fixture for clean success test
    await db.prepare('DELETE FROM task82_reports WHERE id=?').bind(failRes.report_id).run();

    // 7. Confirmed generation succeeds and populates per-user cache
    aiMode = 'ok';
    const q2 = await c1('POST', `${base}/quote`, { language, locale: 'en', days: 30 });
    const gen = await c1('POST', `${base}/generate`, {
      language,
      locale: 'en',
      quote_id: q2.quote.quote_id,
      operation_id: 'op-gen-00001',
      confirm: true,
    });
    assert.equal(gen.replayed, false);
    assert.equal(gen.cache_hit, false);
    assert.equal(gen.report.status, 'ready');
    assert.equal(gen.report.structured.schema_version, 'task82.report.v2');
    assert.equal(aiCalls, 2);

    // Replay with same operation_id does NOT invoke AI again!
    const replay = await c1('POST', `${base}/generate`, {
      language,
      locale: 'en',
      quote_id: q2.quote.quote_id,
      operation_id: 'op-gen-00001',
      confirm: true,
    });
    assert.equal(replay.replayed, true);
    assert.equal(replay.report.id, gen.report.id);
    assert.equal(aiCalls, 2);

    // Cross-account isolation: c2 cannot read, compare, export, delete, or recover c1's report
    await c2('GET', `${base}/reports/${gen.report.id}`, undefined, 404);
    await c2('GET', `${base}/reports/${gen.report.id}/export?format=json`, undefined, 404);
    await c2('GET', `${base}/reports/${gen.report.id}/compare`, undefined, 404);
    await c2('DELETE', `${base}/reports/${gen.report.id}`, undefined, 404);
    await c2('POST', `${base}/reports/${gen.report.id}/recover`, {}, 404);

    // 8. List pagination, compare & exports (json, csv, md)
    const listEn = await c1('GET', `${base}/reports?language=english&limit=5`);
    assert.equal(listEn.items.length, 1);
    const listJa = await c1('GET', `${base}/reports?language=japanese&limit=5`);
    assert.equal(listJa.items.length, 0);

    const cmp = await c1('GET', `${base}/reports/${gen.report.id}/compare`);
    assert.equal(cmp.comparison.available, false);

    const csv = await c1('GET', `${base}/reports/${gen.report.id}/export?format=csv`);
    assert.ok(csv.includes('section,key,value'));
    const md = await c1('GET', `${base}/reports/${gen.report.id}/export?format=md`);
    assert.ok(md.includes('# Task82 Learning Diagnosis Report'));

    // 9. Remediation plan full lifecycle over HTTP
    const prev = await c1('POST', `${base}/plans/preview`, { language, report_id: gen.report.id });
    assert.ok(prev.preview.items.length >= 1);

    await c1('POST', `${base}/plans`, {
      language,
      report_id: gen.report.id,
      operation_id: 'op-plan-noconfirm',
      items: prev.preview.items.map((x) => ({ item_type: x.item_type, source_id: x.source_id })),
    }, 400);

    const adopted = await c1('POST', `${base}/plans`, {
      language,
      report_id: gen.report.id,
      operation_id: 'op-plan-00001',
      title: 'My EN Plan',
      confirm: true,
      items: prev.preview.items.map((x) => ({ item_type: x.item_type, source_id: x.source_id })),
    });
    assert.equal(adopted.plan.status, 'active');
    assert.equal(adopted.plan.revision, 1);

    // Cross-account plan isolation
    await c2('GET', `${base}/plans/${adopted.plan.id}`, undefined, 404);
    await c2('PATCH', `${base}/plans/${adopted.plan.id}`, { expected_revision: 1, action: 'cancel', confirm: true }, 404);

    // Optimistic lock conflict on stale revision
    await c1('PATCH', `${base}/plans/${adopted.plan.id}`, { expected_revision: 99, action: 'update', notes: 'stale' }, 409);

    // Update & complete item -> plan auto-completes!
    const item = adopted.plan.items[0];
    const done = await c1('PATCH', `${base}/plans/${adopted.plan.id}`, {
      expected_revision: 1,
      action: 'progress',
      items: [{ id: item.id, completed_count: item.target_count }],
    });
    assert.equal(done.plan.status, 'completed');

    const planCmp = await c1('GET', `${base}/plans/${adopted.plan.id}/compare`);
    assert.equal(planCmp.comparison.plan_id, adopted.plan.id);

    // 10. Deleting report preserves completed plan & financial ledger
    const billBefore = await db.prepare('SELECT count(*) n FROM task70_ai').first('n');
    await c1('DELETE', `${base}/reports/${gen.report.id}`);
    await c1('GET', `${base}/reports/${gen.report.id}`, undefined, 404);
    const planAfterDel = await c1('GET', `${base}/plans/${adopted.plan.id}`);
    assert.equal(planAfterDel.plan.status, 'completed');
    assert.equal(planAfterDel.plan.report_id, null);
    assert.equal(await db.prepare('SELECT count(*) n FROM task70_ai').first('n'), billBefore);

    // 11. Account deletion trigger (Task73 linkage) wipes remaining Task82 tables
    await db.prepare('UPDATE task12_users SET deleted=1 WHERE id=?').bind(learner).run();
    for (const tbl of ['task82_reports', 'task82_report_meta', 'task82_report_sources', 'task82_quotes', 'task82_ai_cache', 'task82_plans', 'task82_plan_items']) {
      assert.equal(await db.prepare(`SELECT count(*) n FROM ${tbl} WHERE user_id=?`).bind(learner).first('n'), 0, `${tbl} must be cleared on user delete`);
    }
  }, { compareBaseline: false });
});
