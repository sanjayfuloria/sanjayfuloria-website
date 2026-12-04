// Engage Lab: live room service for "Virtual Classrooms and Collaboration Tools"
// Zero dependencies. Needs Node 16 or later.
// Run:  RESET_PIN=yourpin node server.js
// Nginx proxies https://www.sanjayfuloria.tech/virtual-classrooms/api/  ->  http://127.0.0.1:8788/
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8788;
const HOST = process.env.HOST || '127.0.0.1';
const PIN = process.env.RESET_PIN || 'mmttc2026';
const DATA = process.env.DATA_FILE ||
  path.join(process.env.STATE_DIRECTORY || os.tmpdir(), 'engage-lab.json');

// Highest points each activity can award. The server caps every submission.
const MAX = {
  waterfall: 100, quiz: 780, icap: 720, lens: 540, match: 720, choices: 600, rescue: 700, plan: 600,
  poll_challenge: 100, poll_platform: 100, poll_conf: 100
};
const CHALLENGES = ['cameras', 'silence', 'network', 'integrity', 'overload', 'understanding'];
const PLATFORMS = ['zoom', 'meet', 'teams', 'webex', 'other'];
const BLOCKS = ['lecture', 'video', 'poll', 'waterfall', 'breakout', 'report', 'quiz', 'tps', 'annotate', 'exit', 'doc', 'qa'];

const fresh = () => ({ players: {}, words: {}, polls: { challenge: {}, platform: {}, conf: {} }, plans: {} });
let db = fresh();
try {
  const raw = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  if (raw && raw.players) db = Object.assign(fresh(), raw);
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

  // word wall: normalised counts
  const wm = {};
  Object.values(db.words).forEach(w => {
    const k = w.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, '').replace(/\s+/g, ' ').trim();
    if (!k) return;
    (wm[k] = wm[k] || { w, n: 0 }).n++;
  });
  const words = Object.values(wm).sort((a, b) => b.n - a.n).slice(0, 60);

  const challenge = Object.fromEntries(CHALLENGES.map(c => [c, 0]));
  Object.values(db.polls.challenge).forEach(v => { if (v in challenge) challenge[v]++; });
  const platform = Object.fromEntries(PLATFORMS.map(c => [c, 0]));
  Object.values(db.polls.platform).forEach(v => { if (v in platform) platform[v]++; });
  const cf = Object.values(db.polls.conf);
  const avg = i => cf.length ? +(cf.reduce((a, r) => a + r[i], 0) / cf.length).toFixed(2) : 0;
  const conf = { before: avg(0), after: avg(1), n: cf.length };

  const plans = Object.entries(db.plans)
    .map(([id, s]) => ({ name: (db.players[id] || {}).name || 'Someone', school: (db.players[id] || {}).school || '', title: s.title, blocks: s.blocks, t: s.t }))
    .sort((a, b) => b.t - a.t).slice(0, 40);

  return { players, words, polls: { challenge, platform, conf }, plans, now: Date.now() };
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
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
  const name = str(b.name, 40), school = str(b.school, 60);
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
  url = url.replace(/^\/virtual-classrooms/, '').replace(/^\/api/, '') || '/';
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
    if (url === '/word') {
      const p = player(b); const w = str(b.word, 40);
      if (!p || !w) return send(res, 400, { error: 'bad word' });
      db.words[b.id] = w; save(); return send(res, 200, { ok: true });
    }
    if (url === '/poll') {
      const p = player(b); if (!p) return send(res, 400, { error: 'bad player' });
      const poll = String(b.poll || ''); const v = b.value;
      if (poll === 'challenge' && CHALLENGES.includes(v)) db.polls.challenge[b.id] = v;
      else if (poll === 'platform' && PLATFORMS.includes(v)) db.polls.platform[b.id] = v;
      else if (poll === 'conf' && Array.isArray(v) && v.length === 2 && v.every(x => [1, 2, 3, 4, 5].includes(x))) db.polls.conf[b.id] = v;
      else return send(res, 400, { error: 'bad poll' });
      save(); return send(res, 200, { ok: true });
    }
    if (url === '/plan') {
      const p = player(b);
      if (!p || !Array.isArray(b.blocks) || b.blocks.length > 20 || !b.blocks.every(x => BLOCKS.includes(x))) return send(res, 400, { error: 'bad plan' });
      db.plans[b.id] = { title: str(b.title, 80), blocks: b.blocks, t: Date.now() };
      save(); return send(res, 200, { ok: true });
    }
    if (url === '/export') {
      if (String(b.pin || '') !== PIN) return send(res, 403, { error: 'wrong pin' });
      const rows = Object.entries(db.players).map(([id, p]) => ({
        k: tag(id), name: p.name, school: p.school, joined: p.t, scores: p.scores, total: total(p),
        word: db.words[id] || '', challenge: db.polls.challenge[id] || '', platform: db.polls.platform[id] || '',
        conf: db.polls.conf[id] || [], plan: db.plans[id] || null
      }));
      return send(res, 200, { rows });
    }
    if (url === '/reset') {
      if (String(b.pin || '') !== PIN) return send(res, 403, { error: 'wrong pin' });
      db = fresh(); save(); return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 400, { error: 'bad request' });
  }
});

server.listen(PORT, HOST, () => console.log(`Engage Lab API on http://${HOST}:${PORT}  data: ${DATA}`));
