import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Menu, UserCircle2 } from 'lucide-react';
import type {
  ActiveSession,
  AppView,
  CompletedAttempt,
  ExamCategory,
  ExamPaper,
  ExamTestType,
  QuestionResponse,
  UserProfile,
} from './types/exam';
import {
  deleteAttemptById,
  deletePaperById,
  getPaperCategory,
  getPaperTestType,
  loadActiveSession,
  loadAttempts,
  loadPapers,
  resolveSectionalPaperFromId,
  saveActiveSession,
  saveAttempt,
  slugifySectionName,
  updatePaperClassification,
  upsertPaper,
} from './lib/storage';
import { auth } from './lib/firebase';
import {
  clearActiveSessionCloud,
  deleteAttemptCloud,
  getUserProfile,
  loadActiveSessionCloud,
  loadUserAttemptsCloud,
  saveActiveSessionCloud,
  saveAttemptAndRank,
} from './lib/db';
import { computeAttemptAnalytics } from './lib/analytics';
import { PapersHubView } from './components/PapersHubView';
import {
  ExamCategoryPageView,
  type PaperTestTypeFilter,
} from './components/ExamCategoryPageView';
import {
  AttemptedExamsView,
  type AttemptCategoryFilter,
} from './components/AttemptedExamsView';
import { ImportPaperView } from './components/ImportPaperView';
import { ExamSimulatorView } from './components/ExamSimulatorView';
import { ResultsAnalyticsView } from './components/ResultsAnalyticsView';
import { SolutionsPageView } from './components/SolutionsPageView';
import { LeaderboardView } from './components/LeaderboardView';
import { AuthView } from './components/AuthView';
import { PreExamNameModal } from './components/PreExamNameModal';
import { StudyGroupsView } from './components/StudyGroupsView';
import { VideoLessonsView } from './components/VideoLessonsView';
import { SidebarNav } from './components/SidebarNav';
import { checkIsDeveloper } from './lib/videosDb';
import { RiseOfAstraView } from './components/RiseOfAstraView';
import { LevelUpModal } from './components/LevelUpModal';
import { ArcheryRangeView } from './components/ArcheryRangeView';
import type { ArcherySessionResult } from './types/archery';
import type {
  AstraAchievementProgress,
  AstraMissionProgress,
  AstraTab,
  AstraWeaponId,
  LevelUpEvent,
  WarriorProfile,
  XpBreakdown,
  XpTransaction,
} from './types/astra';
import { evaluateAchievements, evaluateMissions } from './lib/astraEngine';
import {
  awardArcheryXp,
  awardAttemptXp,
  claimBonusXp,
  equipWeapon,
  fetchWarriorProfileCloud,
  fetchXpTransactionsCloud,
  loadLocalAstraState,
  saveLocalAstraState,
} from './lib/astraDb';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildInitialSession(
  paper: ExamPaper,
  candidateName: string,
  rollNumber: string,
  isMistakeDrill = false,
): ActiveSession {
  const ids = paper.questions.map((q) => q.id);
  const questionOrder = paper.pattern.shuffleQuestions ? shuffleArray(ids) : ids;

  const optionMaps: Record<string, number[]> = {};
  if (paper.pattern.shuffleOptions) {
    for (const q of paper.questions) {
      optionMaps[q.id] = shuffleArray(q.options.map((_, i) => i));
    }
  }

  const responses: Record<string, QuestionResponse> = {};
  for (let i = 0; i < questionOrder.length; i++) {
    responses[questionOrder[i]] = {
      selectedOptionIndex: null,
      markedForReview: false,
      visited: i === 0,
      timeSpentSeconds: 0,
    };
  }

  const now = new Date().toISOString();
  return {
    id: `session-${Date.now()}`,
    paperId: paper.id,
    paperTitle: paper.title,
    candidateName,
    rollNumber,
    isMistakeDrill,
    startedAt: now,
    lastSavedAt: now,
    remainingSeconds: Math.max(60, Math.round(paper.pattern.durationMinutes * 60)),
    isPaused: false,
    currentIndex: 0,
    questionOrder,
    responses,
    optionMaps: paper.pattern.shuffleOptions ? optionMaps : undefined,
  };
}

