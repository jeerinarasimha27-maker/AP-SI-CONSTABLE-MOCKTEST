export type Mt10QuestionContent = [
  text: string,
  options: [string, string, string, string],
  diagramNote?: string,
];

/**
 * Transcribed English questions and options for AP SI Prelims Mock Test - 10
 * (Set B-1, Booklet B — Q1 to Q100).
 * Source booklet: /assets/aistudio/SI_MOCKTEST_4_2ff51e8e.pdf (Pages 3–31).
 */
export const AP_SI_MT10_CONTENT_PART1: Record<number, Mt10QuestionContent> = {
  // ===================== ARITHMETIC (Q1–Q50) =====================
  1: [
    'Fresh grapes contain 80% water while dry grapes contain 10% water. If the weight of dry grapes is 250 kg, what was its total weight when it was fresh?',
    ['1000 kg', '1100 kg', '1125 kg', '1225 kg'],
  ],
  2: [
    'P, Q and R together have 3096 candies among them. P gives Q and R each as many candies as they already have. After this, R gives Q half as many candies as Q already has, and R also gives P twice as many candies as P already has. Now each of them has the same number of candies with them. What is the ratio of the respective number of candies P and R had initially?',
    ['5:3', '3:5', '1:2', '2:3'],
  ],
  3: [
    'In an election between Sunita and Mamata, 85% of voters cast their votes but 2% of votes were invalid. If Sunita got 64,974 votes which is 78% of valid votes, then the total number of voters enrolled in the election was:',
    ['1,25,000', '1,00,000', '1,65,000', '1,80,000'],
  ],
  4: [
    "Seven years ago, the ratio of the age of A and B is 8 : 9. After 7 years, the ratio of the age of A and B is 10 : 11. After 'x' years from now, the age of B is 15/14 of the age of A. Find the value of 'x'.",
    ['30 years', '35 years', '28 years', '40 years'],
  ],
  5: [
    'If x² + y² + 25z² + 17 = 2(3x + 2y + 10z), then find the value of (x + y − 5z).',
    ['3', '4/5', '2', '0'],
  ],
  6: [
    'When 15 is included in a list of natural numbers, their mean is increased by 2. When 1 is included in this new list, the mean of the numbers in the new list is decreased by 1. How many numbers were there in the original list?',
    ['4', '6', '5', '8'],
  ],
  7: [
    'In a class 40% of the students are girls. In a test, the average marks of the class are 64. If half of the boys get 2 more marks each and 40% of the girls get 3 more marks each, what is the new average marks of the class?',
    ['64', '65.08', '65.5', '66.12'],
  ],
  8: [
    'A boat can travel 75 km downstream in 2 hrs less time than it takes to travel the same distance upstream at a certain speed. If its speed is doubled and the speed of stream is tripled then it can travel 275 km distance downstream in 6 hrs less time than it can upstream. Find the speed of stream.',
    ['4 kmph', '5 kmph', '8 kmph', '10 kmph'],
  ],
  9: [
    'A person invested two equal sums, one at simple interest and another at compound interest at the same rate for 2 years. After two years the ratio of the amount at compound and simple interest are 529:520. Find the rate of interest.',
    ['15%', '12.5%', '20%', '16.66%'],
  ],
  10: [
    'If the graph of the equation 20x + 21y = 420 cuts the coordinate axes at P and Q, then what is the measure of the length (in units) of PQ?',
    ['25', '29', '40', '35'],
  ],
  11: [
    'In ΔABC, the bisector of ∠A intersects side BC at D. If AB = 12 cm, AC = 15 cm and BC = 18 cm, then the length of BD is:',
    ['9 cm', '9.6 cm', '7.5 cm', '8 cm'],
  ],
  12: [
    'Point on x-axis equidistant from (3, 5) and (7, 3) is:',
    ['(5, 0)', '(4, 0)', '(6, 0)', '(3, 0)'],
  ],
  13: [
    'The angle of elevation of a cloud from a point 200 m above a lake is 30° and the angle of depression of its reflection in the lake is 60°. The height of the cloud from the surface of the lake is:',
    ['200 m', '300 m', '400 m', '600 m'],
  ],
  14: [
    'The sum of two positive numbers is 240 and their HCF is 15. Find the number of pairs satisfying the given condition.',
    ['8', '2', '4', '5'],
  ],
  15: [
    'The graphs of the equations 3x − 20y − 2 = 0 and 11x − 5y + 61 = 0 intersect at P(a, b). What is the value of (a² + b² − ab) / (a² − b² + ab)?',
    ['37/35', '31/41', '5/7', '41/31'],
  ],
  16: [
    'An alloy P contains 20% copper and 80% zinc by weight. Another alloy Q contains 60% copper and 40% zinc by weight. A third alloy R is to be prepared from P and Q so that it contains equal amount of copper and zinc. In what ratio, amounts of P and Q be mixed in order to get R?',
    ['1 : 3', '3 : 1', '2 : 3', '3 : 2'],
  ],
  17: [
    'A jar contains a mixture of wine and water in the ratio 5 : 3. Twenty litres of the mixture are removed and replaced with water and this process is repeated once more. Thereafter, the quantity of pure wine has decreased by 20 litres in total. What was the initial quantity of the mixture in the jar?',
    ['40 litres', '60 litres', '80 litres', '50 litres'],
  ],
  18: [
    'The lengths of two adjacent sides of a parallelogram are 3 cm and 10 cm. What is the half of the sum of the squares of the diagonals of the parallelogram?',
    ['109 cm²', '129 cm²', '169 cm²', '206 cm²'],
  ],
  19: [
    'The length of a cuboid is six times of its breadth and the height of cuboid is four times of its breadth. If the breadth of the cuboid is 3 cm, then what is the total surface area of cuboid?',
    ['484 cm²', '612 cm²', '575 cm²', '676 cm²'],
  ],
  20: [
    'A rectangular parallelepiped has its base diagonal equal to 17 cm and height 15 cm. If the area of its base is 120 cm², find the total surface area of the parallelepiped.',
    ['860 cm²', '930 cm²', '720 cm²', '890 cm²'],
  ],
  21: [
    'The volume of a cube is four times the volume of a cuboid. If the sides of the cuboid are 32 cm, 8 cm and 4 cm, then find the ratio of the total surface area of the cube to that of the cuboid.',
    ['24 : 13', '22 : 13', '21 : 13', '23 : 13'],
  ],
  22: [
    'The height of a solid cylinder is 30 cm and the diameter of its base is 10 cm. Two identical conical holes each of radius 5 cm and height 12 cm are drilled out. What is the total surface area (in cm²) of the remaining solid?',
    ['230 π', '430 π', '330 π', '120 π'],
  ],
  23: [
    'The digit in the unit place of the number 6¹²⁹ × 7³⁰⁷ is:',
    ['2', '4', '8', '6'],
  ],
  24: [
    'The sum of squares of three positive integers is 323. If the sum of squares of any two of those numbers is twice the third number, then their product is:',
    ['255', '260', '265', '270'],
  ],
  25: [
    'Pipe A can fill a tank in 120 hours, Pipe B can fill the same tank in 144 hours and Pipe C can fill the same tank in 180 hours. If all three pipes are operated together for first 24 hours and then pipe B is closed, in how many hours is the remaining part of the tank filled by pipe A and Pipe C?',
    ['40', '36', '38', '34'],
  ],
  26: [
    'Oil equal to 25% of the weight of mustard seeds is extracted in a mill. The residue left after extraction (mustard cake) is sold as cattle feed at the rate of Rs.16/kg. The mustard seeds are bought at Rs.60/kg and the processing cost is Rs.4/kg. At what price per kg should the oil be sold to earn a 20% profit on the total costs? (Total cost = cost of mustard seeds + Processing costs).',
    ['Rs.255.2', 'Rs.265.2', 'Rs.259.2', 'Rs.263.2'],
  ],
  27: [
    'The marked price of a chair is 37.5% more than its C.P. If S.P and M.P both are increased by 44 4/9%, then profit becomes 3 times. If the initial M.P of a chair is Rs.3850, then find initial S.P of chair.',
    ['Rs. 3600', 'Rs. 4500', 'Rs. 3150', 'Rs. 4050'],
  ],
  28: [
    'A and B entered into a business and after 6 months, C joined the business with an investment of Rs.6000. At the end of one year, the profit share of A is 5/19 th of the total profit. Find the investment of A, if the sum of the investment of A and B is Rs.6500.',
    ['Rs. 3500', 'Rs. 2500', 'Rs. 3000', 'Rs. 4000'],
  ],
  29: [
    'Three partners A, B and C entered into a business. A invested one-third of the capital for one-third duration. B invested one-fourth of the capital for one-fourth duration. C invested the remaining capital for the whole duration. Out of total profit of Rs. 17,000, how much profit will C get?',
    ['Rs. 12000', 'Rs. 10000', 'Rs. 12500', 'Rs. 10750'],
  ],
  30: [
    'The tank is filled by three pipes with different uniform flow rates. While the first two pipes are operating simultaneously, they fill the tank in the same duration that the third pipe takes to fill it alone. The second pipe can fill the tank 5 hours quicker than the first pipe, yet 4 hours slower than the third pipe. What is the time (in hours) needed for the second pipe to fill the tank?',
    ['18', '12', '10', '15'],
  ],
  31: [
    'If one of the interior angles of a regular polygon is 15/16 times of one of the interior angles of a regular decagon, then find the number of diagonals of the polygon.',
    ['20', '14', '2', '35'],
  ],
  32: [
    'A speaks the truth 5 out of 7 times and B speaks truth 8 out of 9 times. What is the probability that they contradict each other in stating the same fact?',
    ['1/7', '1/9', '1/4', '1/3'],
  ],
  33: [
    'Let nth term of series be 1 + n/2 + n²/2. If there are 20 terms in the series, then the sum of series is equal to:',
    ['1360', '1540', '1500', '1560'],
  ],
  34: [
    'If the quadratic equations A(8x² + 4) + Bx + 4x² − 8 = 0 and 3A(2x² + 1) + Kx + 3x² − 6 = 0 have common roots, then what is the value of 9B² − 16K²?',
    ['0', '-1', '2', '1'],
  ],
  35: [
    'The ratio of male to female workers in two companies A and B is 13:10 and 7:5, respectively. If both the companies have the same number of female workers, then what is the ratio of the total number of workers in A to those in B?',
    ['24 : 23', '23 : 24', '18 : 17', '27 : 18'],
  ],
  36: [
    'Naman bought a few apples for Rs.720 from a shop. He negotiated the price and the shopkeeper reduced it by Rs.2 per apple. Due to this Naman could buy four more apples than what he had bought earlier. How many apples did he originally buy?',
    ['48', '44', '36', '40'],
  ],
  37: [
    'In a 1500 m race, if vehicle P gives vehicle Q a start of 200 m, then vehicle P wins the race by 8 sec. Alternately, if vehicle P gives vehicle Q a start of 400 m, the race ends in a dead heat. How long does vehicle P take to run 1500 m?',
    ['44 sec', '45 sec', '40 sec', '60 sec'],
  ],
  38: [
    'A took a loan from B of Rs. 1920 at 6% simple interest on a condition that he would pay it in 4 yearly installments, out of which first 3 installments would be 1/4 of the principal and the rest amount would be paid in last installment. Find the amount paid by A in the last installment.',
    ['Rs. 768', 'Rs. 568', 'Rs. 940', 'Rs. 480'],
  ],
  39: [
    'The sum of the series 2/5 + 3/5² + 2/5³ + 3/5⁴ + ...∞ is:',
    ['17/24', '15/24', '13/24', '11/24'],
  ],
  40: [
    'The value of [(4/7 of 2 4/5 × 1 2/3) − (3 1/2 − 2 1/6)] ÷ (3 1/5 ÷ 4 1/2 of 5 1/3) is:',
    ['10', '7 1/2', '15', '1 1/3'],
  ],
  41: [
    'If p = (√3 + √2)/(√3 − √2) and q = (√3 − √2)/(√3 + √2), find the value of p²/q + q²/p.',
    ['980', '970', '1030', '488'],
  ],
  42: [
    'What is the mean of the range and the median of the given data?\n11, 16, 14, 7, 11, 23, 10, 30, 20, 33, 19, 12, 17, 14',
    ['20.5', '25.5', '24', '15'],
  ],
  43: [
    'If x^(x√x) = (x√x)^x, then x is equal to:',
    ['4/9', '2/3', '9/4', '3/2'],
  ],
  44: [
    'If the length of a common external tangent to two circles is 9 and that of a common internal tangent is 5, then the product of the radii of the two circles is:',
    ['12', '8', '14', '10'],
  ],
  45: [
    'A truck covers a distance of 384 km at a certain speed. If the speed is reduced by 16 km/h, it will take two hours more to cover the same distance. What is 75% of the original speed (in km/h)?',
    ['54', '42', '45', '48'],
  ],
  46: [
    'The distance between two stations A and B is 450 km. A train starts from A towards B at a speed of 15 km/hr and another train starts from B towards A, 20 minutes before train A started, at a speed of 20 km/hr. At what distance from A will they meet?',
    ['100 km', '180 km', '190 km', '210 km'],
  ],
  47: [
    'The exterior angles obtained on producing the base of a triangle both ways are 121° and 104°. What is the measure of the largest angle of the triangle?',
    ['74°', '75°', '66°', '76°'],
  ],
  48: [
    'If cotA + cosA = p and cotA − cosA = q, then which of the following relations is correct?',
    ['√(1/(16pq)) = p² + q²', '1/(4pq) = p² + q²', '√(16pq) = p² − q²', '4pq = p² + q²'],
  ],
  49: [
    'Work can be completed by 7 men working 6 hours/day in 20 days. Every day the total wage paid is Rs 4200. If 8 men work for 5 hours per day, what should be the wage (in Rs) paid to each man after the work is completed?',
    ['Rs.8400', 'Rs.10500', 'Rs.12000', 'Rs.14000'],
  ],
  50: [
    'There are four machines M₁, M₂, M₃ and M₄. M₁ and M₂ can together finish a job in 20 days. If M₃ works twice as fast as M₁ and M₄ works 1/3 as fast as M₂, the same order of work can be finished in 12 days. The number of days by M₁ alone to finish the job is:',
    ['32 days', '25 days', '50 days', '30 days'],
  ],

  // ===================== REASONING (Q51–Q100) =====================
  51: [
    'Select the option that is related to the third term in the same way as the second term is related to the first term and the sixth term is related to the fifth term.\n512 : 24 :: ? : 48 :: 2197 : 39',
    ['2378', '9261', '4096', '4438'],
  ],
  52: [
    "‘A # B’ means ‘A is the brother of B’.\n‘A @ B’ means ‘A is the daughter of B’.\n‘A & B’ means ‘A is the husband of B’.\n‘A % B’ means ‘A is the wife of B’.\nIf D @ N @ H & Y @ F % V, then how is Y related to D?",
    ["Mother's mother", "Sister's daughter", 'Mother', "Daughter's daughter"],
  ],
  53: [
    'Karan drives 6 km towards north from point A. He takes a left turn and drives 3 km. Again he takes a left turn and drives 3 km. He takes a left turn and drives 6 km. He takes a right turn and drives 3 km to reach point B. How far and towards which direction should he drive in order to reach point A again?',
    ['5km East', '3km West', '4km North', '2km South'],
  ],
  54: [
    'In the given statement, the relationship between different elements is shown and it is followed by two conclusions. Choose the correct answer based on the information given below:\nStatements: A > G = J = K > D; L < F < D\nConclusions:\nI. A = D\nII. A > L',
    ['Only II is true', 'Only I is true', 'Either I or II is true', 'Neither I nor II is true'],
  ],
  55: [
    'How many pairs of letters are there in the word "THERMOSEAL", each of which has as many letters between them (in both forward and backward direction) in the word as they have between them in the English alphabet?',
    ['Four', 'Three', 'Two', 'None'],
  ],
  56: [
    "In a certain code language, 'RHYMES' is coded as 'SJBQJX', and 'WINE' is coded as 'XKQI'. How will 'CONE' be coded in that language?",
    ['DGHO', 'DOQI', 'ODQI', 'DQQI'],
  ],
  57: [
    'Eight persons A, B, C, D, E, F, G and H are living in the same house. There are three married couples in the house. A is the only daughter of D, who is the father of F. E is the mother-in-law of G, who is the mother of H. F and G are a married couple. C is the maternal grandfather of H. B is the mother-in-law of F. How is A related to G?',
    ['Sister', 'Mother', 'Sister-in-law', 'Mother-in-law'],
  ],
  58: [
    'In the question below are given three statements followed by two conclusions numbered I and II. You have to take the given statements to be true even if they seem to be at variance from commonly known facts. Read all the conclusions and decide which logically follows.\nStatements:\nAll ruby are opal.\nAll opal are diamond.\nNo opal is emerald.\nConclusions:\nI. Some emerald are ruby.\nII. No emerald is ruby.',
    [
      'Only Conclusion I follows',
      'Only Conclusion II follows',
      'Either Conclusion I or Conclusion II follows',
      'Both Conclusions I and II follow',
    ],
  ],
  59: [
    'In the question below, two statements (I) and (II) are given. Read both statements and decide which answer choice correctly depicts the relationship between them.\nStatement I: A resident of a city in Honduras, a country battling dengue fever caused by mosquitoes, released mosquitoes in the air from a jar as spectators cheered at this sight.\nStatement II: Scientists have successfully bred a species of mosquito capable of carrying the bacteria called Wolbachia that interrupts the transmission of dengue.',
    [
      'Statement I is the cause, and statement II is its effect.',
      'Statement II is the cause, and statement I is its effect.',
      'Both the statements I and II are independent causes.',
      'Both the statements I and II are effects of some common cause.',
    ],
  ],
  60: [
    'In this question, a statement is followed by two courses of action, numbered I and II. Decide which course of action logically follows for pursuing.\nStatement: There has been an upsurge in cyber crimes, in particular bank fraud, across several cities in the country.\nCourse of Action:\nI. Circulating promotional messages reminding people to exercise caution when sharing confidential information online.\nII. Instructing banks to halt all online activities until crime rates start to drop.',
    ['Both I and II follow', 'Only II follows', 'Only I follows', 'Neither I nor II follows'],
  ],
  61: [
    'Select the option that is related to the fifth letter-cluster in the same way as the second letter-cluster is related to the first letter-cluster and the fourth letter-cluster is related to the third letter-cluster.\nHERO : JGPM :: FLOW : HNMU :: DIAL : ?',
    ['KYFJ', 'JFYK', 'FLIJ', 'FKYJ'],
  ],
  62: [
    'Pointing to a photograph, a woman said, "His father is the only son of my daughter\'s grandmother\'s husband". How is the person in the photograph related to the woman?',
    ['Father', 'Son', 'Husband', 'Brother'],
  ],
  63: [
    "In the evening, Ramya and Nivi are standing and opposite to each other on the ground. Nivi's shadow fell on her left hand side. Then Ramya is facing which direction?",
    ['North', 'West', 'East', 'South'],
  ],
  64: [
    'Arrange the following words in a logical and meaningful order.\nA) Bangladesh   B) Indonesia   C) India   D) Pakistan   E) Japan',
    ['E, D, A, B, C', 'B, E, A, C, D', 'D, A, E, B, C', 'C, B, D, A, E'],
  ],
  65: [
    "If 'SINGHAM' is coded as '1632475' and 'LARGE' is coded as '87920', then how will 'ENGLISH' be coded?",
    ['3028614', '0326814', '0318624', '0328614'],
  ],
  66: [
    'Four numbers are given, out of which three are alike in a certain manner and one is different. Choose the different number.',
    ['539', '647', '485', '709'],
  ],
  67: [
    'Shreyansh is ranked 1442th from the top in his class. When counted from the bottom, he is ranked 1132th. What is the total number of students in the class?',
    ['2575', '2574', '2573', '2572'],
  ],
  68: [
    'Select the option that represents the letters that, when placed from left to right in the blanks, will complete the letter series.\n_ J B H D X _ B H D Y J B _ D Z J _ H _',
    ['C D W J B', 'B H D W J', 'W J H B D', 'D W J B H'],
  ],
  69: [
    'Two positions of the same dice are shown: View 1 has faces 6 (top), 5 (left), 4 (right); View 2 has faces 2 (top), 1 (left), 4 (right). Which digit will appear on the face opposite to the face with the number 3?',
    ['2', '6', '4', '1'],
    'Dice 1: top = 6, left = 5, right = 4 | Dice 2: top = 2, left = 1, right = 4.',
  ],
  70: [
    'Which mathematical signs should be interchanged to make the following equation correct?\n85 ÷ 17 + 8 − 5 × 2 = 37',
    ['−, ×', '+, −', '+, ×', '×, ÷'],
  ],
  71: [
    'Select the option that is related to the third term in the same way as the second term is related to the first term and the sixth term is related to the fifth term.\n56 : 9 :: ? : 16 :: 704 : 27',
    ['256', '128', '250', '231'],
  ],
  72: [
    'M1, M2, M3, M4 and M5 are five men sitting in a line facing towards the South. L1, L2, L3, L4 and L5 are five women sitting in a second line, parallel to the first line, facing towards the north.\nM2, who is to the immediate left of M4, is opposite to L5. M3 and L2 are diagonally opposite each other. M5 is opposite L3, who is to the immediate right of L1. L4, who is to the immediate right of L3, is opposite M4. L1 is at one end of the line. Which of the following pairs are diagonally opposite each other?',
    ['M5 and L3', 'M1 and L2', 'M3 and L1', 'M1 and L1'],
  ],
  73: [
    "Statement: Since the past 15 years, 75% of the products in the world's pottery market comes from Country K. However, the employment in the pottery industry of Country K has been consistently declining by 5–9% every year since the past 3 years.\nConclusions:\nI. Even after declining employment, Country K has enough potters to continue contributing equally to the international market.\nII. The local demand of pottery in Country K has substantially decreased leading to less interest among potters.",
    [
      'Neither I nor II can be concluded',
      'Both I and II can be concluded',
      'Only I can be concluded',
      'Only II can be concluded',
    ],
  ],
  74: [
    'Statement: The new government policy aims to reduce carbon emissions by 50% within the next decade.\nConclusions:\nI. The government will ban all the vehicles that run on fossil fuel immediately.\nII. The government will shut down all the coal-fired power plants.',
    ['Only I follows', 'Both I and II follow', 'Only II follows', 'Neither I nor II follows'],
  ],
  75: [
    'In the following series, one number is wrong. Select the wrong number from the given series.\n24, 144, 1008, 8066, 72576, 725760',
    ['1008', '24', '144', '8066'],
  ],
  76: [
    'If ACTIVE is coded as ACHY TIPS VERY, then what code can be considered for INCOME?',
    ['ICE COST METAL', 'INCH CAST MOLE', 'IDLE COAT MEAL', 'INKS COLD MESH'],
  ],
  77: [
    'Select the option that CANNOT be concluded from the statements given below:\nStatement 1: All goats are sheep.\nStatement 2: Some horses are ducks.\nStatement 3: All ducks are sheep.',
    [
      'All goats are ducks but they are not horses',
      'Some horses are goat as well as sheep',
      'All sheep are not horses',
      'Some sheep are neither goats nor horses',
    ],
  ],
  78: [
    'Three bells toll once every 20 seconds, 21 seconds and 25 seconds respectively. If all the bells together toll at 9 : 00 am, then they will toll together next at:',
    ['9 : 56 am', '10 : 03 am', '9 : 35 am', '10 : 10 am'],
  ],
  79: [
    "In a certain code language,\n‘Bat Rat Cat’ means ‘Please give training’\n‘Eat Sat Mat’ means ‘Have nice day’\n‘Hat Fat Jat’ means ‘Come on stage’\nWhich of the following codes stands for ‘nice stage’ in that language?",
    ['Sat Jat', 'Eat Fat', 'Bat Sat', 'Rat Hat'],
  ],
  80: [
    'A circular table has six counters. Only one member sits at each counter facing outward. They collect different numbers of receipts, viz., 1k, 2k, 3k, 4k, 5k and 6k. No two members collect the same number of receipts.\nU sits second to the right of Q and collects the number of receipts that is five times of Q. M, who is fourth to the right of J, is not a neighbour of U. L neither collects 4k receipts nor is a neighbour of M. P collects 3k receipts. M neither collects less receipts than J nor more than L.\nWhat is the difference between the receipts collected by L and Q?',
    ['2k', '4k', '5k', '3k'],
  ],
  81: [
    'Select the set in which the numbers are related in the same way as are the numbers of the given sets.\n(NOTE: Operations should be performed on the whole numbers, without breaking down the numbers into their constituent digits.)\n(16, 7, 81)\n(24, 16, 64)',
    ['(13, 7, 36)', '(48, 39, 18)', '(37, 25, 100)', '(21, 19, 8)'],
  ],
  82: [
    'Study the information carefully and answer the question:\nSeven persons J, K, L, M, N, O and P are going for holiday in seven different months of the same year i.e. January, March, April, May, June, July and August. M goes in the month which has an even number of days. One person goes between M and P. K goes after M. More than one person goes between M and L. O goes just after L. Not more than two persons go between K and P. J does not go in the month which has an odd number of days. N does not go in May.\nWho of the following persons goes on April?',
    ['K', 'M', 'O', 'P'],
  ],
  83: [
    'Based on the same holiday schedule (J, K, L, M, N, O and P in Jan, Mar, Apr, May, Jun, Jul, Aug: M in an even-day month; 1 between M and P; K after M; >1 between M and L; O just after L; ≤2 between K and P; J not in odd-day month; N not in May), how many persons go between N and O?',
    ['Three', 'Two', 'Four', 'Five'],
  ],
  84: [
    'If 6 # 5 ! 3 = 21 and 7 # 8 ! 9 = 79, then in the expression 4 # A ! 6 = 13.6, what is the value of A?',
    ['1.6', '2.6', '3.6', '0.6'],
  ],
  85: [
    'The sequence of folding a piece of paper and the manner in which the folded paper has been cut is shown in the figure below. How will this paper look when unfolded?',
    ['Figure 1', 'Figure 2', 'Figure 3', 'Figure 4'],
    'Diagonal fold + vertical fold with 2 circular cuts shown in the diagram above.',
  ],
  86: [
    'What is the shortest distance between Point X and Point Y?\nStatement I: X is 4 km north of Point Z, and Y is 3 km east of Point Z.\nStatement II: X is to the north of Point Z, and Y is to the east of Point Z.',
    [
      'Statement I alone is sufficient but statement II is not',
      'Both statements together are sufficient but not alone',
      'Statement II alone is sufficient but Statement I is not',
      'Either statement alone is sufficient',
    ],
  ],
  87: [
    "What is Ravi's rank in a class of 50 students?\nStatement I: Ravi is 7th from the top.\nStatement II: Ravi is 43rd from the bottom.",
    [
      'Statement I alone is sufficient but statement II is not',
      'Both statements together are sufficient but not alone',
      'Statement II alone is sufficient but Statement I is not',
      'Either statement alone is sufficient',
    ],
  ],
  88: [
    'What is the code for “BOOK” in a certain language?\nStatement I: The code for “BOOK” is the reverse of the code for “KOOB”.\nStatement II: The code for “LOOK” is “KOOJ”.',
    [
      'Statement I alone is sufficient but statement II is not',
      'Both statements together are sufficient but not alone',
      'Statement II alone is sufficient but Statement I is not',
      'Either statement alone is sufficient',
    ],
  ],
  89: [
    "What is the relationship between A and B?\nStatement I: A is the son of C, and C is the father of B.\nStatement II: A is a male, and B is C's child.",
    [
      'Statement I alone is sufficient but statement II is not',
      'Both statements together are sufficient but not alone',
      'Statement II alone is sufficient but Statement I is not',
      'Either statement alone is sufficient',
    ],
  ],
  90: [
    'Select the option that is related to the fifth letter-cluster in the same way as the second letter-cluster is related to the first letter-cluster and the fourth letter-cluster is related to the third letter-cluster.\nDUNE : BGSXLQCH :: NEED : LQCHCHBG :: KING : ?',
    ['GLLQEJIN', 'NGLLQEJI', 'INGLLQEJ', 'LLQEJING'],
  ],
  91: [
    'Study the given pattern carefully and select the number that can replace the question mark (?) in it.\nRow 1:  5  |  13  |  73\nRow 2:  6  |  15  |  99\nRow 3:  8  |  11  |   ?',
    ['91', '75', '64', '98'],
    '3×3 Grid — Row 1: 5, 13, 73 | Row 2: 6, 15, 99 | Row 3: 8, 11, ?',
  ],
  92: [
    'Seven conferences on Marketing, Finance, HR, Real Estate, Hospitality, Management, and Banking are scheduled in Mumbai, Pune, Delhi, Hyderabad, Indore, Bhopal and Chennai, one on each day from Monday to Sunday. Hospitality was held in Hyderabad on Friday. Only one conference was held between Hospitality and Finance. Management was held immediately after HR and immediately before Banking. Management was not held in Indore. Monday\'s conference was held in Delhi. Only one conference was held between Banking and the one in Mumbai. HR was not held in Mumbai. Pune was held immediately before Indore. Real Estate was not held on Monday. Chennai was not held after Mumbai.\nIn which of the following cities was the conference on Banking held?',
    ['Chennai', 'Mumbai', 'Delhi', 'None of these'],
  ],
  93: [
    'Based on the same conference schedule (Mon–Sun in Delhi, Chennai, Pune, Indore, Hyderabad, Mumbai, Bhopal; Hospitality/Hyderabad on Fri; 1 between Hospitality & Finance; HR–Management–Banking consecutive; Management ≠ Indore; Mon = Delhi; 1 between Banking & Mumbai; HR ≠ Mumbai; Pune immediately before Indore; Real Estate ≠ Mon; Chennai not after Mumbai), how many conferences were held between Marketing and Real Estate?',
    ['None', 'One', 'Two', 'Four'],
  ],
  94: [
    'Eight people, A, B, C, D, E, F, G and H are sitting in a straight line facing North. Each must join the office in a different month: January, February, March, April, May, June, July and August.\nG sits third to the right of the person who joins in May. The person who joins in August sits second to the right of G. A and E are immediate neighbours of each other. Neither A nor E joins in May or August. Neither A nor E is an immediate neighbour of G. H sits third to the right of the person joining in January. Neither A nor E joins in January. H does not join in August. Only two people sit between E and the person joining in July. The person joining in February sits on the immediate left of D. Only one person sits between E and B. C joins before July. E joins after April. G joins after A.\nIn which of the following months does H join the office?',
    ['April', 'June', 'July', 'February'],
  ],
  95: [
    'Based on the same eight-person joining schedule (A–H facing North, joining Jan–Aug), which of the following is true regarding D?',
    [
      'Only two people sit to the left of D',
      'E and B are immediate neighbours of D',
      "D's joining date is in May",
      'None is true',
    ],
  ],
  96: [
    'In the given Venn diagram, the circle represents Indian companies, the rectangle represents Foreign companies, the triangle represents Interns, and the hexagon represents Employees. The shaded portion lies inside the hexagon, circle, and rectangle, and outside the triangle. What does the shaded portion depict?',
    [
      'A group of Employees who are neither Intern nor work in Foreign companies',
      'A group of Intern who are Employees but work in neither Indian nor Foreign companies',
      'A group of people who are neither Employee nor Intern but work in both Indian and Foreign companies',
      'A group of employees who work in both Indian and Foreign companies but they are not Intern',
    ],
    'Circle = Indian companies, Rectangle = Foreign companies, Triangle = Interns, Hexagon = Employees. Shaded region = Circle ∩ Rectangle ∩ Hexagon − Triangle.',
  ],
  97: [
    'Assuming the given statement to be true, find which of the conclusions is/are true:\nStatement: x < c = v < g ≤ t = r ≥ e = w > s\nConclusions:\nI. c < r\nII. s < t',
    [
      'Either Conclusion I or II follow',
      'Both Conclusion I and II follow',
      'Only Conclusion I follow',
      'Only Conclusion II follow',
    ],
  ],
  98: [
    'How many parallelograms are there in the following figure?\n(A large parallelogram divided horizontally into 2 equal rows, crossed internally by 2 slanted segments forming 3 columns along the bottom/full height and 2 additional splits across the top row with a diagonal X inside the right block.)',
    ['18', '16', '13', '10'],
    'Parallelogram grid on booklet Page 31: horizontal midline dividing top/bottom rows with vertical/slanted internal partitions and crossed diagonals on the right.',
  ],
  99: [
    'Jan 1, 2001 was Monday. What was the day on December 31, 2002?',
    ['Monday', 'Tuesday', 'Friday', 'Saturday'],
  ],
  100: [
    'Given below is a main statement followed by six subsidiary statements (A–F). Choose the ordered pair/triple where the first implies the second (and third) and all are logically consistent with the main statement.\nMain statement: You can visit PMO Office by an appointment only on Monday.\nSubsidiary statements:\nA) Today is Tuesday\nB) You cannot visit PMO office\nC) You do not have an appointment\nD) Today is Wednesday\nE) You can visit PMO office\nF) You neither have appointment nor is today Monday',
    ['DCE', 'CAE', 'FB', 'BA'],
  ],
};
