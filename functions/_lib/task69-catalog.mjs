import { PRICING_CATALOG, WORKERS_AI_MODEL_RATES } from './task32-model.mjs';

// Reviewed subset of Task32. Pin both document and observed decimal: a later
// change to an analytics estimate must never silently reprice a customer.
const documents = {
  workers_ai: ['workers-ai/platform', 1797682005798, 'ce2c930f38f89066e64b258fa14d2d67eb4ed1590a68c930ea0a4839f720f57f'],
  r2: ['r2', 1797682006215, 'd952260f572b04ff95bff42df1162d50c6c28c06b5d9b50b72bece3adc74a2e4'],
  d1: ['d1/platform', 1797682006616, '8720618399d342d4393fa2bdfc13ba17f2f177db415ebf26ba82d325ff950627'],
};
const verifiedAt = Date.parse('2026-12-19T12:08:00Z');
const validUntil = Date.parse('2027-01-01T00:00:00Z');
// Same three source digests, independently fetched and reviewed again. The
// existing pinned R2 subscription predates 2027-01-01 (transition 2027-03-15).
const recheckedAt = Date.parse('2026-12-20T19:47:00Z');
const nextReview = Date.parse('2027-02-01T00:00:00Z');
const retrieved = { workers_ai: 1797795870291, r2: 1797795870726, d1: 1797795871150 };
const reviewed = new Map();
function register(service, model, meter, unit, field, decimal, per) {
  const record = model ? WORKERS_AI_MODEL_RATES[model] : PRICING_CATALOG.services[service];
  const [path, retrievedAt, snapshotSha256] = documents[service];
  const [whole, fraction = ''] = decimal.split('.');
  const key = JSON.stringify([service, model, meter, unit]);
  reviewed.set(key, { record, field, decimal, price: {
    policy: 'aeris-cost.v1', provider: 'cloudflare', service, model, meter, unit, currency: 'USD',
    version: PRICING_CATALOG.version + '/review-20261219', rateId: service + '/' + field,
    sourceUrl: 'https://developers.cloudflare.com/' + path + '/pricing/index.md',
    retrievedAt, snapshotSha256, verifiedAt, effectiveFrom: verifiedAt, validUntil,
    microsPerUnit: { numerator: String(BigInt(whole + fraction) * 1000000n),
      denominator: String(10n ** BigInt(fraction.length) * BigInt(per)) },
  } });
}

register('workers_ai', null, 'neuron', 'neuron', 'overage_per_1k_neurons_usd', '0.011', 1000);
for (const [model, input, output] of [
  ['@cf/baai/bge-m3', '0.012'],
  ['@cf/ibm-granite/granite-4.0-h-micro', '0.017', '0.112'],
  ['@cf/zai-org/glm-4.7-flash', '0.06', '0.4'],
  ['@cf/mistralai/mistral-small-3.1-24b-instruct', '0.351', '0.555'],
  ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '0.293', '2.253'],
  ['@cf/qwen/qwen3-30b-a3b-fp8', '0.051', '0.335'],
]) {
  register('workers_ai', model, 'uncached_input', 'token', 'input_per_million_usd', input, 1000000);
  if (output) register('workers_ai', model, 'output', 'token', 'output_per_million_usd', output, 1000000);
}
register('r2', null, 'standard_storage', 'GB-month', 'storage_per_gb_month_usd', '0.015', 1);
register('r2', null, 'class_a', 'request', 'class_a_per_million_usd', '4.5', 1000000);
register('r2', null, 'class_b', 'request', 'class_b_per_million_usd', '0.36', 1000000);
register('d1', null, 'storage', 'GB-month', 'storage_per_gb_month_usd', '0.75', 1);
register('d1', null, 'read', 'row', 'rows_read_per_million_usd', '0.001', 1000000);
register('d1', null, 'write', 'row', 'rows_written_per_million_usd', '1', 1000000);

export function task32ResourceCatalog(product, scopes, at) {
  return scopes.map(({ provider, service, model, meter, unit }) => {
    const row = reviewed.get(JSON.stringify([service, model, meter, unit]));
    if (product !== 'aeris' || provider !== 'cloudflare' || !row || !(verifiedAt <= at && at < nextReview)
      || String(row.record[row.field]) !== row.decimal) throw new Error('PRICE_UNVERIFIED');
    const price=structuredClone(row.price);
    if (at >= recheckedAt) {
      price.version=PRICING_CATALOG.version + '/review-20261220';
      price.retrievedAt=retrieved[service];
      price.verifiedAt=price.effectiveFrom=recheckedAt;
      price.validUntil=nextReview;
    }
    return price;
  });
}
