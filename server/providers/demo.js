// Demo provider: answers only for the bundled test photos, from
// server/demo-analyses.json. Never invents an analysis for a real user photo.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'demo-analyses.json');

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; }
}

async function analyze({ sampleId }) {
  if (!sampleId) throw Object.assign(new Error('no sample'), { code: 'no_key' });
  const all = load();
  const hit = all[sampleId];
  if (!hit) throw Object.assign(new Error('unknown sample'), { code: 'no_key' });
  return Object.assign({ ok: true, source: 'demo', demo: true }, hit);
}

module.exports = { analyze, name: 'demo' };
