// Local Arabic food list (data lives in public/foods.json so the static app and the server share it).
const FOODS = require('../public/foods.json');


function normalize(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim();
}

function search(q, limit = 12) {
  const n = normalize(q);
  if (!n) return [];
  const scored = [];
  for (const f of FOODS) {
    const names = [f.ar, f.en, ...(f.aliases || [])].map(normalize);
    let best = 0;
    for (const name of names) {
      if (name === n) best = Math.max(best, 1000);
      else if (name.startsWith(n)) best = Math.max(best, 700);
      else if (name.split(' ').some(w => w.startsWith(n))) best = Math.max(best, 600);
      else if (name.includes(n)) best = Math.max(best, 320);
      else if (n.length > 3 && n.includes(name)) best = Math.max(best, 180);
    }
    if (best) scored.push({ f, best: best + (f.pop || 0) * 12 });
  }
  scored.sort((a, b) => b.best - a.best || a.f.ar.length - b.f.ar.length);
  return scored.slice(0, limit).map(s => s.f);
}

function byId(id) { return FOODS.find(f => f.id === id) || null; }

module.exports = { FOODS, search, byId, normalize };
