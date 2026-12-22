/* The faculty poll's questions and sums. Used by faculty.js in the browser and by server/poll.js. Edit the words here. */
const FACULTY = {
  interest: ['Yes, this term', 'Yes, in a later term', 'Maybe, I need to see more', 'Not for my course'],
  lengths: [
    { t: '15-minute 3D concept demo', d: 'One idea shown inside a class you already teach. A good first step.', min: 15, badge: 'Concept demonstrator', plan: [['0 to 2 min', 'Ask the question the scene will answer'], ['2 to 9 min', 'Walk the class through the 3D scene'], ['9 to 12 min', 'Take a vote and apply the top answer'], ['12 to 15 min', 'Link what happened back to the concept']] },
    { t: '30-minute guided activity', d: 'A demo, plus time for students to decide and compare.', min: 30, badge: 'Activity designer', plan: [['0 to 5 min', 'Set up the case and the question'], ['5 to 17 min', 'Walk through the scene and vote on two decisions'], ['17 to 25 min', 'Students compare results in pairs'], ['25 to 30 min', 'Link the results back to the concept']] },
    { t: 'Full 60-minute session', d: 'The whole case taught in 3D, ending in a debate.', min: 60, badge: 'Session lead', plan: [['0 to 10 min', 'Set up the case and let everyone explore'], ['10 to 30 min', 'Take four decisions as a class'], ['30 to 45 min', 'Debate the results in roles'], ['45 to 60 min', 'Discuss how to test this in the real world']] },
    { t: 'Several sessions', d: 'A series that runs through the course.', min: 180, badge: 'Programme lead', plan: [['First', 'A 15-minute concept demo, to learn what works'], ['Next', 'A full session built around one case'], ['Then', 'Students lead the debate in the 3D room'], ['After', 'Compare results with a class taught the usual way']] },
  ],
  maybe: 'Explorer', no: 'Critical friend',
  support: ['Building a 3D scene for my topic', 'Setting up laptops, phones or headsets', 'Training and a practice run', 'A technical person in the room', 'Internet and sound in the classroom', 'Linking it to our LMS or assessment'],
  points: 5,
  goals: [3, 5, 10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300],
};
const facultyBadge = a => a.interest === 3 ? FACULTY.no : a.interest === 2 ? FACULTY.maybe : FACULTY.lengths[a.length].badge;
/* Only totals: no names, topics or requests. This is all that the room can see. */
function facultyTotals(list) {
  const t = { n: list.length, interest: [0, 0, 0, 0], lengths: [0, 0, 0, 0], support: FACULTY.support.map(() => 0), minutes: 0 };
  for (const a of list) { t.interest[a.interest]++; a.points.forEach((p, i) => t.support[i] += p); if (a.interest < 2) { t.lengths[a.length]++; t.minutes += FACULTY.lengths[a.length].min; } }
  t.planned = t.interest[0] + t.interest[1]; t.goal = FACULTY.goals.find(g => g > t.planned) || t.planned + 100; return t;
}
/* Tidies one answer, or returns null if a needed part is missing. clean(text, max) removes control characters. */
function facultyAnswer(b, clean) {
  const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n; if (!whole(b.interest, 4)) return null;
  if (b.interest < 2 && !whole(b.length, 4)) return null;
  const points = FACULTY.support.map((_, i) => whole((b.points || [])[i], FACULTY.points + 1) ? b.points[i] : 0); if (points.reduce((x, y) => x + y, 0) > FACULTY.points) return null;
  return { interest: b.interest, length: b.interest < 2 ? b.length : null, points, topic: clean(b.topic, 160), need: clean(b.need, 1000), name: clean(b.name, 60) };
}
if (typeof module !== 'undefined') module.exports = { FACULTY, facultyBadge, facultyTotals, facultyAnswer };
