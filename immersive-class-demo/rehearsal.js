/* Rehearsal: stands in for the server inside this page, with 14 simulated participants. */
function rehearsalRoom(name, got) {
  const NAMES = 'Aarav Diya Kabir Meera Rohan Ananya Farhan Lakshmi Joseph Priya Vikram Sana Arjun Nisha'.split(' ');
  const ASKS = ['Does this work for a small town shop?', 'Is the discount ever worth it?', 'How would we test this in a real store?'];
  const me = { id: 1, name, teacher: true, hand: false, x: -2.4, z: -2.3, yaw: 0 }, votes = new Map();
  const them = NAMES.map((n, i) => ({ id: i + 2, name: n, look: 'mwmwmwmwmwmwmw'[i], teacher: false, hand: false, x: -3.2 + (i % 7) * 1.05, z: 1 + Math.floor(i / 7) * 0.9, yaw: Math.PI }));
  const S = { picks: [], board: { k: 'text', title: 'Welcome', lines: ['The class will begin shortly.'] }, poll: null, mark: null };
  const pick = a => a[Math.floor(Math.random() * a.length)], people = () => got({ t: 'people', list: [me, ...them].map(p => ({ ...p })) });
  const poll = () => S.poll && { ...S.poll, counts: [0, 1, 2].map(i => [...votes.values()].filter(v => v === i).length) }, state = () => got({ t: 'state', picks: S.picks, board: S.board, poll: poll(), mark: S.mark });
  const timers = [setInterval(() => {
    const p = pick(them), r = Math.random();
    if (S.poll && S.poll.open) for (const q of them) if (!votes.has(q.id) && Math.random() < 0.3) { votes.set(q.id, pick([0, 1, 1, 1, 2])); got({ t: 'poll', poll: poll() }); }
    if (r < 0.35) { p.x = Math.max(-4.8, Math.min(4.8, p.x + Math.random() * 1.6 - 0.8)); p.z = Math.max(0.2, Math.min(5, p.z + Math.random() - 0.5)); p.yaw = Math.PI + Math.random() * 0.8 - 0.4; got({ t: 'move', m: { [p.id]: [p.x, p.z, p.yaw] } }); }
    else if (r < 0.5) got({ t: 'react', id: p.id, e: pick(['👏', '👍', '😮', '🤔']) });
    else if (r < 0.55) { p.hand = !p.hand; people(); }
    else if (r < 0.57) got({ t: 'ask', name: p.name, text: pick(ASKS) });
  }, 900)];
  setTimeout(() => { people(); state(); }, 0);
  const A = {
    scene(b) { S.picks = b.picks; state(); }, board(b) { S.poll = null; S.board = b; state(); },
    poll(b) { votes.clear(); S.poll = { q: b.q, opts: b.opts, open: true }; state(); }, close() { if (S.poll) { S.poll.open = false; got({ t: 'poll', poll: poll() }); } },
    mark(b) { got({ t: 'mark', at: b.at }); }, lower() { them.forEach(p => p.hand = false); people(); },
    gather() { them.forEach((p, i) => { p.x = -3.2 + (i % 7) * 1.05; p.z = 0.4 + Math.floor(i / 7) * 0.9; p.yaw = Math.PI; }); got({ t: 'move', m: Object.fromEntries(them.map(p => [p.id, [p.x, p.z, p.yaw]])) }); },
    remove(b) { const i = them.findIndex(p => p.id === b.id); if (i >= 0) them.splice(i, 1); people(); }, end() { timers.forEach(clearInterval); got({ t: 'end' }); },
  };
  return { act: b => A[b.t] && A[b.t](b), leave: () => timers.forEach(clearInterval) };
}
