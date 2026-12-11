// Luqma server: static app + three JSON endpoints. No dependencies.
const http = require('http');
const fs = require('fs');
const path = require('path');
// minimal .env loader (no dependencies)
(function () {
  try {
    const f = path.join(__dirname, '..', '.env');
    fs.readFileSync(f, 'utf8').split('\n').forEach(line => {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
    });
  } catch {}
})();

const cfg = require('../config.json');
const foods = require('./foods');
const quota = require('./quota');
const providers = require('./providers');

const PORT = process.env.PORT || 4173;
const PUBLIC = path.join(__dirname, '..', 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json'
};

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(body);
}

function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('too large'), { code: 'too_large' })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sampleList() {
  const dir = path.join(PUBLIC, 'test');
  try {
    return fs.readdirSync(dir).filter(f => /\.(jpe?g|png)$/i.test(f)).map(f => ({
      id: path.parse(f).name,
      url: `/test/${encodeURIComponent(f)}`
    }));
  } catch { return []; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;

  try {
    if (p === '/api/config') {
      return json(res, 200, {
        app: cfg.app, trial: cfg.trial, plans: cfg.plans, defaultPlan: cfg.defaultPlan,
        ai: { maxImageEdge: cfg.ai.maxImageEdge, freeTier: cfg.ai.freeTier }
      });
    }

    if (p === '/api/health') {
      return json(res, 200, {
        key: Boolean(process.env.GEMINI_API_KEY),
        provider: providers.current().name,
        models: { primary: cfg.ai.primary, escalate: cfg.ai.escalate },
        quota: quota.status()
      });
    }

    if (p === '/api/samples') return json(res, 200, { samples: sampleList() });

    if (p === '/api/food') {
      const q = url.searchParams.get('q') || '';
      return json(res, 200, { query: q, results: foods.search(q) });
    }

    if (p === '/api/analyze' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const provider = providers.current();

      if (!body.sampleId) {
        const st = quota.status();
        if (st.exhausted) {
          return json(res, 200, { ok: false, degraded: true, reason: 'quota', quota: st });
        }
      }

      const started = Date.now();
      const result = await provider.analyze({
        imageBase64: body.image,
        mimeType: body.mimeType,
        hint: body.hint,
        sampleId: body.sampleId
      });
      result.ms = Date.now() - started;
      result.quota = quota.status();
      if (!result.demo) quota.bump('primary');
      return json(res, 200, result);
    }

    // static
    let file = p === '/' ? '/index.html' : p;
    file = path.normalize(file).replace(/^(\.\.[/\\])+/, '');
    const full = path.join(PUBLIC, file);
    if (!full.startsWith(PUBLIC)) return json(res, 403, { error: 'forbidden' });
    fs.readFile(full, (err, data) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, {
        'content-type': MIME[ext] || 'application/octet-stream',
        'cache-control': ext === '.woff2' ? 'public, max-age=31536000' : 'no-cache'
      });
      res.end(data);
    });
  } catch (e) {
    const code = e.code === 'too_large' ? 413 : 200;
    if (e.code === 'no_key') {
      return json(res, 200, { ok: false, degraded: true, reason: 'no_key' });
    }
    if (e.code === 'quota') {
      return json(res, 200, { ok: false, degraded: true, reason: 'quota', quota: quota.status() });
    }
    if (e.code === 'auth') {
      return json(res, 200, { ok: false, degraded: true, reason: 'auth', detail: e.detail });
    }
    json(res, code, { ok: false, error: e.code || 'error', detail: String(e.message || e) });
  }
});

server.listen(PORT, () => {
  console.log(`luqma on http://127.0.0.1:${PORT}  provider=${providers.current().name}  key=${Boolean(process.env.GEMINI_API_KEY)}`);
});
