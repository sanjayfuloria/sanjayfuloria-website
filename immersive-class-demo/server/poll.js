// The faculty poll. Answers are kept in one file on this server until the presenter deletes them.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { facultyTotals, facultyAnswer } = require('../faculty-poll.js');
const MAX = 300;

module.exports = ({ sameKey, blocked, miss, json, clean }) => {
  const dir = process.env.STATE_DIRECTORY || process.env.POLL_DIR || '', file = dir && path.join(dir, 'faculty-poll.json');
  const fresh = () => ({ code: String(crypto.randomInt(1000, 10000)), open: false, answers: {} });
  let P = fresh(), saved = !!file, writing = false, again = false;
  if (file && fs.existsSync(file)) try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); if (d && d.code && d.answers) P = d; } catch (e) { console.error('Could not read the saved poll:', e.message); try { fs.renameSync(file, file + '.unreadable-' + Date.now()); } catch { /* keep going */ } }
  // one write at a time, to a second file that then takes the first one's place, so a crash can't leave half a file
  async function save() {
    if (!file) return; if (writing) { again = true; return; } writing = true;
    do { again = false; try { await fs.promises.writeFile(file + '.new', JSON.stringify(P), { mode: 0o600 }); await fs.promises.rename(file + '.new', file); saved = true; } catch (e) { saved = false; console.error('Could not save the poll:', e.message); } } while (again);
    writing = false;
  }
  const totals = () => ({ open: P.open, ...facultyTotals(Object.values(P.answers)) });
  return async (at, b, ip, res) => {
    if (blocked(ip)) return json(res, 429, { error: 'Too many tries. Wait a minute.' });
    if (at === '/poll/admin') {
      if (!sameKey(b.key)) { miss(ip); return json(res, 403, { error: 'That presenter key isn’t right.' }); }
      if (b.do === 'open') P.open = true; else if (b.do === 'close') P.open = false; else if (b.do === 'clear') P = fresh();
      if (b.do) await save();
      return json(res, 200, { ...totals(), code: P.code, saved, answers: Object.values(P.answers).sort((x, y) => x.at - y.at) });
    }
    if (String(b.code) !== P.code) { miss(ip); return json(res, 403, { error: 'That code isn’t right. Check the code on the main screen.' }); }
    if (at === '/poll/totals') return json(res, 200, totals());
    if (at === '/poll/answer') {
      if (!P.open) return json(res, 409, { error: 'The poll isn’t open just now.' });
      const a = facultyAnswer(b, clean); if (!a) return json(res, 400, { error: 'Something is missing. Please check your answers.' });
      const mine = typeof b.id === 'string' && Object.hasOwn(P.answers, b.id), id = mine ? b.id : crypto.randomBytes(12).toString('hex');
      if (!mine && Object.keys(P.answers).length >= MAX) return json(res, 503, { error: 'The poll is full.' });
      P.answers[id] = { ...a, at: mine ? P.answers[id].at : Date.now() }; await save();
      return json(res, 200, { id, ...totals() });
    }
    json(res, 404, {});
  };
};
