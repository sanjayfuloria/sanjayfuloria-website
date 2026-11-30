// Research Excellence Arena: live leaderboard service
// Zero dependencies. Needs Node 16 or later.
// Run:  RESET_PIN=yourpin node server.js
// Nginx proxies https://www.sanjayfuloria.tech/research-excellence/api/  ->  http://127.0.0.1:8787/
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '127.0.0.1';
const PIN = process.env.RESET_PIN || 'cuap2026';
const DATA = process.env.DATA_FILE ||
  path.join(process.env.STATE_DIRECTORY || os.tmpdir(), 'research-arena.json');

// Highest points each activity can award. The server caps every submission.
const MAX = {
  quiz: 975, numbers: 990, match: 980, sequence: 960, sort: 960,
  poll_barrier: 100, poll_maturity: 100, poll_5p: 100, sprint: 400
};
const BARRIERS = ['time', 'skills', 'funding', 'isolation', 'incentives', 'rejection'];
const SPRINT_KEYS = ['course', 'objective', 'doing', 'data', 'question', 'level'];

let db = { players: {}, polls: { barrier: {}, maturity: {}, fivep: {} }, sprints: {} };
try {
  const raw = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  if (raw && raw.players) db = Object.assign(db, raw);
} catch (e) { /* first run */ }

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DATA + '.tmp';
    fs.writeFile(tmp, JSON.stringify(db), err => {
      if (err) return console.error('save failed', err.message);
      fs.rename(tmp, DATA, e => e && console.error('rename failed', e.message));
    });
  }, 400);
}

const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const validId = id => typeof id === 'string' && /^[a-z0-9]{12,40}$/i.test(id);
const tag = id => crypto.createHash('sha256').update(id).digest('hex').slice(0, 10);
const total = p => Object.values(p.scores || {}).reduce((a, b) => a + b, 0);

function publicState() {
  const players = Object.entries(db.players).map(([id, p]) => ({
    k: tag(id), name: p.name, school: p.school, total: total(p), done: Object.keys(p.scores || {})
  })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const barrier = Object.fromEntries(BARRIERS.map(b => [b, 0]));
  Object.values(db.polls.barrier).forEach(v => { if (v in barrier) barrier[v]++; });
  const maturity = [0, 0, 0, 0, 0];
  Object.values(db.polls.maturity).forEach(v => { if (v >= 1 && v <= 5) maturity[v - 1]++; });
  const fp = Object.values(db.polls.fivep);
  const fivep = [0, 1, 2, 3, 4].map(i => fp.length ? +(fp.reduce((a, r) => a + r[i], 0) / fp.length).toFixed(2) : 0);

  const sprints = Object.entries(db.sprints)
    .map(([id, s]) => ({ name: (db.players[id] || {}).name || 'Someone', school: (db.players[id] || {}).school || '', fields: s.fields, t: s.t }))
    .sort((a, b) => b.t - a.t).slice(0, 60);

  return { players, polls: { barrier, maturity, fivep, fivepN: fp.length }, sprints, now: Date.now() };
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 20000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

function player(b) {
  if (!validId(b.id)) return null;
  let p = db.players[b.id];
  const name = str(b.name, 40), school = str(b.school, 30);
  if (!p) {
    if (!name) return null;
    p = db.players[b.id] = { name, school, scores: {}, t: Date.now() };
  } else {
    if (name) p.name = name;
    if (school) p.school = school;
  }
  return p;
}

const server = http.createServer(async (req, res) => {
  let url = (req.url || '/').split('?')[0];
  url = url.replace(/^\/research-excellence/, '').replace(/^\/api/, '') || '/';
  try {
    if (req.method === 'GET' && (url === '/' || url === '/state')) return send(res, 200, publicState());
    if (req.method !== 'POST') return send(res, 404, { error: 'not found' });
    const b = await readBody(req);

    if (url === '/join') {
      const p = player(b); if (!p) return send(res, 400, { error: 'bad player' });
      save(); return send(res, 200, { ok: true, k: tag(b.id) });
    }
    if (url === '/score') {
      const p = player(b); const act = String(b.activity || '');
      if (!p || !(act in MAX)) return send(res, 400, { error: 'bad score' });
      const pts = Math.max(0, Math.min(MAX[act], Math.round(Number(b.points) || 0)));
      if (!(act in p.scores)) { p.scores[act] = pts; save(); } // first attempt counts
      return send(res, 200, { ok: true, points: p.scores[act], total: total(p) });
    }
    if (url === '/poll') {
      const p = player(b); if (!p) return send(res, 400, { error: 'bad player' });
      const poll = String(b.poll || ''); const v = b.value;
      if (poll === 'barrier' && BARRIERS.includes(v)) db.polls.barrier[b.id] = v;
      else if (poll === 'maturity' && [1, 2, 3, 4, 5].includes(v)) db.polls.maturity[b.id] = v;
      else if (poll === 'fivep' && Array.isArray(v) && v.length === 5 && v.every(x => [1, 2, 3, 4, 5].includes(x))) db.polls.fivep[b.id] = v;
      else return send(res, 400, { error: 'bad poll' });
      save(); return send(res, 200, { ok: true });
    }
    if (url === '/sprint') {
      const p = player(b); if (!p || !b.fields) return send(res, 400, { error: 'bad sprint' });
      const fields = Object.fromEntries(SPRINT_KEYS.map(k => [k, str(b.fields[k], 400)]));
      db.sprints[b.id] = { fields, t: Date.now() };
      save(); return send(res, 200, { ok: true });
    }
    if (url === '/export') {
      if (String(b.pin || '') !== PIN) return send(res, 403, { error: 'wrong pin' });
      const rows = Object.entries(db.players).map(([id, p]) => ({
        k: tag(id), name: p.name, school: p.school, joined: p.t, scores: p.scores, total: total(p),
        barrier: db.polls.barrier[id] || '', maturity: db.polls.maturity[id] || '',
        fivep: db.polls.fivep[id] || [], sprint: (db.sprints[id] || {}).fields || null
      }));
      return send(res, 200, { rows });
    }
    if (url === '/reset') {
      if (String(b.pin || '') !== PIN) return send(res, 403, { error: 'wrong pin' });
      db = { players: {}, polls: { barrier: {}, maturity: {}, fivep: {} }, sprints: {} };
      save(); return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 400, { error: 'bad request' });
  }
});

server.listen(PORT, HOST, () => console.log(`Research Excellence Arena API on http://${HOST}:${PORT}  data: ${DATA}`));