function mergeAttemptsById(
  cloud: CompletedAttempt[],
  local: CompletedAttempt[],
): CompletedAttempt[] {
  const map = new Map<string, CompletedAttempt>();
  for (const att of local) map.set(att.id, att);
  for (const att of cloud) map.set(att.id, att);
  return Array.from(map.values()).sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export default function App() {
  const [papers, setPapers] = useState<ExamPaper[]>(() => loadPapers());
  const [attempts, setAttempts] = useState<CompletedAttempt[]>(() => loadAttempts());
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(() =>
    loadActiveSession(),
  );
  const [drillPaper, setDrillPaper] = useState<ExamPaper | null>(null);

  const [view, setView] = useState<AppView>('papers');
  const [editingPaper, setEditingPaper] = useState<ExamPaper | null>(null);
  const [preloadAttachedPdf, setPreloadAttachedPdf] = useState<boolean>(false);
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(
    () => loadAttempts()[0]?.id ?? null,
  );
  const [selectedSolutionsPaperId, setSelectedSolutionsPaperId] = useState<string>(
    () => loadPapers()[0]?.id ?? '',
  );
  const [selectedRanksPaperId, setSelectedRanksPaperId] = useState<string>(
    () => loadPapers()[0]?.id ?? '',
  );
  const [selectedPaperCategory, setSelectedPaperCategory] = useState<ExamCategory>('ap-si');
  const [selectedTestType, setSelectedTestType] = useState<PaperTestTypeFilter>('all');
  const [attemptedCategoryFilter, setAttemptedCategoryFilter] =
    useState<AttemptCategoryFilter>('all');
  const [importDefaultCategory, setImportDefaultCategory] = useState<ExamCategory>('ap-si');
  const [importDefaultTestType, setImportDefaultTestType] = useState<ExamTestType>('full-mock');
  const [importDefaultSubjectTag, setImportDefaultSubjectTag] = useState<string>('');

  // Firebase Auth & Candidate Profile state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isDeveloper, setIsDeveloper] = useState(false);
  const [pendingPaper, setPendingPaper] = useState<ExamPaper | null>(null);
  const [pendingDrill, setPendingDrill] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [returnViewAfterAuth, setReturnViewAfterAuth] = useState<AppView>('papers');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Rise of Astra Gaming Progression state
  const [activeAstraTab, setActiveAstraTab] = useState<AstraTab>('journey');
  const [warriorProfile, setWarriorProfile] = useState<WarriorProfile>(
    () => loadLocalAstraState().profile,
  );
  const [xpTransactions, setXpTransactions] = useState<XpTransaction[]>(
    () => loadLocalAstraState().transactions,
  );
  const [lastAttemptXpMap, setLastAttemptXpMap] = useState<Record<string, XpBreakdown>>({});
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);

  const papersRef = useRef(papers);
  papersRef.current = papers;
  const warriorProfileRef = useRef(warriorProfile);
  warriorProfileRef.current = warriorProfile;
  const xpTransactionsRef = useRef(xpTransactions);
  xpTransactionsRef.current = xpTransactions;

  const sessionSyncTimerRef = useRef<number | null>(null);
  const lastSyncedSignatureRef = useRef<string>('');

  // Persist active session locally continuously
  useEffect(() => {
    saveActiveSession(activeSession);
  }, [activeSession]);

  // Debounced cloud sync for active session (never on every 1s timer tick)
  useEffect(() => {
    if (!authUser || !activeSession || activeSession.isMistakeDrill) return;

    const answeredCount = Object.values(activeSession.responses).filter(
      (r) => r.selectedOptionIndex !== null || r.markedForReview,
    ).length;
    const signature = `${activeSession.paperId}:${activeSession.currentIndex}:${activeSession.isPaused ? 1 : 0}:${answeredCount}:${activeSession.candidateName || ''}`;

    if (signature === lastSyncedSignatureRef.current) return;

    if (sessionSyncTimerRef.current !== null) {
      window.clearTimeout(sessionSyncTimerRef.current);
    }

    const delayMs = activeSession.isPaused ? 300 : 8000;
    const snapshot = activeSession;
    sessionSyncTimerRef.current = window.setTimeout(() => {
      lastSyncedSignatureRef.current = signature;
      saveActiveSessionCloud(authUser.uid, snapshot).catch((err) => {
        console.error('Session cloud sync failed:', err);
      });
    }, delayMs);

    return () => {
      if (sessionSyncTimerRef.current !== null) {
        window.clearTimeout(sessionSyncTimerRef.current);
      }
    };
  }, [authUser, activeSession]);

  // Auth readiness gate & cloud hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setAuthUser(nextUser);
      if (!nextUser) {
        setUserProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const [profileDoc, cloudAttempts, cloudSession, cloudWarrior, cloudTx] = await Promise.all([
          getUserProfile(nextUser.uid),
          loadUserAttemptsCloud(nextUser.uid, papersRef.current),
          loadActiveSessionCloud(nextUser.uid, papersRef.current),
          fetchWarriorProfileCloud(
            nextUser.uid,
            nextUser.displayName || nextUser.email?.split('@')[0] || 'Warrior',
          ),
          fetchXpTransactionsCloud(nextUser.uid),
        ]);
        setUserProfile(profileDoc);
        if (cloudAttempts.length > 0) {
          setAttempts((prev) => mergeAttemptsById(cloudAttempts, prev));
          setSelectedAttemptId((prevId) => prevId ?? cloudAttempts[0].id);
        }
        if (cloudSession) {
          setActiveSession((prev) => prev ?? cloudSession);
        }
        if (profileDoc?.displayName && cloudWarrior.displayName !== profileDoc.displayName) {
          const syncedProfile = { ...cloudWarrior, displayName: profileDoc.displayName };
          setWarriorProfile(syncedProfile);
          saveLocalAstraState(syncedProfile, cloudTx);
        } else {
          setWarriorProfile(cloudWarrior);
          saveLocalAstraState(cloudWarrior, cloudTx);
        }
        setXpTransactions(cloudTx);
      } catch (err) {
        console.error('Cloud hydration error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Resolve developer role for Video Lessons & Reels management UI
  useEffect(() => {
    let active = true;
    if (!authUser || !authUser.emailVerified) {
      setIsDeveloper(false);
      return;
    }
    checkIsDeveloper(authUser)
      .then((allowed) => {
        if (active) setIsDeveloper(allowed);
      })
      .catch(() => {
        if (active) setIsDeveloper(false);
      });
    return () => {
      active = false;
    };
  }, [authUser]);

  const currentExamPaper = activeSession
    ? drillPaper && drillPaper.id === activeSession.paperId
      ? drillPaper
      : papers.find((p) => p.id === activeSession.paperId) ?? null
    : null;

  const selectedAttempt =
    attempts.find((a) => a.id === selectedAttemptId) ?? attempts[0] ?? null;

  const unlockedPaperIds = useMemo(
    () => Array.from(new Set(attempts.map((a) => a.paperId))),
    [attempts],
  );
  const hasUnlockedSolutions = unlockedPaperIds.length > 0;

  // Include base papers plus reconstructed papers for completed sectional tests / drills
  const solutionsPapers = useMemo(() => {
    const map = new Map<string, ExamPaper>();
    for (const p of papers) {
      map.set(p.id, p);
    }
    for (const att of attempts) {
      if (map.has(att.paperId)) continue;
      const sectional = resolveSectionalPaperFromId(att.paperId, papers);
      if (sectional) {
        map.set(att.paperId, sectional);
        continue;
      }
      if (att.questionsSnapshot.length > 0) {
        map.set(att.paperId, {
          id: att.paperId,
          title: att.paperTitle,
          description: 'Completed attempt question set.',
          examCategory: att.examCategory,
          testType: att.testType,
          subjectTag: att.subjectTag,
          createdAt: att.completedAt,
          updatedAt: att.completedAt,
          pattern: att.pattern,
          questions: att.questionsSnapshot,
        });
      }
    }
    return Array.from(map.values());
  }, [papers, attempts]);

  const launchExamWithCandidate = useCallback(
    (paper: ExamPaper, candidateName: string, rollNumber: string, isDrill = false) => {
      if (paper.questions.length === 0) return;
      if (isDrill) {
        setDrillPaper(paper);
      } else {
        setDrillPaper(null);
      }
      const nextSession = buildInitialSession(paper, candidateName, rollNumber, isDrill);
      setActiveSession(nextSession);
      setShowNameModal(false);
      setPendingPaper(null);
      setPendingDrill(false);
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

      if (authUser && !isDrill) {
        lastSyncedSignatureRef.current = `${nextSession.paperId}:0:0:0:${candidateName}`;
        saveActiveSessionCloud(authUser.uid, nextSession).catch((err) => {
          console.error('Initial cloud session save failed:', err);
        });
      }
    },
    [authUser],
  );

  // Enforces registration/login AND entering candidate name before starting any mock test
  const handleStartExam = useCallback(
    (paper: ExamPaper, isDrill = false) => {
      if (paper.questions.length === 0) return;
      if (isDrill) {
        const name = userProfile?.displayName || authUser?.displayName || 'Candidate';
        const roll = userProfile?.rollNumber || '';
        launchExamWithCandidate(paper, name, roll, true);
        return;
      }
      if (!authUser) {
        setPendingPaper(paper);
        setPendingDrill(false);
        setReturnViewAfterAuth(view);
        setView('auth');
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        return;
      }
      setPendingPaper(paper);
      setPendingDrill(false);
      setShowNameModal(true);
    },
    [authUser, userProfile, view, launchExamWithCandidate],
  );

  const handleResumeSession = useCallback(() => {
    if (!activeSession) return;
    if (!papers.some((p) => p.id === activeSession.paperId) && !drillPaper) {
      setActiveSession(null);
      return;
    }
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeSession, papers, drillPaper]);

  const handleDiscardSession = useCallback(() => {
    if (authUser && activeSession && !activeSession.isMistakeDrill) {
      clearActiveSessionCloud(authUser.uid, activeSession.paperId).catch((err) => {
        console.error('Failed to clear cloud session:', err);
      });
    }
    lastSyncedSignatureRef.current = '';
    setActiveSession(null);
    setDrillPaper(null);
  }, [authUser, activeSession]);

  const handleExitExamWithoutSubmit = useCallback(() => {
    if (authUser && activeSession && !activeSession.isMistakeDrill) {
      saveActiveSessionCloud(authUser.uid, activeSession).catch((err) => {
        console.error('Exit session sync failed:', err);
      });
    }
    setView('papers');
  }, [authUser, activeSession]);

  const handleSubmitExam = useCallback(
    async (finalSession: ActiveSession) => {
      if (sessionSyncTimerRef.current !== null) {
        window.clearTimeout(sessionSyncTimerRef.current);
      }

      const sourcePaper =
        drillPaper && drillPaper.id === finalSession.paperId
          ? drillPaper
          : papers.find((p) => p.id === finalSession.paperId);
      if (!sourcePaper) return;

      const allotted = Math.max(60, Math.round(sourcePaper.pattern.durationMinutes * 60));
      const timeTaken = Math.max(0, allotted - finalSession.remainingSeconds);

      const qMap = new Map(sourcePaper.questions.map((q) => [q.id, q]));
      const questionsSnapshot = finalSession.questionOrder
        .map((id) => qMap.get(id))
        .filter((q): q is NonNullable<typeof q> => Boolean(q));

      const candidateName =
        finalSession.candidateName?.trim() ||
        userProfile?.displayName ||
        authUser?.displayName ||
        'Candidate';
      const rollNumber = finalSession.rollNumber?.trim() || userProfile?.rollNumber || '';

      const completed: CompletedAttempt = {
        id: `attempt-${Date.now()}`,
        paperId: sourcePaper.id,
        paperTitle: sourcePaper.title,
        candidateName,
        rollNumber,
        userId: authUser?.uid,
        examCategory: getPaperCategory(sourcePaper),
        testType: sourcePaper.id.startsWith('sectional-')
          ? 'sectional'
          : getPaperTestType(sourcePaper),
        subjectTag: sourcePaper.subjectTag,
        isMistakeDrill: finalSession.isMistakeDrill,
        isBlueprintSample: sourcePaper.isBlueprintSample,
        completedAt: new Date().toISOString(),
        durationAllottedSeconds: allotted,
        timeTakenSeconds: timeTaken,
        pattern: sourcePaper.pattern,
        questionsSnapshot,
        responses: finalSession.responses,
      };

      const nextAttempts = saveAttempt(completed);
      setAttempts((prev) => mergeAttemptsById(nextAttempts, prev));
      setSelectedAttemptId(completed.id);
      setSelectedRanksPaperId(sourcePaper.id);
      setSelectedSolutionsPaperId(sourcePaper.id);
      setActiveSession(null);
      setDrillPaper(null);
      lastSyncedSignatureRef.current = '';
      setView('results');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

      if (authUser) {
        try {
          const analytics = computeAttemptAnalytics(completed);
          await saveAttemptAndRank({
            uid: authUser.uid,
            attempt: completed,
            analytics,
            candidateName,
            rollNumber,
          });
          setSyncNotice(
            completed.isMistakeDrill
              ? 'Drill attempt saved to your account.'
              : 'Scorecard saved and ranked on the leaderboard.',
          );
          window.setTimeout(() => setSyncNotice(null), 4000);
        } catch (err) {
          console.error('Failed to save attempt & rank:', err);
          setSyncNotice('Saved locally; could not sync rank to database.');
          window.setTimeout(() => setSyncNotice(null), 5000);
        }
      }

      // Award Rise of Astra XP (duplicate-safe, server-calculated when signed in)
      try {
        const reward = await awardAttemptXp({
          uid: authUser?.uid ?? null,
          displayName: candidateName,
          attempt: completed,
          currentProfile: warriorProfileRef.current,
          existingTransactions: xpTransactionsRef.current,
        });
        setLastAttemptXpMap((prev) => ({ ...prev, [completed.id]: reward.breakdown }));
        if (!reward.alreadyAwarded) {
          setWarriorProfile(reward.profile);
          if (reward.transaction) {
            setXpTransactions((prev) => [reward.transaction!, ...prev]);
          }
          if (reward.levelUpEvent) {
            setLevelUpEvent(reward.levelUpEvent);
          }
        }
      } catch (err) {
        console.error('Failed to award Rise of Astra XP:', err);
      }
    },
    [drillPaper, papers, userProfile, authUser],
  );

  const handleSavePaper = useCallback(
    (paper: ExamPaper, startImmediately: boolean) => {
      const updated = upsertPaper(paper);
      setPapers(updated);
      setEditingPaper(null);
      setPreloadAttachedPdf(false);
      setSelectedSolutionsPaperId(paper.id);
      setSelectedRanksPaperId(paper.id);
      setSelectedPaperCategory(getPaperCategory(paper));
      setSelectedTestType(getPaperTestType(paper));
      if (startImmediately) {
        handleStartExam(paper);
      } else {
        setView('exam-page');
      }
    },
    [handleStartExam],
  );

  const handleOpenExamPage = useCallback(
    (category: ExamCategory, testType: PaperTestTypeFilter = 'all') => {
      setSelectedPaperCategory(category);
      setSelectedTestType(testType);
      setView('exam-page');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [],
  );

  const handleOpenAttemptedExams = useCallback(
    (category: AttemptCategoryFilter = 'all') => {
      setAttemptedCategoryFilter(category);
      setView('attempted');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [],
  );

  const handleChangePaperClassification = useCallback(
    (
      paperId: string,
      patch: { examCategory?: ExamCategory; testType?: ExamTestType; subjectTag?: string },
    ) => {
      const updated = updatePaperClassification(paperId, patch);
      setPapers(updated);
      const label = patch.examCategory
        ? patch.examCategory === 'ap-constable'
          ? 'AP Constable'
          : patch.examCategory === 'tg-police'
            ? 'TG Police'
            : 'AP SI'
        : patch.testType === 'pyq'
          ? 'PYQs'
          : patch.testType === 'chapter'
            ? 'Chapter Tests'
            : patch.testType === 'sectional'
              ? 'Sectional Tests'
              : 'Full Mock Tests';
      setSyncNotice(`Moved paper to ${label}.`);
      window.setTimeout(() => setSyncNotice(null), 2500);
    },
    [],
  );

  const handleStartSectionalTest = useCallback(
    (sourcePaper: ExamPaper, sectionName: string) => {
      const sectionQs = sourcePaper.questions.filter((q) => q.section === sectionName);
      if (sectionQs.length === 0) return;
      const mins = Math.max(10, Math.round(sectionQs.length * 0.9));
      const sectionalPaper: ExamPaper = {
        id: `sectional-${sourcePaper.id}-${slugifySectionName(sectionName)}`,
        title: `${sectionName} Sectional Test (${sourcePaper.setCode ? `Set ${sourcePaper.setCode}` : 'AP SI'})`,
        description: `${sectionQs.length} real ${sectionName} questions extracted from ${sourcePaper.title}.`,
        examCategory: getPaperCategory(sourcePaper),
        testType: 'sectional',
        subjectTag: sectionName,
        createdAt: sourcePaper.createdAt,
        updatedAt: sourcePaper.updatedAt,
        pattern: {
          ...sourcePaper.pattern,
          durationMinutes: mins,
          shuffleQuestions: false,
          shuffleOptions: false,
          instructions: `${sectionName} sectional test: ${sectionQs.length} questions in ${mins} minutes (+${sourcePaper.pattern.marksPerCorrect} / -${Math.abs(sourcePaper.pattern.negativeMarks)}).`,
        },
        questions: sectionQs,
      };
      handleStartExam(sectionalPaper, true);
    },
    [handleStartExam],
  );

  const handleDeletePaper = useCallback(
    (paperId: string) => {
      const next = deletePaperById(paperId);
      setPapers(next);
      if (activeSession?.paperId === paperId) {
        setActiveSession(null);
      }
    },
    [activeSession],
  );

  const handleExportPaper = useCallback((paper: ExamPaper) => {
    const blob = new Blob([JSON.stringify(paper, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = paper.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleDeleteAttempt = useCallback(
    (attemptId: string) => {
      const target = attempts.find((a) => a.id === attemptId);
      const next = deleteAttemptById(attemptId);
      setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      if (selectedAttemptId === attemptId) {
        setSelectedAttemptId(next[0]?.id ?? null);
      }
      if (authUser) {
        deleteAttemptCloud(authUser.uid, attemptId, {
          isMistakeDrill: Boolean(target?.isMistakeDrill),
        }).catch((err) => {
          console.error('Failed to delete cloud attempt:', err);
        });
      }
    },
    [attempts, selectedAttemptId, authUser],
  );

  const handleRetakeMistakes = useCallback(
    (attempt: CompletedAttempt) => {
      const missed = attempt.questionsSnapshot.filter((q) => {
        const sel = attempt.responses[q.id]?.selectedOptionIndex ?? null;
        return sel === null || sel !== q.correctOptionIndex;
      });
      if (missed.length === 0) return;

      const avgMinutes = Math.max(5, Math.ceil(missed.length * 0.9));
      const drill: ExamPaper = {
        id: `drill-${attempt.id}-${Date.now()}`,
        title: `${attempt.paperTitle} — Missed Questions`,
        description: `Focused retry containing ${missed.length} incorrect or skipped questions.`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        pattern: {
          ...attempt.pattern,
          durationMinutes: avgMinutes,
          shuffleQuestions: false,
          shuffleOptions: false,
        },
        questions: missed,
      };
      handleStartExam(drill, true);
    },
    [handleStartExam],
  );

  const handleRetakeFullPaper = useCallback(
    (paperId: string) => {
      const found = papers.find((p) => p.id === paperId);
      if (found) {
        handleStartExam(found);
      } else if (papers[0]) {
        handleStartExam(papers[0]);
      }
    },
    [papers, handleStartExam],
  );

  const handleOpenImport = useCallback(
    (
      preloadPdf = false,
      category: ExamCategory = 'ap-si',
      testType: ExamTestType = 'full-mock',
      subjectTag = '',
    ) => {
      setEditingPaper(null);
      setPreloadAttachedPdf(preloadPdf);
      setImportDefaultCategory(category);
      setImportDefaultTestType(testType);
      setImportDefaultSubjectTag(subjectTag);
      setView('import');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [],
  );

  const handleOpenAuth = useCallback(() => {
    setReturnViewAfterAuth(view === 'auth' ? 'papers' : view);
    setView('auth');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [view]);

  const handleProfileSaved = useCallback(
    (saved: UserProfile) => {
      setUserProfile(saved);
      setWarriorProfile((prev) => ({
        ...prev,
        uid: saved.uid,
        displayName: saved.displayName || prev.displayName,
      }));
      if (pendingPaper) {
        setView(returnViewAfterAuth);
        setShowNameModal(true);
      } else {
        setView(returnViewAfterAuth);
      }
    },
    [pendingPaper, returnViewAfterAuth],
  );

  const handleOpenAstra = useCallback((tab: AstraTab = 'journey') => {
    setActiveAstraTab(tab);
    setView('astra');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const astraMissions = useMemo(
    () => evaluateMissions(warriorProfile, attempts, xpTransactions),
    [warriorProfile, attempts, xpTransactions],
  );
  const dailyMissions = useMemo(
    () => astraMissions.filter((m) => m.cadence === 'daily'),
    [astraMissions],
  );
  const astraAchievements = useMemo(
    () => evaluateAchievements(warriorProfile, attempts),
    [warriorProfile, attempts],
  );

  const handleEquipAstraWeapon = useCallback(
    async (weaponId: AstraWeaponId) => {
      const updated = await equipWeapon({
        uid: authUser?.uid ?? null,
        currentProfile: warriorProfileRef.current,
        existingTransactions: xpTransactionsRef.current,
        weaponId,
      });
      setWarriorProfile(updated);
      setSyncNotice('Equipped weapon updated.');
      window.setTimeout(() => setSyncNotice(null), 2500);
    },
    [authUser],
  );

  const handleClaimMission = useCallback(
    async (mission: AstraMissionProgress) => {
      if (!mission.completed || mission.claimed) return;
      const txId = `mission-${mission.claimKey}`.replace(/[^a-zA-Z0-9_\-]/g, '-');
      const result = await claimBonusXp({
        uid: authUser?.uid ?? null,
        currentProfile: warriorProfileRef.current,
        existingTransactions: xpTransactionsRef.current,
        txId,
        sourceType: 'mission',
        sourceId: mission.id,
        label: `Mission: ${mission.title}`,
        xpReward: mission.xpReward,
        claimMissionKey: mission.claimKey,
      });
      setWarriorProfile(result.profile);
      setXpTransactions((prev) => [result.transaction, ...prev]);
      if (result.levelUpEvent) setLevelUpEvent(result.levelUpEvent);
      setSyncNotice(`Claimed +${mission.xpReward} XP for ${mission.title}.`);
      window.setTimeout(() => setSyncNotice(null), 3500);
    },
    [authUser],
  );

  const handleClaimAchievement = useCallback(
    async (achievement: AstraAchievementProgress) => {
      if (!achievement.unlocked || achievement.claimed) return;
      const txId = `ach-${achievement.id}`.replace(/[^a-zA-Z0-9_\-]/g, '-');
      const result = await claimBonusXp({
        uid: authUser?.uid ?? null,
        currentProfile: warriorProfileRef.current,
        existingTransactions: xpTransactionsRef.current,
        txId,
        sourceType: 'achievement',
        sourceId: achievement.id,
        label: `Achievement: ${achievement.title}`,
        xpReward: achievement.xpReward,
        unlockAchievementId: achievement.id,
      });
      setWarriorProfile(result.profile);
      setXpTransactions((prev) => [result.transaction, ...prev]);
      if (result.levelUpEvent) setLevelUpEvent(result.levelUpEvent);
      setSyncNotice(`Unlocked "${achievement.title}" (+${achievement.xpReward} XP).`);
      window.setTimeout(() => setSyncNotice(null), 3500);
    },
    [authUser],
  );

  const handleOpenArchery = useCallback(() => {
    setView('archery');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleCompleteArcheryRound = useCallback(
    async (result: ArcherySessionResult) => {
      const displayName =
        userProfile?.displayName ||
        authUser?.displayName ||
        (authUser?.email ? authUser.email.split('@')[0] : 'Warrior');
      const syncResult = await awardArcheryXp({
        uid: authUser?.uid ?? null,
        displayName,
        sessionId: result.sessionId,
        label: `Archer's Range · ${result.config.section} (${result.shots.length} arrows)`,
        correct: result.correctCount,
        incorrect: result.wrongCount,
        unattempted: result.timeoutCount,
        accuracy: result.accuracy,
        bestStreak: result.bestStreak,
        netXpDelta: result.netXpDelta,
        currentProfile: warriorProfileRef.current,
        existingTransactions: xpTransactionsRef.current,
      });
      if (!syncResult.alreadyAwarded) {
        setWarriorProfile(syncResult.profile);
        if (syncResult.transaction) {
          setXpTransactions((prev) => [syncResult.transaction!, ...prev]);
        }
        if (syncResult.levelUpEvent) {
          setLevelUpEvent(syncResult.levelUpEvent);
        }
      }
    },
    [authUser, userProfile],
  );

  // Full-screen sunlit temple Archer's Range quiz game (hides main sidebar)
  if (view === 'archery') {
    return (
      <>
        <ArcheryRangeView
          papers={papers}
          profile={warriorProfile}
          onEquipWeapon={handleEquipAstraWeapon}
          onCompleteRound={handleCompleteArcheryRound}
          onOpenAstra={handleOpenAstra}
          onExitToHome={() => {
            setView('papers');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
        />
        {levelUpEvent && (
          <LevelUpModal
            event={levelUpEvent}
            onClose={() => setLevelUpEvent(null)}
            onOpenVault={() => {
              setLevelUpEvent(null);
              handleOpenAstra('vault');
            }}
          />
        )}
      </>
    );
  }

  // Distraction-free CBT Exam Simulator mode
  if (view === 'exam' && activeSession && currentExamPaper) {
    return (
      <ExamSimulatorView
        paper={currentExamPaper}
        session={activeSession}
        onUpdateSession={setActiveSession}
        onSubmitExam={(finalSession) => void handleSubmitExam(finalSession)}
        onExitWithoutSubmit={handleExitExamWithoutSubmit}
      />
    );
  }

  const accountLabel =
    userProfile?.displayName || authUser?.displayName || (authUser?.email ? authUser.email.split('@')[0] : null);

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-slate-900">
      <SidebarNav
        view={view}
        selectedPaperCategory={selectedPaperCategory}
        attemptedCount={attempts.length}
        hasUnlockedSolutions={hasUnlockedSolutions}
        isSignedIn={Boolean(authUser)}
        accountLabel={accountLabel}
        rollNumber={userProfile?.rollNumber || ''}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onGoHome={() => {
          setView('papers');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onOpenExamPage={(cat) => handleOpenExamPage(cat, 'all')}
        onOpenAttempted={() => handleOpenAttemptedExams('all')}
        onOpenSolutions={() => {
          if (!unlockedPaperIds.includes(selectedSolutionsPaperId) && unlockedPaperIds[0]) {
            setSelectedSolutionsPaperId(unlockedPaperIds[0]);
          }
          setView('solutions');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onOpenRanks={() => {
          if (papers[0] && !selectedRanksPaperId) {
            setSelectedRanksPaperId(papers[0].id);
          }
          setView('ranks');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onOpenGroups={() => {
          setView('groups');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onOpenVideos={() => {
          setView('videos');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onOpenImport={() => handleOpenImport(false, selectedPaperCategory, 'full-mock')}
        onOpenAuth={handleOpenAuth}
        activeAstraTab={activeAstraTab}
        warriorLevel={warriorProfile.level}
        onOpenAstra={handleOpenAstra}
        onOpenArchery={handleOpenArchery}
      />

      <div className="flex-1 min-w-0 flex flex-col overflow-x-clip">
        {/* Compact mobile top bar */}
        <header className="no-print lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setView('papers')}
              className="text-base font-bold tracking-tight text-slate-900 truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ExamBench
            </button>
          </div>

          {authUser ? (
            <button
              type="button"
              onClick={handleOpenAuth}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg max-w-[140px]"
            >
              <UserCircle2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              <span className="truncate">{accountLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenAuth}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
            >
              Login
            </button>
          )}
        </header>

        {/* Brief sync notice toast */}
        {syncNotice && (
          <div className="no-print bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2 text-center text-xs font-medium text-emerald-900">
            {syncNotice}
          </div>
        )}

        <div className="flex-1 min-w-0">
        {view === 'papers' && (
          <PapersHubView
            papers={papers}
            activeSession={activeSession}
            attemptedCount={attempts.length}
            onOpenExamPage={handleOpenExamPage}
            onResumeSession={handleResumeSession}
            onDiscardSession={handleDiscardSession}
            onExtractAttachedPdf={() => handleOpenImport(true, selectedPaperCategory, 'full-mock')}
            onOpenAttempted={() => handleOpenAttemptedExams('all')}
            onOpenRanks={() => {
              if (papers[0] && !selectedRanksPaperId) {
                setSelectedRanksPaperId(papers[0].id);
              }
              setView('ranks');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            warriorProfile={warriorProfile}
            dailyMissions={dailyMissions}
            achievements={astraAchievements}
            onOpenAstra={handleOpenAstra}
          />
        )}

        {view === 'astra' && (
          <RiseOfAstraView
            activeTab={activeAstraTab}
            onSelectTab={setActiveAstraTab}
            profile={warriorProfile}
            transactions={xpTransactions}
            missions={astraMissions}
            achievements={astraAchievements}
            currentUserId={authUser?.uid ?? null}
            authReady={authReady}
            onBackHome={() => {
              setView('papers');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onOpenAuth={handleOpenAuth}
            onEquipWeapon={handleEquipAstraWeapon}
            onClaimMission={handleClaimMission}
            onClaimAchievement={handleClaimAchievement}
            onStartPractice={() => handleOpenExamPage(selectedPaperCategory, 'full-mock')}
          />
        )}

        {view === 'exam-page' && (
          <ExamCategoryPageView
            category={selectedPaperCategory}
            selectedTestType={selectedTestType}
            papers={papers}
            attempts={attempts}
            activeSession={activeSession}
            onBackToExams={() => {
              setView('papers');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onSwitchCategory={(cat) => handleOpenExamPage(cat, 'all')}
            onSelectTestType={setSelectedTestType}
            onChangePaperClassification={handleChangePaperClassification}
            onStartExam={(p) => handleStartExam(p)}
            onStartSectionalTest={handleStartSectionalTest}
            onResumeSession={handleResumeSession}
            onDiscardSession={handleDiscardSession}
            onOpenImport={(cat, t, subj) => handleOpenImport(false, cat, t, subj ?? '')}
            onEditPaper={(paper) => {
              setEditingPaper(paper);
              setImportDefaultCategory(getPaperCategory(paper));
              setImportDefaultTestType(getPaperTestType(paper));
              setImportDefaultSubjectTag(paper.subjectTag ?? '');
              setPreloadAttachedPdf(false);
              setView('import');
            }}
            onDeletePaper={handleDeletePaper}
            onExportPaper={handleExportPaper}
            onOpenAttemptedExams={(cat) => handleOpenAttemptedExams(cat)}
          />
        )}

        {view === 'attempted' && (
          <AttemptedExamsView
            key={attemptedCategoryFilter}
            papers={papers}
            attempts={attempts}
            initialCategory={attemptedCategoryFilter}
            onBackToExams={() => {
              setView('papers');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onViewAttempt={(att) => {
              setSelectedAttemptId(att.id);
              setView('results');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onViewSolutions={(att) => {
              setSelectedAttemptId(att.id);
              setSelectedSolutionsPaperId(att.paperId);
              setView('solutions');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onRetakeMistakes={handleRetakeMistakes}
            onDeleteAttempt={handleDeleteAttempt}
          />
        )}

        {view === 'ranks' && (
          <LeaderboardView
            papers={papers}
            selectedPaperId={selectedRanksPaperId}
            onSelectPaperId={setSelectedRanksPaperId}
            currentUserId={authUser?.uid ?? null}
            authReady={authReady}
            onOpenAuth={handleOpenAuth}
            onStartExam={(p) => handleStartExam(p)}
          />
        )}

        {view === 'groups' && (
          <StudyGroupsView
            currentUserId={authUser?.uid ?? null}
            displayName={userProfile?.displayName || authUser?.displayName || 'Candidate'}
            rollNumber={userProfile?.rollNumber || ''}
            authReady={authReady}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {view === 'videos' && (
          <VideoLessonsView
            authUser={authUser}
            isDeveloper={isDeveloper}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {view === 'auth' && (
          <AuthView
            user={authUser}
            profile={userProfile}
            pendingPaperTitle={pendingPaper?.title ?? null}
            initialMode={authUser ? 'register' : 'login'}
            onProfileSaved={handleProfileSaved}
            onCancel={() => {
              setPendingPaper(null);
              setPendingDrill(false);
              setView(returnViewAfterAuth === 'auth' ? 'papers' : returnViewAfterAuth);
            }}
          />
        )}

        {view === 'import' && (
          <ImportPaperView
            key={`${editingPaper?.id ?? 'new'}-${importDefaultCategory}-${importDefaultTestType}-${importDefaultSubjectTag}-${preloadAttachedPdf ? 'attached' : 'manual'}`}
            initialPaper={editingPaper}
            defaultCategory={importDefaultCategory}
            defaultTestType={importDefaultTestType}
            defaultSubjectTag={importDefaultSubjectTag}
            preloadAttachedPdf={preloadAttachedPdf}
            onSavePaper={handleSavePaper}
            onCancel={() => {
              setEditingPaper(null);
              setPreloadAttachedPdf(false);
              setView('papers');
            }}
          />
        )}

        {view === 'solutions' && (
          <SolutionsPageView
            papers={solutionsPapers}
            unlockedPaperIds={unlockedPaperIds}
            selectedPaperId={selectedSolutionsPaperId}
            onSelectPaperId={setSelectedSolutionsPaperId}
            onStartExam={(p) => handleStartExam(p)}
            onBackToResults={
              selectedAttempt
                ? () => {
                    setView('results');
                    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                  }
                : undefined
            }
          />
        )}

        {view === 'results' &&
          (selectedAttempt ? (
            <ResultsAnalyticsView
              attempt={selectedAttempt}
              allAttempts={attempts}
              currentUserId={authUser?.uid ?? null}
              authReady={authReady}
              onViewLeaderboard={(paperId) => {
                setSelectedRanksPaperId(paperId);
                setView('ranks');
              }}
              onViewSolutions={(paperId) => {
                setSelectedSolutionsPaperId(paperId);
                setView('solutions');
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }}
              onSelectAttempt={(att) => setSelectedAttemptId(att.id)}
              onRetakeMistakes={handleRetakeMistakes}
              onRetakeFullPaper={handleRetakeFullPaper}
              onBackToPapers={() => handleOpenAttemptedExams('all')}
              xpBreakdown={lastAttemptXpMap[selectedAttempt.id] ?? null}
              onOpenAstra={handleOpenAstra}
            />
          ) : (
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20 text-center">
              <h1 className="text-xl font-bold text-slate-900">No analysis report yet</h1>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                Finish a mock test to view your subject-wise scorecard, strong areas, weak topics,
                and question-level mistake breakdown.
              </p>
              <button
                onClick={() => (papers[0] ? handleStartExam(papers[0]) : handleOpenImport(true))}
                className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                Start a Mock Test
              </button>
            </div>
          ))}
      </div>

      {/* Mandatory Candidate Name Confirmation Modal before starting any mock test */}
      {showNameModal && pendingPaper && (
        <PreExamNameModal
          paper={pendingPaper}
          defaultName={userProfile?.displayName || authUser?.displayName || ''}
          defaultRoll={userProfile?.rollNumber || ''}
          onConfirm={(candidateName, rollNumber) =>
            launchExamWithCandidate(pendingPaper, candidateName, rollNumber, pendingDrill)
          }
          onCancel={() => {
            setShowNameModal(false);
            setPendingPaper(null);
            setPendingDrill(false);
          }}
        />
      )}

      {/* Rise of Astra Level-Up Celebration Modal */}
      {levelUpEvent && (
        <LevelUpModal
          event={levelUpEvent}
          onClose={() => setLevelUpEvent(null)}
          onOpenVault={() => {
            setLevelUpEvent(null);
            handleOpenAstra('vault');
          }}
        />
      )}

      {/* Quiet minimal footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <span>ExamBench · Computer-based mock testing &amp; diagnostic analysis</span>
          <span>Progress, attempts, and rankings sync securely with your account.</span>
        </div>
      </footer>
      </div>
    </div>
  );
}
