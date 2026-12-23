/* The script of the demo class. Edit the words here; demo.js plays it.
   Each line: who speaks ('t' is the teacher, otherwise a participant's name), say, and optionally
   ch (starts a new part), board [title, ...points], ask (decision number), at (teacher's spot), view (visitor's spot), mark, react, music.
   say and board can be functions of c = {picks, mine, profit}: the choices so far, whether the visitor made the last one, and the daily profit. */
const DEMO_CLASS = {
  teacher: 'Prof. Anand',
  people: ['Diya', 'Kabir', 'Meera', 'Rohan', 'Ananya', 'Farhan', 'Lakshmi', 'Joseph', 'Priya', 'Vikram'],
  women: ['Diya', 'Meera', 'Ananya', 'Lakshmi', 'Priya'],   // which figure each one gets
  lines: lesson(),
};
function lesson() {
  const opt = (c, i) => CASE.steps[i].opts[c.picks[i]], run = p => runCase(CASE, p), start = run([]).profit;
  const choice = (c, i) => `${c.mine ? 'You chose' : 'The class chose'} “${opt(c, i).t}”. ${opt(c, i).why}`;
  const after = i => c => [opt(c, i).t, opt(c, i).why, `Profit now: ${inr(c.profit)} a day`];
  const offers = c => [0, 1].map(o => run([...c.picks.slice(0, 3), o]));
  return [
    { ch: 'Welcome', who: 't', at: [-2.4, -2.3], view: 'seat', board: ['Can a shop’s atmosphere raise its profit?', 'A 3D class in a handloom shop'], say: 'Welcome. I’m Professor Anand, and this handloom shop is our classroom today.' },
    { who: 't', board: ['The quiet handloom shop', '100 people walk in each day.', '12 of them buy.', `Profit: ${inr(start)} a day, before rent and wages`], say: `One hundred people walk in here each day. Only twelve buy. That leaves ${inr(start)} a day, before rent and wages.` },
    { who: 't', say: 'You are the adviser. We have four decisions to make. Each time, I’ll try your choice in the shop, and we’ll all see what changes.' },

    { ch: 'Light', who: 't', at: [-4.2, -1.7], view: [-1.9, 0.3, 1.06], mark: [-5.3, 1.75, -0.6], say: 'Look at the shelves beside me. Under these white tubes, every sari looks much the same.' },
    { who: 't', at: [-2.4, -2.3], view: 'seat', mark: null, ask: 0, say: 'So here is your first decision. How should the shop be lit?' },
    { who: 't', view: [-1.9, 0.3, 1.06], board: after(0), react: '😮', say: c => choice(c, 0) },
    { who: 'Diya', view: 'class', say: 'Professor, does lighting really change what people buy?' },
    { who: 't', view: 'seat', say: 'It changes what they can see. Our model assumes that better light keeps them looking longer. In a real shop, you would test that for two weeks.' },

    { ch: 'Sound', who: 't', board: ['Atmospherics', 'Philip Kotler used this word in 1973 for designing a space so that it affects buyers.'], say: 'In 1973, Philip Kotler gave this idea a name: atmospherics. It covers what buyers see, hear, smell and touch.' },
    { who: 't', ask: 1, say: 'Now close your eyes for a moment. What should shoppers hear?' },
    { who: 't', board: after(1), music: true, react: '👏', say: c => choice(c, 1) },
    { who: 't', music: true, say: 'Notice that sound costs almost nothing, yet it sets the pace of the whole shop.' },

    { ch: 'Layout', who: 't', at: [1.2, -2.3], view: [0, 3.4, 0], say: 'Third decision. Today every sari sits behind a counter, and staff must unfold each one.' },
    { who: 't', ask: 2, say: 'How should shoppers meet the fabric?' },
    { who: 't', view: [0, 4.6, 0], board: after(2), react: '👍', say: c => choice(c, 2) },
    { who: 't', board: ['The feeling of ownership', 'Peck and Shu (2009): touching an object can make it feel more like your own.'], say: 'Researchers Joann Peck and Suzanne Shu reported in 2009 that touching an object can make people feel it is already theirs.' },

    { ch: 'Offer', who: 't', at: [-2.4, -2.3], view: 'seat', ask: 3, say: 'Last decision. What gets people to buy today?' },
    { who: 't', board: after(3), react: '🤔', say: c => choice(c, 3) },
    { who: 'Kabir', view: 'class', say: 'Why not always give thirty percent off? More people would buy.' },
    { who: 't', view: 'seat', board: c => { const [d, s] = offers(c); return ['Buyers are not profit', `30% off: ${Math.round(d.buyers)} buyers, ${inr(d.profit)} a day`, `Weaver story cards: ${Math.round(s.buyers)} buyers, ${inr(s.profit)} a day`]; }, say: c => { const [d, s] = offers(c); return `You are right, more people would. With your other choices, the discount brings ${Math.round(d.buyers)} buyers and ${inr(d.profit)}. Story cards bring only ${Math.round(s.buyers)} buyers, but ${inr(s.profit)}.`; } },
    { who: 't', say: 'The discount takes three quarters of what the owner keeps on each sale. A full shop can still be a poor shop.' },

    { ch: 'Result', who: 't', react: '👏', board: c => [`${inr(c.profit)} a day`, `It was ${inr(start)} before your changes.`, 'Which decision mattered most? How would you find out?'], say: c => c.profit > start ? `Here is your result. The shop now makes ${inr(c.profit)} a day. It was ${inr(start)} when you walked in.` : `Here is your result. The shop now makes ${inr(c.profit)} a day. That is no better than the ${inr(start)} it made when you walked in, so there is plenty to discuss.` },
    { who: 't', say: 'I made these numbers up for teaching. What matters is how you would check them in a real shop.' },

    { ch: 'Debate', who: 't', board: ['Whose plan is it?', 'Weaver cooperative: What does a discount do to us?', 'Shop owner: Who pays the rent this month?'], say: 'A plan also has to survive the people it touches. Meera, speak for the weavers. Rohan, speak for the owner.' },
    { who: 'Meera', view: 'class', say: 'We supply the shop. A discount today becomes a lower buying price for us tomorrow.' },
    { who: 'Rohan', view: 'class', say: 'I carry the rent and the stock. I need cash this month, not a nicer shop.' },
    { who: 't', view: 'seat', react: '👏', board: ['Your task', 'Find one plan that the weavers and the owner can both accept.', 'What would each of them have to give up?'], say: 'Both are right about their own problem. Your task is to find a plan that both can accept. Thank you for joining the class.' },
  ];
}
/* How a line is read aloud, and the name of its recording in demo-voice/. A line without a recording uses the browser's own voice.
   After changing any words, make the recordings again: see tools/record-demo.md. */
const demoSpoken = t => t.replace(/[“”]/g, '').replace(/₹([\d,]+)/g, (_, n) => n.replace(/,/g, '') + ' rupees').replace(/(\d+)%/g, '$1 percent');
const demoClip = (who, text) => { let h = 2166136261; for (const c of who + '|' + demoSpoken(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
if (typeof module !== 'undefined') module.exports = Object.assign(DEMO_CLASS, { demoSpoken, demoClip });
