// Per-day request counter, so the app can degrade before Google 429s us.
const fs = require('fs');
const path = require('path');
const cfg = require('../config.json');

const DIR = path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'quota.json');

function pacificDay() {
  // RPD resets at midnight Pacific, not local.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
}

function read() {
  try {
    const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (d.day === pacificDay()) return d;
  } catch {}
  return { day: pacificDay(), primary: 0, escalate: 0 };
}

function write(d) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(d));
}

function status() {
  const d = read();
  return {
    day: d.day,
    primary: { used: d.primary, limit: cfg.ai.freeTier.primaryRequestsPerDay },
    escalate: { used: d.escalate, limit: cfg.ai.freeTier.escalateRequestsPerDay },
    exhausted: d.primary >= cfg.ai.freeTier.primaryRequestsPerDay
  };
}

function bump(kind) {
  const d = read();
  d[kind] = (d[kind] || 0) + 1;
  write(d);
  return d;
}

module.exports = { status, bump, pacificDay };
