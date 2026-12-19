import {
  BUDGET_KEYS,
  OVERAGE_POLICIES,
  PRICING_CATALOG,
  SERVICE_KEYS,
  TASK32_SCHEMA_VERSION,
  Task32Error,
  estimateAiTokensFromText,
  estimateAzureTtsMonthlyCost,
  estimateD1MonthlyCost,
  estimateR2MonthlyCost,
  estimateWorkersAiGrossUsd,
  isoDate,
  isoMonthPrefix,
  isoNow,
  roundUsd,
} from "./task32-model.mjs";
import { AI_GLOBAL_DAILY_LIMIT, AI_USER_DAILY_LIMIT } from "./task15-model.mjs";

const AERIS_RESOURCES_BY_ENV = Object.freeze({
  production: {
    d1DatabaseId: "11c288d8-c584-409f-bb1f-7e7af11793e5",
    r2BucketName: "wyj-cloud-production",
  },
  preview: {
    d1DatabaseId: "a3e6253b-689f-49f3-998b-7c5828ea255a",
    r2BucketName: "wyj-cloud-preview",
  },
});

const SERVICE_SET = new Set(SERVICE_KEYS);
const BUDGET_KEY_SET = new Set(BUDGET_KEYS);
const OVERAGE_POLICY_SET = new Set(OVERAGE_POLICIES);

async function first(db, sql, values = []) {
  if (!db?.prepare) return null;
  return await db.prepare(sql).bind(...values).first();
}

async function all(db, sql, values = []) {
  if (!db?.prepare) return [];
  return (await db.prepare(sql).bind(...values).all()).results || [];
}

function isMissingTable(error) {
  return String(error?.message || "").toLowerCase().includes("no such table");
}

export async function ensureTask32Schema(db) {
  if (!db?.prepare) return false;
  try {
    const row = await first(db, "SELECT value FROM task32_metadata WHERE key = 'schema_version'");
    return String(row?.value || "") === TASK32_SCHEMA_VERSION;
  } catch {
    return false;
  }
}

export async function recordMeteredUsage(db, entry = {}, options = {}) {
  if (!db?.prepare) return false;
  const serviceKey = String(entry.serviceKey || "").trim();
  if (!SERVICE_SET.has(serviceKey)) return false;
  const usageDate = String(entry.usageDate || isoDate()).slice(0, 10);
  const modelOrOp = String(entry.modelOrOp || "").trim().slice(0, 160);
  const callCount = Math.max(0, Math.round(Number(entry.callCount || 0)));
  const unitCount = Math.max(0, Math.round(Number(entry.unitCount || 0)));
  const inputTokens = Math.max(0, Math.round(Number(entry.inputTokens || 0)));
  const outputTokens = Math.max(0, Math.round(Number(entry.outputTokens || 0)));
  const neurons = Math.max(0, Number(entry.neurons || 0));
  const bytesTotal = Math.max(0, Math.round(Number(entry.bytesTotal || 0)));
  const now = isoNow();

  const work = (async () => {
    try {
      await db.prepare(`
        INSERT INTO task32_usage_daily (
          usage_date, service_key, model_or_op, call_count, unit_count,
          input_tokens, output_tokens, neurons, bytes_total, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
        ON CONFLICT(usage_date, service_key, model_or_op) DO UPDATE SET
          call_count = task32_usage_daily.call_count + excluded.call_count,
          unit_count = task32_usage_daily.unit_count + excluded.unit_count,
          input_tokens = task32_usage_daily.input_tokens + excluded.input_tokens,
          output_tokens = task32_usage_daily.output_tokens + excluded.output_tokens,
          neurons = task32_usage_daily.neurons + excluded.neurons,
          bytes_total = task32_usage_daily.bytes_total + excluded.bytes_total,
          updated_at = excluded.updated_at
      `).bind(
        usageDate, serviceKey, modelOrOp, callCount, unitCount,
        inputTokens, outputTokens, neurons, bytesTotal, now,
      ).run();
      return true;
    } catch {
      return false;
    }
  })();

  if (typeof options.waitUntil === "function") {
    options.waitUntil(work);
    return true;
  }
  return await work;
}

