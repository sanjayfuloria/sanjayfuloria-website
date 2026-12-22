/* The faculty poll: a short form for each person, a screen of totals for the room, and a private list of requests for the presenter. */
{
const $ = i => document.getElementById(i), F = FACULTY;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(k => k != null)); return n; };
const btn = (t, f, o = {}) => el('button', { type: 'button', textContent: t, onclick: f, ...o });
const post = async (p, b) => { let r, d; try { r = await fetch('api/poll/' + p, { method: 'POST', body: JSON.stringify(b) }); d = await r.json(); } catch { throw new Error('Can’t reach the poll. Check your connection and try again.'); } if (!r.ok) throw Object.assign(new Error(d.error || 'That didn’t work. Please try again.'), { status: r.status }); return d; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('faculty-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('faculty-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const hours = m => { const h = Math.round(m / 6) / 10; return m < 60 ? `${m} minutes` : `${h} hour${h === 1 ? '' : 's'}`; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const goalText = t => `${plural(t.goal - t.planned, 'more plan')} to reach ${t.goal}`;
const goalBar = t => el('div', { className: 'goal', role: 'img', ariaLabel: `${t.planned} of ${t.goal}` }, el('i', { style: `width:${t.planned / t.goal * 100}%` }));
const bars = (names, counts) => { const top = Math.max(1, ...counts); return names.map((n, i) => el('div', { className: 'bar2' }, el('span', { textContent: n }), el('b', { textContent: counts[i] }), el('div', {}, el('i', { style: `width:${counts[i] / top * 100}%` })))); };

/* ---- one person's answers ---- */
let code = '', A = { interest: null, length: 0, points: F.support.map(() => 0), topic: '', need: '', name: '' }, step = 0, timer;
const spent = () => A.points.reduce((x, y) => x + y, 0);
async function begin(c) {
  $('err').textContent = ''; const b = $('f-code').querySelector('button'); b.disabled = true;
  try {
    const t = await post('totals', { code: c }); code = c; const old = store.get(code); $('door').hidden = true; $('form').hidden = false;
    if (old) { A = old; done(t); } else if (!t.open) shut(); else ask(0);
  } catch (e) { $('err').textContent = e.message; } b.disabled = false;
}
function shut() { $('form').replaceChildren(el('h2', { textContent: 'The poll isn’t open just now' }), el('p', { textContent: 'It opens when the presenter starts it.' }), btn('Try again', () => begin(code), { className: 'go' })); }
function page(n, title, ...kids) {
  step = n; const h = el('h2', { textContent: title, tabIndex: -1 });
  $('form').replaceChildren(el('ol', { className: 'prog', ariaHidden: 'true' }, [0, 1, 2, 3].map(i => el('li', { className: i <= n ? 'on' : '' }))), el('p', { className: 'fine', textContent: `Step ${n + 1} of 4` }), h, ...kids.flat().filter(Boolean), el('p', { id: 'err2', role: 'alert' })); scrollTo(0, 0); h.focus({ preventScroll: true });
}
const picks = (list, now, f) => list.map((o, i) => { const b = btn('', () => f(i), { className: 'pick', ariaPressed: String(now === i) }); b.append(o.t || o, o.d ? el('span', { textContent: o.d }) : ''); return b; });
const foot = (next, f, back) => el('div', { className: 'foot' }, back === undefined ? null : btn('Back', () => ask(back)), btn(next, f, { className: 'go', id: 'next' }));
const field = (k, label, max, rows, hint) => [el('label', { htmlFor: 'q-' + k, textContent: label }), hint ? el('p', { className: 'fine', textContent: hint }) : null, el(rows ? 'textarea' : 'input', { id: 'q-' + k, maxLength: max, value: A[k], autocomplete: k === 'name' ? 'name' : 'off', oninput: e => A[k] = e.target.value, ...(rows ? { rows } : {}) })].filter(Boolean);
function ask(n) {
  const no = A.interest === 3, maybe = A.interest === 2;
  if (n === 0) page(0, 'Would you use a 3D class in your own course?', picks(F.interest, A.interest, i => { A.interest = i; ask(1); }));
  else if (n === 1 && A.interest < 2) page(1, 'How long would you like to start with?', picks(F.lengths, A.length, i => { A.length = i; ask(1); $('form').querySelectorAll('.pick')[i].focus(); }), foot('Continue', () => ask(2), 0));
  else if (n === 1) page(1, no ? 'What would have to change?' : 'What would help you decide?', field('topic', no ? 'What makes it a poor fit for your course?' : 'What would you want to see first?', 160, 0), foot('Continue', () => ask(2), 0));
  else if (n === 2) {
    const left = el('p', { className: 'left', role: 'status' }), rows = F.support.map((s, i) => { const v = el('b'), less = btn('−', () => { A.points[i]--; draw(); }, { ariaLabel: 'Take a point from: ' + s }), more = btn('+', () => { A.points[i]++; draw(); }, { ariaLabel: 'Add a point to: ' + s }); return { i, v, less, more, box: el('div', { className: 'pts' }, el('span', { textContent: s }), el('div', {}, less, v, more)) }; });
    const draw = () => { const k = F.points - spent(); left.replaceChildren(...Array.from({ length: F.points }, (_, i) => el('i', { className: i < k ? 'on' : '' })), ' ' + (k ? plural(k, 'point') + ' left' : 'All points spent')); rows.forEach(r => { r.v.textContent = A.points[r.i]; r.less.disabled = !A.points[r.i]; r.more.disabled = !k; }); };
    page(2, no || maybe ? 'What support would make it possible?' : 'What support matters most to you?', el('p', { textContent: `You have ${F.points} points. Put more on what you need most. The room’s totals show the technical team where to begin.` }), left, rows.map(r => r.box), foot('Continue', () => ask(3), 1)); draw();
  } else page(3, 'Tell the technical team more',
    A.interest < 2 ? field('topic', 'Which course and concept would you show in 3D?', 160, 0, 'For example: Operations, how a warehouse layout affects picking time.') : null,
    field('need', 'What kind of technical support would you need?', 1000, 4), field('name', 'Your name (optional)', 60, 0, 'Add it if you would like someone to follow up.'),
    el('p', { className: 'fine', style: 'margin-top:14px', textContent: 'The room sees only totals. Your name and what you type go to the presenter, who may share them with the technical team. They are kept on this website’s server until the presenter deletes them.' }), foot(A.id ? 'Update my answer' : 'Finish and see my plan', submit, 2));
}
async function submit() {
  const b = $('next'); b.disabled = true; $('err2').textContent = '';
  try { const t = await post('answer', { code, ...A }); A.id = t.id; store.set(code, A); done(t); } catch (e) { b.disabled = false; $('err2').textContent = e.message; }
}
function done(t) {
  const l = F.lengths[A.length], yes = A.interest < 2, live = el('div'), h = el('h2', { textContent: yes ? 'Your class plan' : A.interest === 2 ? 'Thank you. Take your time.' : 'Thank you for being direct', tabIndex: -1 });
  const show = t => live.replaceChildren(el('h3', { textContent: 'The room so far' }), el('p', { textContent: `${plural(t.planned, 'class plan')} from ${plural(t.n, 'answer')}, adding up to ${hours(t.minutes)} of 3D teaching.` }), goalBar(t), el('p', { className: 'fine', textContent: goalText(t) }));
  const text = () => `${l.t}\n${A.topic ? 'Topic: ' + A.topic + '\n' : ''}${l.plan.map(p => p.join(': ')).join('\n')}`;
  $('form').replaceChildren(el('p', { className: 'badge', textContent: facultyBadge(A) }), h, ...(yes ? [el('p', { className: 'lead', textContent: l.t + (A.topic ? ': ' + A.topic : '') }), el('ul', { className: 'plan' }, l.plan.map(p => el('li', {}, el('b', { textContent: p[0] }), el('span', { textContent: p[1] }))))] : [el('p', { className: 'lead', textContent: A.interest === 2 ? 'A 15-minute concept demo in one class is an easy way to find out.' : 'What you wrote helps us see where 3D doesn’t earn its place.' })]), live,
    el('div', { className: 'foot' }, yes ? btn('Copy my plan', e => navigator.clipboard.writeText(text()).then(() => e.target.textContent = 'Copied', () => e.target.textContent = 'Copying is blocked here')) : null, btn('Change my answer', () => { clearInterval(timer); ask(0); })));
  show(t); scrollTo(0, 0); h.focus({ preventScroll: true }); clearInterval(timer); timer = setInterval(() => document.hidden || post('totals', { code }).then(show).catch(e => { if (e.status === 403) clearInterval(timer); }), 5000);
}
$('f-code').addEventListener('submit', e => { e.preventDefault(); begin($('code').value); });

/* ---- the presenter's screens ---- */
let key = '', D = null, priv = false, scene = false, wasPlanned = 0, sure = 0;
$('f-key').addEventListener('submit', async e => { e.preventDefault(); key = $('key').value; $('err').textContent = ''; try { D = await post('admin', { key }); $('key').value = ''; $('door').hidden = true; $('desk').hidden = false; wasPlanned = D.planned; build(); setInterval(() => act(), 3000); } catch (x) { $('err').textContent = x.message; } });
async function act(what) { try { D = await post('admin', { key, do: what }); $('net').textContent = D.saved ? '' : 'Answers are not being saved to disk. Download them before you leave.'; draw(); } catch (e) { $('net').textContent = e.message; } }
const link = () => location.href.split('#')[0] + '#' + D.code;
function build() {
  $('desk').replaceChildren(
    el('div', { className: 'deskbar' }, btn('', () => act(D.open ? 'close' : 'open'), { id: 'd-open', className: 'go' }), btn('Private: support requests', () => { priv = !priv; draw(); }, { id: 'd-priv', ariaPressed: 'false' }), btn('Copy the poll link', e => navigator.clipboard.writeText(link()).then(() => { e.target.textContent = 'Copied'; setTimeout(() => e.target.textContent = 'Copy the poll link', 1500); }, () => {})), el('span', { id: 'net', role: 'status' })),
    el('div', { id: 'pub', className: 'stage live' }, el('div', { className: 'scene' }, el('canvas', { id: 'scene', role: 'img', ariaLabel: '3D room. One person appears for each class plan.' }), el('p', { id: 'flag', textContent: 'Each person here is one faculty class plan' })), el('div', { className: 'side', id: 'd-side' })),
    el('div', { id: 'd-list', className: 'wrap', hidden: true }));
  $('d-list').hidden = true; scene = Shop.start($('scene'), { live: true, steps: [], onPick() {}, onPoint() {} }); if (scene) { Shop.set([1, 1, null, null], 0); Shop.goTo(0, 5.2, 0); if (document.fonts) document.fonts.ready.then(draw); } draw();
}
function draw() {
  $('d-open').textContent = D.open ? 'Close the poll' : D.n ? 'Reopen the poll' : 'Open the poll'; $('d-priv').textContent = priv ? 'Back to the room’s screen' : 'Private: support requests'; $('d-priv').ariaPressed = String(priv); $('pub').hidden = priv; $('d-list').hidden = !priv; Shop.pause(priv);
  if (priv) return list();
  const q = qrcode(0, 'M'); q.addData(link()); q.make();
  const qr = el('div'); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true, alt: 'QR code for the poll' });
  $('d-side').replaceChildren(
    D.open ? el('div', { className: 'join' }, qr.firstElementChild, el('div', {}, el('h3', { textContent: 'Scan to answer' }), el('p', { className: 'fine', textContent: location.host.replace('www.', '') + location.pathname }), el('div', { className: 'code', textContent: D.code }))) : el('p', { textContent: D.n ? 'The poll is closed.' : 'The poll is not open yet. Press “Open the poll” to show the QR code.' }),
    el('div', {}, el('div', { className: 'num', textContent: D.planned }), el('h3', { textContent: `of ${D.n} would teach a class in 3D` }), goalBar(D), el('p', { className: 'fine', textContent: `${goalText(D)}. Together: ${hours(D.minutes)} of 3D teaching, counting “Several sessions” as 3 hours.` })),
    el('div', {}, el('h3', { textContent: 'Would you use it?' }), bars(F.interest, D.interest)), el('div', {}, el('h3', { textContent: 'Where to start' }), bars(F.lengths.map(l => l.t), D.lengths)), el('div', {}, el('h3', { textContent: 'Support points' }), bars(F.support, D.support)));
  if (!scene) return;
  const yes = D.answers.filter(a => a.interest < 2).slice(-42), people = yes.map((a, i) => { const row = Math.floor(i / 7), x = (i % 7 ? (i % 2 ? 1 : -1) * Math.ceil((i % 7) / 2) : 0) * 1.15 + (row % 2 ? 0.4 : 0); return { id: a.at % 1e9 * 10 + i % 10, name: '', x, z: 1.4 - row * 0.8, yaw: 0, hand: false }; });
  Shop.crowd(people); if (D.planned > wasPlanned) people.slice(-Math.min(6, D.planned - wasPlanned)).forEach(p => Shop.react(p.id, '👏')); wasPlanned = D.planned;
  Shop.show({ k: 'text', title: D.planned ? `${D.planned} ${D.planned === 1 ? 'class' : 'classes'} planned in 3D` : 'Would you teach with 3D?', lines: D.planned ? [`${hours(D.minutes)} of 3D teaching between us.`, goalText(D) + '.'] : ['Start with a 15-minute concept demo, or go longer.', 'Scan the code to answer.'] });
}
function list() {
  if ($('d-list').dataset.n === JSON.stringify(D.answers)) return; $('d-list').dataset.n = JSON.stringify(D.answers);
  $('d-list').replaceChildren(el('h2', { textContent: 'Support requests' }), el('p', { textContent: 'Names and comments appear only here. Don’t show this screen to the room.' }),
    el('div', { className: 'foot', style: 'margin:0 0 24px' }, btn('Download as a spreadsheet (CSV)', csv, { className: 'go', disabled: !D.n }), btn('Delete all answers', e => { if (!sure) { e.target.textContent = `Delete ${plural(D.n, 'answer')} for good?`; sure = setTimeout(() => { sure = 0; if (e.target.isConnected) e.target.textContent = 'Delete all answers'; }, 5000); return; } clearTimeout(sure); sure = 0; wasPlanned = 0; act('clear'); }, { disabled: !D.n })),
    el('h3', { textContent: 'Points from the whole room' }), ...bars(F.support, D.support),
    D.n ? el('div', { style: 'margin-top:24px' }, [...D.answers].reverse().map(a => el('div', { className: 'req' }, el('h3', { textContent: a.name || 'No name given' }), el('p', { className: 'fine', textContent: F.interest[a.interest] + (a.length === null ? '' : ' · ' + F.lengths[a.length].t) }), a.topic ? el('p', { textContent: (a.interest < 2 ? 'Topic: ' : a.interest === 2 ? 'Wants to see: ' : 'Poor fit because: ') + a.topic }) : null, a.need ? el('p', { textContent: 'Support: ' + a.need }) : null, a.points.some(Boolean) ? el('p', { className: 'fine', textContent: a.points.map((p, i) => p ? `${F.support[i]} (${p})` : '').filter(Boolean).join(', ') }) : null))) : el('p', { textContent: 'No answers yet.' }));
}
function csv() {
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };   // a leading = or + would run as a formula in Excel
  const rows = [['Time', 'Name', 'Would use it', 'Start with', 'Course and concept, or reason', 'Support needed', ...F.support.map(s => 'Points: ' + s)], ...D.answers.map(a => [new Date(a.at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }), a.name, F.interest[a.interest], a.length === null ? '' : F.lengths[a.length].t, a.topic, a.need, ...a.points])];
  const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); el('a', { href: u, download: 'faculty-3d-poll.csv' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const h = location.hash.slice(1); if (/^\d{4}$/.test(h)) { $('code').value = h; begin(h); }
}
