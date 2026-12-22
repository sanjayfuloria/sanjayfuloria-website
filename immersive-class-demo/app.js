{
applyEdition(SRC, BOTS, EDITION);
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const link = k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

/* ---- views ---- */
const VIEWS = ['shop', 'chat', 'devices', 'cost', 'evidence'];
function show() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'shop';
  VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? (a.setAttribute('aria-current', 'page'), a.parentNode.scrollLeft = a.offsetLeft - 60) : a.removeAttribute('aria-current'));
  Shop.pause(v !== 'shop'); scrollTo(0, 0);
}

/* ---- immersive case ---- */
let picks = [], step = 0, runs = store.get('runs', []);
const base = runCase(CASE, []);
const label = p => p.map((o, i) => CASE.steps[i].opts[o].t).join(', ');
function drawShop() {
  const nav = `<div class="steps" role="group" aria-label="Decisions">${['Light', 'Sound', 'Layout', 'Offer', 'Result'].map((t, i) => `<button data-step="${i}" aria-pressed="${i === step}" ${i > picks.length ? 'disabled style="opacity:.45"' : ''}>${t}</button>`).join('')}</div>`;
  const s = CASE.steps[step];
  if (s) {
    $('panel').innerHTML = nav + `<h2>${s.q}</h2>` + (step ? '' : '<p>You advise a handloom shop with 100 visitors and 12 buyers a day. Make four decisions and watch the shop change.</p>') +
      s.opts.map((o, i) => `<button class="opt" data-pick="${i}" aria-pressed="${picks[step] === i}">${o.t}<span>${o.why}</span></button>`).join('');
  } else {
    const r = runCase(CASE, picks), d = r.profit - base.profit;
    const row = (n, a, b) => `<span>${n}</span><i>${a}</i><b>${b}</b>`;
    $('panel').innerHTML = nav + `<div><p>Daily profit before rent and wages</p><div class="big">${inr(r.profit)}</div><p>${d >= 0 ? 'Up' : 'Down'} ${inr(Math.abs(d))} from ${inr(base.profit)}</p></div>
      <div class="kv">${row('', 'Before', 'Now')}${row('Buyers a day', Math.round(base.buyers), Math.round(r.buyers))}${row('Sales a day', inr(base.sales), inr(r.sales))}${row('Minutes in shop', base.dwell, r.dwell.toFixed(1))}${row('Cost of changes', '₹0', inr(r.day))}</div>
      <div class="acts"><button class="go" id="save">Save this run</button><button id="again">Start again</button></div>`;
  }
  Shop.set(picks, step);
}
function pick(i) { if (step > 3) return; picks[step] = i; step++; drawShop(); }
function drawAfter() {
  const max = Math.max(base.profit, ...runs.map(r => runCase(CASE, r.p).profit));
  const all = [{ n: 'The shop today', p: [] }, ...runs], best = Math.max(...all.map(r => runCase(CASE, r.p).profit));
  $('after').innerHTML = `<h2>Compare teams on profit, not footfall</h2>` + all.map((r, i) => {
    const v = runCase(CASE, r.p).profit;
    return `<div class="bar ${v === best && i ? 'top' : ''}"><span>${esc(r.n)}<small>${r.p.length ? label(r.p) : 'No changes'}</small></span><div><i style="width:${Math.max(1, v / max * 100)}%"></i></div><b>${inr(v)}</b></div>`;
  }).join('') + `<p class="row">${runs.length ? '<button id="wipe">Clear saved runs</button>' : '<span class="fine">Save a run and it appears here. Up to eight teams can be compared in this browser.</span>'}</p>
  <h2>Then argue it from four chairs</h2><p>Give each group a role and ten minutes to prepare. IE’s climate case follows the same shape: an experience, then the decision makers, then a role-based debate.</p>
  <div class="roles">${CASE.roles.map(r => `<div><h3>${r.r}</h3><p>${r.b}</p><p class="ask">${r.q}</p></div>`).join('')}</div>`;
}
$('v-shop').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pick) pick(+b.dataset.pick);
  else if (b.dataset.step) { step = +b.dataset.step; drawShop(); }
  else if (b.id === 'save') { runs = [...runs, { n: 'Team ' + (runs.length ? +runs.at(-1).n.slice(5) + 1 : 1), p: [...picks] }].slice(-8); store.set('runs', runs); drawAfter(); b.textContent = 'Saved below'; b.disabled = true; }
  else if (b.id === 'again') { picks = []; step = 0; drawShop(); }
  else if (b.id === 'wipe') { runs = []; store.set('runs', runs); drawAfter(); }
  else if (b.id === 'reset-view') Shop.home();
  else if (b.id === 'snd') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Turn sound off' : 'Turn sound on'; Shop.sound(on); }
  else if (b.id === 'vr') Shop.enterVR().catch(() => $('vrnote').textContent = 'The headset refused to start VR. Reload the page and try again.');
});
document.querySelectorAll('.pad button').forEach(b => {
  const k = b.dataset.m; b.addEventListener('pointerdown', () => Shop.press(k, 1));
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => Shop.press(k, 0));
  b.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && Shop.press(k, 1)); b.addEventListener('keyup', () => Shop.press(k, 0)); b.addEventListener('blur', () => Shop.press(k, 0));
});

