import type {
  AttemptAnalytics,
  CompletedAttempt,
  PerformanceBand,
  SectionStat,
  TopicDiagnostic,
} from '../types/exam';

function classifyBand(attempted: number, accuracy: number): PerformanceBand {
  if (attempted === 0) return 'Unattempted';
  if (accuracy >= 75) return 'Strong';
  if (accuracy >= 50) return 'Moderate';
  return 'Weak';
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeAttemptAnalytics(attempt: CompletedAttempt): AttemptAnalytics {
  const { questionsSnapshot, responses, pattern } = attempt;
  const marksPerCorrect = pattern.marksPerCorrect;
  const negativeMarks = Math.abs(pattern.negativeMarks);

  const sectionOrder: string[] = [];
  const sectionMap = new Map<
    string,
    {
      section: string;
      total: number;
      attempted: number;
      correct: number;
      incorrect: number;
      unattempted: number;
      timeSpentSeconds: number;
    }
  >();

  const topicMap = new Map<
    string,
    {
      topic: string;
      section: string;
      total: number;
      attempted: number;
      correct: number;
      incorrect: number;
      unattempted: number;
      timeSpentSeconds: number;
    }
  >();

  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;
  let markedCount = 0;
  let totalTimeFromQuestions = 0;

  for (const q of questionsSnapshot) {
    const resp = responses[q.id];
    const selected = resp?.selectedOptionIndex ?? null;
    const spent = resp?.timeSpentSeconds ?? 0;
    totalTimeFromQuestions += spent;
    if (resp?.markedForReview) markedCount++;

    if (!sectionMap.has(q.section)) {
      sectionOrder.push(q.section);
      sectionMap.set(q.section, {
        section: q.section,
        total: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        timeSpentSeconds: 0,
      });
    }
    const sec = sectionMap.get(q.section)!;
    sec.total++;
    sec.timeSpentSeconds += spent;

    const topicKey = `${q.section}::${q.topic || 'General'}`;
    if (!topicMap.has(topicKey)) {
      topicMap.set(topicKey, {
        topic: q.topic || 'General',
        section: q.section,
        total: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        timeSpentSeconds: 0,
      });
    }
    const top = topicMap.get(topicKey)!;
    top.total++;
    top.timeSpentSeconds += spent;

    if (selected === null || selected === undefined) {
      unattempted++;
      sec.unattempted++;
      top.unattempted++;
    } else if (selected === q.correctOptionIndex) {
      correct++;
      sec.attempted++;
      sec.correct++;
      top.attempted++;
      top.correct++;
    } else {
      incorrect++;
      sec.attempted++;
      sec.incorrect++;
      top.attempted++;
      top.incorrect++;
    }
  }

  const totalQuestions = questionsSnapshot.length;
  const attempted = correct + incorrect;
  const positiveMarksVal = round2(correct * marksPerCorrect);
  const negativeMarksVal = round2(incorrect * negativeMarks);
  const netScore = round2(positiveMarksVal - negativeMarksVal);
  const maxScore = round2(totalQuestions * marksPerCorrect);
  const percentage = maxScore > 0 ? round2((netScore / maxScore) * 100) : 0;
  const accuracy = attempted > 0 ? round2((correct / attempted) * 100) : 0;
  const attemptRate = totalQuestions > 0 ? round2((attempted / totalQuestions) * 100) : 0;
  const effectiveTime = Math.max(attempt.timeTakenSeconds, totalTimeFromQuestions);
  const avgTimePerQuestion = totalQuestions > 0 ? round2(effectiveTime / totalQuestions) : 0;
  const avgTimePerAttempted = attempted > 0 ? round2(totalTimeFromQuestions / attempted) : avgTimePerQuestion;

  const sections: SectionStat[] = sectionOrder.map((name) => {
    const s = sectionMap.get(name)!;
    const sPos = round2(s.correct * marksPerCorrect);
    const sNeg = round2(s.incorrect * negativeMarks);
    const sNet = round2(sPos - sNeg);
    const sMax = round2(s.total * marksPerCorrect);
    const sAcc = s.attempted > 0 ? round2((s.correct / s.attempted) * 100) : 0;
    const sAttRate = s.total > 0 ? round2((s.attempted / s.total) * 100) : 0;
    return {
      section: s.section,
      total: s.total,
      attempted: s.attempted,
      correct: s.correct,
      incorrect: s.incorrect,
      unattempted: s.unattempted,
      positiveMarks: sPos,
      negativeMarks: sNeg,
      netScore: sNet,
      maxScore: sMax,
      accuracy: sAcc,
      attemptRate: sAttRate,
      timeSpentSeconds: s.timeSpentSeconds,
      avgTimePerQuestion: s.total > 0 ? round2(s.timeSpentSeconds / s.total) : 0,
      avgTimePerAttempted: s.attempted > 0 ? round2(s.timeSpentSeconds / s.attempted) : 0,
      band: classifyBand(s.attempted, sAcc),
    };
  });

  const timeThreshold = Math.max(25, avgTimePerQuestion * 1.25);

  const topics: TopicDiagnostic[] = Array.from(topicMap.values()).map((t) => {
    const tNet = round2(t.correct * marksPerCorrect - t.incorrect * negativeMarks);
    const tMax = round2(t.total * marksPerCorrect);
    const tAcc = t.attempted > 0 ? round2((t.correct / t.attempted) * 100) : 0;
    const tAvg = t.total > 0 ? round2(t.timeSpentSeconds / t.total) : 0;
    const recoverableMarks = round2(
      t.incorrect * (marksPerCorrect + negativeMarks) + t.unattempted * marksPerCorrect,
    );
    const isTimeTrap = tAvg > timeThreshold && (t.incorrect > 0 || (t.unattempted > 0 && t.timeSpentSeconds >= 20));
    return {
      topic: t.topic,
      section: t.section,
      total: t.total,
      attempted: t.attempted,
      correct: t.correct,
      incorrect: t.incorrect,
      unattempted: t.unattempted,
      accuracy: tAcc,
      netScore: tNet,
      maxScore: tMax,
      recoverableMarks,
      avgTimeSeconds: tAvg,
      band: classifyBand(t.attempted, tAcc),
      isTimeTrap,
    };
  });

  const strongAreas = topics
    .filter((t) => t.band === 'Strong')
    .sort((a, b) => b.accuracy - a.accuracy || b.netScore - a.netScore);

  const moderateAreas = topics
    .filter((t) => t.band === 'Moderate')
    .sort((a, b) => a.accuracy - b.accuracy || b.recoverableMarks - a.recoverableMarks);

  const weakAreas = topics
    .filter((t) => t.band === 'Weak' || t.band === 'Unattempted')
    .sort((a, b) => b.recoverableMarks - a.recoverableMarks || a.accuracy - b.accuracy);

  const timeTraps = topics
    .filter((t) => t.isTimeTrap)
    .sort((a, b) => b.avgTimeSeconds - a.avgTimeSeconds);

  const priorityFixes = topics
    .filter((t) => t.recoverableMarks > 0)
    .sort((a, b) => b.recoverableMarks - a.recoverableMarks)
    .slice(0, 8);

  return {
    totalQuestions,
    attempted,
    correct,
    incorrect,
    unattempted,
    markedCount,
    positiveMarks: positiveMarksVal,
    negativeMarks: negativeMarksVal,
    netScore,
    maxScore,
    percentage,
    accuracy,
    attemptRate,
    timeTakenSeconds: attempt.timeTakenSeconds,
    durationAllottedSeconds: attempt.durationAllottedSeconds,
    avgTimePerQuestion,
    avgTimePerAttempted,
    sections,
    topics,
    strongAreas,
    moderateAreas,
    weakAreas,
    timeTraps,
    priorityFixes,
  };
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildScorecardCsv(attempt: CompletedAttempt, analytics: AttemptAnalytics): string {
  const lines: string[] = [];
  lines.push(['Paper', attempt.paperTitle].map(escapeCsvCell).join(','));
  lines.push(['Completed At', attempt.completedAt].map(escapeCsvCell).join(','));
  lines.push(['Net Score', `${analytics.netScore} / ${analytics.maxScore}`].map(escapeCsvCell).join(','));
  lines.push(['Accuracy %', `${analytics.accuracy}%`].map(escapeCsvCell).join(','));
  lines.push(['Attempt Rate %', `${analytics.attemptRate}%`].map(escapeCsvCell).join(','));
  lines.push('');
  lines.push(
    [
      'Section',
      'Total Qs',
      'Attempted',
      'Correct',
      'Wrong',
      'Unattempted',
      'Positive Marks',
      'Negative Marks',
      'Net Score',
      'Max Score',
      'Accuracy %',
      'Avg Time (s)',
      'Status',
    ].join(','),
  );
  for (const s of analytics.sections) {
    lines.push(
      [
        s.section,
        s.total,
        s.attempted,
        s.correct,
        s.incorrect,
        s.unattempted,
        s.positiveMarks,
        s.negativeMarks,
        s.netScore,
        s.maxScore,
        s.accuracy,
        s.avgTimePerQuestion,
        s.band,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  lines.push('');
  lines.push(
    [
      'Q.No',
      'Section',
      'Topic',
      'Result',
      'Your Option',
      'Correct Option',
      'Time Spent (s)',
      'Marks Impact',
    ].join(','),
  );
  const optLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (const q of attempt.questionsSnapshot) {
    const resp = attempt.responses[q.id];
    const sel = resp?.selectedOptionIndex ?? null;
    const isCorrect = sel === q.correctOptionIndex;
    const result = sel === null ? 'Unattempted' : isCorrect ? 'Correct' : 'Incorrect';
    const impact =
      sel === null
        ? 0
        : isCorrect
          ? attempt.pattern.marksPerCorrect
          : -Math.abs(attempt.pattern.negativeMarks);
    lines.push(
      [
        q.questionNumber,
        q.section,
        q.topic,
        result,
        sel === null ? '-' : optLetters[sel] ?? String(sel + 1),
        optLetters[q.correctOptionIndex] ?? String(q.correctOptionIndex + 1),
        resp?.timeSpentSeconds ?? 0,
        round2(impact),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}
