export const TASK32_SCHEMA_VERSION = "task32-cost-control-1";
export const PRICING_CATALOG_VERSION = "2026-12-03";

export const BUDGET_KEYS = Object.freeze([
  "aeris_total_monthly",
  "aeris_ai_monthly",
  "aeris_r2_monthly",
  "aeris_d1_monthly",
]);

export const OVERAGE_POLICIES = Object.freeze([
  "alert_only",
  "throttle_nonessential_ai",
]);

export const SERVICE_KEYS = Object.freeze([
  "workers_ai_finance",
  "workers_ai_task15",
  "tts_azure",
  "tts_cache",
  "r2_ops",
  "email_sending",
]);

export const WORKERS_AI_MODEL_RATES = Object.freeze({
  "@cf/mistralai/mistral-small-3.1-24b-instruct": {
    input_per_million_usd: 0.351,
    output_per_million_usd: 0.555,
    est_neurons_per_call: 22.0,
    effective_date: "2026-12-03",
    source: "Cloudflare Workers AI Model Pricing (observed 20.4-23.0 neurons/call)",
  },
  "@cf/meta/llama-3.1-8b-instruct-fast": {
    input_per_million_usd: 0.045,
    output_per_million_usd: 0.384,
    est_neurons_per_call: 10.0,
    effective_date: "2026-12-03",
    source: "Cloudflare Workers AI Model Pricing",
  },
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast": {
    input_per_million_usd: 0.293,
    output_per_million_usd: 2.253,
    est_neurons_per_call: 27.5,
    effective_date: "2026-12-03",
    source: "Cloudflare Workers AI Model Pricing (observed 25.8-29.2 neurons/call)",
  },
  "@cf/ibm-granite/granite-4.0-h-micro": {
    input_per_million_usd: 0.017, output_per_million_usd: 0.112,
    input_neurons_per_million: 1542, output_neurons_per_million: 10158,
    effective_date: "2026-12-19", source: "Cloudflare Workers AI Model Pricing",
  },
  "@cf/zai-org/glm-4.7-flash": {
    input_per_million_usd: 0.060, output_per_million_usd: 0.400,
    input_neurons_per_million: 5500, output_neurons_per_million: 36400,
    effective_date: "2026-12-19", source: "Cloudflare Workers AI Model Pricing",
  },
  "@cf/qwen/qwen3-30b-a3b-fp8": {
    input_per_million_usd: 0.051,
    output_per_million_usd: 0.335,
    est_neurons_per_call: 14.0,
    effective_date: "2026-12-03",
    source: "Cloudflare Workers AI Model Pricing",
  },
  "@cf/baai/bge-m3": {
    input_per_million_usd: 0.012,
    output_per_million_usd: 0.0,
    est_neurons_per_call: 2.5,
    effective_date: "2026-12-14",
    source: "Cloudflare Workers AI Embedding Model Pricing (BGE-M3 1024-dim)",
  },
});

