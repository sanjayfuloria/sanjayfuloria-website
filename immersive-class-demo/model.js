/* Pure functions: the case model, the chatbot's search, the budget sums. Tested in tests/. */
function runCase(C, picks) {
  const b = C.base;
  let dwell = b.dwell, conv = b.conv, bill = b.bill, day = 0, disc = 0;
  C.steps.forEach((s, i) => {
    const o = s.opts[picks[i]];
    if (!o) return;
    dwell *= o.dwell; conv *= o.conv; bill *= o.bill; day += o.day; disc = o.disc || disc;
  });
  if (picks[1] === 0 && picks[3] === 1) conv *= 0.92; // loud music drowns the weaver stories
  if (picks[0] === 1 && picks[2] === 1) conv *= 1.05; // touch works better when the weave is visible
  const buyers = b.visitors * conv;
  const sales = buyers * bill * (1 - disc);
  const profit = sales - buyers * bill * b.costShare - day;
  return { dwell, conv, buyers, sales, profit, day };
}

const STOP = new Set('a an and are as at be but by can could do does for from get give have how i if in is it just me my of on or our should so tell that the their there this to us was we what when where which who will with would you your did'.split(' '));
const words = t => t.toLowerCase().replace(/[^a-z0-9% ]+/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
const near = (a, b) => a === b || (a.length > 4 && b.length > 4 && (a.startsWith(b.slice(0, -1)) || b.startsWith(a.slice(0, -1))));

/* Rare words count for more. Returns null when too little of the question is recognised. */
function findAnswer(kb, text) {
  const qs = [...new Set(words(text))];
  if (!qs.length) return null;
  const keys = kb.map(e => words(e.k));
  const weight = w => { const n = keys.filter(k => k.some(x => near(x, w))).length; return n ? Math.log(1 + kb.length / n) : 0; };
  let best = null;
  kb.forEach((e, i) => {
    const hit = qs.filter(w => keys[i].some(x => near(x, w)));
    const score = hit.reduce((s, w) => s + weight(w), 0);
    if (!best || score > best.score) best = { e, score, hit };
  });
  const cover = best.hit.length / qs.length;
  return best.hit.length && cover >= 0.34 ? { ...best, cover } : null;
}

function budget(rows, contingency) {
  const t = { once: [0, 0], year: [0, 0] };
  rows.forEach(r => { const g = r.y ? t.year : t.once; g[0] += r.q * r.lo; g[1] += r.q * r.hi; });
  const k = 1 + contingency / 100;
  const once = t.once.map(v => v * k), year = t.year.map(v => v * k);
  return { once, year, first: [once[0] + year[0], once[1] + year[1]] };
}

/* edition.js holds what differs between the faculty copy and the public copy. */
function applyEdition(sources, bots, ed) {
  Object.assign(sources, ed.sources);
  bots.desk = ed.desk;
  bots.plan.kb.push(...ed.planExtra.map(p => p.entry));
  bots.plan.tries.push(...ed.planExtra.map(p => p.ask));
}

const inr = n => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
const lakh = n => n >= 1e7 ? '₹' + (n / 1e7).toFixed(2) + ' crore' : '₹' + (n / 1e5).toFixed(1) + ' lakh';

if (typeof module !== 'undefined') module.exports = { runCase, findAnswer, budget, applyEdition, inr, lakh };
