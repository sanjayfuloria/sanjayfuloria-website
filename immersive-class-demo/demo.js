/* Plays demo-lesson.js: a class that runs by itself. Uses the browser's own voice when there is one. Nothing is sent to our server. */
{
const $ = i => document.getElementById(i);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const btn = (t, f, o = {}) => el('button', { textContent: t, onclick: f, ...o });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = DEMO_CLASS, L = D.lines, PARTS = L.flatMap((l, i) => l.ch ? [{ name: l.ch, i }] : []);
const VIEWS = { seat: [0, 3.2, 0], class: [-0.9, -2.2, Math.PI] };
let at = -1, playing = false, started = false, turn = 0, timers = [], voiceOn = true;
let c = { picks: [], mine: false, profit: runCase(CASE, []).profit }, poll = null, votes = [], ready = false;

/* ---- the room ---- */
const teacher = { id: 1, name: D.teacher, look: 'm', teacher: true, hand: false, x: -2.4, z: -2.3, yaw: 0.35 };
const SEATS = [[-1.5, 0.9], [1.5, 0.9], [-2.6, 1.3], [2.6, 1.3], [-1.6, 2.1], [1.6, 2.1], [-3.7, 1.8], [3.7, 1.8], [-2.8, 2.7], [2.8, 2.7]];
const them = D.people.map((name, i) => { const [x, z] = SEATS[i]; return { id: i + 2, name, look: D.women.includes(name) ? 'w' : 'm', teacher: false, hand: false, x, z, yaw: Math.atan2(-x * 0.6, -5.8 - z) }; });
const draw = () => Shop.crowd([teacher, ...them]);
const val = f => typeof f === 'function' ? f(c) : f;
/* Moves the visitor gently, unless they have walked off by themselves or wear a headset. */
let put = null, gliding = 0;
function view(v, force) {
  const [x, z, f] = VIEWS[v] || v, now = Shop.info(); if (!now.pos || now.xr) return;
  if (!force && put && Math.hypot(now.pos[0] - put[0], now.pos[2] - put[1]) > 0.05) { $('back').hidden = false; return; }
  $('back').hidden = true; cancelAnimationFrame(gliding);
  const from = [now.pos[0], now.pos[2], put ? put[2] : 0], t0 = performance.now(), cut = calm || !put || Math.abs(from[2] - f) > 1.6;
  const step = t => { const k = cut ? 1 : Math.min(1, Math.max(0, (t - t0) / 1400)), e = k * k * (3 - 2 * k), p = Shop.info().pos; if (put && k > 0 && Math.hypot(p[0] - put[0], p[2] - put[1]) > 0.05) { $('back').hidden = false; return; } put = [x, z, f].map((v, i) => from[i] + (v - from[i]) * e); Shop.goTo(...put); if (k < 1) gliding = requestAnimationFrame(step); };
  step(t0);
}
function board() { if (poll !== null) { const s = CASE.steps[poll]; Shop.show({ k: 'poll', q: s.q, opts: s.opts.map(o => o.t), counts: counts(), mine: votes[0] }); } else if (shown) Shop.show({ k: 'text', title: shown[0], lines: shown.slice(1) }); }
let shown = null;
const counts = () => [0, 1, 2].map(i => votes.filter(v => v === i).length);

/* ---- voices ---- */
const canTalk = 'speechSynthesis' in window, player = new Audio(), clips = new Set(DEMO_CLIPS); player.preload = 'auto';
const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
function voices() {
  const all = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)), rank = v => (/IN$/i.test(v.lang) ? 0 : /GB$/i.test(v.lang) ? 1 : 2) + (v.localService ? 0 : 4);
  return all.sort((a, b) => rank(a) - rank(b));
}
if (canTalk) speechSynthesis.getVoices();   // some browsers load the list on first use
/* Plays the recording of a line. If there is none, or it won't load, the browser's own voice reads it. */
function speak(who, text, done) {
  const id = demoClip(who === 't' ? 't' : who, text), mine = turn; if (!voiceOn || !clips.has(id)) return browserVoice(who, text, done);
  let over = false; const finish = f => { if (over || mine !== turn) return; over = true; f(); };
  player.onended = () => finish(() => later(() => mine === turn && done(), 450)); player.onerror = () => finish(() => browserVoice(who, text, done));
  player.src = 'demo-voice/' + id + '.mp3'; player.play().catch(() => player.onerror && player.onerror());
  later(() => { if (player.currentTime === 0) { player.pause(); finish(() => browserVoice(who, text, done)); } }, 6000);   // a very slow connection
  later(() => { player.pause(); finish(done); }, 40000);
  const next = L.slice(at + 1).find(l => typeof l.say === 'string'); if (next) fetch('demo-voice/' + demoClip(next.who, next.say) + '.mp3').catch(() => {});   // have the next one ready
}
function browserVoice(who, text, done) {
  const n = text.split(' ').length, mine = turn, next = () => mine === turn && done();
  const list = voiceOn && canTalk ? voices() : [];
  if (!list.length) return later(next, Math.max(2600, n * 390));
  const u = new SpeechSynthesisUtterance(demoSpoken(text)), i = who === 't' ? 0 : 1 + D.people.indexOf(who); let ended = false;
  const end = () => { if (ended) return; ended = true; later(next, 450); };
  u.voice = list[0]; u.lang = u.voice.lang; u.rate = 0.98; u.pitch = i ? [1.35, 0.8, 1.25, 0.9][(i - 1) % 4] : 1;
  u.onend = end; u.onerror = () => { if (!ended) { ended = true; later(next, Math.max(2600, n * 390)); } };
  speak.now = u; speechSynthesis.speak(u); later(end, n * 750 + 5000);   // carry on even if the voice stalls
}
function hush() { turn++; timers.forEach(clearTimeout); timers = []; player.pause(); if (canTalk) speechSynthesis.cancel(); Shop.sound(false); }

