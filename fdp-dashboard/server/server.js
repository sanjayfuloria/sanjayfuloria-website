// FDP Dashboard live companion: tiny zero-dependency Node server.
// nginx serves the static files in the parent folder and forwards /fdp-dashboard/api/ here.
// It can also serve the static files itself for local testing.
// Run:  PORT=8789 PRESENTER_KEY=choose-a-secret node server.js
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT || '8789', 10);
const HOST = process.env.HOST || '127.0.0.1';
const KEY = process.env.PRESENTER_KEY || 'change-me';
const DATA = process.env.DATA_FILE || path.join(process.env.STATE_DIRECTORY || __dirname, 'fdp-dashboard.json');
const PUB = path.join(__dirname, '..');

const blank = () => ({ now: '', timerEnd: 0, people: {}, polls: {}, walls: {}, quiz: {}, groups: {} });
let S = blank();
try { S = Object.assign(blank(), JSON.parse(fs.readFileSync(DATA, 'utf8'))); } catch (e) { /* fresh start */ }
let dirty = false, version = 0, cache = {};
setInterval(() => {
  if (!dirty) return;
  dirty = false;
  fs.writeFile(DATA + '.tmp', JSON.stringify(S), (err) => { if (!err) fs.rename(DATA + '.tmp', DATA, () => {}); });
}, 3000);

const ID = /^[A-Za-z0-9_-]{1,40}$/;
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const WALL_MAX = 1500;

// simple per-IP rate limit for writes
const hits = new Map();
function limited(ip) {
  const t = Date.now(), w = hits.get(ip) || [];
  const r = w.filter((x) => t - x < 10000); r.push(t); hits.set(ip, r);
  return r.length > 60; // 60 writes / 10 s per IP (many users may share a campus IP)
}
setInterval(() => hits.clear(), 60000);

function summary(full) {
  const polls = {};
  for (const [p, votes] of Object.entries(S.polls)) {
    const c = {}; let n = 0;
    for (const v of Object.values(votes)) { for (const x of [].concat(v)) c[x] = (c[x] || 0) + 1; n++; }
    polls[p] = { n, c };
  }
  const walls = {};
  for (const [w, list] of Object.entries(S.walls)) {
    const vis = full ? list : list.filter((x) => !x.hidden);
    walls[w] = { n: vis.length, items: vis.slice(full ? -300 : -40).map((x) => ({ id: x.id, name: x.name, text: x.text, ts: x.ts, hidden: !!x.hidden })) };
  }
  const q = Object.values(S.quiz);
  const quiz = {
    n: q.length,
    avg: q.length ? q.reduce((a, b) => a + b.score, 0) / q.length : 0,
    dist: [0, 1, 2, 3, 4, 5].map((k) => q.filter((x) => x.score === k).length),
    top: q.slice().sort((a, b) => b.score - a.score || a.ms - b.ms).slice(0, 10).map((x) => ({ name: x.name, score: x.score, ms: x.ms })),
  };
  const g = Object.entries(S.groups).filter(([, x]) => full || !x.hidden);
  const out = { now: S.now, timerEnd: S.timerEnd, serverTime: Date.now(), people: Object.keys(S.people).length, polls, walls, quiz, groupCount: g.length };
  if (full) {
    out.groups = g.map(([id, x]) => Object.assign({ id }, x));
    const st = {}; for (const p of Object.values(S.people)) if (p.state) st[p.state] = (st[p.state] || 0) + 1;
    out.states = st;
  }
  return out;
}

