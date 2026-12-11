// Gemini provider. The only file that knows about Google.
const cfg = require('../../config.json');
const { SYSTEM, buildUserPrompt } = require('../prompt');

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

function key() { return process.env.GEMINI_API_KEY || ''; }

function parseJson(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
}

async function call(model, imageBase64, mimeType, hint) {
  const body = {
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{
      role: 'user',
      parts: [
        { text: buildUserPrompt(hint) },
        { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } }
      ]
    }],
    generationConfig: {
      temperature: 0.15,
      maxOutputTokens: 700,
      responseMimeType: 'application/json'
    }
  };

  const res = await fetch(`${ENDPOINT}/${model}:generateContent?key=${encodeURIComponent(key())}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });

  const raw = await res.text();
  if (res.status === 429) {
    const err = new Error('quota');
    err.code = 'quota';
    err.model = model;
    throw err;
  }
  if (res.status === 401 || res.status === 403) {
    const err = new Error('auth');
    err.code = 'auth';
    err.detail = raw.slice(0, 300);
    throw err;
  }
  if (!res.ok) {
    const err = new Error('upstream');
    err.code = 'upstream';
    err.status = res.status;
    err.detail = raw.slice(0, 300);
    throw err;
  }

  let data;
  try { data = JSON.parse(raw); } catch { throw Object.assign(new Error('bad json'), { code: 'upstream' }); }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map(p => p.text || '').join('');
  const parsed = parseJson(text);
  if (!parsed) throw Object.assign(new Error('no parse'), { code: 'unparsed', raw: text.slice(0, 300) });
  return { parsed, model, usage: data?.usageMetadata || null };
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
    nutrition: {
      kcal: num(p.kcal),
      protein: num(p.protein),
      carbs: num(p.carbs),
      fat: num(p.fat)
    },
    items: Array.isArray(p.items) ? p.items.slice(0, 8).map(i => ({
      name: String(i.name || '').trim(),
      grams: num(i.grams),
      kcal: num(i.kcal)
    })) : [],
    note: String(p.note || '').trim()
  };
}

// Primary model, escalate once if the answer is unsure.
async function analyze({ imageBase64, mimeType, hint }) {
  if (!key()) throw Object.assign(new Error('no key'), { code: 'no_key' });

  const primary = cfg.ai.primary;
  const escalate = cfg.ai.escalate;
  const threshold = cfg.ai.escalateBelowConfidence;

  const first = await call(primary, imageBase64, mimeType, hint);
  const result = normalize(first.parsed, first.model);
  result.usage = first.usage;

  if (result.dish.confidence < threshold) {
    try {
      const second = await call(escalate, imageBase64, mimeType, hint);
      const better = normalize(second.parsed, second.model);
      better.usage = second.usage;
      better.escalatedFrom = primary;
      if (better.dish.confidence > result.dish.confidence) return better;
    } catch (e) {
      // escalation is best-effort: quota or errors fall back to the first answer
      result.escalationError = e.code || 'error';
    }
  }
  return result;
}

module.exports = { analyze, name: 'gemini' };
