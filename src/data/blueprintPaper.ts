import type { ExamPaper } from '../types/exam';

export const ATTACHED_SI_PDF_PATH = '/assets/aistudio/SI_mocktest_1_5bd4ab6b.pdf';

export const AP_SI_SECTION_BLUEPRINT = [
  { section: 'Arithmetic', range: 'Q1–Q50', count: 50 },
  { section: 'Reasoning', range: 'Q51–Q100', count: 50 },
  { section: 'General Science', range: 'Q101–Q120', count: 20 },
  { section: 'Geography', range: 'Q121–Q135', count: 15 },
  { section: 'Indian Polity', range: 'Q136–Q150', count: 15 },
  { section: 'History', range: 'Q151–Q170', count: 20 },
  { section: 'Indian Economy', range: 'Q171–Q180', count: 10 },
  { section: 'Current Affairs', range: 'Q181–Q200', count: 20 },
] as const;

export const AP_CONSTABLE_SECTION_BLUEPRINT = [
  { section: 'English', detail: 'Reading, grammar & vocabulary' },
  { section: 'Arithmetic', detail: 'Quantitative aptitude & mensuration' },
  { section: 'Reasoning & Mental Ability', detail: 'Verbal, non-verbal & logical puzzles' },
  { section: 'General Science', detail: 'Physics, chemistry & biology' },
  { section: 'History & Indian Culture', detail: 'Ancient, medieval, modern & AP history' },
  { section: 'Geography, Polity & Economy', detail: 'India & Andhra Pradesh overview' },
  { section: 'Current Affairs', detail: 'National, state & international events' },
] as const;

export const TG_POLICE_SECTION_BLUEPRINT = [
  { section: 'Arithmetic', detail: 'Quantitative aptitude & mensuration' },
  { section: 'Reasoning & Mental Ability', detail: 'Verbal, non-verbal & logical puzzles' },
  { section: 'General Science', detail: 'Physics, chemistry & biology' },
  { section: 'History & Telangana Movement', detail: 'Indian history & state formation movement' },
  { section: 'Geography', detail: 'India & Telangana geography' },
  { section: 'Indian Polity', detail: 'Constitution, governance & reorganization' },
  { section: 'Indian & Telangana Economy', detail: 'Economy, budget & state schemes' },
  { section: 'Current Affairs', detail: 'National, state & international events' },
] as const;

export const EXAM_CATEGORY_LABELS = {
  'ap-si': 'AP SI',
  'ap-constable': 'AP Constable',
  'tg-police': 'TG Police',
} as const;

export const EXAM_TEST_TYPE_LABELS = {
  'full-mock': 'Full Mock Tests',
  sectional: 'Sectional Tests',
  chapter: 'Chapter Tests',
  pyq: 'PYQs',
} as const;

export const EXAM_TEST_TYPE_SHORT = {
  'full-mock': 'Full Mock',
  sectional: 'Sectional',
  chapter: 'Chapter',
  pyq: 'PYQ',
} as const;

export const EXAM_TEST_TYPE_LIST = [
  { id: 'full-mock', label: 'Full Mock Tests', short: 'Full Mock', desc: 'Complete 200 Qs / timed exam papers' },
  { id: 'sectional', label: 'Sectional Tests', short: 'Sectional', desc: 'Subject-wise timed practice sets' },
  { id: 'chapter', label: 'Chapter Tests', short: 'Chapter', desc: 'Focused topic & chapter drills' },
  { id: 'pyq', label: 'PYQs', short: 'PYQ', desc: 'Previous year question papers' },
] as const;

export const AP_SI_SUBJECTS = [
  'Arithmetic',
  'Reasoning',
  'General Science',
  'Geography',
  'Indian Polity',
  'History',
  'Indian Economy',
  'Current Affairs',
] as const;

export const AP_CONSTABLE_SUBJECTS = [
  'English',
  'Arithmetic',
  'Reasoning & Mental Ability',
  'General Science',
  'History & Indian Culture',
  'Geography',
  'Indian Polity',
  'Indian Economy',
  'Current Affairs',
] as const;