export const PRICING_CATALOG = Object.freeze({
  version: PRICING_CATALOG_VERSION,
  currency: "USD",
  note: "费用为依据供应商公开计费规则计算的参考估算值，免费额度覆盖部分与实际付费账单单独标示；无法获取精确账单时明确标记为估算或未知。",
  services: Object.freeze({
    workers_ai: Object.freeze({
      label: "Cloudflare Workers AI",
      free_tier_daily_neurons: 10_000,
      free_tier_monthly_neurons_approx: 300_000,
      overage_per_1k_neurons_usd: 0.011,
      effective_date: "2026-12-03",
      source: "Cloudflare Workers AI Pricing (10,000 neurons/day free; $0.011/1,000 neurons)",
    }),
    r2: Object.freeze({
      label: "Cloudflare R2",
      free_storage_gb_month: 10,
      storage_per_gb_month_usd: 0.015,
      free_class_a_ops_month: 1_000_000,
      class_a_per_million_usd: 4.5,
      free_class_b_ops_month: 10_000_000,
      class_b_per_million_usd: 0.36,
      egress_usd: 0,
      effective_date: "2026-12-03",
      source: "Cloudflare R2 Standard Pricing (10GB / 1M Class A / 10M Class B free)",
    }),
    d1: Object.freeze({
      label: "Cloudflare D1",
      free_storage_gb_month: 5,
      storage_per_gb_month_usd: 0.75,
      paid_included_rows_read_month: 25_000_000_000,
      rows_read_per_million_usd: 0.001,
      paid_included_rows_written_month: 50_000_000,
      rows_written_per_million_usd: 1.0,
      effective_date: "2026-12-03",
      source: "Cloudflare D1 Workers Paid Included Quota + Overage",
    }),
    tts_azure: Object.freeze({
      label: "Azure AI Speech TTS",
      free_chars_month: 500_000,
      standard_per_million_chars_usd: 16.0,
      effective_date: "2026-12-03",
      source: "Azure AI Speech Standard Neural (500K chars/month F0 free; $16/1M S0)",
    }),
    email_sending: Object.freeze({
      label: "Cloudflare Email / 事务邮件",
      pricing_status: "unknown",
      effective_date: "2026-12-03",
      source: "Cloudflare Email Sending / Workers Plan",
    }),
  }),
});

