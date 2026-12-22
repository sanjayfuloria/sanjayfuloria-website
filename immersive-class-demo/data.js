/* All facts, prices and case content. Checked 21-22 December 2026. Edit here, not in app.js. */
const USD_INR = 92.31; // currencypricetoday.com, 21 Dec 2026

const SRC = {
  ieImm: ['IE: Immersive Experiences', 'https://www.ie.edu/liquid-learning/immersive-experiences/'],
  ieNews: ['IE: headsets for students, 2022', 'https://www.ie.edu/university/news-events/news/committing-immersive-education-ie-university-provide-virtual-reality-headsets-students/'],
  arthur: ['Arthur: IE blended programmes, 2023', 'https://arthur.digital/blog/arthur-technologies-and-ie-university-enhance-the-learning-experience-with-vr-technology'],
  ieCampus: ['IE: Immersive Campus', 'https://sites.google.com/view/ie-immersive-learning/vr-environments/immersive-campus-arthur'],
  ieLoan: ['IE: headset loans', 'https://sites.google.com/view/ie-immersive-learning/headsets'],
  ieApps: ['IE: VR apps', 'https://sites.google.com/view/ie-immersive-learning/vr-apps'],
  ieVision: ['IE: Vision Pro apps, 2023', 'https://www.ie.edu/our-news/ie-university-develop-native-education-applications-apple-vision-pro/'],
  wow: ['IE: WOW Room', 'https://www.ie.edu/university/news-events/news/wow-room-takes-ies-commitment-to-technology-immersion-in-learning-environments-to-the-next-level'],
  goMba: ['IE: Global Online MBA', 'https://www.ie.edu/business-school/programs/mba/global-online-mba/the-experience/'],
  smart: ['Smartprix, 21 Dec 2026', 'https://www.smartprix.com/vr_headsets/meta-brand'],
  ediiie: ['Ediiie, Dec 2026', 'https://ediiie.com/blogs/enterprise-vr-training-cost-india/'],
  led: ['PixelSpot LED prices', 'https://pixelspot-website.pages.dev/led-wall-price'],
  cam: ['Insta360 X5 India launch price', 'https://www.thetechoutlook.com/new-release/gadgets-release/insta360-x5-launched-in-india-with-8k-360-video-rugged-design-and-ai-editing-at-%e2%82%b954990/'],
  mdm: ['VR Expert: management prices', 'https://vrx.vr-expert.com/arborxr-managexr-and-mhms-mdm/'],
  hms: ['ArborXR: Meta management changes', 'https://arborxr.com/blog/a-practical-guide-to-the-meta-hms-changes-for-xr-teams'],
  xrs: ['The XR School, Nov 2026', 'https://thexrschool.com/best-vr-headset-for-schools/'],
  frame: ['Startup Stash: Workrooms alternatives', 'https://startupstash.com/alternatives/horizon-workrooms/'],
  engage: ['Knoxlabs: ENGAGE notice', 'https://www.knoxlabs.com/products/engage-xr-pro-higher-education'],
  claude: ['Claude API prices', 'https://platform.claude.com/docs/en/about-claude/pricing'],
  meritto: ['Meritto prices', 'https://www.meritto.com/packages-pricing/'],
};

/* ---------- The immersive case. Every number here is invented for teaching. ---------- */
const CASE = {
  base: { visitors: 100, conv: 0.12, bill: 2400, costShare: 0.6, dwell: 6 },
  steps: [
    { id: 'light', q: 'How should the shop be lit?', opts: [
      { t: 'Bright white tubes', why: 'Cheap and clear, but every sari looks the same.', dwell: 1, conv: 1, bill: 1, day: 0 },
      { t: 'Warm spotlights on the weave', why: 'Zari and texture show up. Costs more to run.', dwell: 1.25, conv: 1.12, bill: 1.06, day: 250 },
      { t: 'Low, moody light', why: 'Looks premium, but shoppers cannot judge colour.', dwell: 1.1, conv: 0.85, bill: 1.05, day: 100 } ] },
    { id: 'sound', q: 'What should shoppers hear?', opts: [
      { t: 'Loud film hits', why: 'Energetic, but families cannot talk to each other.', dwell: 0.8, conv: 0.95, bill: 0.97, day: 60 },
      { t: 'Soft veena', why: 'Slows the pace and fits the product.', dwell: 1.2, conv: 1.05, bill: 1.03, day: 60 },
      { t: 'No music', why: 'Costs nothing. The shop feels empty when it is quiet.', dwell: 1, conv: 1, bill: 1, day: 0 } ] },
    { id: 'layout', q: 'How should shoppers meet the fabric?', opts: [
      { t: 'Stacked behind the counter', why: 'Safe and tidy. Staff must unfold every piece.', dwell: 1, conv: 1, bill: 1, day: 0 },
      { t: 'Open tables to touch', why: 'Touch builds a sense of ownership. Some stock gets soiled.', dwell: 1.3, conv: 1.2, bill: 1, day: 400 },
      { t: 'Mannequins in the aisle', why: 'Shows the drape, but narrows the walkway.', dwell: 1.1, conv: 1.06, bill: 1.08, day: 150 } ] },
    { id: 'offer', q: 'What gets people to buy today?', opts: [
      { t: '30% off everything', why: 'Pulls people in. Look closely at what is left per sale.', dwell: 0.95, conv: 1.6, bill: 1, day: 0, disc: 0.3 },
      { t: 'Weaver story cards', why: 'Names the weaver and the days on the loom.', dwell: 1.15, conv: 1.1, bill: 1.12, day: 200 },
      { t: 'No offer', why: 'Keeps the price. Gives no reason to decide now.', dwell: 1, conv: 1, bill: 1, day: 0 } ] },
  ],
  roles: [
    { r: 'Shop owner', b: 'You carry the rent and the stock. You need cash this month, not a nicer shop.', q: 'Which change would you reverse first if sales were flat after two weeks?' },
    { r: 'Weaver cooperative', b: 'You supply the shop. Discounts today become lower buying prices tomorrow.', q: 'What would you accept in return for putting weavers’ names on every piece?' },
    { r: 'Regular customer', b: 'You have bought wedding saris here for twenty years and dislike being sold to.', q: 'At what point does atmosphere start to feel like manipulation?' },
    { r: 'Store manager', b: 'You have three staff and one of them is new. Open tables mean refolding all day.', q: 'What does this plan cost in staff time that the numbers leave out?' },
  ],
};