/* ---- playing the script ---- */
/* Everything a line changes in the room, apart from speaking. Also used, without the show, to skip ahead. */
function apply(l, quick) {
  if (l.at) { [teacher.x, teacher.z] = l.at; teacher.yaw = Math.atan2(-l.at[0], 3.5 - l.at[1]); }
  if ('mark' in l) Shop.mark(l.mark);
  if (l.board) shown = val(l.board);
  if (l.view && !quick) view(l.view);
}
function settle() {   // apply the vote to the shop
  const k = counts(), top = votes[0] ?? k.indexOf(Math.max(...k)); c = { mine: votes[0] !== undefined, picks: [...c.picks.slice(0, poll), top] };
  c.profit = runCase(CASE, c.picks).profit; poll = null; votes = []; Shop.set(c.picks, 0);
}
function play(i) {
  hush(); at = i; const l = L[i], mine = turn; if (!l) return finish();
  apply(l); teacher.hand = false; them.forEach(p => p.hand = p.name === l.who); draw(); board(); panel();
  if (l.music) Shop.sound(voiceOn);
  if (l.react) them.forEach((p, k) => k % 3 === i % 3 && later(() => Shop.react(p.id, l.react), 900 + k * 260));
  const text = val(l.say); caption(l.who === 't' ? D.teacher : l.who, text);
  if (l.ask !== undefined && poll !== l.ask) { poll = l.ask; votes = []; board(); panel(); }
  speak(l.who, text, () => { if (mine !== turn) return; l.ask === undefined ? play(i + 1) : gather(i); });
}
/* The simulated class votes over a few seconds; the visitor gets time to decide. */
function gather(i) {
  them.forEach((p, k) => later(() => { votes[k + 1] ??= [1, 1, 0, 1, 2, 1, 0, 1, 2, 1][(k + poll * 3) % 10]; board(); panel(); }, 500 + k * 420));
  if (votes[0] !== undefined) return later(() => close(i), 5500);
  later(() => $('hint') && ($('hint').textContent = 'If you don’t choose, the class decides in 10 seconds.'), 15000); later(() => close(i), 25000);
}
function close(i) { settle(); play(i + 1); }
function vote(k) {
  if (poll === null || !started) return; votes[0] = k; board(); panel();
  if (!playing) return; const i = at; hush(); them.forEach((p, n) => votes[n + 1] ??= [1, 1, 0, 1, 2, 1, 0, 1, 2, 1][(n + poll * 3) % 10]); board(); panel(); later(() => close(i), 1600);
}
function go(i) {   // jump to a line, leaving the room as if everything before it had happened
  hush(); poll = null; votes = []; shown = null; teacher.x = -2.4; teacher.z = -2.3;
  const kept = c.picks; c = { picks: [], mine: false, profit: runCase(CASE, []).profit }; Shop.set([], 0); Shop.mark(null);
  L.slice(0, i).forEach(l => { if (l.ask !== undefined) { poll = l.ask; if (kept[l.ask] !== undefined) votes = [kept[l.ask]]; else votes = [undefined, 1]; settle(); } apply(l, true); });
  if (L[i] && !L[i].view) view('seat'); playing = true; started = true; play(i);
}
function pause() { if (!playing) return; playing = false; hush(); panel(); }
function resume() { playing = true; play(at); }
function finish() { playing = false; at = L.length; caption('', ''); them.forEach(p => p.hand = false); draw(); panel(); $('again').focus({ preventScroll: true }); }
function caption(who, text) { $('cap').hidden = !text; $('cap').replaceChildren(el('b', { textContent: who }), ' ', text); Shop.caption(text ? who + ': ' + text : ''); }

