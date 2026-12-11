// OpenRouter provider. OpenAI-compatible chat/completions with an image.
// Model ids come from config.json so switching is a one-line change.
const cfg = require('../../config.json');
const { SYSTEM, buildUserPrompt } = require('../prompt');

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

function key() { return process.env.OPENROUTER_API_KEY || ''; }

function parseJson(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim();
  const a = cleaned.indexOf('{'), b = cleaned.lastIndexOf('}');
  if (a === -1 || b === -1) return null;
  try { return JSON.parse(cleaned.slice(a, b + 1)); } catch { return null; }
}

async function call(model, imageBase64, mimeType, hint) {
  const body = {
    model,
    temperature: 0.15,
    max_tokens: 700,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: [
          { type: 'text', text: buildUserPrompt(hint) },
          { type: 'image_url', image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` } }
        ]
      }
    ]
  };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${key()}`,
      'HTTP-Referer': 'https://luqma.app',
      'X-Title': 'Luqma'
    },
    body: JSON.stringify(body)
  });

  const raw = await res.text();
  if (res.status === 429) throw Object.assign(new Error('quota'), { code: 'quota', model });
  if (res.status === 401 || res.status === 403) throw Object.assign(new Error('auth'), { code: 'auth', detail: raw.slice(0, 300) });
  if (!res.ok) throw Object.assign(new Error('upstream'), { code: 'upstream', status: res.status, detail: raw.slice(0, 300) });

  let data;
  try { data = JSON.parse(raw); } catch { throw Object.assign(new Error('bad json'), { code: 'upstream' }); }
  const text = data?.choices?.[0]?.message?.content;
  const parsed = parseJson(typeof text === 'string' ? text : JSON.stringify(text));
  if (!parsed) throw Object.assign(new Error('no parse'), { code: 'unparsed', raw: String(text).slice(0, 300) });
  return { parsed, model: data?.model || model, usage: data?.usage || null };
}

function normalize(p, model) {
  const num = v => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);
  return {
    ok: true,
    source: model,
    dish: {
      name: String(p.name || '').trim() || 'طبق',
      nameEn: String(p.name_en || '').trim(),
      portion: String(p.portion || 'طبق').trim(),
      grams: num(p.grams),
      confidence: Math.max(0, Math.min(1, Number(p.confidence) || 0))
    },
    nutrition: { kcal: num(p.kcal), protein: num(p.protein), carbs: num(p.carbs), fat: num(p.fat) },
    items: Array.isArray(p.items) ? p.items.slice(0, 8).map(i => ({
      name: String(i.name || '').trim(), grams: num(i.grams), kcal: num(i.kcal)
    })) : [],
    note: String(p.note || '').trim()
  };
}

async function analyze({ imageBase64, mimeType, hint }) {
  if (!key()) throw Object.assign(new Error('no key'), { code: 'no_key' });
  const primary = cfg.ai.openrouter?.primary || 'qwen/qwen2.5-vl-72b-instruct:free';
  const escalate = cfg.ai.openrouter?.escalate;
  const threshold = cfg.ai.escalateBelowConfidence;

  const first = await call(primary, imageBase64, mimeType, hint);
  const result = normalize(first.parsed, first.model);
  result.usage = first.usage;

  if (escalate && result.dish.confidence < threshold) {
    try {
      const second = await call(escalate, imageBase64, mimeType, hint);
      const better = normalize(second.parsed, second.model);
      better.usage = second.usage;
      if (better.dish.confidence > result.dish.confidence) return better;
    } catch (e) { result.escalationError = e.code || 'error'; }
  }
  return result;
}

module.exports = { analyze, name: 'openrouter' };