export const TG_POLICE_SUBJECTS = [
  'English',
  'Arithmetic',
  'Reasoning & Mental Ability',
  'General Science',
  'Current Affairs',
  'History',
  'Geography',
  'Indian Polity & Economy',
  'Geography, Polity & Economy',
  'Telangana Movement',
  'Telangana Movement & State Formation',
] as const;

/**
 * Original 16-question sample configured to the exact AP SI Prelims Mock Test - 7
 * pattern (8 sections, +1 mark / 0 negative marking, 180 minutes, Set B-1 / Booklet B).
 * Use the one-click "Extract All 200 Questions from Attached PDF" action on the home
 * screen or importer to digitize pages 3–63 of SI_mocktest_1_5bd4ab6b.pdf verbatim.
 */
export const BLUEPRINT_SAMPLE_PAPER: ExamPaper = {
  id: 'ap-si-prelims-mock-7-blueprint',
  title: 'AP SI Prelims Mock Test - 7 Pattern (Demo Set)',
  description:
    'Matches the exact AP SI Prelims exam pattern (Set B-1, Booklet B): 8 sections, +1 mark per correct answer, no negative marking. Click "Extract 200 Qs from Attached PDF" to digitize the full attached booklet.',
  createdAt: '2026-12-21T00:00:00.000Z',
  updatedAt: '2026-12-21T00:00:00.000Z',
  isBlueprintSample: true,
  setCode: 'B-1',
  bookletCode: 'B',
  pdfAssetUrl: ATTACHED_SI_PDF_PATH,
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'Full AP SI Prelims pattern: 200 questions in 180 minutes. One mark is awarded for every correct answer. There are NO negative marks. If any ambiguity arises between translations, the English version is treated as final. In the full PDF, pages 3–63 contain Q1–Q200.',
  },
  questions: [
    {
      id: 'si-demo-1',
      questionNumber: 1,
      section: 'Arithmetic',
      topic: 'Compound Interest',
      difficulty: 'Medium',
      text: 'The difference between compound interest (compounded annually) and simple interest on a sum of ₹8,000 for 2 years at a certain rate per annum is ₹80. What is the annual rate of interest?',
      options: ['8%', '9%', '10%', '12%'],
      correctOptionIndex: 2,
      answerSource: 'solved',
      explanation:
        'For 2 years, CI − SI = P × (r/100)². Substituting P = 8,000 and CI − SI = 80 gives (r/100)² = 80/8,000 = 1/100 ⇒ r/100 = 1/10 ⇒ r = 10% per annum.',
    },
    {
      id: 'si-demo-2',
      questionNumber: 2,
      section: 'Arithmetic',
      topic: 'Boats & Streams',
      difficulty: 'Easy',
      text: 'A boat rows 36 km downstream in 3 hours and returns the same distance upstream in 4.5 hours. What is the speed of the stream?',
      options: ['1.5 km/h', '2 km/h', '2.5 km/h', '3 km/h'],
      correctOptionIndex: 1,
      answerSource: 'solved',
      explanation:
        'Downstream speed = 36 / 3 = 12 km/h. Upstream speed = 36 / 4.5 = 8 km/h. Speed of stream = (12 − 8) / 2 = 2 km/h.',
    },
    {
      id: 'si-demo-3',
      questionNumber: 3,
      section: 'Reasoning',
      topic: 'Syllogisms',
      difficulty: 'Medium',
      text: 'Statements:\nI. All notebooks are papers.\nII. Some papers are folders.\n\nConclusions:\n1. Some notebooks are folders.\n2. Some folders are papers.\n\nWhich conclusion(s) logically follow?',
      options: [
        'Only conclusion 1 follows',
        'Only conclusion 2 follows',
        'Both 1 and 2 follow',
        'Neither 1 nor 2 follows',
      ],
      correctOptionIndex: 1,
      answerSource: 'solved',
      explanation:
        'From "Some papers are folders", direct conversion yields "Some folders are papers" (Conclusion 2 follows). No definite link connects notebooks and folders.',
    },
    {
      id: 'si-demo-4',
      questionNumber: 4,
      section: 'Reasoning',
      topic: 'Coding & Decoding',
      difficulty: 'Easy',
      text: 'In a certain code language, if TABLE is written as UDCPI (shifts +1, +2, +3, +4, +5), how will CHAIR be written in that code?',
      options: ['DJDMX', 'DJDMW', 'DIDMX', 'DJEMW'],
      correctOptionIndex: 1,
      answerSource: 'solved',
      explanation:
        'Applying consecutive shifts +1, +2, +3, +4, +5 to CHAIR: C+1 = D, H+2 = J, A+3 = D, I+4 = M, R+5 = W → DJDMW.',
    },
    {
      id: 'si-demo-5',
      questionNumber: 5,
      section: 'General Science',
      topic: 'Physics — Mechanics',
      difficulty: 'Easy',
      text: 'When a force acts on an object perpendicular to the direction of its displacement, the work done by the force is:',
      options: ['Maximum positive', 'Zero', 'Negative', 'Equal to its weight'],
      correctOptionIndex: 1,
      answerSource: 'key',
      explanation:
        'Work done W = F·d·cos θ. When θ = 90° (perpendicular), cos 90° = 0, so W = 0.',
    },
    {
      id: 'si-demo-6',
      questionNumber: 6,
      section: 'General Science',
      topic: 'Chemistry — Reactions',
      difficulty: 'Medium',
      text: 'Which type of chemical reaction is represented by the thermal breakdown of calcium carbonate (CaCO₃ → CaO + CO₂)?',
      options: [
        'Combination reaction',
        'Displacement reaction',
        'Decomposition reaction',
        'Double displacement reaction',
      ],
      correctOptionIndex: 2,
      answerSource: 'key',
      explanation:
        'A single compound (CaCO₃) breaks down on heating into two simpler substances (CaO and CO₂), which defines a thermal decomposition reaction.',
    },
    {
      id: 'si-demo-7',
      questionNumber: 7,
      section: 'Geography',
      topic: 'Indian Drainage Systems',
      difficulty: 'Easy',
      text: 'Which major peninsular Indian river flows westward through a rift valley into the Arabian Sea?',
      options: ['Godavari', 'Krishna', 'Narmada', 'Mahanadi'],
      correctOptionIndex: 2,
      answerSource: 'key',
      explanation:
        'The Narmada flows westward between the Vindhya and Satpura ranges through a rift valley into the Gulf of Khambhat (Arabian Sea).',
    },
    {
      id: 'si-demo-8',
      questionNumber: 8,
      section: 'Geography',
      topic: 'Indian Climate',
      difficulty: 'Medium',
      text: 'In Koeppen’s climatic classification for India, the code "Cwg" represents:',
      options: [
        'Monsoon climate with dry winter',
        'Tropical savannah climate',
        'Hot desert climate',
        'Polar tundra climate',
      ],
      correctOptionIndex: 0,
      answerSource: 'key',
      explanation:
        'Cwg denotes a mesothermal monsoon climate with dry winters, typical of the Gangetic plains of northern India.',
    },
    {
      id: 'si-demo-9',
      questionNumber: 9,
      section: 'Indian Polity',
      topic: 'Constitutional Amendments',
      difficulty: 'Medium',
      text: 'Which Constitutional Amendment Act inserted Fundamental Duties (Part IV-A, Article 51A) into the Constitution of India?',
      options: [
        '42nd Amendment Act, 1976',
        '44th Amendment Act, 1978',
        '73rd Amendment Act, 1992',
        '86th Amendment Act, 2002',
      ],
      correctOptionIndex: 0,
      answerSource: 'key',
      explanation:
        'Based on the Swaran Singh Committee recommendations, the 42nd Amendment Act (1976) inserted Part IV-A and Article 51A.',
    },
    {
      id: 'si-demo-10',
      questionNumber: 10,
      section: 'Indian Polity',
      topic: 'Parliament & Procedures',
      difficulty: 'Easy',
      text: 'Under Article 110 of the Constitution of India, whose decision is final regarding whether a Bill is a Money Bill?',
      options: [
        'President of India',
        'Union Finance Minister',
        'Speaker of the Lok Sabha',
        'Chief Justice of India',
      ],
      correctOptionIndex: 2,
      answerSource: 'key',
      explanation:
        'Article 110(3) makes the Speaker of the Lok Sabha the final authority on whether a bill qualifies as a Money Bill.',
    },
    {
      id: 'si-demo-11',
      questionNumber: 11,
      section: 'History',
      topic: 'Ancient India',
      difficulty: 'Easy',
      text: 'Which rock edict of Emperor Ashoka describes the Kalinga War and his remorse over its casualties?',
      options: [
        'Major Rock Edict II',
        'Major Rock Edict VII',
        'Major Rock Edict XIII',
        'Minor Rock Edict I',
      ],
      correctOptionIndex: 2,
      answerSource: 'key',
      explanation:
        'Major Rock Edict XIII records Ashoka’s victory in Kalinga and his transition toward Dhamma Vijaya.',
    },
    {
      id: 'si-demo-12',
      questionNumber: 12,
      section: 'History',
      topic: 'Andhra History',
      difficulty: 'Medium',
      text: 'In which language did Vijayanagara emperor Krishnadevaraya compose the classical play "Jambavati Kalyanam"?',
      options: ['Telugu', 'Sanskrit', 'Kannada', 'Tamil'],
      correctOptionIndex: 1,
      answerSource: 'key',
      explanation:
        'Krishnadevaraya composed Amuktamalyada in Telugu and the play Jambavati Kalyanam in Sanskrit.',
    },
    {
      id: 'si-demo-13',
      questionNumber: 13,
      section: 'Indian Economy',
      topic: 'Public Finance',
      difficulty: 'Medium',
      text: 'Which fiscal metric equals Fiscal Deficit minus Interest Payments?',
      options: ['Revenue Deficit', 'Monetized Deficit', 'Primary Deficit', 'Effective Revenue Deficit'],
      correctOptionIndex: 2,
      answerSource: 'key',
      explanation:
        'Primary Deficit = Fiscal Deficit − Interest Payments, isolating current-year borrowing excluding past debt servicing.',
    },
    {
      id: 'si-demo-14',
      questionNumber: 14,
      section: 'Indian Economy',
      topic: 'Monetary Policy',
      difficulty: 'Easy',
      text: 'What is the immediate intended purpose when the Reserve Bank of India raises the Repo Rate?',
      options: [
        'To lower retail loan interest rates',
        'To make borrowing costlier and moderate inflation',
        'To remove Cash Reserve Ratio requirements',
        'To directly cut personal income tax slabs',
      ],
      correctOptionIndex: 1,
      answerSource: 'key',
      explanation:
        'Raising the Repo Rate raises short-term funding costs for banks, tempering credit growth and helping control inflation.',
    },
    {
      id: 'si-demo-15',
      questionNumber: 15,
      section: 'Current Affairs',
      topic: 'National Observances',
      difficulty: 'Easy',
      text: 'India observes National Civil Services Day every year on April 21. In which year was it first officially celebrated?',
      options: ['2005', '2006', '2007', '2008'],
      correctOptionIndex: 1,
      answerSource: 'key',
      explanation:
        'April 21 honors Sardar Vallabhbhai Patel’s 1947 address to civil service probationers. The first official observance took place in 2006.',
    },
    {
      id: 'si-demo-16',
      questionNumber: 16,
      section: 'Current Affairs',
      topic: 'Global Environmental Events',
      difficulty: 'Easy',
      text: 'Earth Day is celebrated worldwide every year on which date?',
      options: ['March 22', 'April 22', 'June 5', 'September 16'],
      correctOptionIndex: 1,
      answerSource: 'key',
      explanation:
        'Earth Day is observed on April 22 annually. March 22 is World Water Day, June 5 is World Environment Day, and September 16 is World Ozone Day.',
    },
  ],
};