/* ---------- Chatbot knowledge. The applicant desk is in edition.js ---------- */
const BOTS = {
  desk: null, // set from edition.js, kept first so its tab comes first
  tutor: {
    name: 'Course tutor', who: 'Coaches students on the handloom shop case',
    hello: 'I’m the tutor for the handloom shop case. I ask before I tell. Try the shop first and I can talk about your own result.',
    tries: ['Why did the discount hurt profit?', 'What is conversion rate?', 'Does touching the fabric matter?', 'Just give me the best answer'],
    handoff: 'That’s outside this case, so I’d rather not make something up. Please bring it to class. In a live version I would add it to your professor’s question list.',
    kb: [
      { k: 'discount 30 offer hurt profit margin loss why price cut', a: 'Start with one sale. The average bill is ₹2,400 and the shop pays ₹1,440 for the goods. What is left after 30% off?', more: 'At ₹1,680 the shop keeps ₹240 instead of ₹960. It would need four times as many sales just to stand still.' },
      { k: 'conversion rate what is convert', a: 'Conversion is buyers divided by visitors. The shop begins with 12 buyers from 100 visitors. Which of your four choices do you think moved it most?', more: 'In this model the discount moves conversion most (60% more buyers), then open tables (20% more). Only one of those raises profit.' },
      { k: 'touch touching fabric table tables open endowment ownership', a: 'Think of the last time you held something in a shop and did not want to put it back. What had changed: the product, or how you felt about it?', more: 'Marketing scholars call this psychological ownership, and it is close to the endowment effect. Handling a product can raise what people will pay for it. The cost is soiled stock and refolding.' },
      { k: 'dwell time stay longer minutes', a: 'Dwell time is how long a visitor stays. Is staying longer valuable in itself, or only if it leads to something?', more: 'It is a leading indicator. In this model, dwell time does not enter the profit line at all. Ask what evidence would show that it leads to sales.' },
      { k: 'music sound veena loud hear atmosphere sensory light lighting atmospherics', a: 'Kotler wrote about store “atmospherics” in 1973: the space itself is part of the product. Which sense does this shop use worst today?', more: 'Look for fit. Soft music with warm light supports a slow, considered purchase. Loud film hits work against weaver stories, so the model takes 8% off conversion when you pair them.' },
      { k: 'best answer solution correct just give optimal tell me', a: 'I won’t give you the combination, but I’ll give you a test. For each choice, ask what one extra sale is worth and what the choice costs per day. Which one fails first?', more: 'Compare two runs that differ in only one choice. Save both on the shop page and look at daily profit, not sales.' },
      { k: 'ethics manipulate manipulation ethical fair', a: 'When does a nudge become a trick? Try writing one sentence that you would be happy to print on the shop door.', more: 'A useful line for class: would the customer still be comfortable if you explained the tactic to them?' },
      { k: 'my result run score how did i do profit', a: '@run', more: 'Change one decision and run it again. If profit moves by less than you expected, look at what the choice costs per day.' },
    ],
  },
  plan: {
    name: 'Planning help', who: 'Answers faculty questions on devices and cost',
    hello: 'Ask me what equipment this needs and what it costs. My answers come from the research on the other tabs.',
    tries: ['Do we need headsets?', 'Which headset should we buy?', 'What does the chatbot cost to run?'],
    handoff: 'The research doesn’t cover that. Please add it to the list of questions for vendors.',
    kb: [
      { k: 'need headset headsets required vr device devices equipment', a: 'Not for this demo or the chatbot. A laptop or phone is enough. You need headsets only for the full immersive version, where students meet inside the space.', s: 'ieCampus' },
      { k: 'which headset buy model quest 3s recommend best', a: 'Meta Quest 3S for students. It was listed from ₹44,279 in India on 21 December 2026. Avoid the Quest 2, which IE used: its last software update is expected in early 2027.', s: 'smart' },
      { k: 'chatbot cost run running price ai tokens message', a: 'Very little per message. At 2,000 tokens in and 400 out, the AI costs about ₹0.04 to ₹1.50 a message before tax, depending on the model. Building it, checking its answers and keeping it current cost far more.', s: 'claude' },
      { k: 'wow room wall video screen screens led', a: 'IE’s WOW Room is a 45 square metre wall of 48 screens. A similar area of LED panels in India is about ₹46 to 69 lakh with GST, before cameras, computers and software.', s: 'led' },
      { k: 'ar augmented reality glasses phone', a: 'AR needs no special glasses to begin with. Most recent phones can show AR models, and the Quest 3S can overlay objects on the real room.', s: 'xrs' },
    ],
  },
};

