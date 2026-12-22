// Live 3D class: a small Node server with no dependencies. Everything is held in memory and nothing is saved.
// nginx serves the static files and forwards /immersive-class-demo/api/ here.
// Local test:  PRESENTER_KEY=test SERVE=1 node server/server.js   then open http://localhost:8790/class.html
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8790, HOST = process.env.HOST || '127.0.0.1';
const KEY = process.env.PRESENTER_KEY || '';
const MAX_PEOPLE = 80, ROOT = path.join(__dirname, '..');
const EMPTY_AFTER = Number(process.env.EMPTY_AFTER_MS) || 10 * 60 * 1000, LOST_AFTER = Number(process.env.LOST_AFTER_MS) || 15000;

let room = null; // {code, people: Map(token -> person), picks, board, poll, slide, mark, gone}
let nextId = 1;
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n);
const num = (v, a, b) => { const n = Number(v); return Number.isFinite(n) ? +Math.min(b, Math.max(a, n)).toFixed(2) : 0; };
const sameKey = k => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return KEY && KEY !== 'change-me' && crypto.timingSafeEqual(h(k), h(KEY)); };

const send = (p, msg, droppable) => {
  if (!p.res) return;
  if (p.res.writableLength > 4e6) { p.res.destroy(); return; }   // hopelessly behind: let it reconnect
  if (droppable && p.res.writableLength > 3e5) return;          // slow link: skip voice and movement first
  p.res.write(`data: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}\n\n`);
};
const all = (msg, droppable, except) => { const s = JSON.stringify(msg); for (const p of room.people.values()) if (p !== except) send(p, s, droppable); };
const teachers = msg => { for (const p of room.people.values()) if (p.teacher) send(p, msg); };
const pub = p => ({ id: p.id, name: p.name, teacher: p.teacher, hand: p.hand, x: p.x, z: p.z, yaw: p.yaw });
const counts = () => { const c = room.poll.opts.map(() => 0); for (const v of room.poll.votes.values()) c[v]++; return c; };
const pollView = () => room.poll && { q: room.poll.q, opts: room.poll.opts, open: room.poll.open, counts: counts() };
const people = () => all({ t: 'people', list: [...room.people.values()].map(pub) });
const state = () => ({ t: 'state', picks: room.picks, board: room.board, poll: pollView(), mark: room.mark, cam: !!room.cam });
// the teacher's camera: only the newest picture is kept; people waiting for the next one are in room.camWait
const picture = res => { res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Picture': room.cam.n }); res.end(room.cam.data); };
const noPicture = res => { if (!res.writableEnded) { res.writeHead(204, { 'Cache-Control': 'no-store' }); res.end(); } };
const camOff = () => { if (!room.cam) return; room.cam = null; room.camWait.forEach(noPicture); room.camWait.clear(); all({ t: 'cam', on: false }); };
const leave = tok => { const p = room && room.people.get(tok); if (!p) return; if (room.cam && room.cam.by === p.id) camOff(); room.people.delete(tok); if (p.res) p.res.end(); if (room.poll && room.poll.votes.delete(p.id)) all({ t: 'poll', poll: pollView() }); people(); };
const end = () => { if (!room) return; camOff(); all({ t: 'end' }); for (const p of room.people.values()) if (p.res) p.res.end(); room = null; };

// movement goes out at most seven times a second, and only for people who moved
setInterval(() => { if (!room) return; const m = {}; let any = 0; for (const p of room.people.values()) if (p.moved) { m[p.id] = [p.x, p.z, p.yaw]; p.moved = false; any = 1; } if (any) all({ t: 'move', m }, true); }, 140);
setInterval(() => {
  if (!room) return; const now = Date.now();
  for (const [tok, p] of room.people) { if (p.res) p.res.write(': hi\n\n'); else if (now - p.lost > LOST_AFTER) leave(tok); }
  if ([...room.people.values()].some(p => p.teacher)) room.gone = 0; else if (!room.gone) room.gone = now; else if (now - room.gone > EMPTY_AFTER) end();
}, Math.min(10000, LOST_AFTER));

// wrong keys and codes are limited per address; normal joins are not, because a campus can share one address
const bad = new Map(); setInterval(() => bad.clear(), 60000);
const blocked = ip => (bad.get(ip) || 0) > 60, miss = ip => bad.set(ip, (bad.get(ip) || 0) + 1);

const TEACHER = {
  scene(p, b) { room.picks = (Array.isArray(b.picks) ? b.picks : []).slice(0, 4).map(v => num(v, 0, 2) | 0); all(state()); },
  board(p, b) { room.poll = null; room.board = b.k === 'slide' && room.slide ? { k: 'slide', v: room.slide.v } : { k: b.k === 'roles' ? 'roles' : 'text', title: clean(b.title, 80), lines: (Array.isArray(b.lines) ? b.lines : []).slice(0, 8).map(l => clean(l, 200)) }; all(state()); },
  poll(p, b) { const opts = (Array.isArray(b.opts) ? b.opts : []).slice(0, 3).map(o => clean(o, 80)); if (opts.length !== 3) return; room.poll = { q: clean(b.q, 120), opts, open: true, votes: new Map() }; all(state()); },
  close() { if (room.poll) { room.poll.open = false; all({ t: 'poll', poll: pollView() }); } },
  mark(p, b) { room.mark = Array.isArray(b.at) && b.at.length === 3 ? b.at.map(v => num(v, -7, 7)) : null; all({ t: 'mark', at: room.mark }); },
  gather(p) { all({ t: 'gather' }, false, p); },
  mic(p, b) { all({ t: 'mic', on: !!b.on }, false, p); },
  cam(p, b) { if (b.on) { room.cam = { by: p.id, n: 0, data: null }; all({ t: 'cam', on: true }, false, p); } else if (room.cam && room.cam.by === p.id) camOff(); },
  lower() { for (const q of room.people.values()) q.hand = false; people(); },
  remove(p, b) { for (const [tok, q] of room.people) if (q.id === b.id && !q.teacher) { send(q, { t: 'removed' }); leave(tok); return; } },
  end,
};
const ANYONE = {
  pose(p, b) { p.x = num(b.x, -5.5, 5.5); p.z = num(b.z, -5.5, 5.5); p.yaw = num(b.yaw, -7, 7); p.moved = true; },
  hand(p, b) { p.hand = !!b.up; people(); },
  react(p, b) { const now = Date.now(); if (now - (p.lastReact || 0) < 700 || !['👏', '👍', '❤️', '😮', '🤔'].includes(b.e)) return; p.lastReact = now; all({ t: 'react', id: p.id, e: b.e }, true); },
  vote(p, b) { if (p.teacher || !room.poll || !room.poll.open || ![0, 1, 2].includes(b.i)) return; room.poll.votes.set(p.id, b.i); all({ t: 'poll', poll: pollView() }); },
  ask(p, b) { const now = Date.now(), text = clean(b.text, 300); if (!text || now - (p.lastAsk || 0) < 3000) return; p.lastAsk = now; teachers({ t: 'ask', name: p.name, text }); },
};

const body = (req, max) => new Promise((ok, no) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > max) { no(413); req.destroy(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', () => no(400)); });
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(o)); };
const TYPES = { html: 'text/html; charset=utf-8', js: 'application/javascript', css: 'text/css', png: 'image/png' };

let poll; try { poll = require('./poll.js')({ sameKey, blocked, miss, json, clean }); } catch (e) { console.error('The faculty poll is off:', e.message); }   // the live class runs without it

async function handle(req, res) {
  const u = new URL(req.url, 'http://x'), at = u.pathname.replace(/^\/api/, ''), ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress;
  const me = room && room.people.get(u.searchParams.get('s') || '');
  if (req.method === 'GET') {
    if (at === '/status') return json(res, 200, { ok: true, open: !!room, ready: !!KEY && KEY !== 'change-me' });
    if (at === '/events') {
      if (!me) return json(res, 410, { error: 'gone' });
      if (me.res) me.res.end();
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      me.res = res; res.on('close', () => { if (me.res === res) { me.res = null; me.lost = Date.now(); } });
      send(me, state()); send(me, { t: 'people', list: [...room.people.values()].map(pub) }); return;
    }
    if (at === '/slide') { if (!me || !room.slide) return json(res, 404, {}); res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=600', 'X-Content-Type-Options': 'nosniff' }); return res.end(room.slide.data); }
    if (at === '/cam') {
      if (!me) return json(res, 410, {}); if (!room.cam) return noPicture(res);
      if (room.cam.n > num(u.searchParams.get('after'), 0, 1e9)) return picture(res);
      const w = room.camWait; w.add(res); const t = setTimeout(() => { w.delete(res); noPicture(res); }, 15000); res.on('close', () => { clearTimeout(t); w.delete(res); }); return;
    }
    if (process.env.SERVE) { const f = path.join(ROOT, path.normalize(u.pathname === '/' ? '/index.html' : u.pathname)); if (f.startsWith(ROOT + path.sep) && !f.includes(path.sep + 'server' + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); } }
    return json(res, 404, {});
  }
  if (req.method !== 'POST') return json(res, 405, {});
  if (at === '/voice') { if (!me || !me.teacher) return json(res, 403, {}); const d = await body(req, 12000); if (room) all({ t: 'voice', d: d.toString('base64') }, true, me); return json(res, 200, {}); }
  if (at === '/cam') {
    if (!me || !me.teacher) return json(res, 403, {}); const d = await body(req, 80000);
    if (d[0] !== 0xff || d[1] !== 0xd8) return json(res, 415, {}); if (!room || !room.cam || room.cam.by !== me.id) return json(res, 409, {});
    room.cam.n++; room.cam.data = d; const w = [...room.camWait]; room.camWait.clear(); w.forEach(picture); return json(res, 200, {});
  }
  if (at === '/slide') {
    if (!me || !me.teacher) return json(res, 403, {}); const d = await body(req, 900000);
    if (d[0] !== 0xff || d[1] !== 0xd8) return json(res, 415, {}); if (!room) return json(res, 410, {});
    room.slide = { v: crypto.randomBytes(4).toString('hex'), data: d }; TEACHER.board(me, { k: 'slide' }); return json(res, 200, {});
  }
  let b; try { b = JSON.parse(await body(req, 6000)); } catch (e) { return json(res, e === 413 ? 413 : 400, {}); }
  if (!b || typeof b !== 'object') return json(res, 400, {});
  if (at.startsWith('/poll/')) return poll ? await poll(at, b, ip, res) : json(res, 503, { error: 'The poll isn’t available.' });
  if (at === '/join') {
    if (blocked(ip)) return json(res, 429, { error: 'Too many tries. Wait a minute.' });
    const teacher = b.key !== undefined, name = clean(b.name, 24);
    if (!name) return json(res, 400, { error: 'Please enter a name.' });
    if (teacher && !sameKey(b.key)) { miss(ip); return json(res, 403, { error: 'That presenter key isn’t right.' }); }
    if (teacher) room ||= { code: String(crypto.randomInt(1000, 10000)), people: new Map(), picks: [], board: { k: 'text', title: 'Welcome', lines: ['The class will begin shortly.'] }, poll: null, slide: null, mark: null, cam: null, camWait: new Set(), gone: 0 };
    if (!room) return json(res, 409, { error: 'No class is running yet. Your teacher needs to start it first.' });
    if (!teacher && String(b.code) !== room.code) { miss(ip); return json(res, 403, { error: 'That class code isn’t right.' }); }
    if (!teacher && room.people.size >= MAX_PEOPLE) return json(res, 503, { error: 'The class is full.' });
    const id = nextId++, tok = crypto.randomBytes(16).toString('hex'), seat = room.people.size;
    const p = { id, name, teacher, hand: false, x: teacher ? -2.4 : -3.2 + (seat % 7) * 1.05, z: teacher ? -2.3 : 1 + (Math.floor(seat / 7) % 5) * 0.9, yaw: teacher ? 0 : Math.PI, res: null, lost: Date.now() };
    room.people.set(tok, p); people();
    return json(res, 200, { s: tok, id, teacher, x: p.x, z: p.z, code: teacher ? room.code : undefined });
  }
  if (at === '/act') {
    if (!me) return json(res, 410, { error: 'gone' });
    if (Object.hasOwn(ANYONE, b.t)) ANYONE[b.t](me, b); else if (me.teacher && Object.hasOwn(TEACHER, b.t)) TEACHER[b.t](me, b); else return json(res, 403, {});
    return json(res, 200, {});
  }
  if (at === '/leave') { if (me) leave(u.searchParams.get('s')); return json(res, 200, {}); }
  json(res, 404, {});
}
http.createServer((q, r) => handle(q, r).catch(e => { if (!r.headersSent) json(r, typeof e === 'number' ? e : 500, {}); })).listen(PORT, HOST, () => console.log(`Live class on ${HOST}:${PORT}`));
if (!KEY || KEY === 'change-me') console.error('Set PRESENTER_KEY: nobody can teach until you do.');
