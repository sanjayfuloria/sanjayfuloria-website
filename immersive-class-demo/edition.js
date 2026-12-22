/* Public edition: the applicant desk serves an invented school, and the evidence list covers published IE material only. */
const EDITION = {
  lead: 'Three small assistants: one for applicants, one for students and one for faculty planning. The applicant desk serves an invented school, so its programmes, dates and fees are samples.',
  sources: {},
  desk: {
    name: 'Applicant desk', who: 'Answers for an invented school',
    hello: 'Ask me about Sample Business School’s one-year and two-year programmes. The school is invented for this demo. I answer only from approved notes, and pass you to a person when I don’t know.',
    tries: ['I have 30 months of experience. Which programme?', 'When is the next deadline?', 'Which test scores do you accept?', 'Can I get a refund on my hostel fee?'],
    handoff: 'I don’t have an approved answer to that, so I won’t guess. In a live version this question would go to the admissions office along with our chat.',
    kb: [
      { k: 'which programme program choose difference between months experience 24 36 30 eligible one two year', a: 'With 24 to 36 months of full-time experience you can apply to either programme. Most people in that range choose the one-year programme. You need a separate form for each.' },
      { k: 'fresher freshers no experience graduate', a: 'Freshers can apply to the two-year programme. The one-year programme needs at least two years of full-time work.' },
      { k: 'deadline last date apply application cycle when close next', a: 'In this sample, the next round closes on the last day of the month. A live version would read the date from the admissions calendar.' },
      { k: 'test score scores exam cat gmat xat accept accepted valid entrance', a: 'This sample school accepts CAT, XAT and GMAT scores from the last two years.' },
      { k: 'fee fees cost tuition price', a: 'The sample fee is ₹12 lakh for the one-year programme and ₹18 lakh for two years, paid in three instalments.' },
      { k: 'scholarship scholarships financial aid waiver', a: 'The sample school offers merit scholarships, decided after the interview. There is no separate form.' },
      { k: 'interview city cities location hyderabad where', a: 'Interviews are held online, or in person in Hyderabad, Mumbai and Delhi.' },
      { k: 'contact phone email call office talk person human', a: 'In a live version I would connect you to the admissions office here, with this chat attached.' },
    ],
  },
  planExtra: [],
  evidence: [
    ['VR campus for blended programmes', 'Published 2023', 'Arthur, a VR meeting company, announced an “IE Immersive VR Campus” for lectures, workshops and group work in IE University’s blended programmes.', ['arthur', 'ieCampus']],
    ['Headsets for students', 'Published 2022', 'IE announced VR headsets for its students. Its immersive learning site describes seven-day loans of Quest 2 headsets from three campuses.', ['ieNews', 'ieLoan']],
    ['VR cases built in-house', 'Undated page', 'In “Eye in the Storm” students experience a hurricane, study the decision makers, then debate climate action in role. In “Sensory Marketing” they advise a café owner. The shop here borrows the teaching pattern, not the content.', ['ieApps']],
    ['WOW Room', 'Published page', '48 screens, 45 square metres and up to 200 degrees of view, with live cameras and participant statistics.', ['wow']],
    ['Global Online MBA', 'Checked Dec 2026', 'The programme page describes optional Global Immersion Weeks in cities such as New York and Shanghai. It doesn’t mention VR.', ['goMba']],
    ['How to read this', 'Note', 'This is an independent teaching demo, not connected to or endorsed by IE University or any company named here. Practices may have changed since these pages were written.', ['ieImm']],
  ],
};
if (typeof module !== 'undefined') module.exports = EDITION;