/* ---- chatbot ---- */
let bot = 'desk'; const logs = {};
const say = (who, html, cls = '') => logs[bot].push({ who, html, cls });
function drawChat() {
  if (!logs[bot]) { logs[bot] = []; say('bot', esc(BOTS[bot].hello)); }
  const B = BOTS[bot];
  $('bots').innerHTML = Object.entries(BOTS).map(([k, b]) => `<button data-bot="${k}" aria-pressed="${k === bot}">${b.name}</button>`).join('');
  $('log').innerHTML = logs[bot].map(m => `<div class="msg ${m.who === 'me' ? 'me' : m.cls}">${m.html}</div>`).join('');
  $('log').scrollTop = 1e6;
  $('tries').innerHTML = B.tries.map(t => `<button data-try="${esc(t)}">${esc(t)}</button>`).join('');
}
const why = rows => $('why').innerHTML = '<dl>' + rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') + '</dl>';
function ask(t) {
  t = t.trim(); if (!t) return;
  say('me', esc(t));
  const B = BOTS[bot], r = findAnswer(B.kb, t);
  if (!r) { say('bot', esc(B.handoff), 'no'); why([['Decision', 'No approved answer was close enough'], ['What it did', 'Declined, and pointed to a person'], ['Why it matters', 'A wrong answer about fees or marks costs more than a slow one']]); }
  else {
    let a = r.e.a;
    if (a === '@run') a = picks.length === 4 ? `Your last plan was: ${label(picks)}. It made ${inr(runCase(CASE, picks).profit)} a day, against ${inr(base.profit)} before. Which one choice would you change first, and why?` : 'You haven’t finished a run yet. Make all four choices in the shop, then ask me again.';
    say('bot', esc(a) + (r.e.s ? `<br>${link(r.e.s)}` : '') + (r.e.more ? `<br><button data-more="${B.kb.indexOf(r.e)}">Give me a hint</button>` : ''));
    why([['Decision', 'Found an approved answer'], ['Words it matched', esc(r.hit.join(', '))], ['Share of the question recognised', Math.round(r.cover * 100) + '%'], ['Source', r.e.s ? link(r.e.s) : 'Case notes written for this demo'], ...(r.e.more ? [['Teaching rule', 'Ask a question first. Explain only when the student asks for a hint.']] : [])]);
  }
  drawChat();
}
$('v-chat').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.bot) { bot = b.dataset.bot; why([['Who it serves', BOTS[bot].who], ['Approved answers', BOTS[bot].kb.length]]); drawChat(); }
  else if (b.dataset.try) ask(b.dataset.try);
  else if (b.dataset.more) { say('bot', esc(BOTS[bot].kb[+b.dataset.more].more)); drawChat(); }
});
$('ask').addEventListener('submit', e => { e.preventDefault(); ask($('q').value); $('q').value = ''; });