export async function fetchAerisCloudflareAnalytics(env, { days = 30 } = {}) {
  const token = String(env?.CLOUDFLARE_API_TOKEN || "").trim();
  const accountId = String(env?.CLOUDFLARE_ACCOUNT_ID || env?.EMAIL_CLOUDFLARE_ACCOUNT_ID || "").trim();
  const envName = String(env?.WYJ_ENVIRONMENT || "").trim().toLowerCase();
  const preset = AERIS_RESOURCES_BY_ENV[envName] || null;
  const d1DatabaseId = String(env?.WYJ_D1_DATABASE_ID || preset?.d1DatabaseId || "").trim();
  const r2BucketName = String(env?.WYJ_R2_BUCKET_NAME || preset?.r2BucketName || "").trim();

  if (!token || !accountId || (!d1DatabaseId && !r2BucketName)) {
    return {
      available: false,
      source: "local_d1_metered",
      reason: !token || !accountId
        ? "未配置 Cloudflare Analytics Token，仅显示应用内真实计量与存储快照（不会混用整个账户账单）"
        : "本地开发环境仅统计隔离数据库与本地对象快照",
      d1: null,
      r2: null,
    };
  }

  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - Math.max(1, Number(days || 30)) * 86_400_000);
  const dateGeq = startDate.toISOString().slice(0, 10);
  const dateLeq = endDate.toISOString().slice(0, 10);

  const query = `query AerisScopedUsage($accountTag: string!, $dateGeq: Date!, $dateLeq: Date!, $d1Id: string!, $r2Bucket: string!) {
    viewer {
      accounts(filter: { accountTag: $accountTag }) {
        d1AnalyticsAdaptiveGroups(
          limit: 1000
          filter: { date_geq: $dateGeq, date_leq: $dateLeq, databaseId: $d1Id }
        ) {
          dimensions { date }
          sum { readQueries writeQueries rowsRead rowsWritten }
        }
        r2OperationsAdaptiveGroups(
          limit: 1000
          filter: { date_geq: $dateGeq, date_leq: $dateLeq, bucketName: $r2Bucket }
        ) {
          dimensions { date actionType }
          sum { requests responseObjectSize }
        }
        r2StorageAdaptiveGroups(
          limit: 60
          filter: { date_geq: $dateGeq, date_leq: $dateLeq, bucketName: $r2Bucket }
        ) {
          dimensions { date }
          max { payloadSize metadataSize objectCount }
        }
      }
    }
  }`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: {
          accountTag: accountId,
          dateGeq,
          dateLeq,
          d1Id: d1DatabaseId,
          r2Bucket: r2BucketName,
        },
      }),
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return {
        available: false,
        source: "local_d1_metered",
        reason: `Cloudflare Analytics API 返回 HTTP ${res.status}`,
        d1: null,
        r2: null,
      };
    }
    const payload = await res.json();
    const account = payload?.data?.viewer?.accounts?.[0];
    if (!account) {
      return {
        available: false,
        source: "local_d1_metered",
        reason: "Cloudflare Analytics API 未返回账户数据",
        d1: null,
        r2: null,
      };
    }

    const d1Groups = account.d1AnalyticsAdaptiveGroups || [];
    let d1RowsRead = 0;
    let d1RowsWritten = 0;
    let d1ReadQueries = 0;
    let d1WriteQueries = 0;
    const d1Daily = new Map();
    for (const g of d1Groups) {
      const date = String(g?.dimensions?.date || "");
      const rr = Number(g?.sum?.rowsRead || 0);
      const rw = Number(g?.sum?.rowsWritten || 0);
      const rq = Number(g?.sum?.readQueries || 0);
      const wq = Number(g?.sum?.writeQueries || 0);
      d1RowsRead += rr;
      d1RowsWritten += rw;
      d1ReadQueries += rq;
      d1WriteQueries += wq;
      if (date) {
        const cur = d1Daily.get(date) || { rows_read: 0, rows_written: 0 };
        cur.rows_read += rr;
        cur.rows_written += rw;
        d1Daily.set(date, cur);
      }
    }

    const classAOps = new Set(["PutObject", "CopyObject", "CreateMultipartUpload", "CompleteMultipartUpload", "UploadPart", "ListObjectsV2", "ListObjects", "ListBuckets", "DeleteObject"]);
    let r2ClassA = 0;
    let r2ClassB = 0;
    let r2EgressBytes = 0;
    const r2Daily = new Map();
    for (const g of account.r2OperationsAdaptiveGroups || []) {
      const date = String(g?.dimensions?.date || "");
      const action = String(g?.dimensions?.actionType || "");
      const reqs = Number(g?.sum?.requests || 0);
      const bytes = Number(g?.sum?.responseObjectSize || 0);
      if (classAOps.has(action)) r2ClassA += reqs;
      else r2ClassB += reqs;
      r2EgressBytes += bytes;
      if (date) {
        r2Daily.set(date, Number(r2Daily.get(date) || 0) + reqs);
      }
    }

    const r2StorageRows = account.r2StorageAdaptiveGroups || [];
    const latestR2 = r2StorageRows.length
      ? r2StorageRows.slice().sort((a, b) => String(b?.dimensions?.date || "").localeCompare(String(a?.dimensions?.date || "")))[0]
      : null;

    return {
      available: true,
      source: "cloudflare_graphql_scoped",
      scoped_d1_database_id: d1DatabaseId,
      scoped_r2_bucket_name: r2BucketName,
      d1: {
        rows_read: d1RowsRead,
        rows_written: d1RowsWritten,
        read_queries: d1ReadQueries,
        write_queries: d1WriteQueries,
        daily: d1Daily,
      },
      r2: {
        class_a_ops: r2ClassA,
        class_b_ops: r2ClassB,
        egress_bytes: r2EgressBytes,
        storage_bytes: Number(latestR2?.max?.payloadSize || 0) + Number(latestR2?.max?.metadataSize || 0),
        object_count: Number(latestR2?.max?.objectCount || 0),
        daily: r2Daily,
      },
    };
  } catch (err) {
    return {
      available: false,
      source: "local_d1_metered",
      reason: `Cloudflare Analytics 暂时不可达（${String(err?.name || "Error")}），已降级为应用内计量`,
      d1: null,
      r2: null,
    };
  }
}

async function measureLocalD1Size(db) {
  try {
    const [pageCountRow, pageSizeRow] = await Promise.all([
      first(db, "PRAGMA page_count"),
      first(db, "PRAGMA page_size"),
    ]);
    const pageCount = Number(pageCountRow?.page_count || 0);
    const pageSize = Number(pageSizeRow?.page_size || 4096);
    return Math.max(0, pageCount * pageSize);
  } catch {
    return 0;
  }
}

const R2_PREFIX_LABELS = Object.freeze({
  app: "Android 安装包 (app/)",
  payments: "会员收款码 (payments/)",
  tts: "TTS 语音缓存 (tts/)",
  temporary: "临时快传文件 (temporary/)",
  transfer: "大文件分片 (transfer/)",
  other: "其他对象",
});

