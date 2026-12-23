{
const $ = i => document.getElementById(i);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const API = 'api';
let me, link, S = { picks: [], board: { k: 'text', title: '', lines: [] }, poll: null }, people = [], asks = [], mine = null, sim = false, talking = false, lesson = -1, slides = [], slideAt = -1, over = false;

/* ---- lobby ---- */
fetch(API + '/status').then(r => r.ok ? r.json() : Promise.reject()).then(s => {
  if (typeof s.ok !== 'boolean') throw 0;
  $('status').textContent = !s.ready ? 'The live room is on, but no presenter key has been set yet. You can rehearse.' : s.open ? 'A class is running now. Enter its code to join.' : 'The live room is ready. No class is running yet.';
}).catch(() => $('status').textContent = 'The live room isn’t switched on at this address. You can still rehearse.');
if (location.hash === '#teach') $('t-name').focus();

/* The chosen figure travels in front of the name, as in "w|Asha", so the server needs no change. */
const figure = p => { const m = /^([wm])\|(.+)$/.exec(p.name); return m ? { ...p, look: m[1], name: m[2] } : p; };
const named = (name, look) => (look ? look + '|' : '') + name;
async function enter(body, name) {
  $('err').textContent = ''; Voice.listen();
  let r, d; try { r = await fetch(API + '/join', { method: 'POST', body: JSON.stringify(body) }); d = await r.json(); } catch { $('err').textContent = 'Can’t reach the live room. Check your connection and try again.'; return; }
  if (!r.ok) { $('err').textContent = d.error || 'That didn’t work. Please try again.'; return; }
  me = { ...d, name }; $('t-key').value = ''; link = liveLink(d.s); open();
}
$('f-join').addEventListener('submit', e => { e.preventDefault(); enter({ name: named($('j-name').value, $('j-look').value), code: $('j-code').value }, $('j-name').value); });
$('f-teach').addEventListener('submit', e => { e.preventDefault(); enter({ name: named($('t-name').value, $('t-look').value), key: $('t-key').value }, $('t-name').value); });
$('rehearse').addEventListener('click', () => { sim = true; me = { id: 1, teacher: true, x: -2.4, z: -2.3, code: '1234', name: $('t-name').value || 'Teacher' }; link = rehearsalRoom(me.name, got); open(); });

/* ---- the live link: server events down, small posts up ---- */
function liveLink(s) {
  const q = '?s=' + s, post = (p, b) => fetch(API + p + q, { method: 'POST', body: b }), es = new EventSource(API + '/events' + q);
  es.onopen = () => flag(''); es.onmessage = e => got(JSON.parse(e.data));
  es.onerror = () => { if (over) return; flag('Reconnecting…'); if (es.readyState === 2) { over = true; flag('You have left the class. Reload the page to join again.'); } };
  let chain = Promise.resolve(), waiting = 0, moving = false;
  addEventListener('pagehide', () => navigator.sendBeacon(API + '/leave' + q));
  return {
    act(b) { if (b.t === 'pose') { if (moving) return false; moving = true; post('/act', JSON.stringify(b)).catch(() => {}).finally(() => moving = false); return true; } return post('/act', JSON.stringify(b)).catch(() => flag('That didn’t go through. Check your connection.')); },
    voice(bytes) { if (waiting > 5) return; waiting++; chain = chain.then(() => post('/voice', bytes)).catch(() => {}).finally(() => waiting--); },   // in order; drops when the uplink is slow
    cam: blob => post('/cam', blob).then(r => { if (!r.ok) throw 0; }), camNext: (n, signal) => fetch(API + '/cam' + q + '&after=' + n, { signal, cache: 'no-store' }),
    slide: blob => post('/slide', blob), slideUrl: v => API + '/slide' + q + '&v=' + v, leave() { es.close(); },
  };
}
const flag = t => { $('flag').hidden = !t && !sim; $('flag').textContent = t || (sim ? 'Rehearsal: these participants are simulated' : ''); };

function got(m) {
  if (m.t === 'state') { const q = S.poll && S.poll.q; S = m; if (!m.poll || m.poll.q !== q || m.poll.counts.every(c => !c)) mine = null; Shop.set(S.picks, 0); drawBoard(); Shop.mark(m.mark); side(); if (!me.teacher) watchCam(!!m.cam); }
  else if (m.t === 'poll') { S.poll = m.poll; drawBoard(); boardPanel(); lessonPanel(); }
  else if (m.t === 'people') { people = m.list.map(figure); drawPeople(); }
  else if (m.t === 'move') { for (const p of people) if (m.m[p.id]) [p.x, p.z, p.yaw] = m.m[p.id]; Shop.crowd(people.filter(p => p.id !== me.id)); }
  else if (m.t === 'react') Shop.react(m.id, m.e);
  else if (m.t === 'voice') { if (!Voice.play(m.d)) soundHint(); }
  else if (m.t === 'mic') { if (!me.teacher) flag(m.on ? 'The teacher’s microphone is on' : ''); }
  else if (m.t === 'cam') { if (!me.teacher) watchCam(m.on); }
  else if (m.t === 'mark') Shop.mark(m.at);
  else if (m.t === 'gather') Shop.goTo(-3.2 + (me.id % 7) * 1.05, 0.6 + (me.id % 4) * 0.8, 0);
  else if (m.t === 'ask') { asks = [figure(m), ...asks].slice(0, 40); drawAsks(); }
  else if (m.t === 'end' || m.t === 'removed') { over = true; link.leave(); Voice.stop(); Camera.stop(); Camera.unwatch(); showCam(false); $('side').replaceChildren(el('div', {}, el('h2', { textContent: m.t === 'end' ? 'The class has ended' : 'You were removed from the class' }), el('p', {}, el('a', { href: 'class.html', textContent: 'Back to the entrance' })))); }
}
const cast = (t, o = {}) => link.act({ t, ...o });

/* ---- room ---- */
function open() {
  $('lobby').hidden = true; $('room').hidden = false; flag('');
  if (!Shop.start($('scene'), { live: true, steps: CASE.steps, onPick: vote, onPoint: at => cast('mark', { at }) })) { $('scene').hidden = true; $('noscene').hidden = false; }
  Shop.goTo(me.x, me.z, me.teacher ? Math.PI : 0); side(); drawBoard();
  Shop.vrReady().then(ok => $('vr').hidden = !ok);
  let last = ''; setInterval(() => { if (over || $('scene').hidden) return; const p = Shop.pose(), k = [p.x.toFixed(1), p.z.toFixed(1), p.yaw.toFixed(1)].join(); if (k !== last && link.act({ t: 'pose', ...p }) !== false) last = k; }, 180);
}
$('vr').addEventListener('click', () => Shop.enterVR().catch(() => flag('The headset refused to start VR. Reload the page and try again.')));
$('bview').addEventListener('click', e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? 'View the room' : 'View the board'; Shop.boardView(on); });
document.querySelectorAll('.pad button').forEach(b => { const k = b.dataset.m; b.addEventListener('pointerdown', () => Shop.press(k, 1)); for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup']) b.addEventListener(ev, () => Shop.press(k, 0)); b.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && Shop.press(k, 1)); });
let shown = '';
function drawBoard() {
  const b = S.board; if (S.poll) { shown = ''; Shop.show({ k: 'poll', ...S.poll, mine }); return; }
  if (b.k === 'slide') { const src = sim ? b.src : link.slideUrl(b.v); if (shown === src) return; shown = src; const i = new Image(); i.onload = () => shown === src && Shop.show({ k: 'img', img: i }); i.onerror = () => shown = ''; i.src = src; return; }
  shown = ''; Shop.show({ k: 'text', title: b.title, lines: b.lines });
}
function vote(i) { if (me.teacher || !S.poll || !S.poll.open) return; mine = i; cast('vote', { i }); drawBoard(); boardPanel(); }

/* ---- panel ---- */
const btn = (t, f, o = {}) => el('button', { textContent: t, onclick: f, ...o });
function side() {
  if (over) return; if ($('p-board')) { boardPanel(); lessonPanel(); return; }
  const part = id => el('div', { id });
  if (me.teacher) {
    const at = location.href.split('#')[0];
    $('side').append(
      el('div', {}, el('h3', { textContent: 'Class code' }), el('div', { className: 'code', textContent: me.code }), el('p', { className: 'fine', textContent: sim ? 'A sample code. A live class gets its own.' : 'Participants open ' + at + ' and type this code.' }),
        el('div', { className: 'btns' }, sim ? null : btn('Copy link', e => navigator.clipboard.writeText(at).then(() => e.target.textContent = 'Copied', () => {})), btn('Turn microphone on', micToggle, { id: 'mic', disabled: sim, title: sim ? 'Your voice is sent only in a live class' : '' }), btn('Turn camera on', camToggle, { id: 'camera' }), btn('Show how to join', () => text('Join this class', ['Open ' + at.replace('https://', ''), 'Class code: ' + me.code])), btn('End class', endClass)), sim ? null : el('img', { src: 'qr.png', alt: 'QR code for the joining page', width: 150, style: 'margin-top:10px', onerror: e => e.target.remove() })),
      part('p-lesson'), part('p-board'),
      el('div', {}, el('h3', { textContent: 'Guide the room' }), el('div', { className: 'btns' }, btn('Gather everyone', () => cast('gather')), btn('Pointer', e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', on); Shop.point(on); if (!on) cast('mark', { at: null }); }, { ariaPressed: 'false' }), btn('Lower all hands', () => cast('lower')))),
      part('p-people'), part('p-asks'), ownBoard());
    drawAsks();
  } else {
    const ask = el('form', { className: 'btns', onsubmit: e => { e.preventDefault(); const i = $('ask-t'); if (!i.value.trim()) return; cast('ask', { text: i.value }); i.value = ''; $('ask-s').textContent = 'Sent to the teacher.'; } }, el('label', { htmlFor: 'ask-t', className: 'sr', textContent: 'Question for the teacher' }), el('input', { id: 'ask-t', maxLength: 300, placeholder: 'Ask the teacher' }), btn('Send', null), el('span', { id: 'ask-s', role: 'status' }));
    $('side').append(part('p-board'), el('div', { className: 'btns' }, btn('Raise hand', e => { const up = e.target.getAttribute('aria-pressed') !== 'true'; cast('hand', { up }); }, { id: 'hand', ariaPressed: 'false' }), ...['👏', '👍', '❤️', '😮', '🤔'].map(x => btn(x, () => cast('react', { e: x }), { ariaLabel: 'React ' + x }))), ask, el('p', { id: 'snd' }), part('p-people'));
  }
  boardPanel(); lessonPanel(); drawPeople();
}
function soundHint() { if ($('snd') && !$('snd').childNodes.length) $('snd').append(btn('Turn the teacher’s voice on', () => { Voice.listen(); $('snd').replaceChildren(); }, { className: 'go' })); }
function boardPanel() {
  const box = $('p-board'); if (!box) return; const b = S.board, out = [el('h3', { textContent: me.teacher ? 'On the board now' : 'From the teacher' })];
  if (S.poll) {
    const sum = S.poll.counts.reduce((x, y) => x + y, 0); out.push(el('p', { textContent: S.poll.q }));
    S.poll.opts.forEach((o, i) => out.push(el('button', { className: 'vote', disabled: me.teacher || !S.poll.open, ariaPressed: String(mine === i), onclick: () => vote(i) }, el('i', { style: `width:${sum ? S.poll.counts[i] / sum * 100 : 0}%` }), el('span', { textContent: o }), el('b', { textContent: S.poll.counts[i] }))));
    out.push(el('p', { className: 'fine', textContent: S.poll.open ? `${sum} voted so far` : 'Voting is closed' }));
  } else if (b.k === 'slide') out.push(el('p', { textContent: 'A slide is on the board. Choose “View the board” to see it larger.' }));
  else {
    out.push(el('h2', { textContent: b.title }), ...b.lines.map(l => el('p', { textContent: l })));
    if (b.k === 'roles' && !me.teacher) { const r = CASE.roles[me.id % 4]; out.push(el('h3', { textContent: 'You are the ' + r.r.toLowerCase() }), el('p', { textContent: r.b }), el('p', { textContent: r.q })); }
  }
  box.replaceChildren(...out);
}
function drawPeople() {
  Shop.crowd(people.filter(p => p.id !== me.id)); const box = $('p-people'); if (!box) return;
  const mineNow = people.find(p => p.id === me.id); if ($('hand') && mineNow) { $('hand').ariaPressed = String(mineNow.hand); $('hand').textContent = mineNow.hand ? 'Lower hand' : 'Raise hand'; }
  const n = people.filter(p => !p.teacher).length, sorted = [...people].sort((a, b) => b.teacher - a.teacher || b.hand - a.hand);
  box.replaceChildren(el('h3', { textContent: `${n} participant${n === 1 ? '' : 's'}` }), el('ul', { className: 'who' }, ...sorted.map(p => el('li', {}, el('span', { textContent: p.name + (p.teacher ? ' (teacher)' : p.id === me.id ? ' (you)' : '') }), p.hand ? el('span', { className: 'up', textContent: 'Hand up' }) : null, me.teacher && !p.teacher ? btn('Remove', () => cast('remove', { id: p.id }), { ariaLabel: 'Remove ' + p.name }) : null))));
}
function drawAsks() { const b = $('p-asks'); if (b) b.replaceChildren(el('h3', { textContent: 'Questions' }), asks.length ? el('ul', { className: 'asks' }, ...asks.map(a => el('li', {}, el('b', { textContent: a.name + ': ' }), a.text))) : el('p', { className: 'fine', textContent: 'Questions appear here. Only you can see them.' })); }

/* ---- teaching ---- */
async function micToggle(e) {
  const b = e.target; b.disabled = true;
  if (talking) { Voice.stop(); talking = false; } else try { await Voice.start(link.voice); talking = true; } catch { flag('The microphone is blocked. Allow it in the browser’s address bar, then try again.'); }
  cast('mic', { on: talking }); b.disabled = false; b.textContent = talking ? 'Turn microphone off' : 'Turn microphone on'; b.ariaPressed = String(talking);
}
/* The picture shows in the corner of the page and on a screen inside the 3D room. */
function showCam(on) { $('cam').hidden = !on; $('cam').classList.toggle('self', !!me.teacher); Shop.camera(on ? $('cam') : null); }
let camSeen = false; function watchCam(on) { if (on === camSeen) return; camSeen = on; if (!on) { Camera.unwatch(); showCam(false); return; } let first = true; Camera.watch($('cam'), link.camNext, () => { if (first) { first = false; showCam(true); } Shop.cameraFrame(); }); }
function camLabel() { const b = $('camera'); if (!b) return; b.disabled = false; b.textContent = Camera.on() ? 'Turn camera off' : 'Turn camera on'; b.ariaPressed = String(Camera.on()); }
function camOff() { cast('cam', { on: false }); showCam(false); camLabel(); }
async function camToggle(e) {
  if (Camera.on()) { Camera.stop(); camOff(); return; }
  e.target.disabled = true;
  try { let told = false; await Camera.start($('cam'), async b => { if (sim) return; if (!told) { await cast('cam', { on: true }); told = true; } await link.cam(b).catch(x => { told = false; throw x; }); }, () => Shop.cameraFrame(), () => { camOff(); flag('The camera stopped. Turn it on again when it is free.'); }); showCam(true); }
  catch { flag('The camera is blocked or in use by another app. Allow it in the browser’s address bar, close other video calls, then try again.'); }
  camLabel();
}
let sure; function endClass(e) { if (!sure) { e.target.textContent = 'End for everyone?'; sure = setTimeout(() => { sure = 0; e.target.textContent = 'End class'; }, 4000); return; } cast('end'); }
const text = (title, lines, k = 'text') => cast('board', { k, title, lines });
const LESSON = [
  ['Introduce the shop', () => { cast('scene', { picks: [] }); text('The quiet handloom shop', ['100 people walk in each day. Only 12 buy.', 'You are the advisers. You have four decisions.', 'Look around before we begin.']); }],
  ...CASE.steps.flatMap((s, i) => [
    [`Ask the class: ${s.q}`, () => cast('poll', { q: s.q, opts: s.opts.map(o => o.t) })],
    ['Apply the top answer to the shop', () => { const c = S.poll ? S.poll.counts : [0, 0, 0], top = c.indexOf(Math.max(...c)), o = s.opts[top]; cast('close'); cast('scene', { picks: [...S.picks.slice(0, i), top] }); text(o.t, [o.why]); }],
  ]),
  ['Reveal the profit', () => { const r = runCase(CASE, S.picks), b = runCase(CASE, []); text(`${inr(r.profit)} a day`, [`It was ${inr(b.profit)} a day before your changes.`, `Buyers went from 12 to ${Math.round(r.buyers)}. Sales went from ${inr(b.sales)} to ${inr(r.sales)}.`, 'Which decision mattered most? How do you know?']); }],
  ['Give everyone a role to debate', () => text('Argue it from four chairs', CASE.roles.map(r => r.r + ': ' + r.q), 'roles')],
];
function lessonPanel() {
  const box = $('p-lesson'); if (!box) return; const next = LESSON[lesson + 1];
  box.replaceChildren(el('h3', { textContent: 'Ready-made lesson: the handloom shop' }), next ? btn(next[0], () => { lesson++; next[1](); lessonPanel(); }, { className: 'go wide' }) : el('p', { textContent: 'That was the last step.' }),
    el('div', { className: 'btns', style: 'margin-top:8px' }, el('span', { className: 'fine', textContent: `Step ${Math.max(0, lesson + 1)} of ${LESSON.length}` }), lesson >= 0 ? btn('Start over', () => { lesson = -1; cast('scene', { picks: [] }); text('Welcome', ['The class will begin shortly.']); lessonPanel(); }) : null));
}
async function shrink(file) {
  const img = await createImageBitmap(file), z = Math.min(1, 1400 / img.width, 1000 / img.height), k = el('canvas', { width: Math.round(img.width * z), height: Math.round(img.height * z) }), g = k.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height); g.drawImage(img, 0, 0, k.width, k.height);
  for (const q of [0.85, 0.6, 0.35]) { const b = await new Promise(r => k.toBlob(r, 'image/jpeg', q)); if (b.size < 850000) return b; } throw 0;
}
async function showSlide(i) { if (!slides[i]) return; slideAt = i; if (sim) cast('board', { k: 'slide', src: URL.createObjectURL(slides[i]) }); else { const r = await link.slide(slides[i]).catch(() => null); if (!r || !r.ok) flag('That slide didn’t upload. Try again.'); } $('sl-n').textContent = `Slide ${i + 1} of ${slides.length}`; }
function ownBoard() {
  return el('div', {}, el('h3', { textContent: 'Your own slides' }), el('p', { className: 'fine', textContent: 'In PowerPoint, save your slides as JPEG or PNG pictures, then choose them all here.' }),
    el('label', { htmlFor: 'sl', className: 'sr', textContent: 'Slide pictures' }), el('input', { id: 'sl', type: 'file', accept: 'image/*', multiple: true, onchange: async e => { const f = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).slice(0, 80); $('sl-n').textContent = 'Preparing slides…'; const ok = []; for (const x of f) try { ok.push(await shrink(x)); } catch { /* not a picture */ } slides = ok; if (ok.length) showSlide(0); else $('sl-n').textContent = 'Those files aren’t pictures.'; } }),
    el('div', { className: 'btns', style: 'margin:8px 0 18px' }, btn('Previous', () => showSlide(slideAt - 1)), btn('Next slide', () => showSlide(slideAt + 1)), el('span', { id: 'sl-n', className: 'fine', role: 'status' })),
    el('h3', { textContent: 'Write on the board' }), el('form', { onsubmit: e => { e.preventDefault(); text($('w-t').value || ' ', $('w-l').value.split('\n').filter(Boolean)); } }, el('label', { htmlFor: 'w-t', textContent: 'Title' }), el('input', { id: 'w-t', maxLength: 80 }), el('label', { htmlFor: 'w-l', textContent: 'Points, one on each line' }), el('textarea', { id: 'w-l', rows: 3, maxLength: 1200 }), btn('Show on the board', null)));
}
}
