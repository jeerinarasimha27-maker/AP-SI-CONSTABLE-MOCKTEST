import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  ActiveSession,
  AttemptAnalytics,
  CompletedAttempt,
  ExamPaper,
  LeaderboardEntry,
  QuestionResponse,
  SectionScoreSummary,
  UserProfile,
} from '../types/exam';
import { resolveSectionalPaperFromId } from './storage';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const NAME_MIN = 2;
export const NAME_MAX = 80;
export const ROLL_MAX = 32;
export const TARGET_NOTE_MAX = 80;
export const PAPER_TITLE_MAX = 140;
export const ROLL_REGEX = /^[a-zA-Z0-9_\- ]*$/;
export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export function sanitizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX);
}

export function sanitizeRoll(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_\- ]/g, '').slice(0, ROLL_MAX);
}

export function sanitizeNote(raw: string): string {
  return raw.trim().slice(0, TARGET_NOTE_MAX);
}

export function validateCandidateName(raw: string): string | null {
  const clean = sanitizeName(raw);
  if (clean.length < NAME_MIN) {
    return `Enter your full name (at least ${NAME_MIN} characters).`;
  }
  return null;
}

export function validateRollNumber(raw: string): string | null {
  const clean = raw.trim();
  if (clean.length > ROLL_MAX) {
    return `Roll number must be ${ROLL_MAX} characters or fewer.`;
  }
  if (!ROLL_REGEX.test(clean)) {
    return 'Use only letters, numbers, spaces, hyphens, or underscores.';
  }
  return null;
}

interface CompactResponse {
  s: number | null; // selectedOptionIndex
  m: boolean; // markedForReview
  v: boolean; // visited
  t: number; // timeSpentSeconds
}

function packResponses(responses: Record<string, QuestionResponse>): Record<string, CompactResponse> {
  const packed: Record<string, CompactResponse> = {};
  const entries = Object.entries(responses).slice(0, 250);
  for (const [qId, r] of entries) {
    packed[qId] = {
      s: typeof r.selectedOptionIndex === 'number' ? r.selectedOptionIndex : null,
      m: Boolean(r.markedForReview),
      v: Boolean(r.visited),
      t: Math.max(0, Math.round(r.timeSpentSeconds || 0)),
    };
  }
  return packed;
}

function unpackResponses(raw: unknown): Record<string, QuestionResponse> {
  const out: Record<string, QuestionResponse> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [qId, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const item = val as Partial<CompactResponse>;
    out[qId] = {
      selectedOptionIndex: typeof item.s === 'number' ? item.s : null,
      markedForReview: Boolean(item.m),
      visited: Boolean(item.v),
      timeSpentSeconds: typeof item.t === 'number' ? item.t : 0,
    };
  }
  return out;
}