async function measureLocalR2Footprint(env, db) {
  let bytes = 0;
  let objects = 0;
  const byPrefix = new Map();
  const addPrefix = (prefix, size, count = 1) => {
    const key = R2_PREFIX_LABELS[prefix] ? prefix : "other";
    const cur = byPrefix.get(key) || {
      prefix: key,
      label: R2_PREFIX_LABELS[key] || R2_PREFIX_LABELS.other,
      objects: 0,
      bytes: 0,
    };
    cur.objects += count;
    cur.bytes += size;
    byPrefix.set(key, cur);
  };

  if (typeof env?.WYJ_STORAGE?.list === "function") {
    try {
      let cursor;
      let truncated = false;
      for (let page = 0; page < 5; page += 1) {
        const res = await env.WYJ_STORAGE.list(cursor ? { limit: 1000, cursor } : { limit: 1000 });
        for (const obj of res?.objects || []) {
          const size = Math.max(0, Number(obj?.size || 0));
          const key = String(obj?.key || "");
          const topPrefix = key.includes("/") ? key.split("/", 1)[0] : "other";
          bytes += size;
          objects += 1;
          addPrefix(topPrefix, size, 1);
        }
        if (!res?.truncated || !res?.cursor) {
          truncated = false;
          break;
        }
        cursor = res.cursor;
        truncated = true;
      }
      const prefixes = [...byPrefix.values()].sort((a, b) => b.bytes - a.bytes);
      return { bytes, objects, prefixes, source: "r2_bucket_scan", truncated };
    } catch {
      // Fallback to share tables below if R2 list binding fails in a stripped harness
    }
  }

  const queries = [
    ["temporary", "SELECT COALESCE(SUM(size_bytes), 0) AS bytes, COUNT(*) AS cnt FROM task14_shares WHERE share_type = 'file' AND state IN ('active','delete_pending')"],
    ["transfer", "SELECT COALESCE(SUM(total_bytes), 0) AS bytes, COUNT(*) AS cnt FROM task22_shares WHERE state IN ('active','delete_pending')"],
  ];
  for (const [prefix, sql] of queries) {
    try {
      const row = await first(db, sql);
      const b = Number(row?.bytes || 0);
      const cnt = Number(row?.cnt || 0);
      bytes += b;
      objects += cnt;
      if (b > 0 || cnt > 0) addPrefix(prefix, b, cnt);
    } catch {
      // Optional table depending on environment test fixtures
    }
  }
  return {
    bytes,
    objects,
    prefixes: [...byPrefix.values()].sort((a, b) => b.bytes - a.bytes),
    source: "local_share_tables",
    truncated: false,
  };
}