/* ---- panel ---- */
function panel() {
  const box = $('side'), had = document.activeElement && document.activeElement.id, over = at >= L.length;
  const part = PARTS.filter(p => p.i <= at).length - 1, out = [];
  if (!started) return;
  out.push(el('div', { className: 'btns' },
    over ? btn('Watch again', () => { c.picks = []; go(0); }, { id: 'again', className: 'go' }) : btn(playing ? 'Pause' : 'Continue', playing ? pause : resume, { id: 'play', className: 'go' }),
    !over ? btn(voiceOn ? 'Turn voice off' : 'Turn voice on', () => { voiceOn = !voiceOn; playing ? play(at) : panel(); }, { id: 'voice' }) : null));
  if (over) out.push(el('div', {}, el('h2', { textContent: 'The class is over' }), el('p', { textContent: `Your shop makes ${inr(c.profit)} a day. You can still walk around it.` }), el('p', {}, el('a', { href: 'class.html', textContent: 'Teach or join a live class' })), el('p', {}, el('a', { href: 'index.html#shop', textContent: 'Try the case on your own' }))));
  else if (poll !== null) {
    const s = CASE.steps[poll], k = counts(), sum = k.reduce((a, b) => a + b, 0);
    out.push(el('div', {}, el('h2', { textContent: s.q }), ...s.opts.map((o, i) => btn('', () => vote(i), { id: 'v' + i, className: 'vote', ariaPressed: String(votes[0] === i) })).map((b, i) => { b.append(el('i', { style: `width:${sum ? k[i] / sum * 100 : 0}%` }), el('span', { textContent: s.opts[i].t }), el('b', { textContent: k[i] })); return b; }), el('p', { id: 'hint', className: 'fine', textContent: votes[0] === undefined ? 'Your vote decides what the teacher tries.' : 'The teacher will try your choice.' })));
  } else if (shown) out.push(el('div', {}, el('h3', { textContent: 'On the board' }), el('h2', { textContent: shown[0] }), ...shown.slice(1).map(t => el('p', { textContent: t }))));
  out.push(el('div', {}, el('h3', { textContent: 'Parts of the class' }), el('div', { className: 'btns' }, ...PARTS.map((p, i) => btn(p.name, () => go(p.i), { id: 'part' + i, ariaPressed: String(!over && i === part) })))));
  out.push(el('p', { className: 'fine', textContent: 'Everyone here except you is simulated: the teacher, the class and their votes. The voices are computer voices.' }));
  box.replaceChildren(...out); if (had && $(had) && $(had) !== document.activeElement) $(had).focus({ preventScroll: true });
}

/* ---- controls ---- */
if (!Shop.start($('scene'), { live: true, steps: CASE.steps, onPick: vote, onPoint() {} })) { $('scene').hidden = true; $('noscene').hidden = false; }
(document.fonts ? document.fonts.ready : Promise.resolve()).then(draw); view('seat', true); Shop.show({ k: 'text', title: 'A 3D class is about to begin', lines: ['Choose “Start the class” when you are ready.'] });
if (document.fonts) document.fonts.ready.then(() => started ? board() : Shop.show({ k: 'text', title: 'A 3D class is about to begin', lines: ['Choose “Start the class” when you are ready.'] }));
Shop.vrReady().then(ok => $('vr').hidden = !ok);
$('start').addEventListener('click', () => go(0));
$('vr').addEventListener('click', () => { Shop.enterVR().then(() => started || go(0)).catch(() => $('vr').textContent = 'VR didn’t start. Try again'); });
$('back').addEventListener('click', () => view('seat', true));
$('bview').addEventListener('click', e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? 'View the room' : 'View the board'; Shop.boardView(on); });
document.querySelectorAll('.pad button').forEach(b => { const k = b.dataset.m; b.addEventListener('pointerdown', () => Shop.press(k, 1)); for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup']) b.addEventListener(ev, () => Shop.press(k, 0)); b.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && Shop.press(k, 1)); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !Shop.info().xr) pause(); });
addEventListener('pagehide', hush);
}
