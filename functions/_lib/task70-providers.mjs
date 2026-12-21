import { noFollow } from './no-follow.mjs';
import { aiV1 } from './task68-wallet.mjs';
import { check, natural } from './task69-pricing.mjs';
import { task32ResourceCatalog } from './task69-catalog.mjs';

export const receiptVision = '@cf/meta/llama-3.2-11b-vision-instruct';
export const basic = '@cf/ibm-granite/granite-4.0-h-micro';
export const embedding = '@cf/baai/bge-m3';
export const speech = 'azure/speech-neural';
export const gpt = 'gpt-5.4-mini';
const gptErrors = new Set(['gpt_pending','gpt_exhausted','gpt_closing','gpt_period_limit','gpt_daily',
  'gpt_request','gpt_concurrent','gpt_held','gpt_changed','gpt_price','gpt_access','gpt_config','gpt_context',
  'gpt_failed','GPT_BUDGET_UNAVAILABLE']);

export function gptError(error) {
  if (gptErrors.has(error?.message)) return error.message;
  return error?.gptFailure ? 'gpt_failed' : null;
}
const gemini = 'gemini-3.1-flash-lite';
const flash = 'deepseek-flash';
const models = new Map([
  [basic, ['cloudflare','workers_ai','Granite 4.0 H Micro']],
  ['@cf/zai-org/glm-4.7-flash', ['cloudflare','workers_ai','GLM 4.7 Flash']],
  ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', ['cloudflare','workers_ai','Llama 3.3 70B']],
  [flash, ['deepseek','chat_completions','DeepSeek Flash','TASK70_DEEPSEEK_KEY']],
  [gemini, ['google','generate_content','Gemini 3.1 Flash Lite','TASK70_GEMINI_KEY']],
  [gpt, ['openai','responses','GPT-5.4 mini','TASK70_OPENAI_KEY']],
  [embedding, ['cloudflare','workers_ai','BGE-M3']],
  [speech, ['azure','speech','Azure Neural']],
]);

export function selectable(env, member) {
  return [...models].filter(([id]) => id !== embedding && id !== speech).map(([id,[provider,,name,key]]) => ({
    id, name, provider, basic: id === basic,
    reason: id === gpt && !member.paidMember ? 'membership' :
      key && (env.DS_SHARED_WALLET_ENABLED !== 'true' || (id !== gpt && !env[key])) ? 'unavailable' : null,
  }));
}

export async function selectedModel(context, account, fallback, business) {
  if (context.env.TASK70_AI_ENABLED !== 'true') return fallback;
  const db = context.env.WYJ_DB;
  const pref = await db.prepare('SELECT model FROM task70_preferences WHERE subject=?').bind(account.id).first();
  // Financial evidence is consented for Workers AI only.
  if (business === 'finance' && !pref?.model.startsWith('@cf/')) return basic;
  return pref?.model || basic;
}

export function meters(model, input, cached) {
  const [provider, service] = model===receiptVision ? ['cloudflare','workers_ai'] : models.get(model) || [];
  check(provider, 'MODEL_UNAVAILABLE');
  const line = (meter, maxUnits, unit = 'token') => ({ model, provider, service, meter, maxUnits, unit });
  if (model === speech) return [line('characters',input.characters,'character')];
  const bound = cached ? cached.input : new TextEncoder().encode(JSON.stringify(input)).length
    + (model === embedding ? 16 * input.text.length : 1024);
  const lines = [line('uncached_input',Math.max(1,bound))];
  if (model !== embedding) lines.push(line('output',Math.max(1,cached ? cached.output : input.max_tokens)));
  return lines;
}

export async function pricesFor(env, member, lines, at) {
  const { model, provider } = lines[0];
  if (provider === 'cloudflare') return task32ResourceCatalog('aeris',lines,at);
  if (model === speech) {
    const rate = JSON.parse(env.TASK70_AZURE_REVIEW || 'null');
    check(rate?.model === speech && rate.currency === 'USD', 'PRICE_UNVERIFIED');
    return [rate];
  }
  check(!selectable(env,member).find(m => m.id === model)?.reason,'MODEL_UNAVAILABLE');
  const result = await aiV1(env,{ action:'catalog',subject:member.userId,paidMember:member.paidMember,model });
  if (model === gpt) {
    check(result.ok,result.error === 'UNAVAILABLE' ? 'GPT_BUDGET_UNAVAILABLE' : result.error);
    check(Array.isArray(result.prices) && result.prices.length === lines.length,'gpt_price');
    check(env.TASK70_OPENAI_KEY,'gpt_config');
  } else check(result.ok && result.prices?.length === lines.length,'PRICE_UNVERIFIED');
  // Reviewed supplier list rates only. Aeris locks its own finance FX and multiplier.
  return result.prices.map(price => ({ ...price, policy:'aeris-cost.v1' }));
}