/* ---- devices ---- */
const DEV = [
  ['This demo', 'No headset', 'Any recent laptop or phone with a browser. It also has a VR mode for a headset, once the app is on a web address.'],
  ['Chatbot', 'No headset', 'A phone is enough. Nothing to buy for students.'],
  ['AR overlays in class', 'Optional', 'Most recent phones can show AR models. The Quest 3S also overlays objects on the real room.'],
  ['Immersive class, students together in one 3D space', 'Headset required', 'One Meta Quest 3S per student in the session. IE’s own campus asks for a headset each and holds up to 70 people.'],
  ['WOW Room style teaching', 'No headset', 'Students join by webcam. The institute needs a video wall, cameras and a control computer.'],
];
$('devs').innerHTML = DEV.map(([a, t, b]) => `<div class="dev"><h3>${a}</h3><p class="tag ${t === 'Headset required' ? 'yes' : 'no'}">${t}</p><p>${b}</p></div>`).join('');
const FLAGS = [
  ['Don’t buy the Quest 2', 'IE built its programme on it, but its last software update is expected in early 2027.', 'xrs'],
  ['Meta has stopped selling business headsets', 'Institutes now buy the consumer Quest 3 or 3S. Meta’s management tool has been free since February 2026 but is only maintained until January 2030. We could not confirm that it is offered in India, so ask before you order.', 'hms'],
  ['VR meeting platforms are closing', 'Meta shut Horizon Workrooms in February 2026, and ENGAGE XR announced a liquidation in September 2026. Avoid multi-year licences, and own your scenario files.', 'engage'],
  ['Arthur, IE’s platform, publishes no price', 'The budget uses Frame’s public prices instead. Ask Arthur for a quote if you want what IE used.', 'frame'],
  ['Plan for people who can’t use a headset', 'Some students get motion sickness, and some conditions rule VR out. Keep sessions short and always offer the browser version.', null],
  ['Shared headsets need a routine', 'Clean the face cover between users, charge overnight and use shared accounts. IE lends headsets for seven days at a time.', 'ieLoan'],
];
$('flags').innerHTML = FLAGS.map(([a, b, s]) => `<div class="flag"><h3>${a}</h3><p>${b} ${s ? link(s) : ''}</p></div>`).join('');