function buildSectionScoresMap(analytics: AttemptAnalytics): Record<string, SectionScoreSummary> {
  const out: Record<string, SectionScoreSummary> = {};
  for (const s of analytics.sections.slice(0, 16)) {
    out[s.section] = {
      section: s.section,
      total: s.total,
      attempted: s.attempted,
      correct: s.correct,
      incorrect: s.incorrect,
      unattempted: s.unattempted,
      netScore: s.netScore,
      maxScore: s.maxScore,
      accuracy: s.accuracy,
      timeSpentSeconds: Math.round(s.timeSpentSeconds || 0),
      band: s.band,
    };
  }
  return out;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? safeUid),
      displayName: String(d.displayName ?? ''),
      email: String(d.email ?? ''),
      rollNumber: String(d.rollNumber ?? ''),
      targetNote: String(d.targetNote ?? ''),
      createdAt: timestampToIso(d.createdAt),
      updatedAt: timestampToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  rollNumber: string;
  targetNote: string;
  isNew: boolean;
}): Promise<UserProfile> {
  const safeUid = sanitizeId(params.uid);
  const displayName = sanitizeName(params.displayName);
  const rollNumber = sanitizeRoll(params.rollNumber);
  const targetNote = sanitizeNote(params.targetNote);
  const email = params.email.trim().slice(0, 160);
  const path = `users/${safeUid}`;

  try {
    const ref = doc(db, 'users', safeUid);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid: safeUid,
        displayName,
        email,
        rollNumber,
        targetNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        rollNumber,
        targetNote,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      uid: safeUid,
      displayName,
      email,
      rollNumber,
      targetNote,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveActiveSessionCloud(
  uid: string,
  session: ActiveSession,
): Promise<void> {
  if (!auth.currentUser || session.isMistakeDrill) return;
  const safeUid = sanitizeId(uid);
  const safePaperId = sanitizeId(session.paperId);
  const path = `users/${safeUid}/sessions/${safePaperId}`;
  const candidateName = sanitizeName(session.candidateName || auth.currentUser.displayName || 'Candidate');
  const rollNumber = sanitizeRoll(session.rollNumber || '');

  try {
    const ref = doc(db, 'users', safeUid, 'sessions', safePaperId);
    const existingSnap = await getDoc(ref);
    const payload = {
      id: safePaperId,
      userId: safeUid,
      paperId: safePaperId,
      paperTitle: session.paperTitle.slice(0, PAPER_TITLE_MAX),
      candidateName: candidateName.length >= NAME_MIN ? candidateName : 'Candidate',
      rollNumber,
      currentIndex: Math.max(0, Math.min(250, Math.floor(session.currentIndex || 0))),
      remainingSeconds: Math.max(0, Math.min(86400, Math.round(session.remainingSeconds || 0))),
      isPaused: Boolean(session.isPaused),
      responses: packResponses(session.responses),
      startedAt: (session.startedAt || new Date().toISOString()).slice(0, 40),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        paperTitle: payload.paperTitle,
        candidateName: payload.candidateName,
        rollNumber: payload.rollNumber,
        currentIndex: payload.currentIndex,
        remainingSeconds: payload.remainingSeconds,
        isPaused: payload.isPaused,
        responses: payload.responses,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadActiveSessionCloud(
  uid: string,
  papers: ExamPaper[],
): Promise<ActiveSession | null> {
  if (!auth.currentUser) return null;
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/sessions`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'sessions'),
      where('userId', '==', safeUid),
      limit(5),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docs = snap.docs
      .map((d) => ({ id: d.id, data: d.data() }))
      .sort((a, b) => timestampToIso(b.data.updatedAt).localeCompare(timestampToIso(a.data.updatedAt)));
    const latest = docs[0].data;
    const paperId = String(latest.paperId ?? '');
    const paper = papers.find((p) => p.id === paperId);
    if (!paper) return null;
    const responses = unpackResponses(latest.responses);
    for (const qItem of paper.questions) {
      if (!responses[qItem.id]) {
        responses[qItem.id] = {
          selectedOptionIndex: null,
          markedForReview: false,
          visited: false,
          timeSpentSeconds: 0,
        };
      }
    }
    return {
      id: `session-${paperId}`,
      paperId,
      paperTitle: String(latest.paperTitle ?? paper.title),
      candidateName: String(latest.candidateName ?? ''),
      rollNumber: String(latest.rollNumber ?? ''),
      isMistakeDrill: false,
      startedAt: String(latest.startedAt ?? new Date().toISOString()),
      lastSavedAt: timestampToIso(latest.updatedAt),
      remainingSeconds: Number(latest.remainingSeconds ?? paper.pattern.durationMinutes * 60),
      isPaused: Boolean(latest.isPaused),
      currentIndex: Math.min(paper.questions.length - 1, Math.max(0, Number(latest.currentIndex ?? 0))),
      questionOrder: paper.questions.map((item) => item.id),
      responses,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function clearActiveSessionCloud(uid: string, paperId: string): Promise<void> {
  if (!auth.currentUser) return;
  const safeUid = sanitizeId(uid);
  const safePaperId = sanitizeId(paperId);
  const path = `users/${safeUid}/sessions/${safePaperId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'sessions', safePaperId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAttemptAndRank(params: {
  uid: string;
  attempt: CompletedAttempt;
  analytics: AttemptAnalytics;
  candidateName: string;
  rollNumber: string;
}): Promise<void> {
  const safeUid = sanitizeId(params.uid);
  const safeAttemptId = sanitizeId(params.attempt.id);
  const safePaperId = sanitizeId(params.attempt.paperId);
  const candidateName = sanitizeName(params.candidateName);
  const finalName = candidateName.length >= NAME_MIN ? candidateName : 'Candidate';
  const rollNumber = sanitizeRoll(params.rollNumber);
  const paperTitle = params.attempt.paperTitle.slice(0, PAPER_TITLE_MAX);
  const sectionScores = buildSectionScoresMap(params.analytics);
  const attemptPath = `users/${safeUid}/attempts/${safeAttemptId}`;

  try {
    const batch = writeBatch(db);
    const attemptRef = doc(db, 'users', safeUid, 'attempts', safeAttemptId);
    const isDrill = Boolean(params.attempt.isMistakeDrill);

    batch.set(attemptRef, {
      id: safeAttemptId,
      userId: safeUid,
      paperId: safePaperId,
      paperTitle,
      candidateName: finalName,
      rollNumber,
      isMistakeDrill: isDrill,
      completedAt: params.attempt.completedAt.slice(0, 40),
      durationAllottedSeconds: Math.max(60, Math.min(86400, Math.round(params.attempt.durationAllottedSeconds))),
      timeTakenSeconds: Math.max(0, Math.min(86400, Math.round(params.attempt.timeTakenSeconds))),
      marksPerCorrect: Number(params.attempt.pattern.marksPerCorrect),
      negativeMarks: Number(params.attempt.pattern.negativeMarks),
      netScore: Number(params.analytics.netScore),
      maxScore: Number(params.analytics.maxScore),
      percentage: Math.max(-100, Math.min(100, Number(params.analytics.percentage))),
      accuracy: Math.max(0, Math.min(100, Number(params.analytics.accuracy))),
      correct: Math.max(0, Math.min(250, Math.floor(params.analytics.correct))),
      incorrect: Math.max(0, Math.min(250, Math.floor(params.analytics.incorrect))),
      unattempted: Math.max(0, Math.min(250, Math.floor(params.analytics.unattempted))),
      sectionScores,
      responses: packResponses(params.attempt.responses),
      submittedAt: serverTimestamp(),
    });

    // Only publish full mock test attempts (not targeted mistake drills) to the public leaderboard
    if (!isDrill) {
      const rankRef = doc(db, 'leaderboard', safeAttemptId);
      batch.set(rankRef, {
        id: safeAttemptId,
        userId: safeUid,
        candidateName: finalName,
        rollNumber,
        paperId: safePaperId,
        paperTitle,
        netScore: Number(params.analytics.netScore),
        maxScore: Number(params.analytics.maxScore),
        percentage: Math.max(-100, Math.min(100, Number(params.analytics.percentage))),
        accuracy: Math.max(0, Math.min(100, Number(params.analytics.accuracy))),
        correct: Math.max(0, Math.min(250, Math.floor(params.analytics.correct))),
        incorrect: Math.max(0, Math.min(250, Math.floor(params.analytics.incorrect))),
        unattempted: Math.max(0, Math.min(250, Math.floor(params.analytics.unattempted))),
        timeTakenSeconds: Math.max(0, Math.min(86400, Math.round(params.attempt.timeTakenSeconds))),
        durationAllottedSeconds: Math.max(60, Math.min(86400, Math.round(params.attempt.durationAllottedSeconds))),
        sectionScores,
        submittedAt: serverTimestamp(),
      });

      const sessionRef = doc(db, 'users', safeUid, 'sessions', safePaperId);
      batch.delete(sessionRef);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, attemptPath);
  }
}

export async function deleteAttemptCloud(
  uid: string,
  attemptId: string,
  options?: { isMistakeDrill?: boolean },
): Promise<void> {
  if (!auth.currentUser) return;
  const safeUid = sanitizeId(uid);
  const safeAttemptId = sanitizeId(attemptId);
  const attemptRef = doc(db, 'users', safeUid, 'attempts', safeAttemptId);
  const rankRef = doc(db, 'leaderboard', safeAttemptId);
  let activePath = `users/${safeUid}/attempts/${safeAttemptId}`;

  try {
    let deleteRankDoc = false;
    if (!options?.isMistakeDrill) {
      activePath = `leaderboard/${safeAttemptId}`;
      const rankSnap = await getDoc(rankRef);
      deleteRankDoc = rankSnap.exists() && String(rankSnap.data().userId ?? '') === safeUid;
    }

    activePath = `users/${safeUid}/attempts/${safeAttemptId}`;
    const batch = writeBatch(db);
    batch.delete(attemptRef);
    if (deleteRankDoc) {
      batch.delete(rankRef);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, activePath);
  }
}

export async function loadUserAttemptsCloud(
  uid: string,
  papers: ExamPaper[],
): Promise<CompletedAttempt[]> {
  if (!auth.currentUser) return [];
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/attempts`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'attempts'),
      where('userId', '==', safeUid),
      limit(50),
    );
    const snap = await getDocs(q);
    const loaded: CompletedAttempt[] = [];
    for (const dSnap of snap.docs) {
      const d = dSnap.data();
      const paperId = String(d.paperId ?? '');
      const paper =
        papers.find((p) => p.id === paperId) ?? resolveSectionalPaperFromId(paperId, papers);
      if (!paper) continue;
      loaded.push({
        id: String(d.id ?? dSnap.id),
        userId: String(d.userId ?? safeUid),
        paperId,
        paperTitle: String(d.paperTitle ?? paper.title),
        candidateName: String(d.candidateName ?? ''),
        rollNumber: String(d.rollNumber ?? ''),
        examCategory: paper.examCategory,
        testType: paper.testType,
        subjectTag: paper.subjectTag,
        isMistakeDrill: Boolean(d.isMistakeDrill),
        completedAt: String(d.completedAt ?? timestampToIso(d.submittedAt)),
        durationAllottedSeconds: Number(d.durationAllottedSeconds ?? paper.pattern.durationMinutes * 60),
        timeTakenSeconds: Number(d.timeTakenSeconds ?? 0),
        pattern: {
          ...paper.pattern,
          marksPerCorrect: Number(d.marksPerCorrect ?? paper.pattern.marksPerCorrect),
          negativeMarks: Number(d.negativeMarks ?? paper.pattern.negativeMarks),
        },
        questionsSnapshot: paper.questions,
        responses: unpackResponses(d.responses),
        sectionScoresOverride: (d.sectionScores ?? {}) as Record<string, SectionScoreSummary>,
      });
    }
    loaded.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    return loaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.netScore !== a.netScore) return b.netScore - a.netScore;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (a.timeTakenSeconds !== b.timeTakenSeconds) return a.timeTakenSeconds - b.timeTakenSeconds;
    return a.submittedAt.localeCompare(b.submittedAt);
  });
}

export function subscribeLeaderboard(
  paperId: string,
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const safePaperId = sanitizeId(paperId);
  const path = 'leaderboard';
  const liveQuery = query(
    collection(db, path),
    where('paperId', '==', safePaperId),
    limit(100),
  );
  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const entries: LeaderboardEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          userId: String(d.userId ?? ''),
          candidateName: String(d.candidateName ?? 'Candidate'),
          rollNumber: String(d.rollNumber ?? ''),
          paperId: String(d.paperId ?? safePaperId),
          paperTitle: String(d.paperTitle ?? ''),
          netScore: Number(d.netScore ?? 0),
          maxScore: Number(d.maxScore ?? 0),
          percentage: Number(d.percentage ?? 0),
          accuracy: Number(d.accuracy ?? 0),
          correct: Number(d.correct ?? 0),
          incorrect: Number(d.incorrect ?? 0),
          unattempted: Number(d.unattempted ?? 0),
          timeTakenSeconds: Number(d.timeTakenSeconds ?? 0),
          durationAllottedSeconds: Number(d.durationAllottedSeconds ?? 0),
          sectionScores: (d.sectionScores ?? {}) as Record<string, SectionScoreSummary>,
          submittedAt: timestampToIso(d.submittedAt),
        };
      });
      onData(sortLeaderboardEntries(entries));
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError; surfaced to caller via onError callback
      }
    },
  );
}