async function post(url, headers, body) {
  const response = await fetch(url, { method:'POST', redirect:noFollow, cache:'no-store',
    headers:{ 'Content-Type':'application/json', ...headers }, body:JSON.stringify(body), signal:AbortSignal.timeout(30000) });
  check(response.ok && !response.redirected,'SUPPLIER_UNKNOWN');
  return response.json();
}

export function normalizeCloudflareOutput(result) {
  // Workers AI also returns OpenAI-compatible chat completions for Granite and GLM.
  if (result?.object !== 'chat.completion' && result?.choices === undefined) return result;
  const choice = result.choices?.[0];
  const message = choice?.message;
  check(choice?.finish_reason === 'stop' && message?.role === 'assistant' && !message.refusal &&
    typeof message.content === 'string' && message.content.trim(), 'INVALID_OUTPUT');
  return { response:message.content, usage:result.usage };
}

export async function invoke(env, member, id, lines, input, beforeSend) {
  const { model, provider } = lines[0];
  if (provider === 'cloudflare') {
    await beforeSend();
    const result = await env.AI.run(model,model === '@cf/zai-org/glm-4.7-flash' ? { ...input,chat_template_kwargs:{enable_thinking:false} } : input);
    return normalizeCloudflareOutput(result);
  }
  const secret = env[models.get(model)[3]];
  const intent = { id, model, subject:member.userId, paidMember:member.paidMember };
  const messages = [...input.messages, { role:'user',content:'Return only JSON matching this schema: ' +
    JSON.stringify(model === gpt && !input.response_format ? {type:'object'} : input.response_format.json_schema) }];
  if (model === gpt) {
    check(member.paidMember,'gpt_access');
    check(secret,'gpt_config');
    const body = { model, store:false, input:messages, reasoning:{effort:'none'}, max_output_tokens:input.max_tokens,
      text:{format:{type:'json_object'}}, service_tier:'default' };
    const hold = await aiV1(env,{ ...intent, action:'dispatch',input:lines[0].maxUnits,output:lines[1].maxUnits });
    check(hold.ok,hold.error === 'UNAVAILABLE' ? 'GPT_BUDGET_UNAVAILABLE' : hold.error);
    check(/^org[-_][A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(hold.organizationId)
      && /^proj_[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(hold.projectId),'gpt_config');
    await beforeSend();
    try {
      const r = await post('https://api.openai.com/v1/responses',{ Authorization:'Bearer '+secret,
        'OpenAI-Organization':hold.organizationId,'OpenAI-Project':hold.projectId },body);
      check(r.service_tier === 'default' && [gpt,'gpt-5.4-mini-2026-03-17'].includes(r.model),'SUPPLIER_UNKNOWN');
      const u = r.usage;
      const receipt = await aiV1(env,{ ...intent, action:'finish',input:u.input_tokens,cached:u.input_tokens_details.cached_tokens,
        output:u.output_tokens,reasoning:u.output_tokens_details.reasoning_tokens ?? 0,upstream:r.id });
      check(receipt.ok && natural(receipt.usdMicros),'SUPPLIER_UNKNOWN');
      return { response:r.output.flatMap(x => x.content || []).find(x => x.type === 'output_text')?.text,
        usage:{ prompt_tokens:u.input_tokens, completion_tokens:u.output_tokens }, supplierUsdMicros:receipt.usdMicros };
    } catch {
      // Keep the reconciliation marker even when the UI reports a failed generation.
      throw Object.assign(new Error('SUPPLIER_UNKNOWN'), { gptFailure:true });
    }
  }
  await beforeSend();
  if (model === gemini) {
    const r = await post('https://generativelanguage.googleapis.com/v1beta/models/'+gemini+':generateContent',
      { 'x-goog-api-key':secret },{ contents:[{ role:'user', parts:[{ text:JSON.stringify(messages) }] }],
        generationConfig:{ responseMimeType:'application/json',maxOutputTokens:input.max_tokens,temperature:input.temperature } });
    const u = r.usageMetadata;
    return { response:r.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join(''),
      usage:{prompt_tokens:u.promptTokenCount,completion_tokens:u.candidatesTokenCount+(u.thoughtsTokenCount || 0)} };
  }
  check(model === flash,'MODEL_UNAVAILABLE');
  const r = await post('https://api.deepseek.com/chat/completions',{ Authorization:'Bearer '+secret },
    { model, messages, max_tokens:input.max_tokens,temperature:input.temperature,thinking:{type:'disabled'},response_format:{type:'json_object'} });
  return { response:r.choices?.[0]?.message?.content,usage:r.usage };
}