export async function computeCurrentMonthMetrics(env, { days = 30 } = {}) {
  const db = env?.WYJ_DB;
  const schemaReady = await ensureTask32Schema(db);
  const safeDays = Math.max(1, Math.min(Number(days || 30), 90));
  const now = new Date();
  const sinceDate = new Date(now.getTime() - (safeDays - 1) * 86_400_000).toISOString().slice(0, 10);
  const monthPrefix = isoMonthPrefix(now);
  const today = isoDate(now);

  const [
    usageRows,
    financeFallbackRows,
    task15FallbackRows,
    emailFallbackRows,
    latestTask15Row,
    latestFinanceRow,
    latestEmailRow,
    knowledgeBudgetRows,
    knowledgeRagRows,
    d1Bytes,
    localR2,
    cfAnalytics,
  ] = await Promise.all([
    schemaReady
      ? all(db, `SELECT * FROM task32_usage_daily WHERE usage_date >= ?1 ORDER BY usage_date ASC, service_key ASC`, [sinceDate]).catch(() => [])
      : Promise.resolve([]),
    all(db, `SELECT substr(updated_at, 1, 10) AS usage_date, model, COUNT(*) AS total_calls,
        SUM(CASE WHEN COALESCE(provider_calls, 0) > 0 THEN provider_calls ELSE 0 END) AS ai_calls,
        SUM(CASE WHEN COALESCE(provider_calls, 0) > 0 THEN COALESCE(input_tokens, 0) ELSE 0 END) AS input_tokens,
        SUM(CASE WHEN COALESCE(provider_calls, 0) > 0 THEN COALESCE(output_tokens, 0) ELSE 0 END) AS output_tokens
      FROM finance_ai_decisions WHERE substr(updated_at, 1, 10) >= ?1
      GROUP BY usage_date, model`, [sinceDate]).catch(() => []),
    all(db, `SELECT usage_date, SUM(request_count) AS request_count, SUM(cache_hit_count) AS cache_hits
      FROM task15_ai_usage_daily WHERE scope_key = 'global' AND usage_date >= ?1
      GROUP BY usage_date`, [sinceDate]).catch(() => []),
    all(db, `SELECT substr(COALESCE(sent_at, created_at), 1, 10) AS usage_date, COUNT(*) AS cnt
      FROM email_center_deliveries
      WHERE substr(COALESCE(sent_at, created_at), 1, 10) >= ?1 AND status = 'sent'
      GROUP BY usage_date`, [sinceDate]).catch(() => []),
    first(db, `SELECT MAX(usage_date) AS latest FROM task15_ai_usage_daily WHERE scope_key = 'global'`).catch(() => null),
    first(db, `SELECT MAX(substr(updated_at, 1, 10)) AS latest FROM finance_ai_decisions WHERE COALESCE(provider_calls, 0) > 0`).catch(() => null),
    first(db, `SELECT MAX(substr(COALESCE(sent_at, created_at), 1, 10)) AS latest FROM email_center_deliveries WHERE status = 'sent'`).catch(() => null),
    all(db, `SELECT period_key AS usage_date, embed_calls, embed_chunks, input_tokens, output_tokens
      FROM task48_knowledge_ai_budgets
      WHERE scope_key = 'global:all' AND period_key >= ?1 AND embed_calls > 0`, [sinceDate]).catch(() => []),
    all(db, `SELECT substr(created_at, 1, 10) AS usage_date, model_used AS model,
        COUNT(*) AS rag_calls, SUM(prompt_tokens) AS input_tokens, SUM(completion_tokens) AS output_tokens
      FROM task48_knowledge_qa_messages
      WHERE model_used LIKE '@cf/%' AND substr(created_at, 1, 10) >= ?1
      GROUP BY usage_date, model_used`, [sinceDate]).catch(() => []),
    measureLocalD1Size(db),
    measureLocalR2Footprint(env, db),
    fetchAerisCloudflareAnalytics(env, { days: safeDays }),
  ]);

  const byDate = new Map();
  const byModel = new Map();
  let aiMonthCalls = 0;
  let aiMonthNeurons = 0;
  let aiMonthInputTokens = 0;
  let aiMonthOutputTokens = 0;
  let aiMonthGrossUsd = 0;
  let aiTodayNeurons = 0;
  let ttsMonthChars = 0;
  let ttsMonthCalls = 0;
  let localR2ClassA = 0;
  let localR2ClassB = 0;
  let meteredEmailMonth = 0;

  const ensureDay = (date) => {
    if (!byDate.has(date)) {
      byDate.set(date, {
        date,
        ai_calls: 0,
        ai_neurons: 0,
        ai_gross_usd: 0,
        tts_chars: 0,
        r2_ops: 0,
        email_sent: 0,
        d1_rows_read: 0,
        d1_rows_written: 0,
      });
    }
    return byDate.get(date);
  };

  for (const row of usageRows) {
    const date = String(row.usage_date || "");
    const inMonth = date.startsWith(monthPrefix);
    const service = String(row.service_key || "");
    const calls = Number(row.call_count || 0);
    const units = Number(row.unit_count || 0);
    const inTok = Number(row.input_tokens || 0);
    const outTok = Number(row.output_tokens || 0);
    const neurons = Number(row.neurons || 0);
    const day = ensureDay(date);

    if (
      service === "workers_ai_finance"
      || service === "workers_ai_task15"
    ) {
      const model = String(row.model_or_op || "unknown");
      const est = estimateWorkersAiGrossUsd({
        model,
        inputTokens: inTok,
        outputTokens: outTok,
        neurons,
        calls,
      });
      day.ai_calls += calls;
      day.ai_neurons += est.neurons;
      day.ai_gross_usd = roundUsd(day.ai_gross_usd + est.gross_usd);
      if (date === today) aiTodayNeurons += est.neurons;
      if (inMonth) {
        aiMonthCalls += calls;
        aiMonthNeurons += est.neurons;
        aiMonthInputTokens += inTok;
        aiMonthOutputTokens += outTok;
        aiMonthGrossUsd = roundUsd(aiMonthGrossUsd + est.gross_usd);
      }
      const prev = byModel.get(model) || {
        model,
        service,
        calls: 0,
        input_tokens: 0,
        output_tokens: 0,
        neurons: 0,
        estimated_gross_usd: 0,
      };
      prev.calls += calls;
      prev.input_tokens += inTok;
      prev.output_tokens += outTok;
      prev.neurons = Number((prev.neurons + est.neurons).toFixed(2));
      prev.estimated_gross_usd = roundUsd(prev.estimated_gross_usd + est.gross_usd);
      byModel.set(model, prev);
    } else if (service === "tts_azure") {
      day.tts_chars += units;
      if (inMonth) {
        ttsMonthChars += units;
        ttsMonthCalls += calls;
      }
    } else if (service === "r2_ops") {
      day.r2_ops += calls;
      if (inMonth) {
        if (String(row.model_or_op || "").startsWith("class_a")) localR2ClassA += calls;
        else localR2ClassB += calls;
      }
    } else if (service === "email_sending") {
      day.email_sent += calls;
      if (inMonth) meteredEmailMonth += calls;
    }
  }

  // Merge historical finance_ai_decisions / task15 / email rows for dates without task32_usage_daily yet
  const meteredFinanceDates = new Set(
    usageRows.filter((r) => r.service_key === "workers_ai_finance").map((r) => `${r.usage_date}:${r.model_or_op}`),
  );
  for (const row of financeFallbackRows) {
    const model = String(row.model || "@cf/mistralai/mistral-small-3.1-24b-instruct");
    const key = `${row.usage_date}:${model}`;
    const aiCalls = Number(row.ai_calls || 0);
    const inTok = Number(row.input_tokens || 0);
    const outTok = Number(row.output_tokens || 0);
    if (aiCalls <= 0 || meteredFinanceDates.has(key)) continue;
    const est = estimateWorkersAiGrossUsd({ model, inputTokens: inTok, outputTokens: outTok, calls: aiCalls });
    const day = ensureDay(row.usage_date);
    day.ai_calls += aiCalls;
    day.ai_neurons += est.neurons;
    day.ai_gross_usd = roundUsd(day.ai_gross_usd + est.gross_usd);
    if (row.usage_date === today) aiTodayNeurons += est.neurons;
    if (String(row.usage_date || "").startsWith(monthPrefix)) {
      aiMonthCalls += aiCalls;
      aiMonthNeurons += est.neurons;
      aiMonthInputTokens += inTok;
      aiMonthOutputTokens += outTok;
      aiMonthGrossUsd = roundUsd(aiMonthGrossUsd + est.gross_usd);
    }
    const prev = byModel.get(model) || {
      model,
      service: "workers_ai_finance",
      calls: 0,
      input_tokens: 0,
      output_tokens: 0,
      neurons: 0,
      estimated_gross_usd: 0,
    };
    prev.calls += aiCalls;
    prev.input_tokens += inTok;
    prev.output_tokens += outTok;
    prev.neurons = Number((prev.neurons + est.neurons).toFixed(2));
    prev.estimated_gross_usd = roundUsd(prev.estimated_gross_usd + est.gross_usd);
    byModel.set(model, prev);
  }

  const meteredTask15Dates = new Set(
    usageRows.filter((r) => r.service_key === "workers_ai_task15").map((r) => r.usage_date),
  );
  for (const row of task15FallbackRows) {
    const netCalls = Math.max(0, Number(row.request_count || 0) - Number(row.cache_hits || 0));
    if (netCalls <= 0 || meteredTask15Dates.has(row.usage_date)) continue;
    const model = "@cf/meta/llama-3.1-8b-instruct-fast";
    const est = estimateWorkersAiGrossUsd({ model, calls: netCalls });
    const day = ensureDay(row.usage_date);
    day.ai_calls += netCalls;
    day.ai_neurons += est.neurons;
    day.ai_gross_usd = roundUsd(day.ai_gross_usd + est.gross_usd);
    if (row.usage_date === today) aiTodayNeurons += est.neurons;
    if (String(row.usage_date || "").startsWith(monthPrefix)) {
      aiMonthCalls += netCalls;
      aiMonthNeurons += est.neurons;
      aiMonthGrossUsd = roundUsd(aiMonthGrossUsd + est.gross_usd);
    }
    const prev = byModel.get(model) || {
      model,
      service: "workers_ai_task15",
      calls: 0,
      input_tokens: 0,
      output_tokens: 0,
      neurons: 0,
      estimated_gross_usd: 0,
    };
    prev.calls += netCalls;
    prev.neurons = Number((prev.neurons + est.neurons).toFixed(2));
    prev.estimated_gross_usd = roundUsd(prev.estimated_gross_usd + est.gross_usd);
    byModel.set(model, prev);
  }

  // Under Task70 the retired chunk counters no longer advance. Use the
  // per-call evidence, including query embeddings, only for the new path.
  if (env.TASK70_AI_ENABLED === 'true') {
    knowledgeBudgetRows.push(...await all(db, `SELECT date(created/1000,'unixepoch') AS usage_date,
      model,count(*) AS embed_calls,sum(json_extract(evidence,'$.usage[0].units')) AS metered_tokens
      FROM task70_ai WHERE business='embedding' AND cache_hit=0 AND state='complete'
        AND created>=?1 GROUP BY usage_date,model`,[Date.parse(sinceDate)]));
  }
  for (const row of knowledgeBudgetRows) {
    const calls = Math.max(0, Number(row.embed_calls || 0));
    const embedTokens = row.metered_tokens ?? Math.max(0, Number(row.input_tokens || 0) - Number(row.output_tokens || 0) > 0
      ? Number(row.embed_chunks || 0) * 180
      : 0);
    if (calls <= 0) continue;
    const model = String(row.model || env?.TASK48_EMBED_MODEL || "@cf/baai/bge-m3");
    const est = estimateWorkersAiGrossUsd({ model, inputTokens: embedTokens, calls });
    const day = ensureDay(row.usage_date);
    day.ai_calls += calls;
    day.ai_neurons += est.neurons;
    day.ai_gross_usd = roundUsd(day.ai_gross_usd + est.gross_usd);
    if (row.usage_date === today) aiTodayNeurons += est.neurons;
    if (String(row.usage_date || "").startsWith(monthPrefix)) {
      aiMonthCalls += calls;
      aiMonthNeurons += est.neurons;
      aiMonthInputTokens += embedTokens;
      aiMonthGrossUsd = roundUsd(aiMonthGrossUsd + est.gross_usd);
    }
    const key = `workers_ai_knowledge_embed:${model}`;
    const prev = byModel.get(key) || {
      model,
      service: "workers_ai_knowledge_embed",
      calls: 0,
      input_tokens: 0,
      output_tokens: 0,
      neurons: 0,
      estimated_gross_usd: 0,
    };
    prev.calls += calls;
    prev.input_tokens += embedTokens;
    prev.neurons = Number((prev.neurons + est.neurons).toFixed(2));
    prev.estimated_gross_usd = roundUsd(prev.estimated_gross_usd + est.gross_usd);
    byModel.set(key, prev);
  }

  for (const row of knowledgeRagRows) {
    const calls = Math.max(0, Number(row.rag_calls || 0));
    const inTok = Math.max(0, Number(row.input_tokens || 0));
    const outTok = Math.max(0, Number(row.output_tokens || 0));
    if (calls <= 0) continue;
    const model = String(row.model || env?.TASK48_RAG_MODEL || "@cf/mistralai/mistral-small-3.1-24b-instruct");
    const est = estimateWorkersAiGrossUsd({ model, inputTokens: inTok, outputTokens: outTok, calls });
    const day = ensureDay(row.usage_date);
    day.ai_calls += calls;
    day.ai_neurons += est.neurons;
    day.ai_gross_usd = roundUsd(day.ai_gross_usd + est.gross_usd);
    if (row.usage_date === today) aiTodayNeurons += est.neurons;
    if (String(row.usage_date || "").startsWith(monthPrefix)) {
      aiMonthCalls += calls;
      aiMonthNeurons += est.neurons;
      aiMonthInputTokens += inTok;
      aiMonthOutputTokens += outTok;
      aiMonthGrossUsd = roundUsd(aiMonthGrossUsd + est.gross_usd);
    }
    const key = `workers_ai_knowledge_rag:${model}`;
    const prev = byModel.get(key) || {
      model,
      service: "workers_ai_knowledge_rag",
      calls: 0,
      input_tokens: 0,
      output_tokens: 0,
      neurons: 0,
      estimated_gross_usd: 0,
    };
    prev.calls += calls;
    prev.input_tokens += inTok;
    prev.output_tokens += outTok;
    prev.neurons = Number((prev.neurons + est.neurons).toFixed(2));
    prev.estimated_gross_usd = roundUsd(prev.estimated_gross_usd + est.gross_usd);
    byModel.set(key, prev);
  }

  const meteredEmailDates = new Set(
    usageRows.filter((r) => r.service_key === "email_sending").map((r) => r.usage_date),
  );
  let fallbackEmailMonth = 0;
  for (const row of emailFallbackRows) {
    const cnt = Math.max(0, Number(row.cnt || 0));
    const date = String(row.usage_date || "");
    if (!date || cnt <= 0 || meteredEmailDates.has(date)) continue;
    const day = ensureDay(date);
    day.email_sent += cnt;
    if (date.startsWith(monthPrefix)) fallbackEmailMonth += cnt;
  }

  if (cfAnalytics.available && cfAnalytics.d1?.daily) {
    for (const [date, d1Day] of cfAnalytics.d1.daily.entries()) {
      const day = ensureDay(date);
      day.d1_rows_read += Number(d1Day.rows_read || 0);
      day.d1_rows_written += Number(d1Day.rows_written || 0);
    }
  }
  if (cfAnalytics.available && cfAnalytics.r2?.daily) {
    for (const [date, r2Count] of cfAnalytics.r2.daily.entries()) {
      const day = ensureDay(date);
      if (day.r2_ops === 0) day.r2_ops = Number(r2Count || 0);
    }
  }

  const r2StorageBytes = cfAnalytics.available && cfAnalytics.r2?.storage_bytes
    ? cfAnalytics.r2.storage_bytes
    : localR2.bytes;
  const r2ClassAOps = cfAnalytics.available ? cfAnalytics.r2.class_a_ops : localR2ClassA;
  const r2ClassBOps = cfAnalytics.available ? cfAnalytics.r2.class_b_ops : localR2ClassB;
  const r2Cost = estimateR2MonthlyCost({
    storageBytes: r2StorageBytes,
    classAOps: r2ClassAOps,
    classBOps: r2ClassBOps,
  });

  const d1Cost = estimateD1MonthlyCost({
    storageBytes: d1Bytes,
    rowsRead: cfAnalytics.available ? cfAnalytics.d1.rows_read : null,
    rowsWritten: cfAnalytics.available ? cfAnalytics.d1.rows_written : null,
  });

  const ttsCost = estimateAzureTtsMonthlyCost({ charsSynthesized: ttsMonthChars });

  const aiFreeDailyNeurons = PRICING_CATALOG.services.workers_ai.free_tier_daily_neurons;
  let aiBillableNeurons = 0;
  for (const day of byDate.values()) {
    if (String(day.date || "").startsWith(monthPrefix)) {
      aiBillableNeurons += Math.max(0, Number(day.ai_neurons || 0) - aiFreeDailyNeurons);
    }
  }
  const aiEstimatedOverageUsd = roundUsd((aiBillableNeurons / 1_000) * PRICING_CATALOG.services.workers_ai.overage_per_1k_neurons_usd);

  const totalEstimatedOverageUsd = roundUsd(
    aiEstimatedOverageUsd + r2Cost.estimated_overage_usd + d1Cost.estimated_overage_usd + ttsCost.estimated_overage_usd,
  );
  const totalGrossEquivalentUsd = roundUsd(
    aiMonthGrossUsd + r2Cost.gross_equivalent_usd + ttsCost.gross_equivalent_usd,
  );

  return {
    schema_ready: schemaReady,
    month: monthPrefix,
    today,
    window_start: sinceDate,
    window_days: safeDays,
    analytics_source: cfAnalytics.source,
    analytics_note: cfAnalytics.available
      ? `已连接 Cloudflare Analytics（仅限 Aeris D1: ${cfAnalytics.scoped_d1_database_id}，R2: ${cfAnalytics.scoped_r2_bucket_name}）`
      : cfAnalytics.reason,
    historical_latest: {
      task15_ai_date: latestTask15Row?.latest || null,
      finance_ai_date: latestFinanceRow?.latest || null,
      email_sent_date: latestEmailRow?.latest || null,
    },
    actual_billing_available: false,
    actual_billed_usd: null,
    estimated_mtd_usd: totalEstimatedOverageUsd,
    gross_equivalent_mtd_usd: totalGrossEquivalentUsd,
    ai: {
      calls_month: aiMonthCalls,
      input_tokens_month: aiMonthInputTokens,
      output_tokens_month: aiMonthOutputTokens,
      neurons_month: Number(aiMonthNeurons.toFixed(2)),
      neurons_today: Number(aiTodayNeurons.toFixed(2)),
      free_daily_neurons: aiFreeDailyNeurons,
      billable_neurons_month: Number(aiBillableNeurons.toFixed(2)),
      free_tier_covered: aiBillableNeurons === 0,
      estimated_overage_usd: aiEstimatedOverageUsd,
      gross_equivalent_usd: aiMonthGrossUsd,
      models: [...byModel.values()].sort((a, b) => b.calls - a.calls),
    },
    r2: {
      storage_bytes: r2StorageBytes,
      object_count: cfAnalytics.available ? cfAnalytics.r2.object_count : localR2.objects,
      storage_source: cfAnalytics.available && cfAnalytics.r2?.storage_bytes ? "cloudflare_graphql" : localR2.source,
      bucket_scan_truncated: Boolean(localR2.truncated),
      prefixes: localR2.prefixes,
      class_a_ops: r2ClassAOps,
      class_b_ops: r2ClassBOps,
      egress_bytes: cfAnalytics.available ? cfAnalytics.r2.egress_bytes : 0,
      ops_source: cfAnalytics.available ? "cloudflare_graphql" : "app_metered",
      ...r2Cost,
    },
    d1: {
      storage_bytes: d1Bytes,
      ...d1Cost,
    },
    tts: {
      calls_month: ttsMonthCalls,
      ...ttsCost,
    },
    email: {
      sent_month: meteredEmailMonth + fallbackEmailMonth,
      pricing_status: "unknown_plan_included",
    },
    daily_series: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export async function buildCostOverview(env, { days = 30 } = {}) {
  const db = env?.WYJ_DB;
  const metrics = await computeCurrentMonthMetrics(env, { days });

  const budgets = metrics.schema_ready
    ? await all(db, "SELECT * FROM task32_budget_configs ORDER BY budget_key ASC").catch(() => [])
    : [];
  const auditLogs = metrics.schema_ready
    ? await all(db, "SELECT * FROM task32_cost_audit_logs ORDER BY created_at DESC LIMIT 40").catch(() => [])
    : [];
  const costAlerts = await all(
    db,
    "SELECT * FROM task31_alert_incidents WHERE rule_key IN ('cost_budget_warning', 'cost_budget_exceeded') ORDER BY last_triggered_at DESC LIMIT 20",
  ).catch(() => []);

  const spentByBudgetKey = {
    aeris_total_monthly: metrics.estimated_mtd_usd,
    aeris_ai_monthly: metrics.ai.estimated_overage_usd,
    aeris_r2_monthly: metrics.r2.estimated_overage_usd,
    aeris_d1_monthly: metrics.d1.estimated_overage_usd,
  };

  const budgetRows = budgets.map((row) => {
    const limitUsd = row.monthly_limit_usd === null || row.monthly_limit_usd === undefined
      ? null
      : Number(row.monthly_limit_usd);
    const enabled = Boolean(row.enabled);
    const estimatedUsd = Number(spentByBudgetKey[row.budget_key] || 0);
    const utilizationPct = enabled && limitUsd !== null && limitUsd > 0
      ? Number(((estimatedUsd / limitUsd) * 100).toFixed(2))
      : null;
    let status = "unconfigured";
    if (enabled && limitUsd !== null && limitUsd > 0) {
      if (utilizationPct >= Number(row.critical_pct || 100)) status = "exceeded";
      else if (utilizationPct >= Number(row.warn_pct || 80)) status = "warning";
      else status = "healthy";
    } else if (enabled && limitUsd === 0) {
      status = estimatedUsd > 0 ? "exceeded" : "healthy";
    }
    return {
      budget_key: row.budget_key,
      label: row.label,
      scope: row.scope,
      monthly_limit_usd: limitUsd,
      warn_pct: Number(row.warn_pct || 80),
      critical_pct: Number(row.critical_pct || 100),
      overage_policy: row.overage_policy || "alert_only",
      enabled,
      estimated_usd: estimatedUsd,
      utilization_pct: utilizationPct,
      status,
      notes: String(row.notes || ""),
      updated_by: String(row.updated_by || ""),
      updated_at: String(row.updated_at || ""),
    };
  });

  // Keep supplier evidence separate from the retail wallet and CF overage estimates.
  const aiUsage = env.TASK70_AI_ENABLED === "true" ? await all(db, `SELECT a.model,a.business,
    count(*) requests,sum(a.cache_hit) cache_hits,sum(a.waived) waived,
    sum(a.state IN ('held','sending','review')) pending,
    sum(a.standard_micros) equivalent_micros,sum(a.supplier_usd_micros) measured_usd_micros,
    sum(a.state='complete' AND a.supplier_usd_micros IS NULL) without_usd_receipt,
    sum(u.collected-u.refunded) net_micros
    FROM task70_ai a LEFT JOIN task69_usage u ON u.operation_id=a.id AND u.subject=a.subject
    WHERE a.created>=? AND a.state!='void' GROUP BY a.model,a.business`,[Date.now()-days*86400000]) : null;
  return {
    ai_usage: aiUsage,
    schema_ready: metrics.schema_ready,
    schema_version: TASK32_SCHEMA_VERSION,
    checked_at: isoNow(),
    isolation: {
      aeris_only: true,
      excludes: ["DS (ds.thewyj.uk)", "GitHub Actions CI", "Google Cloud Build", "Cloudflare 账户级其他项目"],
    },
    metrics,
    pricing_catalog: PRICING_CATALOG,
    model_rates: Object.entries(PRICING_CATALOG.services).length ? {
      workers_ai_models: Object.fromEntries(
        Object.entries((await import("./task32-model.mjs")).WORKERS_AI_MODEL_RATES),
      ),
    } : {},
    budgets: budgetRows,
    safety_limits: {
      task15_ai_user_daily_limit: AI_USER_DAILY_LIMIT,
      task15_ai_global_daily_limit: AI_GLOBAL_DAILY_LIMIT,
      finance_ai_user_daily_limit: Math.max(0, Number.parseInt(String(env?.FINANCE_AI_USER_DAILY_CALL_LIMIT || "10"), 10) || 10),
      finance_ai_daily_limit: Math.max(0, Number.parseInt(String(env?.FINANCE_AI_DAILY_CALL_LIMIT || "20"), 10) || 20),
      finance_ai_monthly_limit: Math.max(0, Number.parseInt(String(env?.FINANCE_AI_MONTHLY_CALL_LIMIT || "100"), 10) || 100),
      finance_ai_max_output_tokens: Math.max(128, Number.parseInt(String(env?.FINANCE_AI_MAX_OUTPUT_TOKENS || "512"), 10) || 512),
      finance_ai_enabled: String(env?.FINANCE_AI_ENABLED || "false") === "true",
      finance_ai_kill_switch: String(env?.FINANCE_AI_KILL_SWITCH || "false") === "true",
      finance_ai_model: String(env?.FINANCE_AI_MODEL || "unset"),
      workers_ai_enabled: String(env?.WORKERS_AI_ENABLED || "false") === "true",
      tts_mode: String(env?.TTS_MODE || "cache-only"),
      email_sending_enabled: String(env?.EMAIL_SENDING_ENABLED || "false") === "true",
    },
    alerts: costAlerts,
    audit_logs: auditLogs.map((row) => ({
      id: row.id,
      actor_username: row.actor_username,
      action: row.action,
      target_key: row.target_key,
      before: safeJson(row.before_json),
      after: safeJson(row.after_json),
      note: row.note,
      created_at: row.created_at,
    })),
  };
}

function safeJson(raw) {
  try {
    return JSON.parse(String(raw || "{}"));
  } catch {
    return {};
  }
}

export async function updateBudgetConfig(db, actor, input = {}) {
  if (!db?.prepare) throw new Task32Error("数据库不可用", 503, "task32_db_unavailable", true);
  if (!(await ensureTask32Schema(db))) {
    throw new Task32Error("尚未执行 0048 成本控制迁移", 503, "task32_schema_not_ready", true);
  }
  const budgetKey = String(input.budget_key || "").trim();
  if (!BUDGET_KEY_SET.has(budgetKey)) {
    throw new Task32Error("预算项名称无效", 400, "budget_key_invalid");
  }
  const existing = await first(db, "SELECT * FROM task32_budget_configs WHERE budget_key = ?1", [budgetKey]);
  if (!existing) throw new Task32Error("预算项不存在", 404, "budget_not_found");

  let limitUsd = null;
  if (input.monthly_limit_usd !== null && input.monthly_limit_usd !== undefined && input.monthly_limit_usd !== "") {
    const parsed = Number(input.monthly_limit_usd);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100_000) {
      throw new Task32Error("月度预算金额必须在 0 至 100,000 USD 之间，或留空表示未设上限", 400, "budget_limit_invalid");
    }
    limitUsd = Number(parsed.toFixed(4));
  }

  const enabled = input.enabled ? 1 : 0;
  if (enabled && limitUsd === null) {
    throw new Task32Error("启用预算上限前请先输入明确的月度美元阈值", 400, "budget_limit_required");
  }

  const warnPct = Number.isSafeInteger(Number(input.warn_pct))
    ? Number(input.warn_pct)
    : Number(existing.warn_pct || 80);
  const criticalPct = Number.isSafeInteger(Number(input.critical_pct))
    ? Number(input.critical_pct)
    : Number(existing.critical_pct || 100);
  if (warnPct < 1 || warnPct > 100 || criticalPct < warnPct || criticalPct > 200) {
    throw new Task32Error("告警百分比阈值范围无效", 400, "budget_threshold_invalid");
  }

  const overagePolicy = String(input.overage_policy || existing.overage_policy || "alert_only").trim();
  if (!OVERAGE_POLICY_SET.has(overagePolicy)) {
    throw new Task32Error("超额处理策略无效", 400, "overage_policy_invalid");
  }
  const notes = String(input.notes ?? existing.notes ?? "").trim().slice(0, 500);
  const now = isoNow();

  await db.batch([
    db.prepare(`UPDATE task32_budget_configs
      SET monthly_limit_usd = ?2, warn_pct = ?3, critical_pct = ?4,
          overage_policy = ?5, enabled = ?6, notes = ?7,
          updated_by = ?8, updated_at = ?9
      WHERE budget_key = ?1`)
      .bind(budgetKey, limitUsd, warnPct, criticalPct, overagePolicy, enabled, notes, actor.username, now),
    db.prepare(`INSERT INTO task32_cost_audit_logs (
      id, actor_user_id, actor_username, action, target_key, before_json, after_json, note, created_at
    ) VALUES (?1, ?2, ?3, 'budget_config_update', ?4, ?5, ?6, ?7, ?8)`)
      .bind(
        `t32log-${crypto.randomUUID()}`,
        actor.id,
        actor.username,
        budgetKey,
        JSON.stringify({
          monthly_limit_usd: existing.monthly_limit_usd,
          warn_pct: existing.warn_pct,
          critical_pct: existing.critical_pct,
          overage_policy: existing.overage_policy,
          enabled: Boolean(existing.enabled),
        }).slice(0, 3900),
        JSON.stringify({
          monthly_limit_usd: limitUsd,
          warn_pct: warnPct,
          critical_pct: criticalPct,
          overage_policy: overagePolicy,
          enabled: Boolean(enabled),
        }).slice(0, 3900),
        notes,
        now,
      ),
  ]);

  return await first(db, "SELECT * FROM task32_budget_configs WHERE budget_key = ?1", [budgetKey]);
}

/**
 * Checks whether non-essential AI invocation is explicitly configured to throttle
 * due to a hard monthly budget. Default policy is always `alert_only`, and
 * unconfigured budgets never restrict service execution.
 */
export async function checkAiCostPolicy(env, { serviceKey = "workers_ai_finance" } = {}) {
  const db = env?.WYJ_DB;
  if (!db?.prepare) return { allowed: true, policy: "alert_only", reason: "" };
  try {
    const configs = await all(
      db,
      "SELECT * FROM task32_budget_configs WHERE budget_key IN ('aeris_ai_monthly', 'aeris_total_monthly') AND enabled = 1 AND monthly_limit_usd IS NOT NULL",
    );
    if (!configs.length) return { allowed: true, policy: "alert_only", reason: "" };
    const metrics = await computeCurrentMonthMetrics(env, { days: 30 });
    for (const cfg of configs) {
      const limit = Number(cfg.monthly_limit_usd);
      if (!Number.isFinite(limit) || limit <= 0) continue;
      const spent = cfg.budget_key === "aeris_ai_monthly"
        ? metrics.ai.estimated_overage_usd
        : metrics.estimated_mtd_usd;
      if (spent >= limit && cfg.overage_policy === "throttle_nonessential_ai") {
        return {
          allowed: false,
          policy: "throttle_nonessential_ai",
          budget_key: cfg.budget_key,
          spent_usd: spent,
          limit_usd: limit,
          service_key: serviceKey,
          reason: `已达 ${cfg.label} 阈值 ($${spent.toFixed(4)} / $${limit.toFixed(2)})，已按策略暂停高成本 AI 辅助；基础记账与本地/规则功能不受影响`,
        };
      }
    }
    return { allowed: true, policy: "alert_only", reason: "" };
  } catch (err) {
    if (isMissingTable(err)) return { allowed: true, policy: "alert_only", reason: "" };
    return { allowed: true, policy: "alert_only", reason: "" };
  }
}

export async function evaluateCostBudgetMetric(env) {
  const db = env?.WYJ_DB;
  if (!db?.prepare) return 0;
  try {
    const configs = await all(
      db,
      "SELECT budget_key, monthly_limit_usd FROM task32_budget_configs WHERE enabled = 1 AND monthly_limit_usd IS NOT NULL AND monthly_limit_usd > 0",
    );
    if (!configs.length) return 0;
    const metrics = await computeCurrentMonthMetrics(env, { days: 30 });
    const spentMap = {
      aeris_total_monthly: metrics.estimated_mtd_usd,
      aeris_ai_monthly: metrics.ai.estimated_overage_usd,
      aeris_r2_monthly: metrics.r2.estimated_overage_usd,
      aeris_d1_monthly: metrics.d1.estimated_overage_usd,
    };
    let maxPct = 0;
    for (const cfg of configs) {
      const pct = ((Number(spentMap[cfg.budget_key] || 0)) / Number(cfg.monthly_limit_usd)) * 100;
      if (pct > maxPct) maxPct = pct;
    }
    return Number(maxPct.toFixed(2));
  } catch {
    return 0;
  }
}

export { estimateAiTokensFromText };