export class Task32Error extends Error {
  constructor(message, status = 400, code = "task32_invalid_request", retryable = false) {
    super(message);
    this.name = "Task32Error";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export function isoNow(date = new Date()) {
  return (date instanceof Date ? date : new Date(date)).toISOString();
}

export function isoDate(date = new Date()) {
  return isoNow(date).slice(0, 10);
}

export function isoMonthPrefix(date = new Date()) {
  return isoNow(date).slice(0, 7);
}

export function estimateAiTokensFromText(value) {
  const str = typeof value === "string" ? value : JSON.stringify(value ?? "");
  if (!str) return 0;
  // CJK characters encode near ~1.2 tokens while ASCII averages ~4 chars/token.
  let cjk = 0;
  for (let i = 0; i < str.length; i += 1) {
    if (str.charCodeAt(i) > 0x2fff) cjk += 1;
  }
  const ascii = Math.max(0, str.length - cjk);
  return Math.max(1, Math.ceil(cjk * 1.1 + ascii / 3.6));
}

export function roundUsd(value) {
  return Number(Number(value || 0).toFixed(6));
}

export function estimateWorkersAiGrossUsd({
  model = "",
  inputTokens = 0,
  outputTokens = 0,
  neurons = 0,
  calls = 0,
} = {}) {
  const rate = WORKERS_AI_MODEL_RATES[String(model || "")];
  const inTok = Math.max(0, Number(inputTokens || 0));
  const outTok = Math.max(0, Number(outputTokens || 0));
  if (rate && (inTok > 0 || outTok > 0)) {
    const gross = (inTok / 1_000_000) * rate.input_per_million_usd
      + (outTok / 1_000_000) * rate.output_per_million_usd;
    return {
      gross_usd: roundUsd(gross),
      neurons: Number(neurons || (rate.input_neurons_per_million
        ? (inTok * rate.input_neurons_per_million + outTok * rate.output_neurons_per_million) / 1000000
        : calls * rate.est_neurons_per_call)),
      pricing_basis: "model_token_rate",
    };
  }
  const effectiveNeurons = Number(neurons || 0) > 0
    ? Number(neurons)
    : Math.max(0, Number(calls || 0)) * (rate?.est_neurons_per_call || 15);
  const gross = (effectiveNeurons / 1_000) * PRICING_CATALOG.services.workers_ai.overage_per_1k_neurons_usd;
  return {
    gross_usd: roundUsd(gross),
    neurons: Number(effectiveNeurons.toFixed(2)),
    pricing_basis: rate ? "estimated_neurons_per_call" : "fallback_neurons_rate",
  };
}

export function estimateR2MonthlyCost({ storageBytes = 0, classAOps = 0, classBOps = 0 } = {}) {
  const rules = PRICING_CATALOG.services.r2;
  const gb = Math.max(0, Number(storageBytes || 0)) / (1024 ** 3);
  const billableGb = Math.max(0, gb - rules.free_storage_gb_month);
  const billableA = Math.max(0, Number(classAOps || 0) - rules.free_class_a_ops_month);
  const billableB = Math.max(0, Number(classBOps || 0) - rules.free_class_b_ops_month);
  const storageUsd = billableGb * rules.storage_per_gb_month_usd;
  const opsUsd = (billableA / 1_000_000) * rules.class_a_per_million_usd
    + (billableB / 1_000_000) * rules.class_b_per_million_usd;
  const grossEquivalentUsd = gb * rules.storage_per_gb_month_usd
    + (Number(classAOps || 0) / 1_000_000) * rules.class_a_per_million_usd
    + (Number(classBOps || 0) / 1_000_000) * rules.class_b_per_million_usd;
  return {
    storage_gb: Number(gb.toFixed(4)),
    free_tier_covered: billableGb === 0 && billableA === 0 && billableB === 0,
    estimated_overage_usd: roundUsd(storageUsd + opsUsd),
    gross_equivalent_usd: roundUsd(grossEquivalentUsd),
    pricing_status: billableGb === 0 && billableA === 0 && billableB === 0
      ? "within_free_tier"
      : "estimated_overage",
  };
}

export function estimateD1MonthlyCost({
  storageBytes = 0,
  rowsRead = null,
  rowsWritten = null,
} = {}) {
  const rules = PRICING_CATALOG.services.d1;
  const gb = Math.max(0, Number(storageBytes || 0)) / (1024 ** 3);
  const billableGb = Math.max(0, gb - rules.free_storage_gb_month);
  const knownOps = rowsRead !== null && rowsWritten !== null;
  const readCount = knownOps ? Math.max(0, Number(rowsRead || 0)) : 0;
  const writeCount = knownOps ? Math.max(0, Number(rowsWritten || 0)) : 0;
  const billableRead = knownOps ? Math.max(0, readCount - rules.paid_included_rows_read_month) : 0;
  const billableWrite = knownOps ? Math.max(0, writeCount - rules.paid_included_rows_written_month) : 0;
  const overageUsd = billableGb * rules.storage_per_gb_month_usd
    + (billableRead / 1_000_000) * rules.rows_read_per_million_usd
    + (billableWrite / 1_000_000) * rules.rows_written_per_million_usd;
  return {
    storage_gb: Number(gb.toFixed(5)),
    rows_read: rowsRead,
    rows_written: rowsWritten,
    free_tier_covered: billableGb === 0 && billableRead === 0 && billableWrite === 0,
    estimated_overage_usd: roundUsd(overageUsd),
    pricing_status: !knownOps
      ? "storage_known_ops_unknown"
      : (overageUsd > 0 ? "estimated_overage" : "within_free_tier"),
  };
}

export function estimateAzureTtsMonthlyCost({ charsSynthesized = 0 } = {}) {
  const rules = PRICING_CATALOG.services.tts_azure;
  const chars = Math.max(0, Number(charsSynthesized || 0));
  const billableChars = Math.max(0, chars - rules.free_chars_month);
  const overageUsd = (billableChars / 1_000_000) * rules.standard_per_million_chars_usd;
  return {
    chars_synthesized: chars,
    free_tier_covered: billableChars === 0,
    estimated_overage_usd: roundUsd(overageUsd),
    gross_equivalent_usd: roundUsd((chars / 1_000_000) * rules.standard_per_million_chars_usd),
    pricing_status: billableChars === 0 ? "within_free_tier" : "estimated_overage",
  };
}
