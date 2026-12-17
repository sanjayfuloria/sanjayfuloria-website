// Shared content for the participant app and the presenter screen.
// Each activity code (1A, 2B ...) matches a "Go to app" cue on the slides.
window.CUAP = {
  title: 'Data-Informed Decision-Making',
  subtitle: 'Live companion for the session on Institutional KPIs, Dashboards and Stakeholder Engagement',
  sections: [
    { n: 1, name: 'Why data-informed?', slides: '4-8', color: '#0E7C7B', acts: ['1A', '1B'] },
    { n: 2, name: 'Institutional KPIs', slides: '10-13', color: '#3D8EB9', acts: ['2A', '2B', '2C', '2D'] },
    { n: 3, name: 'Dashboards', slides: '17-20', color: '#E9A23B', acts: ['3A', '3B', '3C'] },
    { n: 4, name: 'Stakeholder engagement', slides: '23-24', color: '#6B4E9B', acts: ['4A', '4B'] },
    { n: 5, name: 'Group activity', slides: '25', color: '#C8553D', acts: ['5A', '5B'] },
    { n: 6, name: 'Wrap-up', slides: '26-29', color: '#5B9A4A', acts: ['6A', '6B', '6C'] },
  ],
  acts: {
    '1A': { title: 'Poll: how was your last big decision made?', slide: 4, kind: 'poll' },
    '1B': { title: 'Data-driven or data-informed?', slide: 6, kind: 'sort' },
    '2A': { title: 'Fix a weak KPI (SMART builder)', slide: 10, kind: 'builder' },
    '2B': { title: 'Vote: the one KPI you would track first', slide: 11, kind: 'poll' },
    '2C': { title: 'Game: leading or lagging?', slide: 12, kind: 'game' },
    '2D': { title: 'Wall: vanity metrics we have seen', slide: 13, kind: 'wall' },
    '3A': { title: 'The five-second test', slide: 17, kind: 'game' },
    '3B': { title: 'Pick the right chart', slide: 18, kind: 'game' },
    '3C': { title: 'Demo vote: which tile would you act on first?', slide: 20, kind: 'poll' },
    '4A': { title: 'Story builder: context, insight, action', slide: 23, kind: 'builder' },
    '4B': { title: 'Ethics check: OK or not OK?', slide: 24, kind: 'sort' },
    '5A': { title: 'Breakout workspace: design your dashboard', slide: 25, kind: 'group' },
    '5B': { title: 'Gallery of group dashboards', slide: 25, kind: 'gallery' },
    '6A': { title: 'My 30-day pledge', slide: 26, kind: 'wall' },
    '6B': { title: 'Quick check: five-question quiz', slide: 28, kind: 'quiz' },
    '6C': { title: 'One word and a rating', slide: 29, kind: 'wall' },
  },

  // 1A
  decision: [
    { id: 'A', label: 'Precedent', desc: '"We have always done it this way"', color: '#C8553D' },
    { id: 'B', label: 'Authority', desc: 'The senior-most voice in the room decided', color: '#6B4E9B' },
    { id: 'C', label: 'Intuition', desc: 'Experience and gut feel of the faculty', color: '#E9A23B' },
    { id: 'D', label: 'Evidence', desc: 'Data was gathered, discussed and used', color: '#0E7C7B' },
  ],

  // 1B
  driven: [
    { id: 'd1', text: 'Sending an automatic SMS reminder when fee dues cross 30 days', ans: 'driven', why: 'A routine, well-defined rule. Letting the number decide is efficient here.' },
    { id: 'd2', text: 'Deciding whether to close a programme with falling enrolment', ans: 'informed', why: 'Mission, regional need, faculty and equity all matter. Data is a key input, not the decider.' },
    { id: 'd3', text: 'Concluding that a course with a 64% pass rate is "too hard" and should be diluted', ans: 'informed', why: 'A low pass rate may signal a weak course, or a rigorous one that needs better support. Judgement is needed.' },
    { id: 'd4', text: 'Flagging students whose attendance falls below 75% in week 6 for a mentor call', ans: 'driven', why: 'A clear trigger for a supportive action. The rule fires; a person then talks to the student.' },
    { id: 'd5', text: 'Choosing which faculty member gets the "best teacher" award from feedback scores alone', ans: 'informed', why: 'Feedback scores are useful but partial. Peer review, context and class size matter.' },
  ],

  // 2A
  weakKpis: ['Improve student success', 'Increase research output', 'Make students more employable', 'Improve student satisfaction'],
  owners: ['Dean (Academics)', 'Head of Department', 'IQAC Coordinator', 'Placement Officer', 'Programme Coordinator', 'Exam Controller', 'Course Faculty', 'Research Dean'],
  sources: ['Exam Cell results', 'Attendance register / app', 'LMS (Moodle) reports', 'Student feedback survey', 'Placement Cell records', 'Research office database', 'ERP / admissions system'],
  freqs: ['weekly', 'monthly', 'each semester', 'each year'],

  // 2B
  kpiList: [
    { id: 'enrol', label: 'Enrolment vs intake', dom: 'Students' },
    { id: 'retention', label: 'First-year retention', dom: 'Students' },
    { id: 'diversity', label: 'Diversity and inclusion', dom: 'Students' },
    { id: 'passrate', label: 'Course pass rates', dom: 'Teaching-learning' },
    { id: 'copo', label: 'CO/PO attainment', dom: 'Teaching-learning' },
    { id: 'feedback', label: 'Student feedback score', dom: 'Teaching-learning' },
    { id: 'pubs', label: 'Publications per faculty', dom: 'Research' },
    { id: 'citations', label: 'Citations, patents', dom: 'Research' },
    { id: 'funded', label: 'Funded projects', dom: 'Research' },
    { id: 'placement', label: 'Placement rate', dom: 'Outcomes' },
    { id: 'salary', label: 'Median salary', dom: 'Outcomes' },
    { id: 'higher', label: 'Higher studies', dom: 'Outcomes' },
    { id: 'sfr', label: 'Student-faculty ratio', dom: 'Resources' },
    { id: 'spend', label: 'Spend per student', dom: 'Resources' },
    { id: 'facility', label: 'Facility utilisation', dom: 'Resources' },
  ],

  // 2C
  leadlag: [
    { id: 'l1', text: 'Attendance in the first six weeks', ans: 'lead' },
    { id: 'l2', text: 'Year-1 to Year-2 progression', ans: 'lag' },
    { id: 'l3', text: 'Internal assessment scores', ans: 'lead' },
    { id: 'l4', text: 'End-semester pass rate', ans: 'lag' },
    { id: 'l5', text: 'LMS logins per week', ans: 'lead' },
    { id: 'l6', text: 'Placement rate', ans: 'lag' },
    { id: 'l7', text: 'Internship participation', ans: 'lead' },
    { id: 'l8', text: 'Citations received', ans: 'lag' },
    { id: 'l9', text: 'Research proposals submitted', ans: 'lead' },
    { id: 'l10', text: 'Alumni satisfaction survey', ans: 'lag' },
    { id: 'l11', text: 'Assignment submission rate', ans: 'lead' },
    { id: 'l12', text: 'Mid-semester pulse survey', ans: 'lead' },
  ],

  // 3A five-second test
  fiveTable: {
    caption: 'B.Com Semester 2: end-semester results',
    cols: ['Course', 'Enrolled', 'Appeared', 'Passed', 'Absent', 'Re-eval'],
    rows: [
      ['Financial Accounting II', 120, 116, 98, 4, 6],
      ['Business Law', 120, 118, 104, 2, 3],
      ['Cost Accounting', 120, 117, 71, 3, 11],
      ['Business Economics', 120, 119, 99, 1, 4],
      ['Corporate Communication', 120, 115, 108, 5, 1],
      ['Environmental Studies', 120, 120, 113, 0, 2],
      ['Computer Applications', 120, 114, 95, 6, 5],
    ],
    options: ['Financial Accounting II', 'Cost Accounting', 'Computer Applications', 'Business Law'],
    ans: 'Cost Accounting',
  },
  fiveChart: {
    caption: 'BBA Semester 3: pass rate by course (target 75%)',
    rows: [['Marketing Research', 91], ['HR Management', 88], ['Business Ethics', 86], ['Financial Management', 79], ['Operations Mgmt', 77], ['Business Statistics II', 58]],
    options: ['Operations Mgmt', 'Business Statistics II', 'Financial Management', 'HR Management'],
    ans: 'Business Statistics II',
    target: 75,
  },

  // 3B
  charts: [
    { id: 'line', label: 'Line chart' },
    { id: 'bar', label: 'Sorted bar chart' },
    { id: 'big', label: 'Big number + target' },
    { id: 'hist', label: 'Histogram / box plot' },
    { id: 'scatter', label: 'Scatter plot' },
    { id: 'stack', label: 'Stacked bar' },
    { id: 'pie3d', label: '3-D pie chart' },
  ],
  chartQs: [
    { id: 'c1', q: 'How have admissions changed over the last eight years?', ans: 'line', why: 'Change over time is a line chart.' },
    { id: 'c2', q: 'How do pass rates compare across ten courses?', ans: 'bar', why: 'Comparing categories: a sorted bar chart, so the weakest course stands out.' },
    { id: 'c3', q: 'Are we on track for our 80% placement goal this year?', ans: 'big', why: 'On target or not: one big number with the target (or a bullet chart).' },
    { id: 'c4', q: 'How are internal marks spread across a class of 120?', ans: 'hist', why: 'Spread of values: a histogram or box plot.' },
    { id: 'c5', q: 'Do students who attend more score higher in the end-semester exam?', ans: 'scatter', why: 'Relationship between two measures: a scatter plot.' },
    { id: 'c6', q: 'What is the category mix (Gen, OBC, SC, ST, EWS) in each of four departments?', ans: 'stack', why: 'Parts of a whole across groups: a 100% stacked bar. Avoid 3-D pies.' },
  ],

  // 3C
  tiles: [
    { id: 'ret', label: 'First-year retention 86% vs 88% target' },
    { id: 'att', label: 'Only 71% have 75%+ attendance in week 6' },
    { id: 'fb', label: 'Student feedback 3.8 / 5' },
    { id: 'stat', label: 'Statistics pass rate 64% (lowest course)' },
    { id: 'risk', label: 'The early-warning list of at-risk students' },
  ],

  // 4A
  audiences: [
    { id: 'students', label: 'Students', tip: 'Speak to what they can do next. Supportive, never labelling. Short.' },
    { id: 'parents', label: 'Parents', tip: 'Plain language, no jargon. Progress, attendance and outcomes. Say how they can help.' },
    { id: 'faculty', label: 'Faculty colleagues', tip: 'Course-level evidence, what changes in teaching, who owns the follow-up.' },
    { id: 'leaders', label: 'Leadership and IQAC', tip: 'Link to strategic KPIs and NAAC/NIRF readiness. Ask for one clear decision or resource.' },
    { id: 'employers', label: 'Employers and alumni', tip: 'Skills, curriculum relevance and outcomes. Invite their input.' },
  ],
  stories: [
    { id: 'retention', label: 'First-year retention', context: 'Our first-year retention has risen from 79% to 86% in four years.', insight: 'But it is 12 points lower for students who miss more than 25% of classes in the first six weeks.', action: 'We propose a week-6 attendance alert to mentors, and will review retention in June.' },
    { id: 'stats', label: 'Statistics pass rate', context: 'In Semester 1, four of our five BBA courses have pass rates above 78%.', insight: 'Statistics is at 64%, and most of the students who failed scored below 40% in the first internal test.', action: 'We will start weekly tutorials after the first internal test and compare the pass rate next semester.' },
    { id: 'feedback', label: 'Student feedback', context: 'Our mean student feedback score is 3.8 out of 5 this semester.', insight: 'Comments show the lowest scores are on "timely return of evaluated work".', action: 'Every course will return internal marks within 10 days, and we will re-run the pulse survey mid-semester.' },
  ],

  // 4B
  ethics: [
    { id: 'e1', text: 'Posting the full internal marks list, with names, in the class WhatsApp group', ans: 'no', why: 'Individual records should not be shared openly. Share each student their own marks; share only aggregates with the group.' },
    { id: 'e2', text: 'Sharing anonymised, course-level feedback averages with the department', ans: 'ok', why: 'Aggregated and anonymised, shared for improvement: good practice.' },
    { id: 'e3', text: 'Pasting a sheet of student names and marks into a free public AI chatbot to "find patterns"', ans: 'no', why: 'Never paste identifiable student data into public AI tools. Remove identifiers or use an approved institutional tool.' },
    { id: 'e4', text: 'Using a week-6 attendance flag to ask a mentor to call the student', ans: 'ok', why: 'Early-warning flags are for support. This is exactly the intended use.' },
    { id: 'e5', text: 'Using the same flag to bar the student from the internal test, without a conversation', ans: 'no', why: 'Flags should support students, never label or penalise them automatically.' },
    { id: 'e6', text: 'A faculty member seeing the at-risk list only for the courses they teach', ans: 'ok', why: 'Role-based access: people see what they need for their role.' },
  ],

  // 5A
  visuals: [
    { id: 'big', label: 'Big number + target' },
    { id: 'line', label: 'Trend line' },
    { id: 'bar', label: 'Sorted bar (comparison)' },
    { id: 'bullet', label: 'Bullet / progress bar' },
    { id: 'list', label: 'Alert list' },
  ],
  dashTypes: ['Strategic (VC, Board, IQAC)', 'Operational (HoD, coordinators)', 'Analytical (IQAC analysts)'],
  stakeholders: ['Students', 'Parents', 'Faculty', 'HoD', 'Leadership / IQAC', 'Employers / alumni', 'Regulators'],
  decisions: ['Which students need mentoring this semester?', 'Which courses need a teaching intervention?', 'Is our placement preparation working?', 'Where should the department spend its budget?', 'Are we ready for the next NAAC/NBA visit?'],

  // 6A
  pledges: ['List the decisions I make each semester', 'Pick 3 KPIs for my own courses', 'Track attendance and internal marks weekly', 'Build a one-page dashboard in a spreadsheet', 'Share it with my HoD and students'],

  // 6B (matches the 5 MCQs submitted to MMTTC)
  quiz: [
    { q: 'Which of the following is a LEADING indicator of first-year student retention?', o: ['Year-1 to Year-2 progression rate', 'Attendance during the first six weeks of the semester', 'Graduation rate', 'Alumni satisfaction score'], a: 1, why: 'Attendance in the first weeks is an early warning you can act on. The others arrive too late.' },
    { q: "Goodhart's law warns that:", o: ['Data should always replace human judgement', 'Dashboards must be updated daily', 'When a measure becomes a target, it ceases to be a good measure', 'Lagging indicators are more reliable than leading ones'], a: 2, why: 'Pass-rate targets, for example, can lead to grade inflation.' },
    { q: 'Which chart type is most suitable for comparing pass rates across ten courses?', o: ['A 3-D pie chart', 'A sorted bar chart', 'A line chart', 'A scatter plot'], a: 1, why: 'Sorted bars make the comparison, and the weakest course, obvious.' },
    { q: 'Besides a clear formula, a well-defined KPI should have:', o: ['A target, a data source, a measurement frequency and an owner', 'As many sub-indicators as possible', 'Approval from an external agency', 'A colourful visual design'], a: 0, why: 'Without an owner and a target, nobody acts.' },
    { q: 'What is the final step of the data-to-decision cycle discussed in the session?', o: ['Collecting more data', 'Building a dashboard', 'Reviewing results after action and closing the loop', 'Submitting data to NAAC'], a: 2, why: 'Ask, Collect, Analyse, Visualise, Decide, Review: act, measure again and close the loop.' },
  ],

  states: ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other UT', 'Outside India'],
  disciplines: ['Commerce / Management', 'Engineering / Technology', 'Sciences', 'Humanities / Languages', 'Social Sciences', 'Law', 'Education', 'Health Sciences', 'Agriculture', 'Other'],
};
