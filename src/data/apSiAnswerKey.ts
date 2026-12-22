import type { Difficulty } from '../types/exam';

export interface AnswerMeta {
  /** 0-based index matching options 1) -> 0, 2) -> 1, 3) -> 2, 4) -> 3 */
  ans: number;
  topic: string;
  difficulty: Difficulty;
  explanation: string;
}

/**
 * Verified answer key, topic classification, difficulty tag, and concise
 * original explanations for all 200 questions of AP SI Prelims Mock Test - 7 (Set B-1).
 */
export const AP_SI_ANSWER_KEY: Record<number, AnswerMeta> = {
  // Arithmetic (Q1–Q50)
  1: {
    ans: 3,
    topic: 'Percentages & Alligation',
    difficulty: 'Hard',
    explanation:
      'Initial unemployed % = 22q + 42(100−q) = 4200 − 20q (per 10000). After reduction by 20%, unemployed = 28% = 2800. So 0.8(4200 − 20q) = 2800 ⇒ 4200 − 20q = 3500 ⇒ q = 35%.',
  },
  2: {
    ans: 3,
    topic: 'Ages',
    difficulty: 'Easy',
    explanation:
      'Sum of ages 15 years ago = 75 − 30 = 45. With ratio 8:1, son was 45/9 = 5 years old then. Present age = 20; after 7 years = 27 years.',
  },
  3: {
    ans: 3,
    topic: 'Algebra',
    difficulty: 'Medium',
    explanation:
      'Dividing by 2 gives x + 1/x = 5/2. Then x³ + 1/x³ = (5/2)³ − 3(5/2) = 125/8 − 60/8 = 65/8. Adding 2 gives 81/8.',
  },
  4: {
    ans: 2,
    topic: 'Averages',
    difficulty: 'Easy',
    explanation:
      'The new player (90 kg) covers an increase of 2 kg across all 11 players (+22 kg). Earlier average of 10 players = 90 − 22 = 68 kg.',
  },
  5: {
    ans: 0,
    topic: 'Averages',
    difficulty: 'Easy',
    explanation:
      'In an arithmetic progression, adding k consecutive terms increases the average by k/2 times the common difference. Here k = 3 and d = 2, so increase = (3 × 2)/2 = 3.',
  },
  6: {
    ans: 0,
    topic: 'Boats & Streams',
    difficulty: 'Medium',
    explanation:
      'Let stream speed in B be b and in A be 1.5b. Equating downstream distances: 20(18 + 1.5b) = 21(18 + b) ⇒ 360 + 30b = 378 + 21b ⇒ b = 2 km/h. Stream in A = 3 km/h.',
  },
  7: {
    ans: 1,
    topic: 'Compound Interest',
    difficulty: 'Medium',
    explanation:
      'Testing r = 4%: 12000 × (1.06² − 1.04²) = 12000 × (1.1236 − 1.0816) = 12000 × 0.042 = ₹504. Thus original rate is 4%.',
  },
  8: {
    ans: 2,
    topic: 'Coordinate Geometry',
    difficulty: 'Easy',
    explanation:
      'Distance d = |3(2) + 4(3) + 7| / √(3² + 4²) = |6 + 12 + 7| / 5 = 25 / 5 = 5.',
  },
  9: {
    ans: 0,
    topic: 'Surds & Indices',
    difficulty: 'Medium',
    explanation:
      'Raising to the 12th power: (6^(1/4))^12 = 216, (√2)^12 = 64, (4^(1/3))^12 = 256. So x = 4^(1/3) (x³ = 4) and y = √2 (y² = 2). (4 + 2)/(4 − 2) = 6/2 = 3.',
  },
  10: {
    ans: 1,
    topic: 'Coordinate Geometry',
    difficulty: 'Easy',
    explanation:
      'Diagonals of a parallelogram bisect each other: midpoint of AC = (1, 1) must equal midpoint of BD = ((4+k)/2, 1). Thus 4 + k = 2 ⇒ k = −2.',
  },
  11: {
    ans: 3,
    topic: 'Coordinate Geometry',
    difficulty: 'Easy',
    explanation:
      'Using internal section formula with ratio 3:1: x = (3×11 + 1×(−1))/4 = 32/4 = 8; y = (3×1 + 1×9)/4 = 12/4 = 3 ⇒ (8, 3).',
  },
  12: {
    ans: 2,
    topic: 'Geometry — Triangles',
    difficulty: 'Easy',
    explanation:
      'Since MN ∥ BC, △AMN ~ △ABC with side ratio 7:9. Area ratio = 7²:9² = 49:81. Area of trapezium BMNC = 81 − 49 = 32. Required ratio = 49:32.',
  },
  13: {
    ans: 2,
    topic: 'Geometry — Circles',
    difficulty: 'Easy',
    explanation:
      'A tangent is perpendicular to the radius. By Pythagoras, tangent length = √(37² − 12²) = √(1369 − 144) = √1225 = 35 cm.',
  },
  14: {
    ans: 1,
    topic: 'Heights & Distances',
    difficulty: 'Easy',
    explanation:
      'Height difference = 40√3 × tan 30° = 40√3 × (1/√3) = 40 m. Height of first tower = 130 − 40 = 90 m.',
  },
  15: {
    ans: 0,
    topic: 'Time & Distance',
    difficulty: 'Easy',
    explanation:
      'Effective climb is 1 ft per second. After 57 seconds the monkey reaches 57 ft. On the 58th second it jumps 3 ft to reach the top (60 ft) without slipping back.',
  },
  16: {
    ans: 3,
    topic: 'Simple Interest',
    difficulty: 'Hard',
    explanation:
      'Total value of ₹1,00,000 at end of 5 yrs at 10% SI = ₹1,50,000. Cumulative value of installments with SI = 10k(1.4) + 20k(1.3) + 30k(1.2) + 40k(1.1) = ₹1,20,000. Final payment = ₹30,000.',
  },
  17: {
    ans: 0,
    topic: 'HCF & LCM',
    difficulty: 'Medium',
    explanation:
      'LCM(x√y, y√x) = xy = l. Next, LCM(4x³y³, 2x³y³) = 4x³y³ = 4l³.',
  },
  18: {
    ans: 2,
    topic: 'Linear Equations',
    difficulty: 'Easy',
    explanation:
      'For no solution (parallel lines), a₁/a₂ = b₁/b₂ ⇒ 16/12 = −12/k ⇒ k = (−12 × 12)/16 = −9.',
  },
  19: {
    ans: 0,
    topic: 'Mixtures & Alligation',
    difficulty: 'Easy',
    explanation:
      'Total milk = 1/3 + 1/4 = 7/12. Total water = 2/3 + 3/4 = 17/12. Milk : Water = 7 : 17.',
  },
  20: {
    ans: 1,
    topic: 'Mixtures & Alligation',
    difficulty: 'Hard',
    explanation:
      'Let M = 1, W = 8, J = j; total = 9 + j. Removing 1/4 leaves 0.75M, 6W, 0.75j and adds (9+j)/4 pure milk. Equating W = M + J gives 6 = 0.75 + (9+j)/4 + 0.75j ⇒ 6 = 3 + j ⇒ j = 3. Juice % = 3/12 = 25%.',
  },
  21: {
    ans: 3,
    topic: 'Mensuration 2D',
    difficulty: 'Easy',
    explanation:
      '2π(R − r) = 33 ⇒ 2 × (22/7) × width = 33 ⇒ width = (33 × 7)/44 = 21/4 = 5¼ m.',
  },
  22: {
    ans: 2,
    topic: 'Mensuration 3D',
    difficulty: 'Easy',
    explanation:
      'Radius r = 7 cm. Surface area of 2 spheres = 2 × 4 × (22/7) × 7² = 1232 cm². Total painting cost at ₹3/cm² = ₹3,696.',
  },
  23: {
    ans: 3,
    topic: 'Mensuration 3D',
    difficulty: 'Easy',
    explanation:
      'CSA = 2πrh + πrl = 2(3)(10)(25) + 3(10)(15) = 1500 + 450 = 1950 m². Adding 20% extra: 1950 × 1.2 = 2340 m².',
  },
  24: {
    ans: 1,
    topic: 'Mensuration 3D',
    difficulty: 'Medium',
    explanation:
      '4πR² = 3πr² ⇒ R/r = √3/2. Volume ratio = (4/3 πR³) / (2/3 πr³) = 2(R/r)³ = 2 × (3√3/8) = 3√3 : 4.',
  },
  25: {
    ans: 1,
    topic: 'Mensuration 3D',
    difficulty: 'Medium',
    explanation:
      'Volume of cuboid = 18×36×72 = 46656 cm³. Each cube has volume 5832 = 18³ ⇒ side = 18 cm. Cuboid TSA = 2(648 + 2592 + 1296) = 9072. Sum of 8 cubes LSA = 8×4×18² = 10368. Ratio = 9072:10368 = 7:8.',
  },
  26: {
    ans: 2,
    topic: 'Mensuration 3D',
    difficulty: 'Hard',
    explanation:
      'Original TSA = 2π(7)(28) = 1232 cm². Horizontal cut adds 2πr² = 308 cm²; vertical cut adds 2(2rh) = 588 cm². Total increase = 896 cm². % increase = (896/1232)×100 ≈ 72.72%.',
  },
  27: {
    ans: 3,
    topic: 'Number System',
    difficulty: 'Medium',
    explanation:
      'For a factor to be a perfect square, exponents of each prime must be even. Choices: 2^(0,2,4,6) → 4; 3^(0..8) → 5; 5^(0..8) → 5; 7^(0..10) → 6. Total = 4×5×5×6 = 600.',
  },
  28: {
    ans: 2,
    topic: 'Number System',
    difficulty: 'Easy',
    explanation:
      'Since 17 is prime, (a−b)(a+b) = 1×17 ⇒ a = 9, b = 8. Then a² + b² − ab = 81 + 64 − 72 = 73.',
  },
  29: {
    ans: 1,
    topic: 'Pipes & Cisterns',
    difficulty: 'Medium',
    explanation:
      'Let efficiencies be A = 2, B = 1. Total work = (2+1)×16 = 48 units. In 20 h, A completes 40 units. C finishes remaining 8 units in 8 h ⇒ C = 1, which is 100% of B.',
  },
  30: {
    ans: 0,
    topic: 'Partnership',
    difficulty: 'Medium',
    explanation:
      'Time-weighted investments: Aditi = 15k(1)+9k(2) = 33k; Mohit = 25k(1)+15k(2) = 55k ⇒ ratio 3:5. Aditi gets 3/8 of remaining 80% profit = 30%.',
  },
  31: {
    ans: 2,
    topic: 'Partnership',
    difficulty: 'Medium',
    explanation:
      'Let A = x, B = x+4000, C = 3x. Profit shares: A = 12x, B = 8(x+4000), C = 12x. Given B/Total = 2/5 ⇒ 8(x+4000)/(32x+32000) = 2/5 ⇒ x = 4000. So C = 3x = ₹12,000.',
  },
  32: {
    ans: 1,
    topic: 'Percentages',
    difficulty: 'Medium',
    explanation:
      'A 10% (1/10) price drop increases quantity by 1/9 for the same spend. 1/9 of original qty = 5 kg ⇒ original qty = 45 kg for ₹100. Original price = 100/45 = 20/9 = ₹2 2/9 per kg.',
  },
  33: {
    ans: 0,
    topic: 'Profit & Loss',
    difficulty: 'Medium',
    explanation:
      'Overall profit % depends only on the weighted sales: (1/2)(+25%) + (1/4)(−10%) + (1/4)(0%) = 12.5% − 2.5% = 10%.',
  },
  34: {
    ans: 0,
    topic: 'Profit & Loss',
    difficulty: 'Medium',
    explanation:
      'MP − CP = 180 and 0.9MP − 1.3CP = 18. Substituting MP = CP + 180 gives 162 − 0.4CP = 18 ⇒ CP = 360, MP = 540. Markup = (180/360)×100 = 50%.',
  },
  35: {
    ans: 3,
    topic: 'Algebra — Polynomials',
    difficulty: 'Medium',
    explanation:
      'Dividing 6x⁴ + 8x³ + 17x² + 21x + 7 by 3x² + 4x + 1 gives quotient 2x² + 5 and remainder x + 2. Matching ax + b yields a = 1, b = 2.',
  },
  36: {
    ans: 2,
    topic: 'Probability',
    difficulty: 'Easy',
    explanation:
      'Favorable outcomes with product 6: (1,6), (6,1), (2,3), (3,2) → 4 outcomes out of 36. Probability = 4/36 = 1/9.',
  },
  37: {
    ans: 2,
    topic: 'Progressions (AP)',
    difficulty: 'Medium',
    explanation:
      '(a+10d)/(a+17d) = 2/3 ⇒ 3a+30d = 2a+34d ⇒ a = 4d. Then S₅/S₁₀ = [(5/2)(2a+4d)] / [5(2a+9d)] = 12d / 34d = 6 : 17.',
  },
  38: {
    ans: 3,
    topic: 'Ratios & Percentages',
    difficulty: 'Medium',
    explanation:
      'Let incomes be 2x and 3x. After 10% groceries: 1.8x and 2.7x. Bills: A = 0.25(2x) = 0.5x, so B = 1.0x. Remaining: 1.3x and 1.7x. Diff = 0.4x = 8000 ⇒ x = 20,000 ⇒ B’s bill = ₹20,000.',
  },
  39: {
    ans: 0,
    topic: 'Word Problems',
    difficulty: 'Easy',
    explanation:
      'If n friends attended, 768/n − 768/(n+4) = 16. Testing n = 12: 64 − 48 = 16. So 12 friends participated.',
  },
  40: {
    ans: 0,
    topic: 'Races & Distance',
    difficulty: 'Hard',
    explanation:
      'Dead heat at 400 m start means while P runs 1500 m, Q runs 1100 m. With 200 m start, Q still has 200 m remaining when P finishes, taking 8 s ⇒ Q’s speed = 25 m/s. Time for P = 1100/25 = 44 s.',
  },
  41: {
    ans: 2,
    topic: 'Simple Interest',
    difficulty: 'Easy',
    explanation:
      'Same interest rate cancels out: 6(x + 500) = 1.44 × 5x ⇒ 6x + 3000 = 7.2x ⇒ 1.2x = 3000 ⇒ x = ₹2,500.',
  },
  42: {
    ans: 1,
    topic: 'Number Series',
    difficulty: 'Easy',
    explanation:
      'Telescoping series with common factor 3 in denominator: (1/3)(1 − 1/16) = (1/3)(15/16) = 5/16.',
  },
  43: {
    ans: 1,
    topic: 'Statistics — Median',
    difficulty: 'Easy',
    explanation:
      'There are 10 sorted terms; median is the average of the 5th and 6th terms: ((X+1)+(X+3))/2 = X+2 = 22 ⇒ X = 20.',
  },
  44: {
    ans: 0,
    topic: 'Indices & Exponents',
    difficulty: 'Medium',
    explanation:
      'Write in base 0.4: 0.4³ × 0.4⁷ = 0.4ˣ × 0.4⁸ ⇒ x = 2. Then (x⁻¹ − 1)/(x − 1) = (1/2 − 1)/(2 − 1) = −1/2.',
  },
  45: {
    ans: 0,
    topic: 'Time & Distance',
    difficulty: 'Medium',
    explanation:
      'Lap 2 speed = 15 m/s = 54 km/h ⇒ time = 162/54 = 3 h. Total time = 4 + 3 + 4 = 11 h. Total distance = 50×11 = 550 km. Lap 3 distance = 550 − 200 − 162 = 188 km ⇒ speed = 188/4 = 47 km/h.',
  },
  46: {
    ans: 0,
    topic: 'Time & Distance',
    difficulty: 'Easy',
    explanation:
      'Ram takes 6 h and Raju takes 10 h. Meeting time = (6 × 10)/(6 + 10) = 60/16 = 3.75 h = 3 h 45 min after 8:00 a.m. ⇒ 11:45 a.m.',
  },
  47: {
    ans: 0,
    topic: 'Trains',
    difficulty: 'Easy',
    explanation:
      'Initial speed = (480 + 240)/36 = 20 m/s. New speed = 75% of 20 = 15 m/s. New distance = 480 + 960 = 1440 m. Time = 1440/15 = 96 s = 1 min 36 sec.',
  },
  48: {
    ans: 2,
    topic: 'Trigonometry',
    difficulty: 'Medium',
    explanation:
      'cos²A/(cosA−sinA) + sin²A/(sinA−cosA) = (cos²A−sin²A)/(cosA−sinA) = cosA + sinA. Adding 2sinA − cosA yields 3sinA.',
  },
  49: {
    ans: 3,
    topic: 'Time & Work',
    difficulty: 'Easy',
    explanation:
      'Remaining work after 4 days = 45 × 12 = 540 man-days. With 36 workers left, it takes 540/36 = 15 more days. Total days = 4 + 15 = 19.',
  },
  50: {
    ans: 0,
    topic: 'Time & Work',
    difficulty: 'Hard',
    explanation:
      'LCM(15, 20, 24) = 120 units (rates A=8, B=6, C=5). A works (x−6) days, B works 7 days, C works 6 days: 8(x−6) + 6(7) + 5(6) = 120 ⇒ 8x + 24 = 120 ⇒ x = 12.',
  },

  // Reasoning (Q51–Q100)
  51: {
    ans: 2,
    topic: 'Coding & Decoding',
    difficulty: 'Easy',
    explanation:
      'Letters shift alternately by +2, +3, +2, +3… Applying to AMICABLE: A+2=C, M+3=P, I+2=K, C+3=F, A+2=C, B+3=E, L+2=N, E+3=H → CPKFCENH.',
  },
  52: {
    ans: 2,
    topic: 'Coding & Decoding',
    difficulty: 'Easy',
    explanation:
      '"capital" is common to statements 1 & 2 → "mo". "cost" is common to statements 2 & 3 → "to". Remaining in statement 2: "currency" → "lo".',
  },
  53: {
    ans: 1,
    topic: 'Order & Ranking',
    difficulty: 'Easy',
    explanation:
      'Sita’s rank from top = 123 − 73 + 1 = 51. Number of students strictly between rank 27 and rank 51 = 51 − 27 − 1 = 23.',
  },
  54: {
    ans: 2,
    topic: 'Inequalities',
    difficulty: 'Easy',
    explanation:
      'From W ≥ T = B, we get B ≤ W (Conclusion I is true). From C > X ≥ O = P, we get C > P, i.e., P < C (Conclusion II is true). Both conclusions are true.',
  },
  55: {
    ans: 0,
    topic: 'Number Analogy',
    difficulty: 'Medium',
    explanation:
      'Pattern: (n × 9) − 10. For 24: 24×9 − 10 = 206. For 19: 19×9 − 10 = 171 − 10 = 161.',
  },
  56: {
    ans: 0,
    topic: 'Syllogisms',
    difficulty: 'Medium',
    explanation:
      'No definite link connects cups and glass, and "Some cups are glass" (I) + "No cup is glass" (III) form a complementary pair. Thus Either I or III follows.',
  },
  57: {
    ans: 3,
    topic: 'Number Series',
    difficulty: 'Easy',
    explanation:
      'Alternating pattern: odd positions add +6 (18, 24, 36? Wait: 18+6=24, 24+12=36); even positions add +12 (36, 48, 60). Missing term is 36.',
  },
  58: {
    ans: 1,
    topic: 'Blood Relations',
    difficulty: 'Medium',
    explanation:
      'A ÷ R (A mother of R), R × T (R father of T), T − Y (T sister of Y), Y + U (Y daughter of U). Thus R and U are spouses, and A is R’s mother ⇒ A is mother-in-law of U.',
  },
  59: {
    ans: 2,
    topic: 'Scheduling Puzzle',
    difficulty: 'Medium',
    explanation:
      'Unique order Mon–Sun: B, G(Tue), D, A(Thu), C(Fri), F(Sat), E(Sun). Therefore C attends class on Friday.',
  },
  60: {
    ans: 0,
    topic: 'Missing Number Matrix',
    difficulty: 'Hard',
    explanation:
      'Sorting each row shows consecutive step differences: Row 1 (43, 59, 76 → +16, +17); Row 2 (36, 60, 84 → +24, +24); Row 3 (26, 34, 43 → +8, +9). Missing number = 43.',
  },
  61: {
    ans: 1,
    topic: 'Direction Sense',
    difficulty: 'Medium',
    explanation:
      'Plotting coordinates: E is NE of R, M is NE of V, K is NE of T, whereas T is SE/SW relative — specifically T, E is oriented differently from the other three pairs.',
  },
  62: {
    ans: 0,
    topic: 'Counting Figures',
    difficulty: 'Hard',
    explanation:
      'Label outer left A(top), M(mid), B(bottom); center C(top), X(crossing), D(bottom); right E(tip), F(bottom-right); diagonal P–X–Q–F. Counting all triangles: ACM, MBD, MCD, PCX, CED, XDQ, DQF, QEF, DEF, and XDF = 10 triangles.',
  },
  63: {
    ans: 0,
    topic: 'Clocks',
    difficulty: 'Easy',
    explanation:
      'Hour hand rotates 30° per hour (0.5° per minute). From 12:00 to 04:10 is 250 minutes ⇒ 250 × 0.5° = 125°.',
  },
  64: {
    ans: 3,
    topic: 'Statement & Assumptions',
    difficulty: 'Easy',
    explanation:
      'Both assumptions naturally underlie the quote: stopping effort brings defeat (I), and continuing increases odds of success (II).',
  },
  65: {
    ans: 1,
    topic: 'Seating Arrangement',
    difficulty: 'Hard',
    explanation:
      'Note: options 1 and 4 are identical on a 6-seat table ("Third to the right" = "Third to the left"), making "Immediate left" the unique intended choice from the seating key.',
  },
  66: {
    ans: 1,
    topic: 'Letter & Symbol Series',
    difficulty: 'Medium',
    explanation:
      'The series repeats the 6-character block "8 # & ? $ 6". Sequentially filling the 6 blanks gives # 6 $ & & ?.',
  },
  67: {
    ans: 1,
    topic: 'Venn Diagrams',
    difficulty: 'Easy',
    explanation:
      'Summing each player’s region: Dhoni (rectangle) = 45 + 12 + 24 = 81; AB de Villiers (circle) = 24 + 18 + 35 = 77; Virat (triangle) = 12 + 23 + 18 = 53. Dhoni has the maximum.',
  },
  68: {
    ans: 0,
    topic: 'Dictionary Order',
    difficulty: 'Easy',
    explanation:
      'Alphabetical sequence: Allegation (C) → Allegiance (A) → Alliterate (E) → Allocation (B) → Allographs (D) ⇒ C, A, E, B, D.',
  },
  69: {
    ans: 3,
    topic: 'Mathematical Operations',
    difficulty: 'Easy',
    explanation:
      'Replacing operators: 16 × 2 + 5 − 3 = 32 + 5 − 3 = 34.',
  },
  70: {
    ans: 2,
    topic: 'Syllogisms',
    difficulty: 'Medium',
    explanation:
      'No direct restriction connects studs and purses. Conclusions I ("Some studs are purses") and II ("No stud is purse") form an Either/Or complementary pair.',
  },
  71: {
    ans: 1,
    topic: 'Statement & Conclusions',
    difficulty: 'Easy',
    explanation:
      'Conclusion I directly restates the given definition of deforestation; Conclusion II contradicts the meaning of flood. Only I follows.',
  },
  72: {
    ans: 1,
    topic: 'Number Sets',
    difficulty: 'Easy',
    explanation:
      'In both sets, (1st ÷ 2 = 2nd) and (1st ÷ 3 = 3rd): 144/2=72, 144/3=48; 90/2=45, 90/3=30. Matches (84, 42, 28).',
  },
  73: {
    ans: 0,
    topic: 'Alphabet Series',
    difficulty: 'Easy',
    explanation:
      'Each letter advances by +1 from cluster to cluster: R+1=S, T+1=U, V+1=W, X+1=Y → SUWY.',
  },
  74: {
    ans: 2,
    topic: 'Scheduling Puzzle',
    difficulty: 'Medium',
    explanation:
      'Unique schedule Mon–Sun: S, N, M, Q, O, P, R. M’s appointment falls on Wednesday.',
  },
  75: {
    ans: 3,
    topic: 'Linear Seating Puzzle',
    difficulty: 'Hard',
    explanation:
      'Unique order (L→R): H(7), E(28), G(10), C(42), F(18), B(36), D(13), A(30). Among A(30), E(28), G(10), D(13), only D has an odd/prime age.',
  },
  76: {
    ans: 0,
    topic: 'Linear Seating Puzzle',
    difficulty: 'Hard',
    explanation:
      'In H(7), E(28), G(10), C(42), F(18), B(36), D(13), A(30), the person aged 28 (E) sits second to the left of the oldest person (C, 42).',
  },
  77: {
    ans: 2,
    topic: 'Coded Blood Relations',
    difficulty: 'Hard',
    explanation:
      'X % P (X son-in-law of P) and P − C (C wife of P) make C the mother of X’s wife. Using + and #: C + D (D son of C) and D # E (E only sister of D) confirms E is X’s wife.',
  },
  78: {
    ans: 0,
    topic: 'Direction Sense',
    difficulty: 'Easy',
    explanation:
      'Golu is north of Damu, and Kanu is east of Damu. Looking from Golu toward Kanu gives the Southeast direction.',
  },
  79: {
    ans: 3,
    topic: 'Coding & Decoding',
    difficulty: 'Hard',
    explanation:
      'Rule: sum of reverse alphabetical positions (Z=1…A=26) + 14. OENI: 12+22+13+18+14 = 79. WASR: 4+26+8+9+14 = 61. QJTD: 10+17+7+23+14 = 71.',
  },
  80: {
    ans: 2,
    topic: 'Scheduling Puzzle',
    difficulty: 'Medium',
    explanation:
      'Unique order Mon–Sun: U, T, S, P, R, Q, V. Exactly Two people (T and S) have exams between U and P.',
  },
  81: {
    ans: 3,
    topic: 'Floor Puzzle',
    difficulty: 'Medium',
    explanation:
      'Unique floor arrangement (top→bottom): 6:L, 5:D, 4:F, 3:E, 2:N, 1:M. N lives immediately above M.',
  },
  82: {
    ans: 0,
    topic: 'Circular Seating',
    difficulty: 'Hard',
    explanation:
      'Unique circular order moving left (clockwise): A–C–F–B–D–E–G. Immediate left neighbors: B→D(4), E→G(3), A→C(2), F→B(1) ⇒ A-4, B-3, C-2, D-1.',
  },
  83: {
    ans: 1,
    topic: 'Alphanumeric Series',
    difficulty: 'Easy',
    explanation:
      'Checking symbols preceded by an even digit and NOT followed by an odd digit: 8*7 (no), 6$= (YES), 4#9 (no). Only One symbol satisfies both rules.',
  },
  84: {
    ans: 2,
    topic: 'Row Seating Puzzle',
    difficulty: 'Hard',
    explanation:
      'Unique placement: Bani=1, Anu=5, Dia=6, Era=7, Chang=10, Fiza=13; total seats = 3×5 = 15. Vacant rows = 15 − 6 = 9.',
  },
  85: {
    ans: 3,
    topic: 'Row Seating Puzzle',
    difficulty: 'Hard',
    explanation:
      'Row 1 is occupied by Bani (so I is incorrect). Anu is in row 5 (prime, II true) and Dia(6) sits between Anu(5) and Era(7) (III true).',
  },
  86: {
    ans: 0,
    topic: 'Syllogisms',
    difficulty: 'Easy',
    explanation:
      'All oranges are inside apples, and apples do not touch bananas, so no orange is a banana (I follows). II does not necessarily follow.',
  },
  87: {
    ans: 1,
    topic: 'Blood Relations',
    difficulty: 'Easy',
    explanation:
      'M is the wife of O, and O is the brother of B. Therefore M is B’s sister-in-law.',
  },
  88: {
    ans: 1,
    topic: 'Direction Sense',
    difficulty: 'Easy',
    explanation:
      'Relative to the theatre, the restaurant is 5 m West and 12 m North. Distance = √(5² + 12²) = 13 m in the North-west direction.',
  },
  89: {
    ans: 0,
    topic: 'Number Analogy',
    difficulty: 'Medium',
    explanation:
      'Formula: n(n−1)/2. 12×11/2 = 66; 24×23/2 = 276; 10×9/2 = 45.',
  },
  90: {
    ans: 2,
    topic: 'Odd One Out',
    difficulty: 'Easy',
    explanation:
      'Letter gaps: UW-XZ (+2,+1,+2), GI-JL (+2,+1,+2), AC-DF (+2,+1,+2), whereas RT-VX has (+2,+2,+2).',
  },
  91: {
    ans: 0,
    topic: 'Data Sufficiency',
    difficulty: 'Medium',
    explanation:
      'Combining I and II still leaves two valid left-to-right orders: Pallavi-Shreya-Monika-Ritu-Alka or Alka-Ritu-Pallavi-Shreya-Monika. Left end cannot be fixed.',
  },
  92: {
    ans: 0,
    topic: 'Data Sufficiency',
    difficulty: 'Easy',
    explanation:
      'Neither statement mentions Rohan at all, so the oldest among the five cannot be determined.',
  },
  93: {
    ans: 0,
    topic: 'Data Sufficiency',
    difficulty: 'Medium',
    explanation:
      'Combining both statements fixes D, F, B, C, but A and E can swap places on either side of C. Thus C’s immediate right cannot be uniquely identified.',
  },
  94: {
    ans: 0,
    topic: 'Data Sufficiency',
    difficulty: 'Easy',
    explanation:
      'Statement I gives T > M > L and II gives N > L > V, with no relation between T and N. Tallest tree cannot be determined.',
  },
  95: {
    ans: 0,
    topic: 'Statement & Arguments',
    difficulty: 'Easy',
    explanation:
      'Argument I directly supports public health and rest near hospitals; Argument II is an extreme exaggeration. Only I is strong.',
  },
  96: {
    ans: 0,
    topic: 'Direction Sense',
    difficulty: 'Easy',
    explanation:
      'Starting East (0°) and turning 225° counter-clockwise (left): 90°=North, 180°=West, 225°=South-West.',
  },
  97: {
    ans: 0,
    topic: 'Alphabetical Arrangement',
    difficulty: 'Easy',
    explanation:
      'Sorting THERMOSTABILITY gives ABEHIILMORSTTTY (15 letters). The 5th letter from the right is S.',
  },
  98: {
    ans: 2,
    topic: 'Decision Making',
    difficulty: 'Medium',
    explanation:
      'She enrolled in PG but neither completion nor percentage is stated, and her 55% skill test score is below the 70% threshold for the referral exception.',
  },
  99: {
    ans: 3,
    topic: 'Decision Making',
    difficulty: 'Easy',
    explanation:
      'Born 5 Aug 1986 → only 21 years old on 01.09.2007 (minimum required is 24), with no IT work experience for referral. Not to be selected.',
  },
  100: {
    ans: 0,
    topic: 'Decision Making',
    difficulty: 'Easy',
    explanation:
      'Meets every criterion on 01.09.2007: age 25 (24–30), graduation 68% (≥60%), PGDCA 70% (≥65%), and Skill Test 70% (≥55%). Selected.',
  },

  // General Science (Q101–Q120)
  101: {
    ans: 2,
    topic: 'Physics — Sound',
    difficulty: 'Medium',
    explanation:
      'Timbre (quality) depends on the waveform and presence of harmonics/overtones, not merely on frequency and amplitude.',
  },
  102: {
    ans: 2,
    topic: 'Physics — Mechanics',
    difficulty: 'Easy',
    explanation:
      'Work W = F·d·cos θ. When displacement is perpendicular (θ = 90°), cos 90° = 0, so zero work is done.',
  },
  103: {
    ans: 0,
    topic: 'Physics — Energy',
    difficulty: 'Easy',
    explanation:
      'By conservation of mechanical energy, the initial kinetic energy at launch point A converts fully into gravitational potential energy at peak height B.',
  },
  104: {
    ans: 1,
    topic: 'Physics — Nuclear Physics',
    difficulty: 'Medium',
    explanation:
      'Strong nuclear force is the strongest fundamental force (so A is false). Statements B and C are both accurate.',
  },
  105: {
    ans: 1,
    topic: 'Physics — Vectors & Scalars',
    difficulty: 'Easy',
    explanation:
      'Displacement (A), Force (B), Acceleration (D), and Momentum (E) carry magnitude and direction; temperature and distance are scalars.',
  },
  106: {
    ans: 0,
    topic: 'Physics — Heat Transfer',
    difficulty: 'Easy',
    explanation:
      'Conduction heats a coffee spoon (2), convection creates land/sea breezes (4), radiation brings solar heat (1), and silvering reduces loss in a flask (3).',
  },
  107: {
    ans: 1,
    topic: 'Chemistry — Solutions',
    difficulty: 'Easy',
    explanation:
      'Ethylene glycol acts as an antifreeze agent by depressing the freezing point of water in the radiator.',
  },
  108: {
    ans: 3,
    topic: 'Chemistry — Elements',
    difficulty: 'Easy',
    explanation:
      'Lightest element: Hydrogen (3); heaviest natural element: Uranium (4); densest metal: Osmium (1); hardest non-metal: Diamond (5); lightest metal: Lithium (2).',
  },
  109: {
    ans: 1,
    topic: 'Chemistry — Compounds',
    difficulty: 'Medium',
    explanation:
      'Milk of Magnesia is Magnesium Hydroxide, Mg(OH)₂ — not magnesium carbonate.',
  },
  110: {
    ans: 1,
    topic: 'Chemistry — States of Matter',
    difficulty: 'Easy',
    explanation:
      'Liquefaction of gases requires high pressure (pushing molecules closer) and low temperature (reducing kinetic energy).',
  },
  111: {
    ans: 3,
    topic: 'Chemistry — Nuclear Energy',
    difficulty: 'Easy',
    explanation:
      'All three facts are correct: power reactors run controlled fission, thorium comes from monazite sands, and Kerala coasts hold major deposits.',
  },
  112: {
    ans: 2,
    topic: 'Chemistry — Reactions',
    difficulty: 'Easy',
    explanation:
      'A-1 (combination), B-2 (thermal decomposition), C-3 (single displacement), D-4 (double displacement precipitation).',
  },
  113: {
    ans: 2,
    topic: 'Biology — Botany',
    difficulty: 'Medium',
    explanation:
      'Autochory is self-dispersal of seeds by explosive bursting of mature fruit pods.',
  },
  114: {
    ans: 1,
    topic: 'Biology — Human Health',
    difficulty: 'Easy',
    explanation:
      'Pyorrhea: pus (4); Gingivitis: gum swelling (3); Fluorosis: yellow discoloration (2); Tooth decay: enamel erosion (1).',
  },
  115: {
    ans: 3,
    topic: 'Biology — Digestion',
    difficulty: 'Medium',
    explanation:
      'All four statements accurately describe stomach HCl, chyme formation, antacids, and Helicobacter pylori’s role in ulcers.',
  },
  116: {
    ans: 3,
    topic: 'Biology — Evolution',
    difficulty: 'Medium',
    explanation:
      'Matching options cleanly: Human → Appendix (4), Snakes → Legs/vestigial spurs (2), Sheep/Goat → Wool/hair (3), Blue Whale → Hindlimb bones (1).',
  },
  117: {
    ans: 1,
    topic: 'Biology — Plant Hormones',
    difficulty: 'Medium',
    explanation:
      'Gibberellins promote parthenocarpy (seedless grapes), increase stalk length, and break seed dormancy.',
  },
  118: {
    ans: 2,
    topic: 'Biology — Plant Kingdom',
    difficulty: 'Hard',
    explanation:
      'In gymnosperms, the endosperm forms prior to fertilization and is haploid (n), unlike the triploid (3n) endosperm of angiosperms.',
  },
  119: {
    ans: 1,
    topic: 'Biology — Biotechnology',
    difficulty: 'Medium',
    explanation:
      'Bacillus thuringiensis is a soil bacterium, not a virus (so A is false). Statements B and C are true.',
  },
  120: {
    ans: 2,
    topic: 'Biology — Nutrition',
    difficulty: 'Easy',
    explanation:
      'Eating members of one’s own species is cannibalism, not carnivory (so D is false). A, B, and C are accurate.',
  },

  // Geography (Q121–Q135)
  121: {
    ans: 2,
    topic: 'Location & Time',
    difficulty: 'Easy',
    explanation:
      'Indian Standard Time corresponds to the 82°30′E meridian passing near Mirzapur in Uttar Pradesh.',
  },
  122: {
    ans: 0,
    topic: 'Physiography',
    difficulty: 'Easy',
    explanation:
      'The Northern Plains consist of river-borne alluvium (Indus, Ganga, Brahmaputra), not basaltic lava (which forms the Deccan Plateau).',
  },
  123: {
    ans: 1,
    topic: 'Agriculture',
    difficulty: 'Medium',
    explanation:
      'Shifting cultivation names: Western Ghats = Kumari (2), Meghalaya = Jhum (4), Madhya Pradesh = Penda (1), Odisha = Podu (3).',
  },
  124: {
    ans: 0,
    topic: 'Indian Climate',
    difficulty: 'Easy',
    explanation:
      'Under Koeppen’s scheme, "Cwg" denotes a warm temperate monsoon climate with dry winters across the Gangetic plains.',
  },
  125: {
    ans: 2,
    topic: 'Himalayan Ranges',
    difficulty: 'Easy',
    explanation:
      'Moving north to south across the western Himalayas: Karakoram → Ladakh → Zaskar → Pir Panjal.',
  },
  126: {
    ans: 3,
    topic: 'Drainage Systems',
    difficulty: 'Easy',
    explanation:
      'Lohit→Brahmaputra (1), Koyna→Krishna (2), Gilgit→Indus (3), Spiti→Sutlej (4).',
  },
  127: {
    ans: 1,
    topic: 'Biosphere Reserves',
    difficulty: 'Medium',
    explanation:
      'West to east longitude: Nanda Devi (Uttarakhand, D) → Khangchendzonga (Sikkim, B) → Manas (Assam, C) → Dihang-Dibang (Arunachal Pradesh, A).',
  },
  128: {
    ans: 0,
    topic: 'Transport & Waterways',
    difficulty: 'Easy',
    explanation:
      'National Waterway-1 runs 1,620 km along the Ganga–Bhagirathi–Hooghly system between Prayagraj (Allahabad) and Haldia.',
  },
  129: {
    ans: 2,
    topic: 'Demography',
    difficulty: 'Medium',
    explanation:
      'India’s average annual exponential population growth rate during 2001–2011 was 1.64%.',
  },
  130: {
    ans: 0,
    topic: 'Earth & Seasons',
    difficulty: 'Easy',
    explanation:
      'The Summer Solstice on 21 June brings the longest day and shortest night in the Northern Hemisphere.',
  },
  131: {
    ans: 2,
    topic: 'Demography',
    difficulty: 'Medium',
    explanation:
      'Chronological sequence of India’s 4 demographic phases: Stagnant (1901–21, C) → Steady (1921–51, A) → Rapid (1951–81, B) → High growth slowing (post-1981, D).',
  },
  132: {
    ans: 0,
    topic: 'Physiography — Doabs',
    difficulty: 'Medium',
    explanation:
      'Bist/Jalandhar lies between Beas & Sutlej (A) and Bari between Beas & Ravi (B). Sindh Sagar is Indus–Jhelum and Chhaj is Chenab–Jhelum.',
  },
  133: {
    ans: 3,
    topic: 'Coastal Plains',
    difficulty: 'Easy',
    explanation:
      'All three descriptions of the Eastern Coastal Plains (extent, major deltas, and greater width than the west coast) are correct.',
  },
  134: {
    ans: 2,
    topic: 'Indian Climate',
    difficulty: 'Medium',
    explanation:
      'Western Disturbances travel eastward (not westward) across West Asia into northern India, picking up moisture from the Caspian Sea and Persian Gulf to aid Rabi crops.',
  },
  135: {
    ans: 2,
    topic: 'Plateaus & Rivers',
    difficulty: 'Medium',
    explanation:
      'Assertion is true, but the Chotanagpur Plateau is drained primarily by the Damodar, Subarnarekha, and Barakar rivers — not Chambal and Betwa.',
  },

  // Indian Polity (Q136–Q150)
  136: {
    ans: 2,
    topic: 'Fundamental Rights',
    difficulty: 'Medium',
    explanation:
      '"Untouchability" is not defined in the Constitution or the Protection of Civil Rights Act, 1955 (B is false). A and C are correct.',
  },
  137: {
    ans: 0,
    topic: 'Federalism — Seventh Schedule',
    difficulty: 'Hard',
    explanation:
      'Cooperative societies belong to the State List (Entry 32), not the Union List. Lotteries (40), RBI/forex/currency (36/38), and inter-state corporations (44) are Union subjects.',
  },
  138: {
    ans: 0,
    topic: 'Constitutional Amendments',
    difficulty: 'Easy',
    explanation:
      'Article 368 provides no joint sitting for a Constitutional Amendment Bill; each House must pass it separately by special majority.',
  },
  139: {
    ans: 2,
    topic: 'Constitutional Rights',
    difficulty: 'Medium',
    explanation:
      'Post-44th Amendment (1978), Article 300A makes the right to property a constitutional legal right removable only by authority of law.',
  },
  140: {
    ans: 2,
    topic: 'Constitutional Amendments',
    difficulty: 'Medium',
    explanation:
      'The 24th Constitutional Amendment Act (1971) stated that amendments under Article 368 are not "law" under Article 13.',
  },
  141: {
    ans: 1,
    topic: 'Constituent Assembly',
    difficulty: 'Medium',
    explanation:
      'G.V. Mavalankar chaired the Committee on the Functions of the Constituent Assembly (and later became the first Lok Sabha Speaker).',
  },
  142: {
    ans: 2,
    topic: 'Taxation & GST',
    difficulty: 'Medium',
    explanation:
      'Article 246A grants simultaneous (not exclusive) power to Parliament and States for intra-state GST. Only statement C (GST Council under Article 279A) is correct.',
  },
  143: {
    ans: 1,
    topic: 'Parliament',
    difficulty: 'Medium',
    explanation:
      'Article 97 covers the salaries and allowances of the Chairman/Deputy Chairman of Rajya Sabha and Speaker/Deputy Speaker of Lok Sabha.',
  },
  144: {
    ans: 1,
    topic: 'DPSP',
    difficulty: 'Hard',
    explanation:
      'Two listed DPSPs were added later by the 42nd Amendment (1976): healthy development of children (Art. 39(f)) and equal justice/free legal aid (Art. 39A).',
  },
  145: {
    ans: 1,
    topic: 'Judiciary',
    difficulty: 'Easy',
    explanation:
      'The Supreme Court (and High Courts) determine constitutional validity of laws through judicial review.',
  },
  146: {
    ans: 1,
    topic: 'Judiciary',
    difficulty: 'Easy',
    explanation:
      'Both the Supreme Court (Art. 129) and High Courts (Art. 215) are Courts of Record, so A is false and B is true.',
  },
  147: {
    ans: 2,
    topic: 'Constitutional History',
    difficulty: 'Hard',
    explanation:
      'Pitt’s India Act 1784 did not abolish the Company’s trade monopoly (that happened later under Charter Acts 1813/1833). A and C are correct.',
  },
  148: {
    ans: 2,
    topic: 'Judicial Review',
    difficulty: 'Easy',
    explanation:
      'Article 23 prohibits forced labour and human trafficking, not judicial review (which flows from Arts. 13, 32, and 226). A and C are correct.',
  },
  149: {
    ans: 1,
    topic: 'Union Executive',
    difficulty: 'Medium',
    explanation:
      'Art 75(1A): 15% cap (4); 75(2): pleasure of President (2); 75(3): collective responsibility (3); 75(5): 6-month membership rule (1).',
  },
  150: {
    ans: 1,
    topic: 'Parliament',
    difficulty: 'Medium',
    explanation:
      'India’s joint sitting mechanism (Art. 108) is borrowed from the Australian Constitution, not the British system. A, B, and C are true.',
  },

  // History (Q151–Q170)
  151: {
    ans: 1,
    topic: 'Indus Valley Civilization',
    difficulty: 'Easy',
    explanation:
      'The Pashupati seal shows an elephant, tiger, rhinoceros, buffalo, and two deer below — not a lion.',
  },
  152: {
    ans: 3,
    topic: 'Vedic Period',
    difficulty: 'Medium',
    explanation:
      '"Godhuli" literally means cow-dust time (dusk) and was used to denote time in the Rigvedic era.',
  },
  153: {
    ans: 2,
    topic: 'Vedic Period',
    difficulty: 'Hard',
    explanation:
      'Later Vedic culture used Black & Red Ware, Black Slipped Ware, Painted Grey Ware, and Red Ware. NBPW (E) emerged later around 6th c. BCE.',
  },
  154: {
    ans: 1,
    topic: 'Jainism',
    difficulty: 'Medium',
    explanation:
      'B inverts the vows of brahmacharya and aparigraha; C reverses Anekantavad (which holds reality is multi-faceted). A and D are true.',
  },
  155: {
    ans: 2,
    topic: 'Delhi Sultanate',
    difficulty: 'Medium',
    explanation:
      'Muhammad bin Tughlaq introduced token currency because of a global shortage of silver in the 14th century, making Statement II false.',
  },
  156: {
    ans: 2,
    topic: 'Delhi Sultanate — Art',
    difficulty: 'Easy',
    explanation:
      'Qutub Minar was begun by Qutubuddin Aibak, finished by Iltutmish, and repaired/extended by Firoz Shah Tughlaq. Alauddin Khilji built Alai Darwaza, not the minaret.',
  },
  157: {
    ans: 0,
    topic: 'Mughal Empire',
    difficulty: 'Easy',
    explanation:
      'Babur was born in Andijan in the Fergana Valley (modern Uzbekistan), not in Kabul.',
  },
  158: {
    ans: 2,
    topic: 'Modern India — EIC',
    difficulty: 'Hard',
    explanation:
      'Queen Elizabeth’s 1600 charter granted an initial 15-year monopoly (not indefinite), and James I extended it in 1609 (not abolished). A and C are true.',
  },
  159: {
    ans: 0,
    topic: 'British Land Revenue',
    difficulty: 'Easy',
    explanation:
      'Under the Mahalwari system, revenue was collected via village headmen (mahal), not Zamindars (who collected under Permanent Settlement).',
  },
  160: {
    ans: 0,
    topic: 'Indian National Movement',
    difficulty: 'Easy',
    explanation:
      'Dadabhai Naoroji’s landmark contribution was exposing British economic exploitation through his Drain of Wealth theory.',
  },
  161: {
    ans: 2,
    topic: 'Indian National Movement',
    difficulty: 'Medium',
    explanation:
      'Anglo-Indians and most Muslims did not back the Home Rule League. Statements A and C are accurate.',
  },
  162: {
    ans: 3,
    topic: 'Indian National Congress',
    difficulty: 'Medium',
    explanation:
      'The first INC session in Bombay (1885) passed 9 resolutions, not 12.',
  },
  163: {
    ans: 2,
    topic: 'Gandhian Era',
    difficulty: 'Medium',
    explanation:
      'All three analytical statements about the Non-Cooperation Movement’s outcome, Chauri Chaura limits, and mass transformation are true.',
  },
  164: {
    ans: 3,
    topic: 'Freedom Struggle',
    difficulty: 'Hard',
    explanation:
      'The Congress Socialist Party (1934) functioned within the INC advocating democratic socialism; it did not pursue dictatorship of the proletariat or separate electorates.',
  },
  165: {
    ans: 2,
    topic: 'Independence 1947',
    difficulty: 'Easy',
    explanation:
      'Lord Mountbatten oversaw the formal transfer of power, while Mahatma Gandhi stayed in Calcutta working for communal peace on 15 August 1947.',
  },
  166: {
    ans: 0,
    topic: 'Andhra History',
    difficulty: 'Medium',
    explanation:
      'The Buddhist Serivanija Jataka contains an early reference to "Andhapura" (Andhra region).',
  },
  167: {
    ans: 0,
    topic: 'Andhra History — Satavahanas',
    difficulty: 'Easy',
    explanation:
      'Queen Naganika (Nayanika), recorded in the Nanaghat inscription, acted as regent for her minor son.',
  },
  168: {
    ans: 3,
    topic: 'Andhra History — Ikshvakus',
    difficulty: 'Medium',
    explanation:
      'Rudrapurushadatta was the last known ruler of the Andhra Ikshvaku dynasty.',
  },
  169: {
    ans: 1,
    topic: 'Andhra History — Vijayanagara',
    difficulty: 'Easy',
    explanation:
      'Krishnadevaraya composed Amuktamalyada in Telugu and the drama Jambavati Kalyanam in Sanskrit.',
  },
  170: {
    ans: 0,
    topic: 'Modern Andhra',
    difficulty: 'Easy',
    explanation:
      'M.G. Ranade hailed Kandukuri Veeresalingam as the "South Indian Eswarachandra Vidyasagar" for his social reform work.',
  },

  // Indian Economy (Q171–Q180)
  171: {
    ans: 1,
    topic: 'Poverty & Indices',
    difficulty: 'Easy',
    explanation:
      'NITI Aayog’s National MPI tracks three dimensions: Health, Education, and Standard of Living — Employment is not a dimension.',
  },
  172: {
    ans: 2,
    topic: 'Post-Independence Economy',
    difficulty: 'Easy',
    explanation:
      'Agriculture experienced the slowest average annual growth rate between 1947 and 1991 compared with industry and services.',
  },
  173: {
    ans: 0,
    topic: 'Economic Reforms (1991)',
    difficulty: 'Easy',
    explanation:
      'Reduced tariffs after 1991 exposed domestic manufacturers to heightened competition from cheaper foreign imports.',
  },
  174: {
    ans: 3,
    topic: 'National Income',
    difficulty: 'Medium',
    explanation:
      'National Disposable Income = NNP at market prices + net current transfers from the rest of the world.',
  },
  175: {
    ans: 3,
    topic: 'Poverty',
    difficulty: 'Easy',
    explanation:
      'Standard economics classifies poverty into Absolute poverty and Relative poverty (A and B).',
  },
  176: {
    ans: 0,
    topic: 'Unemployment',
    difficulty: 'Easy',
    explanation:
      'Cyclical unemployment rises directly during downturns, recessions, or depressions in the business cycle.',
  },
  177: {
    ans: 2,
    topic: 'Rural Credit',
    difficulty: 'Easy',
    explanation:
      'The Kisan Credit Card (KCC) scheme was introduced by NABARD in August 1998.',
  },
  178: {
    ans: 3,
    topic: 'Economic Planning',
    difficulty: 'Easy',
    explanation:
      'P.C. Mahalanobis was born in 1893 (died 1972), not 1983.',
  },
  179: {
    ans: 2,
    topic: 'Macroeconomics',
    difficulty: 'Easy',
    explanation:
      'Marginal Propensity to Consume (MPC) is defined as ΔC / ΔY — change in consumption per unit change in income.',
  },
  180: {
    ans: 0,
    topic: 'Globalisation',
    difficulty: 'Easy',
    explanation:
      'Globalisation gains and flows are unevenly distributed across countries (so D is false). A, B, and C hold true.',
  },

  // Current Affairs (Q181–Q200)
  181: {
    ans: 0,
    topic: 'Summits & Diplomacy',
    difficulty: 'Medium',
    explanation:
      'The India–Africa Trade Conference was held in Bengaluru in April 2026, while the 2nd India–Africa Seed Summit was scheduled for Hyderabad (not Bengaluru).',
  },
  182: {
    ans: 3,
    topic: 'Culture & Festivals',
    difficulty: 'Easy',
    explanation:
      'Rongali Bihu (Assam), Puthandu (Tamil Nadu), and Poila Boishakh (West Bengal) are all accurate regional New Year names.',
  },
  183: {
    ans: 2,
    topic: 'Important Days',
    difficulty: 'Medium',
    explanation:
      'National Civil Services Day (April 21) was first observed in 2006, not 2007 (B is false). Statements A and C are correct.',
  },
  184: {
    ans: 3,
    topic: 'International Relations',
    difficulty: 'Medium',
    explanation:
      'All three statements accurately reflect the UK–France maritime navigation initiative regarding the Strait of Hormuz.',
  },
  185: {
    ans: 3,
    topic: 'Personalities & Awards',
    difficulty: 'Easy',
    explanation:
      'Dr. B.R. Ambedkar chaired the Drafting Committee, served as independent India’s first Law Minister, and received the Bharat Ratna posthumously in 1990.',
  },
  186: {
    ans: 3,
    topic: 'State Schemes',
    difficulty: 'Medium',
    explanation:
      'Telangana launched the April 2026 AI Literacy Program targeting nearly 2 million government school students.',
  },
  187: {
    ans: 0,
    topic: 'Economy & Startups',
    difficulty: 'Easy',
    explanation:
      'Maharashtra led India in recognized startups under the Startup India initiative as of March 2026.',
  },
  188: {
    ans: 2,
    topic: 'Defence Reports',
    difficulty: 'Easy',
    explanation:
      'SIPRI’s 2021–2025 arms transfer data ranked Ukraine first globally, ahead of India in second place.',
  },
  189: {
    ans: 2,
    topic: 'Regional Summits',
    difficulty: 'Medium',
    explanation:
      'Maharashtra (Mumbai and Pune) hosted the first BIMSTEC Young Professionals Exchange Programme.',
  },
  190: {
    ans: 0,
    topic: 'Military Exercises',
    difficulty: 'Easy',
    explanation:
      'Exercise Sea Dragon 2026 is a US-led multinational anti-submarine warfare exercise in the Indo-Pacific.',
  },
  191: {
    ans: 3,
    topic: 'National Summits',
    difficulty: 'Medium',
    explanation:
      'All three statements regarding the Bharat Electricity Summit 2026 in New Delhi are accurate.',
  },
  192: {
    ans: 2,
    topic: 'Defence & Navy',
    difficulty: 'Easy',
    explanation:
      'INS Taragiri (Project 17A stealth frigate) was constructed by Mazagon Dock Shipbuilders Limited (MDL), Mumbai.',
  },
  193: {
    ans: 0,
    topic: 'Awards & Rankings',
    difficulty: 'Hard',
    explanation:
      'Sundar Pichai, Ranbir Kapoor, and Vikas Khanna appeared on the flagship TIME 100 list (A, B, and C only).',
  },
  194: {
    ans: 2,
    topic: 'Art, Culture & Judiciary',
    difficulty: 'Easy',
    explanation:
      'The historic Shri Banke Bihari Temple is situated in Vrindavan, Mathura district, Uttar Pradesh.',
  },
  195: {
    ans: 0,
    topic: 'Sports',
    difficulty: 'Medium',
    explanation:
      'Rwanda was chosen to host the inaugural ICC Women’s T20I Challenge Trophy 2026.',
  },
  196: {
    ans: 1,
    topic: 'Obituaries & Honours',
    difficulty: 'Medium',
    explanation:
      'Kargil War hero and Maha Vir Chakra recipient Colonel Sonam Wangchuk passed away in April 2026.',
  },
  197: {
    ans: 3,
    topic: 'Defence & Initiatives',
    difficulty: 'Medium',
    explanation:
      'The Indian Army’s Trishakti Corps launched the border radio centre ("Sikkim Sundari" 88.4 FM) in Sikkim.',
  },
  198: {
    ans: 0,
    topic: 'International News',
    difficulty: 'Medium',
    explanation:
      'Bhumika Shrestha became Nepal’s first transgender woman Member of Parliament.',
  },
  199: {
    ans: 2,
    topic: 'Andhra Pradesh News',
    difficulty: 'Easy',
    explanation:
      'Andhra Pradesh declared Maharshi Bhagiratha Jayanti on April 23 as a state festival.',
  },
  200: {
    ans: 0,
    topic: 'Awards & Honours',
    difficulty: 'Easy',
    explanation:
      'Nobel Peace Laureate Kailash Satyarthi was selected for the Lata Deenanath Mangeshkar Award 2026.',
  },
};