/* ---- cost ---- */
let plan = 0, edits = store.get('edits', {});
const rows = () => ITEMS.map(i => { const e = edits[plan + i.id] || {}; return { ...i, q: e.q ?? i.q[plan], lo: e.lo ?? i.lo, hi: e.hi ?? i.hi }; });
const range = (a, b) => Math.round(a) === Math.round(b) ? inr(a) : `${inr(a)} to ${inr(b)}`;
const lr = ([a, b]) => b < 1e7 ? `₹${(a / 1e5).toFixed(1)} to ${(b / 1e5).toFixed(1)} lakh` : `${lakh(a)} to ${lakh(b)}`;
function drawTotals() {
  const r = rows(), t = budget(r, Math.min(50, Math.max(0, +$('cont').value || 0)));
  $('totals').innerHTML = `<p class="main">First year, all in<b>${lr(t.first)}</b></p><p>Set-up, once<b>${lr(t.once)}</b></p><p>Running, each year<b>${lr(t.year)}</b></p>`;
  r.forEach(i => { const c = $('r-' + i.id); if (c) { c.textContent = i.q ? range(i.q * i.lo, i.q * i.hi) : 'Not in this plan'; c.parentNode.className = i.q ? '' : 'off'; } });
}
function drawCost() {
  const first = PLANS.map((_, j) => budget(ITEMS.map(i => ({ ...i, q: i.q[j] })), 10).first);
  $('cost-h').textContent = `Start in the browser for about ₹${Math.round(first[0][0] / 1e5)} to ${Math.round(first[0][1] / 1e5)} lakh; a headset lab is about ₹${Math.round(first[1][0] / 1e5)} to ${Math.round(first[1][1] / 1e5)} lakh`;
  $('plans').innerHTML = PLANS.map(([n, d], i) => `<button data-plan="${i}" aria-pressed="${i === plan}">${n}<span>${d}</span></button>`).join('');
  const r = rows(), L = ['Item', 'Quantity', 'Low ₹ each', 'High ₹ each', 'Range', 'Basis'];
  const tr = i => `<tr><td>${i.n}</td>${['q', 'lo', 'hi'].map((k, n) => `<td data-l="${L[n + 1]}"><input id="${k}-${i.id}" type="number" min="0" value="${i[k]}" aria-label="${L[n + 1]}: ${i.n}"></td>`).join('')}<td data-l="Range" id="r-${i.id}"></td><td data-l="Basis">${i.s ? link(i.s) : 'Our estimate'}</td></tr>`;
  document.querySelector('#tbl tbody').innerHTML = `<tr class="grp"><td colspan="6">Set-up, once</td></tr>${r.filter(i => !i.y).map(tr).join('')}<tr class="grp"><td colspan="6">Running, each year</td></tr>${r.filter(i => i.y).map(tr).join('')}`;
  drawTotals();
}
$('plans').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { plan = +b.dataset.plan; drawCost(); } });
$('tbl').addEventListener('input', e => { const [k, id] = e.target.id.split('-'); (edits[plan + id] ??= {})[k] = Math.max(0, +e.target.value || 0); store.set('edits', edits); drawTotals(); });
$('cont').addEventListener('input', drawTotals);
$('undo').addEventListener('click', () => { ITEMS.forEach(i => delete edits[plan + i.id]); $('cont').value = 10; store.set('edits', edits); drawCost(); });
$('notes').innerHTML = `<h3>How the figures were worked out</h3>
  <p>Dollar prices use ₹${USD_INR} to the dollar, the rate on 21 December 2026. Headset prices are Indian retail listings, which we assume include GST. GST on professional services and most other rows is not added.</p>
  <p>AI usage assumes 2,000 tokens in and 400 out per message. The low figure is Claude Haiku 5.5 and the high figure is Claude Opus 5.6, each with 18% GST. The browser and lab plans allow 50,000 messages a year, about 100 for each of 500 students.</p>
  <p>The wall area copies IE’s 45 square metres, or 484 square feet. A smaller wall costs proportionally less: change the quantity.</p>
  <p>If you would rather buy an admissions system, Meritto lists $8,000 to $55,000 a year (about ₹7.4 to 50.8 lakh), with AI assistants as an add-on. ${link('meritto')}</p>`;

/* ---- evidence ---- */
$('ev').innerHTML = EDITION.evidence.map(([a, t, b, s]) => `<div class="dev"><h3>${a}</h3><p class="tag ${t.startsWith('Not') ? 'yes' : 'no'}">${t}</p><p>${b}<br>${s.map(link).join(' · ')}</p></div>`).join('');
$('srcs').innerHTML = Object.keys(SRC).map(k => `<li>${link(k)}</li>`).join('');

$('lead').textContent = EDITION.lead;

/* ---- start ---- */
if (!Shop.start($('scene'), { steps: CASE.steps, onPick: pick })) { $('scene').hidden = true; $('noscene').hidden = false; document.querySelector('.tools').hidden = true; }
Shop.vrReady().then(ok => { $('vr').hidden = !ok; $('vrnote').textContent = ok ? 'VR is available on this device: choose Enter VR, then point and pull the trigger.' : 'To use VR, open the app’s web address in a Quest headset’s browser.'; });
drawShop(); drawAfter(); drawChat(); drawCost(); why([['Who it serves', BOTS[bot].who], ['Approved answers', BOTS[bot].kb.length]]);
addEventListener('hashchange', show); show();
}