/* ---------- Budget. q = quantity in each plan: browser, lab, online cohort, wall ---------- */
const PLANS = [
  ['Browser pilot', 'No headsets. One scenario and one chatbot, 500 students.'],
  ['Shared headset lab', '12 student headsets on campus, one custom VR scenario.'],
  ['Online cohort', '60 headsets couriered to distance learners, two scenarios.'],
  ['Lab and video wall', 'The headset lab, plus a wall the size of IE’s WOW Room.'],
];
const ITEMS = [
  { id: 'bscn', n: 'Browser 3D scenario, built in-house on this app', q: [1, 0, 0, 0], lo: 100000, hi: 300000 },
  { id: 'q3s', n: 'Meta Quest 3S headset for students', q: [0, 12, 60, 12], lo: 44279, hi: 50399, s: 'smart' },
  { id: 'q3', n: 'Meta Quest 3 headset for faculty and testing', q: [0, 1, 2, 1], lo: 54990, hi: 75599, s: 'smart' },
  { id: 'kit', n: 'Washable face covers, strap and case, per headset', q: [0, 13, 62, 13], lo: 3000, hi: 6000 },
  { id: 'cab', n: 'Charging and storage cabinet', q: [0, 2, 6, 2], lo: 50000, hi: 120000 },
  { id: 'scr', n: 'Large screen to show the headset view to the class', q: [0, 1, 1, 0], lo: 90000, hi: 160000 },
  { id: 'net', n: 'Wi-Fi upgrade and clear floor space', q: [0, 1, 1, 1], lo: 100000, hi: 250000 },
  { id: 'vr', n: 'Custom VR scenario, single focused module', q: [0, 1, 2, 1], lo: 600000, hi: 1500000, s: 'ediiie' },
  { id: 'cam', n: '360° camera for filming real sites', q: [0, 1, 1, 1], lo: 54990, hi: 54990, s: 'cam' },
  { id: 'led', n: 'LED wall per sq ft, 2 mm pitch, with 18% GST', q: [0, 0, 0, 484], lo: 9440, hi: 14160, s: 'led' },
  { id: 'av', n: 'Cameras, computers, audio and software for the wall', q: [0, 0, 0, 1], lo: 1500000, hi: 4000000 },
  { id: 'bot', n: 'Chatbot build, content checking and testing', q: [1, 1, 1, 1], lo: 300000, hi: 800000 },
  { id: 'ai', y: 1, n: 'AI usage per 1,000 chatbot messages, with 18% GST', q: [50, 50, 200, 50], lo: 44, hi: 1743, s: 'claude' },
  { id: 'host', y: 1, n: 'Web hosting', q: [1, 1, 1, 1], lo: 12000, hi: 60000 },
  { id: 'mdm', y: 1, n: 'Headset management, per headset (Meta’s own is free)', q: [0, 13, 62, 13], lo: 0, hi: 6646, s: 'mdm' },
  { id: 'room', y: 1, n: 'Multi-user 3D meeting space', q: [0, 1, 1, 1], lo: 55386, hi: 221544, s: 'frame' },
  { id: 'cour', y: 1, n: 'Insured return courier, per loan', q: [0, 0, 180, 0], lo: 1000, hi: 2500 },
  { id: 'ppl', y: 1, n: 'Learning technologist', q: [0, 1, 1, 1], lo: 400000, hi: 800000 },
];

if (typeof module !== 'undefined') module.exports = { USD_INR, SRC, CASE, BOTS, PLANS, ITEMS };