function send(res, code, obj) {
  const b = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(b);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
function serveStatic(req, res, p) {
  if (p === '/' || p === '') p = '/index.html';
  if (p === '/presenter' || p === '/presenter/') p = '/presenter.html';
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB) || f.startsWith(__dirname)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

function body(req, cb) {
  let b = '', big = false;
  req.on('data', (d) => { b += d; if (b.length > 30000) { big = true; req.destroy(); } });
  req.on('end', () => { if (big) return cb(null); try { cb(JSON.parse(b || '{}')); } catch (e) { cb(null); } });
}

function handleApi(req, res, route) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (req.method === 'GET' && route === 'state') {
    // cache the public summary briefly: hundreds of phones poll every few seconds
    if (!cache.body || Date.now() - cache.t > 1500 || (cache.v !== version && Date.now() - cache.t > 300)) cache = { body: summary(false), t: Date.now(), v: version };
    cache.body.serverTime = Date.now();
    return send(res, 200, cache.body);
  }
  if (req.method === 'GET' && route === 'groups') return send(res, 200, { groups: Object.entries(S.groups).filter(([, x]) => !x.hidden).map(([id, x]) => Object.assign({ id }, x)) });
  if (req.method === 'GET' && route === 'admin') {
    if (req.headers['x-key'] !== KEY) return send(res, 403, { error: 'bad key' });
    return send(res, 200, summary(true));
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (limited(ip)) return send(res, 429, { error: 'slow down' });
  body(req, (d) => {
    if (!d) return send(res, 400, { error: 'bad body' });
    const cid = clean(d.cid, 40);
    if (route !== 'admin' && !ID.test(cid)) return send(res, 400, { error: 'cid' });
    const name = clean(d.name, 40) || 'Participant';
    switch (route) {
      case 'join':
        S.people[cid] = { name, disc: clean(d.disc, 40), state: clean(d.state, 40), ts: Date.now() };
        break;
      case 'vote': {
        const poll = clean(d.poll, 40);
        if (!ID.test(poll)) return send(res, 400, { error: 'poll' });
        const ch = [].concat(d.choice).map((x) => clean(x, 40)).filter((x) => ID.test(x)).slice(0, 12);
        if (!ch.length) return send(res, 400, { error: 'choice' });
        (S.polls[poll] = S.polls[poll] || {})[cid] = ch.length === 1 ? ch[0] : ch;
        break;
      }
      case 'post': {
        const wall = clean(d.wall, 40), text = clean(d.text, 400);
        if (!ID.test(wall) || !text) return send(res, 400, { error: 'post' });
        const list = (S.walls[wall] = S.walls[wall] || []);
        if (list.filter((x) => x.cid === cid).length >= 10) return send(res, 429, { error: 'limit' });
        list.push({ id: crypto.randomBytes(5).toString('hex'), cid, name, text, ts: Date.now() });
        if (list.length > WALL_MAX) list.splice(0, list.length - WALL_MAX);
        break;
      }
      case 'quiz': {
        const score = Math.max(0, Math.min(5, parseInt(d.score, 10) || 0));
        if (!S.quiz[cid]) S.quiz[cid] = { name, score, ms: Math.max(0, parseInt(d.ms, 10) || 0), ts: Date.now() };
        break;
      }
      case 'group': {
        const g = d.data && typeof d.data === 'object' ? d.data : null;
        if (!g) return send(res, 400, { error: 'group' });
        const s = JSON.stringify(g);
        if (s.length > 12000) return send(res, 413, { error: 'too big' });
        S.groups[cid] = { name, data: JSON.parse(s), ts: Date.now() };
        break;
      }
      case 'admin': {
        if (req.headers['x-key'] !== KEY) return send(res, 403, { error: 'bad key' });
        if (d.action === 'now') S.now = clean(d.value, 10);
        else if (d.action === 'timer') S.timerEnd = d.minutes ? Date.now() + Math.min(60, +d.minutes) * 60000 : 0;
        else if (d.action === 'hide') { const it = (S.walls[d.wall] || []).find((x) => x.id === d.id); if (it) it.hidden = !it.hidden; }
        else if (d.action === 'hidegroup') { const it = S.groups[d.id]; if (it) it.hidden = !it.hidden; }
        else if (d.action === 'resetpoll') delete S.polls[clean(d.poll, 40)];
        else if (d.action === 'resetall' && d.confirm === 'RESET') { S = blank(); }
        else return send(res, 400, { error: 'action' });
        break;
      }
      default:
        return send(res, 404, { error: 'route' });
    }
    dirty = true; version++;
    send(res, 200, { ok: true });
  });
}

http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  // accept /fdp-dashboard/api/x, /api/x and (behind nginx, which strips the prefix) /x
  p = p.replace(/^\/fdp-dashboard(?=\/|$)/, '') || '/';
  const m = p.match(/^\/(?:api\/)?(state|groups|admin|join|vote|post|quiz|group)\/?$/);
  if (m) return handleApi(req, res, m[1]);
  serveStatic(req, res, p);
}).listen(PORT, HOST, () => console.log(`CUAP companion on http://${HOST}:${PORT}`));
