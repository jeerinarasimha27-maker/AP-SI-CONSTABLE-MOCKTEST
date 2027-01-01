import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Crosshair,
  Flame,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  X,
  XCircle,
} from 'lucide-react';
import templeCourtyardImg from '../assets/images/archery_temple_courtyard_1798791749539.jpg';
import type { ExamPaper } from '../types/exam';
import type { AstraTab, AstraWeaponId, WarriorProfile } from '../types/astra';
import type {
  ArcheryConfig,
  ArcheryDifficultyFilter,
  ArcheryDistance,
  ArcheryDistanceMode,
  ArcheryQuestionItem,
  ArcherySection,
  ArcherySessionResult,
  ArcheryShotRecord,
  ArcheryWindMode,
} from '../types/archery';
import { TARGET_COLORS, TARGET_LETTERS } from '../types/archery';
import { ASTRA_LEVELS, ASTRA_WEAPONS, ASTRA_WEAPONS_BY_ID } from '../data/astraConfig';
import {
  buildArcheryRoundQueue,
  extractArcheryQuestionBank,
  getArcherySectionCounts,
  getDistanceScaleProfile,
  getWeaponGlowPalette,
  resolveDistanceForQuestion,
  rollWindForQuestion,
} from '../lib/archeryQuestions';
import { archeryAudio } from '../lib/archeryAudio';
import { AstraWeaponEmblem } from './AstraWeaponEmblem';
import { ArcheryTargetShield } from './ArcheryTargetShield';
import { ArcheryBowRig } from './ArcheryBowRig';

interface ArcheryRangeViewProps {
  papers: ExamPaper[];
  profile: WarriorProfile;
  onEquipWeapon: (weaponId: AstraWeaponId) => Promise<void>;
  onCompleteRound: (result: ArcherySessionResult) => Promise<void>;
  onOpenAstra: (tab: AstraTab) => void;
  onExitToHome: () => void;
}

type GamePhase = 'lobby' | 'playing' | 'results';

interface FlyingArrowState {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  ctrlX: number;
  ctrlY: number;
  progress: number; // 0..1
  angleDeg: number;
  x: number;
  y: number;
}

interface StuckArrowState {
  x: number;
  y: number;
  id: number;
}

interface FloatingBannerState {
  text: string;
  tone: 'bullseye' | 'correct' | 'wrong' | 'miss' | 'timeout';
  x: number;
  y: number;
}

const SECTION_OPTIONS: ArcherySection[] = ['Mixed', 'Maths', 'Reasoning', 'GK', 'English'];
const COUNT_PRESETS = [5, 10, 15, 20, 30];
const DISTANCE_MODES: Array<{ value: ArcheryDistanceMode; label: string; sub: string }> = [
  { value: '30', label: '30m', sub: 'Close' },
  { value: '50', label: '50m', sub: 'Standard' },
  { value: '70', label: '70m', sub: 'Long' },
  { value: '90', label: '90m', sub: 'Olympic' },
  { value: 'mixed', label: 'Mixed', sub: '30–90m' },
];
const TIMER_OPTIONS = [15, 20, 30, 45, 60, 0];
const WIND_MODES: Array<{ value: ArcheryWindMode; label: string }> = [
  { value: 'calm', label: 'Calm' },
  { value: 'breezy', label: 'Breezy' },
  { value: 'gusty', label: 'Gusty' },
];
const DIFFICULTY_OPTIONS: ArcheryDifficultyFilter[] = ['All', 'Easy', 'Medium', 'Hard'];

const FULL_DRAW_MS = 420;

export const ArcheryRangeView: React.FC<ArcheryRangeViewProps> = ({
  papers,
  profile,
  onEquipWeapon,
  onCompleteRound,
  onOpenAstra,
  onExitToHome,
}) => {
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [muted, setMuted] = useState(false);
  const [armoryDrawerOpen, setArmoryDrawerOpen] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  const [syncingXp, setSyncingXp] = useState(false);

  // Lobby Configuration
  const [section, setSection] = useState<ArcherySection>('Mixed');
  const [difficultyFilter, setDifficultyFilter] = useState<ArcheryDifficultyFilter>('All');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [distanceMode, setDistanceMode] = useState<ArcheryDistanceMode>('50');
  const [timerSeconds, setTimerSeconds] = useState<number>(30);
  const [windMode, setWindMode] = useState<ArcheryWindMode>('calm');

  // Extract real questions from the existing mock test bank
  const questionBank = useMemo(() => extractArcheryQuestionBank(papers), [papers]);
  const sectionCounts = useMemo(
    () => getArcherySectionCounts(questionBank, difficultyFilter),
    [questionBank, difficultyFilter],
  );
  const maxAvailable = Math.min(50, sectionCounts[section]);

  useEffect(() => {
    if (maxAvailable > 0 && questionCount > maxAvailable) {
      setQuestionCount(Math.max(1, Math.min(10, maxAvailable)));
    }
  }, [maxAvailable, questionCount]);

  // Gameplay State
  const [roundId, setRoundId] = useState('');
  const [queue, setQueue] = useState<ArcheryQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeDistance, setActiveDistance] = useState<ArcheryDistance>(50);
  const [wind, setWind] = useState<{ speedMs: number; direction: -1 | 0 | 1 }>({
    speedMs: 0,
    direction: 0,
  });
  const [remainingTime, setRemainingTime] = useState(30);
  const [questionStartMs, setQuestionStartMs] = useState(0);
  const [retriesOnMiss, setRetriesOnMiss] = useState(0);

  const [scoreXp, setScoreXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [shots, setShots] = useState<ArcheryShotRecord[]>([]);
  const [sessionResult, setSessionResult] = useState<ArcherySessionResult | null>(null);
  const [roundStartMs, setRoundStartMs] = useState(0);

  // Per-question visual reveal state
  const [questionLocked, setQuestionLocked] = useState(false);
  const [revealStates, setRevealStates] = useState<
    Array<'idle' | 'correct' | 'bullseye' | 'wrong' | 'dim'>
  >(['idle', 'idle', 'idle', 'idle']);
  const [floatingBanner, setFloatingBanner] = useState<FloatingBannerState | null>(null);
  const [stuckArrows, setStuckArrows] = useState<StuckArrowState[]>([]);
  const [flyingArrow, setFlyingArrow] = useState<FlyingArrowState | null>(null);
  const [showSpeedStreaks, setShowSpeedStreaks] = useState(false);
  const [stringSnapPhase, setStringSnapPhase] = useState(0);

  // Aiming & Draw state
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const shieldRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const isDrawingRef = useRef(false);
  const drawStartRef = useRef(0);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const swayTimeRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const completedRoundSyncedRef = useRef<string>('');

  const [isDrawing, setIsDrawing] = useState(false);
  const [drawPower, setDrawPower] = useState(0);
  const [aimPoint, setAimPoint] = useState<{ x: number; y: number }>({ x: 400, y: 340 });
  const [aimLockedIdx, setAimLockedIdx] = useState<number | null>(null);
  const [questionExpanded, setQuestionExpanded] = useState(false);
  const [isQuestionOverflowing, setIsQuestionOverflowing] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(112);
  const headerRef = useRef<HTMLElement | null>(null);
  const questionScrollRef = useRef<HTMLDivElement | null>(null);

  const equippedWeapon =
    ASTRA_WEAPONS_BY_ID[profile.equippedWeaponId] ?? ASTRA_WEAPONS_BY_ID['training-bow'];
  const weaponGlow = useMemo(
    () => getWeaponGlowPalette(equippedWeapon.id),
    [equippedWeapon.id],
  );
  const currentQ = queue[currentIndex] ?? null;
  const distProfile = useMemo(() => getDistanceScaleProfile(activeDistance), [activeDistance]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    archeryAudio.setMuted(next);
  };

  // Ambient drifting embers memoized once
  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        topPct: 18 + ((i * 37) % 62),
        leftPct: (i * 19 + 7) % 94,
        size: 2 + (i % 3),
        delay: (i * 0.45) % 4,
        duration: 5 + (i % 4) * 1.4,
      })),
    [],
  );

  // Clean up timers/raf on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  // Dynamically measure top HUD height so targets never overlap big questions
  useEffect(() => {
    if (phase !== 'playing') return;
    const headerEl = headerRef.current;
    if (!headerEl) return;
    const updateSize = () => {
      setHeaderHeight(Math.ceil(headerEl.getBoundingClientRect().height));
      const qEl = questionScrollRef.current;
      if (qEl) {
        setIsQuestionOverflowing(qEl.scrollHeight > qEl.clientHeight + 4);
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(headerEl);
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [phase, currentQ?.id, questionExpanded]);

  const setupQuestion = useCallback(
    (idx: number, modeDist: ArcheryDistanceMode, modeWind: ArcheryWindMode, tSec: number) => {
      setCurrentIndex(idx);
      setActiveDistance(resolveDistanceForQuestion(modeDist, idx));
      setWind(rollWindForQuestion(modeWind));
      setRemainingTime(tSec);
      setQuestionStartMs(Date.now());
      setRetriesOnMiss(0);
      setQuestionLocked(false);
      setRevealStates(['idle', 'idle', 'idle', 'idle']);
      setFloatingBanner(null);
      setStuckArrows([]);
      setFlyingArrow(null);
      setShowSpeedStreaks(false);
      setAimLockedIdx(null);
      setQuestionExpanded(false);
      if (questionScrollRef.current) {
        questionScrollRef.current.scrollTop = 0;
      }
      if (arenaRef.current) {
        const rect = arenaRef.current.getBoundingClientRect();
        pointerPosRef.current = { x: rect.width * 0.5, y: rect.height * 0.5 };
        setAimPoint({ x: rect.width * 0.5, y: rect.height * 0.5 });
      }
    },
    [],
  );

  const finishRound = useCallback(
    async (finalShots: ArcheryShotRecord[], finalBestStreak: number, rId: string, cfg: ArcheryConfig, startedMs: number) => {
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      const correctCount = finalShots.filter(
        (s) => s.outcome === 'correct' || s.outcome === 'bullseye',
      ).length;
      const wrongCount = finalShots.filter((s) => s.outcome === 'wrong').length;
      const timeoutCount = finalShots.filter((s) => s.outcome === 'timeout').length;
      const bullseyeCount = finalShots.filter((s) => s.outcome === 'bullseye').length;
      const netXpDelta = finalShots.reduce((sum, s) => sum + s.xpDelta, 0);
      const attempted = correctCount + wrongCount;
      const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 1000) / 10 : 0;
      const totalTimeSeconds = Math.max(1, Math.round((Date.now() - startedMs) / 1000));

      const result: ArcherySessionResult = {
        sessionId: rId,
        config: cfg,
        shots: finalShots,
        correctCount,
        wrongCount,
        timeoutCount,
        bullseyeCount,
        netXpDelta,
        accuracy,
        bestStreak: finalBestStreak,
        totalTimeSeconds,
        equippedWeaponId: profile.equippedWeaponId,
        completedAt: new Date().toISOString(),
      };

      setSessionResult(result);
      setPhase('results');
      archeryAudio.playVictoryFanfare();

      if (completedRoundSyncedRef.current !== rId) {
        completedRoundSyncedRef.current = rId;
        setSyncingXp(true);
        try {
          await onCompleteRound(result);
        } finally {
          setSyncingXp(false);
        }
      }
    },
    [onCompleteRound, profile.equippedWeaponId],
  );

  const startRound = useCallback(() => {
    archeryAudio.unlock();
    const built = buildArcheryRoundQueue(questionBank, section, difficultyFilter, questionCount);
    if (built.length === 0) return;
    const newId = `ar-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();
    setRoundId(newId);
    setQueue(built);
    setShots([]);
    setScoreXp(0);
    setStreak(0);
    setBestStreak(0);
    setSessionResult(null);
    setRoundStartMs(now);
    setArmoryDrawerOpen(false);
    completedRoundSyncedRef.current = '';
    setPhase('playing');
    window.setTimeout(() => {
      setupQuestion(0, distanceMode, windMode, timerSeconds);
    }, 30);
  }, [questionBank, section, difficultyFilter, questionCount, distanceMode, windMode, timerSeconds, setupQuestion]);

  const activeConfig: ArcheryConfig = useMemo(
    () => ({
      section,
      questionCount: queue.length || questionCount,
      distanceMode,
      timerSeconds,
      windMode,
      difficultyFilter,
    }),
    [section, queue.length, questionCount, distanceMode, timerSeconds, windMode, difficultyFilter],
  );

  const advanceOrFinish = useCallback(
    (updatedShots: ArcheryShotRecord[], updatedBestStreak: number) => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = window.setTimeout(() => {
        if (currentIndex + 1 < queue.length) {
          setupQuestion(currentIndex + 1, distanceMode, windMode, timerSeconds);
        } else {
          void finishRound(updatedShots, updatedBestStreak, roundId, activeConfig, roundStartMs);
        }
      }, 1350);
    },
    [currentIndex, queue.length, setupQuestion, distanceMode, windMode, timerSeconds, finishRound, roundId, activeConfig, roundStartMs],
  );

  // Per-question countdown timer
  useEffect(() => {
    if (phase !== 'playing' || !currentQ || questionLocked || timerSeconds <= 0 || armoryDrawerOpen) {
      return;
    }
    const interval = window.setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          // Timeout handling
          setQuestionLocked(true);
          setStreak(0);
          archeryAudio.playTimeout();
          const newReveals: Array<'idle' | 'correct' | 'bullseye' | 'wrong' | 'dim'> = [
            'dim',
            'dim',
            'dim',
            'dim',
          ];
          newReveals[currentQ.correctOptionIndex] = 'correct';
          setRevealStates(newReveals);
          setFloatingBanner({
            text: "TIME'S UP · 0 XP",
            tone: 'timeout',
            x: (arenaRef.current?.clientWidth ?? 800) / 2,
            y: (arenaRef.current?.clientHeight ?? 600) * 0.42,
          });
          const shot: ArcheryShotRecord = {
            questionIndex: currentIndex,
            questionId: currentQ.id,
            section: currentQ.section,
            distance: activeDistance,
            questionText: currentQ.text,
            options: currentQ.options,
            correctOptionIndex: currentQ.correctOptionIndex,
            chosenOptionIndex: null,
            outcome: 'timeout',
            xpDelta: 0,
            explanation: currentQ.explanation,
            timeSpentSeconds: timerSeconds,
            windSpeedMs: wind.speedMs,
            windDirection: wind.direction,
            retriesOnMiss,
          };
          setShots((prevShots) => {
            const nextShots = [...prevShots, shot];
            advanceOrFinish(nextShots, bestStreak);
            return nextShots;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    phase,
    currentQ,
    questionLocked,
    timerSeconds,
    armoryDrawerOpen,
    currentIndex,
    activeDistance,
    wind,
    retriesOnMiss,
    bestStreak,
    advanceOrFinish,
  ]);

  // Helper to compute closest target hit check at exact target depth plane
  const findTargetUnderPoint = useCallback((clientX: number, clientY: number) => {
    let bestIdx: number | null = null;
    let bestDist = Infinity;
    let isBullseye = false;
    let bestCenter = { x: clientX, y: clientY };

    shieldRefs.current.forEach((el, idx) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const radius = Math.min(r.width, r.height) * 0.47;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius && dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
        isBullseye = dist <= radius * 0.36;
        bestCenter = { x: cx, y: cy };
      }
    });

    return { idx: bestIdx, isBullseye, center: bestCenter };
  }, []);

  // Compute subtle sway + wind drift + distance drop offset during draw
  const computeOffsetAim = useCallback(
    (rawX: number, rawY: number, power: number, timeSec: number) => {
      const swayAmp = 2 + power * 3.5;
      const swayX = Math.sin(timeSec * 2.1) * swayAmp;
      const swayY = Math.cos(timeSec * 1.6) * swayAmp * 0.7;
      const windPushX = wind.direction * wind.speedMs * (activeDistance / 50) * 3.2 * (0.4 + 0.6 * power);
      const dropY = (1 - power * 0.7) * distProfile.dropPx;
      return { x: rawX + swayX + windPushX, y: rawY + swayY + dropY };
    },
    [wind, activeDistance, distProfile.dropPx],
  );

  // Animation loop while drawing
  useEffect(() => {
    if (phase !== 'playing' || !isDrawing) return;
    let rafId = 0;
    const tick = () => {
      const now = performance.now();
      const elapsed = now - drawStartRef.current;
      const power = Math.max(0, Math.min(1, elapsed / FULL_DRAW_MS));
      swayTimeRef.current = now / 1000;
      setDrawPower(power);

      const shifted = computeOffsetAim(
        pointerPosRef.current.x,
        pointerPosRef.current.y,
        power,
        swayTimeRef.current,
      );
      setAimPoint(shifted);

      const arenaRect = arenaRef.current?.getBoundingClientRect();
      if (arenaRect) {
        const hit = findTargetUnderPoint(arenaRect.left + shifted.x, arenaRect.top + shifted.y);
        setAimLockedIdx(hit.idx);
      }

      if (isDrawingRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, isDrawing, computeOffsetAim, findTargetUnderPoint]);

  // Trigger bowstring harmonic vibration snap after release
  const triggerStringSnap = useCallback(() => {
    let t = 0;
    const snapStep = () => {
      t += 0.35;
      const offset = Math.sin(t * 6.5) * 18 * Math.exp(-t * 1.8);
      setStringSnapPhase(offset);
      if (t < 2.2) {
        requestAnimationFrame(snapStep);
      } else {
        setStringSnapPhase(0);
      }
    };
    requestAnimationFrame(snapStep);
  }, []);

  // Pointer handlers on arena for direct straight-shot aiming
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      phase !== 'playing' ||
      questionLocked ||
      flyingArrow ||
      armoryDrawerOpen ||
      questionExpanded ||
      !currentQ
    ) {
      return;
    }
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[data-hud="true"]')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    archeryAudio.unlock();
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerPosRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    drawStartRef.current = performance.now();
    isDrawingRef.current = true;
    setIsDrawing(true);
    setFloatingBanner(null);
    archeryAudio.playDrawCreak();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'playing' || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    pointerPosRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    if (!isDrawingRef.current && !flyingArrow) {
      setAimPoint({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      const hit = findTargetUnderPoint(e.clientX, e.clientY);
      setAimLockedIdx(hit.idx);
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !arenaRef.current || !currentQ || questionLocked) {
      isDrawingRef.current = false;
      setIsDrawing(false);
      return;
    }
    isDrawingRef.current = false;
    setIsDrawing(false);
    const power = Math.max(0.25, Math.min(1, (performance.now() - drawStartRef.current) / FULL_DRAW_MS));
    const impactLocal = computeOffsetAim(
      pointerPosRef.current.x,
      pointerPosRef.current.y,
      power,
      swayTimeRef.current,
    );
    const rect = arenaRef.current.getBoundingClientRect();
    const startX = rect.width * 0.5;
    const startY = rect.height - 96;
    const endX = Math.max(16, Math.min(rect.width - 16, impactLocal.x));
    const endY = Math.max(88, Math.min(rect.height - 140, impactLocal.y));
    const ctrlX = (startX + endX) / 2;
    const ctrlY = Math.min(startY, endY) - (38 + (1 - power) * 32);

    // Capture exact target depth hit detection right at release so targets never jitter
    const hitSnapshot = findTargetUnderPoint(rect.left + endX, rect.top + endY);

    setDrawPower(0);
    setAimLockedIdx(null);
    setShowSpeedStreaks(true);
    archeryAudio.playReleaseTwang(power);
    triggerStringSnap();

    const flightDuration = distProfile.flightMs;
    const startTime = performance.now();

    const flyTick = (now: number) => {
      const t = Math.min(1, (now - startTime) / flightDuration);
      const u = 1 - t;
      const x = u * u * startX + 2 * u * t * ctrlX + t * t * endX;
      const y = u * u * startY + 2 * u * t * ctrlY + t * t * endY;
      // Tangent angle
      const dx = 2 * u * (ctrlX - startX) + 2 * t * (endX - ctrlX);
      const dy = 2 * u * (ctrlY - startY) + 2 * t * (endY - ctrlY);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

      setFlyingArrow({ startX, startY, endX, endY, ctrlX, ctrlY, progress: t, angleDeg, x, y });

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(flyTick);
      } else {
        setFlyingArrow(null);
        setShowSpeedStreaks(false);

        if (hitSnapshot.idx === null) {
          // Missed all 4 targets → arrow sticks & allow free retry until timer expires
          archeryAudio.playMissClink();
          setRetriesOnMiss((r) => r + 1);
          setStuckArrows((prev) => [...prev.slice(-3), { x: endX, y: endY, id: Date.now() }]);
          setFloatingBanner({
            text: 'MISS — TRY AGAIN',
            tone: 'miss',
            x: endX,
            y: Math.max(110, endY - 26),
          });
          return;
        }

        // Hit a target shield (A, B, C, or D)!
        const chosenIdx = hitSnapshot.idx;
        const isCorrect = chosenIdx === currentQ.correctOptionIndex;
        const isBull = isCorrect && hitSnapshot.isBullseye;
        const timeSpent = Math.max(1, Math.round((Date.now() - questionStartMs) / 1000));

        setQuestionLocked(true);

        const nextReveals: Array<'idle' | 'correct' | 'bullseye' | 'wrong' | 'dim'> = [
          'dim',
          'dim',
          'dim',
          'dim',
        ];
        if (isCorrect) {
          nextReveals[chosenIdx] = isBull ? 'bullseye' : 'correct';
          const nextStreak = streak + 1;
          const nextBest = Math.max(bestStreak, nextStreak);
          setStreak(nextStreak);
          setBestStreak(nextBest);
          setScoreXp((s) => s + 10);
          archeryAudio.playCorrectHit(nextStreak, isBull);
          setFloatingBanner({
            text: isBull ? 'BULLSEYE! +10 XP' : '+10 XP',
            tone: isBull ? 'bullseye' : 'correct',
            x: endX,
            y: Math.max(110, endY - 36),
          });
          const shot: ArcheryShotRecord = {
            questionIndex: currentIndex,
            questionId: currentQ.id,
            section: currentQ.section,
            distance: activeDistance,
            questionText: currentQ.text,
            options: currentQ.options,
            correctOptionIndex: currentQ.correctOptionIndex,
            chosenOptionIndex: chosenIdx,
            outcome: isBull ? 'bullseye' : 'correct',
            xpDelta: 10,
            explanation: currentQ.explanation,
            timeSpentSeconds: timeSpent,
            windSpeedMs: wind.speedMs,
            windDirection: wind.direction,
            retriesOnMiss,
          };
          setShots((prev) => {
            const nextShots = [...prev, shot];
            advanceOrFinish(nextShots, nextBest);
            return nextShots;
          });
        } else {
          nextReveals[chosenIdx] = 'wrong';
          nextReveals[currentQ.correctOptionIndex] = 'correct';
          setStreak(0);
          setScoreXp((s) => s - 5);
          archeryAudio.playWrongHit();
          setFloatingBanner({
            text: '−5 XP',
            tone: 'wrong',
            x: endX,
            y: Math.max(110, endY - 36),
          });
          const shot: ArcheryShotRecord = {
            questionIndex: currentIndex,
            questionId: currentQ.id,
            section: currentQ.section,
            distance: activeDistance,
            questionText: currentQ.text,
            options: currentQ.options,
            correctOptionIndex: currentQ.correctOptionIndex,
            chosenOptionIndex: chosenIdx,
            outcome: 'wrong',
            xpDelta: -5,
            explanation: currentQ.explanation,
            timeSpentSeconds: timeSpent,
            windSpeedMs: wind.speedMs,
            windDirection: wind.direction,
            retriesOnMiss,
          };
          setShots((prev) => {
            const nextShots = [...prev, shot];
            advanceOrFinish(nextShots, bestStreak);
            return nextShots;
          });
        }
        setRevealStates(nextReveals);
      }
    };

    animFrameRef.current = requestAnimationFrame(flyTick);
  };

  // Compute aim coordinates for dotted straight-shot sight line
  const aimNormX = arenaRef.current
    ? Math.max(-1, Math.min(1, (aimPoint.x / Math.max(1, arenaRef.current.clientWidth) - 0.5) * 2))
    : 0;
  const aimNormY = arenaRef.current
    ? Math.max(-1, Math.min(1, (aimPoint.y / Math.max(1, arenaRef.current.clientHeight) - 0.5) * 2))
    : 0;

  // =========================================================================
  // PHASE 1: SETUP LOBBY
  // =========================================================================
  if (phase === 'lobby') {
    return (
      <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#1A1320] text-slate-100">
        {!bgFailed && (
          <img
            src={templeCourtyardImg}
            alt="Sunlit ancient temple archery courtyard"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="fixed inset-0 w-full h-full object-cover object-center opacity-45"
          />
        )}
        <div className="fixed inset-0 bg-gradient-to-b from-[#0E1024]/82 via-[#151228]/78 to-[#0B0E20]/94" />

        <div className="relative z-10 mx-auto max-w-[1160px] px-4 sm:px-6 py-5 sm:py-8">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={onExitToHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 hover:text-amber-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Exams Portal
            </button>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2 rounded-lg border border-white/15 bg-[#0D1226]/80 text-slate-200 hover:text-amber-300"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-amber-400/40 bg-[#0D1226]/80 px-3 py-1.5 text-xs font-mono tabular-nums">
                <span className="text-amber-300 font-bold">LVL {profile.level}</span>
                <span className="text-slate-400">·</span>
                <span className="text-white">{profile.totalXp.toLocaleString()} XP</span>
              </div>
            </div>
          </div>

          {/* Lobby Header */}
          <div className="mb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C451]">
              Quiz Games · Rise of Astra Arena
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Archer&apos;s Range
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-slate-300 max-w-2xl">
              Aim and loose straight shots at mythic A–D bullseye shields drawn straight from your real mock-test question bank. Earn +10 XP per correct hit (−5 XP wrong) synced live with your Rise of Astra profile.
            </p>
          </div>

          {/* Two-Column Setup Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
            {/* Left: Trial Controls */}
            <div className="lg:col-span-7 space-y-5 rounded-2xl border border-[#C99B3F]/35 bg-[#0E132B]/90 p-5 sm:p-6 backdrop-blur-md">
              {/* Section Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
                    1. Select Subject Section
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {questionBank.length.toLocaleString()} total in bank
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {SECTION_OPTIONS.map((sec) => {
                    const count = sectionCounts[sec];
                    const active = section === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        disabled={count === 0}
                        onClick={() => setSection(sec)}
                        className={`rounded-xl border px-2.5 py-2.5 text-center transition-colors disabled:opacity-35 ${
                          active
                            ? 'border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]'
                            : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-white/30'
                        }`}
                      >
                        <p className="text-xs font-bold">{sec}</p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                          {count} Qs
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty Filter */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#38BDF8] mb-2">
                  2. Difficulty Filter
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficultyFilter(d)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        difficultyFilter === d
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#7DD3FC]'
                          : 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Question Count */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
                    3. Question Count (Max 50)
                  </label>
                  <span className="text-xs font-mono tabular-nums text-amber-300 font-bold">
                    {Math.min(questionCount, maxAvailable || 0)} / {maxAvailable} available
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {COUNT_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={maxAvailable < 1}
                      onClick={() => setQuestionCount(Math.min(n, Math.max(1, maxAvailable)))}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold tabular-nums transition-colors ${
                        questionCount === Math.min(n, maxAvailable)
                          ? 'border-[#F5C451] bg-[#F5C451] text-[#0B1026]'
                          : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-white/30'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={maxAvailable < 1}
                    onClick={() => setQuestionCount(Math.max(1, maxAvailable))}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      questionCount === maxAvailable && maxAvailable > 0
                        ? 'border-[#F5C451] bg-[#F5C451] text-[#0B1026]'
                        : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-white/30'
                    }`}
                  >
                    Max ({maxAvailable})
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, maxAvailable)}
                    value={Math.min(questionCount, Math.max(1, maxAvailable))}
                    disabled={maxAvailable < 1}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="flex-1 accent-[#F5C451]"
                    aria-label="Question count slider"
                  />
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, maxAvailable)}
                    value={Math.min(questionCount, Math.max(1, maxAvailable))}
                    disabled={maxAvailable < 1}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(maxAvailable || 1, Number(e.target.value) || 1));
                      setQuestionCount(val);
                    }}
                    className="w-16 rounded-lg border border-white/20 bg-[#080C1F] px-2.5 py-1.5 text-center font-mono text-sm tabular-nums text-white"
                    aria-label="Question count numeric input"
                  />
                </div>
              </div>

              {/* Target Range Distance */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#38BDF8] mb-2">
                  4. Target Range Distance
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {DISTANCE_MODES.map((dm) => (
                    <button
                      key={dm.value}
                      type="button"
                      onClick={() => setDistanceMode(dm.value)}
                      className={`rounded-xl border px-2 py-2.5 text-center transition-colors ${
                        distanceMode === dm.value
                          ? 'border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]'
                          : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-white/30'
                      }`}
                    >
                      <p className="text-xs font-mono font-bold tabular-nums">{dm.label}</p>
                      <p className="text-[10.5px] text-slate-400 mt-0.5">{dm.sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Timer & Wind Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#38BDF8] mb-2">
                    5. Timer per Question
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TIMER_OPTIONS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTimerSeconds(t)}
                        className={`rounded-lg border py-2 text-xs font-mono font-semibold tabular-nums transition-colors ${
                          timerSeconds === t
                            ? 'border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]'
                            : 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {t === 0 ? 'Off' : `${t}s`}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#38BDF8] mb-2">
                    6. Courtyard Wind Mode
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WIND_MODES.map((wm) => (
                      <button
                        key={wm.value}
                        type="button"
                        onClick={() => setWindMode(wm.value)}
                        className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                          windMode === wm.value
                            ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#7DD3FC]'
                            : 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {wm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Launch Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={maxAvailable === 0}
                  onClick={startRound}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C451] via-[#EAB308] to-[#F59E0B] hover:brightness-110 disabled:opacity-40 text-[#0B1026] font-bold py-3.5 text-base shadow-lg transition-all"
                >
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  Enter Sunlit Courtyard ({Math.min(questionCount, maxAvailable)} Arrows)
                </button>
              </div>
            </div>

            {/* Right: Live Synced 12-Weapon Armory */}
            <div className="lg:col-span-5 rounded-2xl border border-[#C99B3F]/35 bg-[#0E132B]/90 p-5 backdrop-blur-md flex flex-col">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#F5C451]" aria-hidden="true" />
                    Live Weapon Armory
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Equip any unlocked bow to change your string &amp; arrow aura in-game.
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
                  LVL {profile.level}/12
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5 max-h-[500px] overflow-y-auto pr-1">
                {ASTRA_WEAPONS.map((w) => {
                  const locked = w.levelRequired > profile.level;
                  const equipped = profile.equippedWeaponId === w.id;
                  const reqXp = ASTRA_LEVELS[w.levelRequired - 1]?.xpRequired ?? 0;

                  return (
                    <button
                      key={w.id}
                      type="button"
                      disabled={locked || equipped}
                      onClick={() => void onEquipWeapon(w.id)}
                      className={`text-left rounded-xl border p-2 flex items-center gap-2.5 transition-all ${
                        equipped
                          ? 'border-[#F5C451] bg-[#241A4E]'
                          : locked
                            ? 'border-white/10 bg-white/[0.02] opacity-70 cursor-not-allowed'
                            : 'border-white/15 bg-white/[0.04] hover:border-[#38BDF8]'
                      }`}
                    >
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-[#0B1026]">
                        <AstraWeaponEmblem
                          weaponId={w.id}
                          alt={w.name}
                          locked={locked}
                          className="w-full h-full object-cover"
                        />
                        {locked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#0B1026]/55">
                            <Lock className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-white truncate">{w.name}</p>
                        <p className="text-[10px] font-mono tabular-nums text-slate-400">
                          {equipped ? (
                            <span className="text-[#F5C451] font-semibold">Equipped</span>
                          ) : locked ? (
                            `${reqXp.toLocaleString()} XP`
                          ) : (
                            <span className="text-[#38BDF8]">Tap to Equip</span>
                          )}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: FULL-SCREEN SUNLIT TEMPLE COURTYARD ARENA
  // =========================================================================
  if (phase === 'playing' && currentQ) {
    const timerPct = timerSeconds > 0 ? (remainingTime / timerSeconds) * 100 : 100;
    const isUrgent = timerSeconds > 0 && remainingTime <= 5;
    const showLineEnd = aimPoint;
    const lineStartX = arenaRef.current ? arenaRef.current.clientWidth * 0.5 : 400;
    const lineStartY = arenaRef.current ? arenaRef.current.clientHeight - 108 : 500;

    return (
      <div
        ref={arenaRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-dvh w-screen overflow-hidden select-none touch-none bg-[#23180F]"
        style={{ cursor: questionLocked ? 'default' : 'crosshair' }}
      >
        {/* Clean Sunlit Mythic Temple Courtyard Background (Zero baked-in UI/text) */}
        {!bgFailed && (
          <img
            src={templeCourtyardImg}
            alt="Sunlit ancient mythic temple courtyard"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E1124]/45 via-transparent to-[#1B120B]/40" />

        {/* Perspective Golden Inlaid Range Lines & Distance Trapezoid Markers */}
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          {/* Golden floor perspective lane lines */}
          <line x1="250" y1="600" x2="410" y2="275" stroke="#F5C451" strokeOpacity="0.28" strokeWidth="2" />
          <line x1="500" y1="600" x2="500" y2="275" stroke="#F5C451" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="8 10" />
          <line x1="750" y1="600" x2="590" y2="275" stroke="#F5C451" strokeOpacity="0.28" strokeWidth="2" />

          {/* Paired carved bronze/gold trapezoid ground distance markers (30, 50, 70, 90) */}
          {(
            [
              { d: 30, y: 472, lx: 295, rx: 705, w: 46, h: 16 },
              { d: 50, y: 422, lx: 342, rx: 658, w: 40, h: 14 },
              { d: 70, y: 378, lx: 382, rx: 618, w: 34, h: 12 },
              { d: 90, y: 342, lx: 414, rx: 586, w: 28, h: 10 },
            ] as Array<{ d: ArcheryDistance; y: number; lx: number; rx: number; w: number; h: number }>
          ).map((m) => {
            const active = activeDistance === m.d;
            return (
              <g key={m.d} opacity={active ? 1 : 0.45}>
                <polygon
                  points={`${m.lx - m.w / 2},${m.y + m.h / 2} ${m.lx + m.w / 2},${m.y + m.h / 2} ${m.lx + m.w * 0.36},${m.y - m.h / 2} ${m.lx - m.w * 0.36},${m.y - m.h / 2}`}
                  fill={active ? '#F5C451' : '#785722'}
                  stroke="#FEF3C7"
                  strokeWidth={active ? '1.8' : '0.8'}
                />
                <text
                  x={m.lx}
                  y={m.y + 3.5}
                  textAnchor="middle"
                  fontSize={active ? '10' : '8.5'}
                  fontWeight="bold"
                  fill="#1E1408"
                >
                  {m.d}
                </text>
                <polygon
                  points={`${m.rx - m.w / 2},${m.y + m.h / 2} ${m.rx + m.w / 2},${m.y + m.h / 2} ${m.rx + m.w * 0.36},${m.y - m.h / 2} ${m.rx - m.w * 0.36},${m.y - m.h / 2}`}
                  fill={active ? '#F5C451' : '#785722'}
                  stroke="#FEF3C7"
                  strokeWidth={active ? '1.8' : '0.8'}
                />
                <text
                  x={m.rx}
                  y={m.y + 3.5}
                  textAnchor="middle"
                  fontSize={active ? '10' : '8.5'}
                  fontWeight="bold"
                  fill="#1E1408"
                >
                  {m.d}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Subtle Wind-Drifting Golden Embers */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {embers.map((em) => (
            <span
              key={em.id}
              className="absolute rounded-full bg-amber-200/75"
              style={{
                top: `${em.topPct}%`,
                left: `${em.leftPct}%`,
                width: `${em.size}px`,
                height: `${em.size}px`,
                boxShadow: '0 0 8px rgba(245,196,81,0.75)',
                transform: `translateX(${wind.direction * wind.speedMs * 6}px)`,
                opacity: 0.45 + (em.id % 3) * 0.18,
              }}
            />
          ))}
        </div>

        {/* Radial Golden Speed Streaks during arrow flight */}
        {showSpeedStreaks && (
          <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center" aria-hidden="true">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <span
                key={deg}
                className="absolute w-0.5 h-24 bg-gradient-to-t from-amber-300/0 via-amber-200/65 to-transparent"
                style={{ transform: `rotate(${deg}deg) translateY(-190px)` }}
              />
            ))}
          </div>
        )}

        {/* =================================================================
            TOP HUD: Left Controls | Center Question Plaque | Right Score/Streak
            ================================================================= */}
        <header
          ref={headerRef}
          data-hud="true"
          className="relative z-30 px-3 sm:px-5 pt-2.5 sm:pt-3 flex items-start justify-between gap-2 sm:gap-4"
        >
          {/* Left: Exit, Mute, Distance Badge, Wind Indicator */}
          <div className="flex flex-col gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPhase('lobby')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#C99B3F]/60 bg-[#0F1326]/90 hover:bg-[#192040] px-2.5 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exit</span>
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-1.5 rounded-lg border border-[#C99B3F]/60 bg-[#0F1326]/90 hover:bg-[#192040] text-slate-100 backdrop-blur-sm"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#F5C451]/70 bg-[#1B140C]/90 px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums text-[#F5C451]">
                <Compass className="w-3 h-3" aria-hidden="true" />
                {activeDistance}m
              </span>
              {wind.speedMs > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/60 bg-[#0C1D2E]/90 px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums text-cyan-200">
                  <Wind className="w-3 h-3" aria-hidden="true" />
                  {wind.direction < 0 ? '←' : '→'} {wind.speedMs.toFixed(1)}
                </span>
              )}
            </div>
          </div>

          {/* Center: Bronze-Trimmed Dark Slate Question Plaque (Full Question Visible + Expandable) */}
          <div className="flex-1 min-w-0 max-w-[780px] rounded-xl border-2 border-[#C99B3F]/85 bg-[#101322]/94 shadow-2xl backdrop-blur-md overflow-hidden">
            <div className="px-3 pt-2 pb-1.5 sm:px-4 sm:pt-2.5 sm:pb-2">
              <div className="flex items-center justify-between gap-2 text-[10.5px] sm:text-xs font-semibold mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[#38BDF8] uppercase tracking-wider truncate">
                    {currentQ.section}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-[#F5C451] font-mono tabular-nums shrink-0">
                    Q {currentIndex + 1}/{queue.length}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuestionExpanded(true)}
                    title="Expand full question"
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
                      isQuestionOverflowing || currentQ.text.length > 160
                        ? 'border-[#F5C451]/75 bg-[#F5C451]/15 text-[#F5C451] hover:bg-[#F5C451]/25'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:border-[#F5C451]/60 hover:text-amber-200'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden sm:inline">Full Question</span>
                    <span className="sm:hidden">Full</span>
                  </button>
                  {timerSeconds > 0 ? (
                    <span
                      className={`inline-flex items-center gap-1 font-mono tabular-nums font-bold ${
                        isUrgent ? 'text-rose-400' : 'text-slate-200'
                      }`}
                    >
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {remainingTime}s
                    </span>
                  ) : (
                    <span className="text-slate-400 font-mono">Untimed</span>
                  )}
                </div>
              </div>
              <div
                ref={questionScrollRef}
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                className="max-h-[24vh] sm:max-h-[26vh] overflow-y-auto overscroll-contain touch-pan-y pr-1 select-text cursor-auto"
              >
                <p className="text-xs sm:text-[13.5px] font-semibold leading-relaxed text-white whitespace-pre-line break-words">
                  {currentQ.text}
                </p>
              </div>
              {isQuestionOverflowing && (
                <div className="mt-1 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="text-slate-400">Scroll inside box or expand to read full question</span>
                  <button
                    type="button"
                    onClick={() => setQuestionExpanded(true)}
                    className="font-semibold text-[#F5C451] hover:text-amber-200 shrink-0"
                  >
                    Read All
                  </button>
                </div>
              )}
            </div>
            {/* Animated Countdown Bar */}
            {timerSeconds > 0 && (
              <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 linear ${
                    isUrgent
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-[#38BDF8] via-[#F5C451] to-[#F59E0B]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, timerPct))}%` }}
                />
              </div>
            )}
          </div>

          {/* Right: Bold SCORE (net XP) & STREAK */}
          <div className="flex flex-col items-end gap-1 shrink-0 rounded-xl border border-[#C99B3F]/65 bg-[#0F1326]/90 px-2.5 py-1.5 sm:px-3.5 sm:py-2 backdrop-blur-sm">
            <div className="text-right">
              <p className="text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Score
              </p>
              <p
                className={`text-sm sm:text-lg font-mono font-bold tabular-nums leading-none ${
                  scoreXp >= 0 ? 'text-[#F5C451]' : 'text-rose-400'
                }`}
              >
                {scoreXp >= 0 ? `+${scoreXp}` : scoreXp}
              </p>
            </div>
            <div className="flex items-center gap-1 text-[11px] sm:text-xs font-mono font-bold tabular-nums text-amber-300">
              <Flame className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
              {streak}x
            </div>
          </div>
        </header>

        {/* Expanded Full Question Reader Overlay */}
        {questionExpanded && (
          <div
            data-hud="true"
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-xs px-3 sm:px-6 pt-6 sm:pt-12 pb-6"
          >
            <div
              className="fixed inset-0"
              onClick={() => setQuestionExpanded(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-[820px] max-h-[82dvh] rounded-2xl border-2 border-[#C99B3F] bg-[#101322] shadow-2xl flex flex-col overflow-hidden select-text cursor-auto">
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/10 bg-[#151A30]">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold min-w-0">
                  <span className="text-[#38BDF8] uppercase tracking-wider truncate">
                    {currentQ.section}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-[#F5C451] font-mono tabular-nums shrink-0">
                    Q {currentIndex + 1}/{queue.length}
                  </span>
                  {timerSeconds > 0 && (
                    <>
                      <span className="text-slate-500">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono tabular-nums font-bold ${
                          isUrgent ? 'text-rose-400' : 'text-slate-200'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {remainingTime}s
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setQuestionExpanded(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C451]/70 bg-[#F5C451]/15 hover:bg-[#F5C451]/25 px-3 py-1.5 text-xs font-semibold text-[#F5C451] shrink-0"
                >
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Back to Targets
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 sm:px-6 py-4 sm:py-5">
                <p className="text-sm sm:text-base font-semibold leading-relaxed text-white whitespace-pre-line break-words">
                  {currentQ.text}
                </p>
                <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQ.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 flex items-start gap-2.5"
                    >
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#F5C451]/20 border border-[#F5C451]/60 text-xs font-mono font-bold text-[#F5C451] shrink-0">
                        {TARGET_LETTERS[idx]}
                      </span>
                      <span className="text-xs sm:text-sm text-slate-100 leading-snug break-words">
                        {opt}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================
            CENTER DOWNRANGE: 4 Stationary Mythic Bullseye Targets (A–D)
            Desktop: 4-across row | Mobile: 2x2 grid
            ================================================================= */}
        <div
          className="pointer-events-none absolute inset-x-0 z-10 flex items-start justify-center px-3 sm:px-6 transition-all duration-300"
          style={{
            top: `max(${headerHeight + 18}px, clamp(124px, ${distProfile.targetTopPct - 18}%, 300px))`,
          }}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-4 sm:gap-x-8 sm:gap-y-5 lg:gap-x-7 max-w-[960px] w-full place-items-center">
            {currentQ.options.map((opt, idx) => (
              <ArcheryTargetShield
                key={`${currentQ.id}-${idx}`}
                letter={TARGET_LETTERS[idx]}
                colorKey={TARGET_COLORS[idx]}
                optionText={opt}
                aimLocked={!questionLocked && aimLockedIdx === idx}
                revealState={revealStates[idx]}
                shieldRef={(el) => {
                  shieldRefs.current[idx] = el;
                }}
                scale={distProfile.scale}
              />
            ))}
          </div>
        </div>

        {/* Stuck missed arrows */}
        {stuckArrows.map((arr) => (
          <div
            key={arr.id}
            className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: arr.x, top: arr.y }}
            aria-hidden="true"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-amber-300 border border-amber-900 shadow" />
          </div>
        ))}

        {/* Tight dotted straight-shot sight line + crosshair reticle */}
        {!questionLocked && !flyingArrow && (
          <svg
            className="pointer-events-none fixed inset-0 z-25 w-full h-full"
            aria-hidden="true"
          >
            <line
              x1={lineStartX}
              y1={lineStartY}
              x2={showLineEnd.x}
              y2={showLineEnd.y}
              stroke={aimLockedIdx !== null ? '#FDE047' : weaponGlow.stringGlow}
              strokeWidth={isDrawing ? '2.2' : '1.4'}
              strokeDasharray="6 8"
              opacity={isDrawing ? 0.92 : 0.42}
            />
            <g transform={`translate(${showLineEnd.x}, ${showLineEnd.y})`}>
              <circle
                r={isDrawing ? 14 : 11}
                fill="none"
                stroke={aimLockedIdx !== null ? '#FDE047' : '#FFFFFF'}
                strokeWidth="2"
              />
              <circle r="2.6" fill={aimLockedIdx !== null ? '#FDE047' : weaponGlow.stringGlow} />
              <line x1="-20" y1="0" x2="-9" y2="0" stroke={aimLockedIdx !== null ? '#FDE047' : '#FFFFFF'} strokeWidth="1.6" />
              <line x1="9" y1="0" x2="20" y2="0" stroke={aimLockedIdx !== null ? '#FDE047' : '#FFFFFF'} strokeWidth="1.6" />
              <line x1="0" y1="-20" x2="0" y2="-9" stroke={aimLockedIdx !== null ? '#FDE047' : '#FFFFFF'} strokeWidth="1.6" />
              <line x1="0" y1="9" x2="0" y2="20" stroke={aimLockedIdx !== null ? '#FDE047' : '#FFFFFF'} strokeWidth="1.6" />
              {aimLockedIdx !== null && (
                <text
                  y="-22"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#FEF08A"
                  style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}
                >
                  AIM LOCK · {TARGET_LETTERS[aimLockedIdx]}
                </text>
              )}
            </g>
          </svg>
        )}

        {/* Flying Luminous Arrow shrinking in perspective */}
        {flyingArrow && (
          <div
            className="pointer-events-none fixed z-30"
            style={{
              left: flyingArrow.x,
              top: flyingArrow.y,
              transform: `translate(-50%, -50%) rotate(${flyingArrow.angleDeg}deg) scale(${Math.max(0.35, 1 - flyingArrow.progress * 0.65)})`,
            }}
            aria-hidden="true"
          >
            <svg width="24" height="72" viewBox="0 0 24 72">
              <line x1="12" y1="10" x2="12" y2="66" stroke={weaponGlow.arrowGlow} strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="12,0 5,16 12,12 19,16" fill={weaponGlow.stringCore} stroke={weaponGlow.stringGlow} strokeWidth="1.2" />
              <path d="M12 52 L4 66 L12 61 L20 66 Z" fill={weaponGlow.fletchColor} />
            </svg>
          </div>
        )}

        {/* Floating Outcome Banner */}
        {floatingBanner && (
          <div
            className={`pointer-events-none fixed z-40 -translate-x-1/2 -translate-y-1/2 rounded-full px-4 py-1.5 text-sm sm:text-base font-extrabold tracking-wide shadow-2xl border ${
              floatingBanner.tone === 'bullseye'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-300 text-[#1A1002] border-white'
                : floatingBanner.tone === 'correct'
                  ? 'bg-emerald-600 text-white border-emerald-200'
                  : floatingBanner.tone === 'wrong'
                    ? 'bg-rose-600 text-white border-rose-200'
                    : floatingBanner.tone === 'miss'
                      ? 'bg-slate-800/95 text-amber-200 border-amber-400/60'
                      : 'bg-slate-900/95 text-slate-100 border-slate-400'
            }`}
            style={{ left: floatingBanner.x, top: floatingBanner.y }}
          >
            {floatingBanner.text}
          </div>
        )}

        {/* Bottom-Left Compact Weapon Armory Chip */}
        <div data-hud="true" className="fixed bottom-3 left-3 z-40">
          <button
            type="button"
            onClick={() => setArmoryDrawerOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-[#C99B3F]/75 bg-[#0F1326]/92 hover:bg-[#192040] px-2.5 py-2 shadow-xl backdrop-blur-sm transition-colors"
          >
            <div className="w-9 h-9 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#0B1026]">
              <AstraWeaponEmblem
                weaponId={equippedWeapon.id}
                alt={equippedWeapon.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="hidden sm:block text-left pr-1">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#F5C451] font-semibold">
                Armory
              </p>
              <p className="text-xs font-bold text-white leading-tight">{equippedWeapon.name}</p>
            </div>
          </button>
        </div>

        {/* Bottom-Center Subtle Aiming Prompt */}
        {!questionLocked && (
          <div className="pointer-events-none fixed bottom-2.5 inset-x-0 z-30 flex justify-center">
            <span className="rounded-full bg-[#0F1326]/75 border border-white/15 px-3.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-100/90 backdrop-blur-sm">
              {isDrawing ? 'RELEASE TO SHOOT' : 'HOLD AND DRAG TO CONTROL'}
            </span>
          </div>
        )}

        {/* Foreground Wide Canted Recurve Bow + Glowing String + Hands */}
        <ArcheryBowRig
          weaponId={equippedWeapon.id}
          drawPower={drawPower}
          aimXNorm={aimNormX}
          aimYNorm={aimNormY}
          isDrawing={isDrawing}
          isArrowLoaded={!flyingArrow && !questionLocked}
          stringSnapPhase={stringSnapPhase}
        />

        {/* Mid-Game Slide-Over Weapon Armory Drawer */}
        {armoryDrawerOpen && (
          <div data-hud="true" className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/55"
              onClick={() => setArmoryDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-[310px] max-w-[86vw] h-dvh bg-[#0D1228] border-r border-[#C99B3F]/50 p-4 flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h2 className="text-base font-bold text-white">Weapon Armory</h2>
                  <p className="text-xs text-slate-400">Paused · Swap unlocked bow live</p>
                </div>
                <button
                  type="button"
                  onClick={() => setArmoryDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
                  aria-label="Close armory"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-3 flex-1 overflow-y-auto space-y-2 pr-1">
                {ASTRA_WEAPONS.map((w) => {
                  const locked = w.levelRequired > profile.level;
                  const equipped = profile.equippedWeaponId === w.id;
                  const reqXp = ASTRA_LEVELS[w.levelRequired - 1]?.xpRequired ?? 0;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        void onEquipWeapon(w.id);
                        setArmoryDrawerOpen(false);
                      }}
                      className={`w-full text-left rounded-xl border p-2.5 flex items-center gap-3 transition-colors ${
                        equipped
                          ? 'border-[#F5C451] bg-[#241A4E]'
                          : locked
                            ? 'border-white/10 bg-white/[0.02] opacity-60'
                            : 'border-white/15 bg-white/[0.04] hover:border-[#38BDF8]'
                      }`}
                    >
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#0B1026]">
                        <AstraWeaponEmblem
                          weaponId={w.id}
                          alt={w.name}
                          locked={locked}
                          className="w-full h-full object-cover"
                        />
                        {locked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#0B1026]/55">
                            <Lock className="w-4 h-4 text-slate-300" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-white truncate">{w.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {equipped
                            ? 'Equipped'
                            : locked
                              ? `Level ${w.levelRequired} · ${reqXp.toLocaleString()} XP`
                              : `${w.element} · Equip`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // PHASE 3: RESULTS SCREEN & SHOT-BY-SHOT REVIEW
  // =========================================================================
  if (phase === 'results' && sessionResult) {
    const bow = ASTRA_WEAPONS_BY_ID[sessionResult.equippedWeaponId] ?? equippedWeapon;

    return (
      <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#0E1124] text-slate-100">
        {!bgFailed && (
          <img
            src={templeCourtyardImg}
            alt="Sunlit temple courtyard backdrop"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="fixed inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div className="fixed inset-0 bg-gradient-to-b from-[#0C1024]/88 via-[#10132C]/92 to-[#090B1A]/98" />

        <div className="relative z-10 mx-auto max-w-[1040px] px-4 sm:px-6 py-6 sm:py-10 space-y-6">
          {/* Header Banner */}
          <section className="rounded-2xl border border-[#C99B3F]/50 bg-[#101530]/95 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5C451]">
                Archer&apos;s Range · Trial Complete
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                {sessionResult.accuracy >= 80
                  ? 'Masterful Precision!'
                  : sessionResult.accuracy >= 50
                    ? 'Steady Aim, Warrior'
                    : 'Sharpen Your Draw'}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                {sessionResult.config.section} · {sessionResult.shots.length} arrows · Equipped:{' '}
                <span className="text-[#38BDF8] font-medium">{bow.name}</span>
                {syncingXp ? ' · Syncing XP…' : ' · Synced to Rise of Astra'}
              </p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Net XP Earned</p>
                <p
                  className={`text-3xl sm:text-4xl font-mono font-extrabold tabular-nums ${
                    sessionResult.netXpDelta >= 0 ? 'text-[#F5C451]' : 'text-rose-400'
                  }`}
                >
                  {sessionResult.netXpDelta >= 0
                    ? `+${sessionResult.netXpDelta}`
                    : sessionResult.netXpDelta}{' '}
                  XP
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                  Total XP: {profile.totalXp.toLocaleString()}
                </p>
              </div>
              <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#F5C451]/60 shrink-0 bg-[#0B1026]">
                <AstraWeaponEmblem weaponId={bow.id} alt={bow.name} className="w-full h-full object-cover" />
              </div>
            </div>
          </section>

          {/* Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: 'Correct', value: `${sessionResult.correctCount}`, sub: '+10 each', color: 'text-emerald-400' },
              { label: 'Wrong', value: `${sessionResult.wrongCount}`, sub: '−5 each', color: 'text-rose-400' },
              { label: 'Timed Out', value: `${sessionResult.timeoutCount}`, sub: '0 XP', color: 'text-slate-300' },
              { label: 'Bullseyes', value: `${sessionResult.bullseyeCount}`, sub: 'Inner ring', color: 'text-[#F5C451]' },
              { label: 'Accuracy', value: `${sessionResult.accuracy}%`, sub: 'Shot rate', color: 'text-[#38BDF8]' },
              { label: 'Best Streak', value: `${sessionResult.bestStreak}x`, sub: 'In a row', color: 'text-amber-300' },
              { label: 'Total Time', value: `${sessionResult.totalTimeSeconds}s`, sub: 'Duration', color: 'text-white' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-[#121836]/90 px-3 py-3 text-center"
              >
                <p className="text-[11px] text-slate-400">{stat.label}</p>
                <p className={`mt-1 text-xl font-mono font-bold tabular-nums ${stat.color}`}>
                  {stat.value}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startRound}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] font-bold px-5 py-2.5 text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Shoot Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-white font-semibold px-4 py-2.5 text-sm transition-colors"
            >
              <Crosshair className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              Change Range / Section
            </button>
            <button
              type="button"
              onClick={() => onOpenAstra('vault')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-white font-semibold px-4 py-2.5 text-sm transition-colors"
            >
              <Swords className="w-4 h-4 text-[#F5C451]" aria-hidden="true" />
              Weapon Vault
            </button>
            <button
              type="button"
              onClick={() => onOpenAstra('journey')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-white font-semibold px-4 py-2.5 text-sm transition-colors"
            >
              <Award className="w-4 h-4 text-purple-300" aria-hidden="true" />
              Warrior Journey
            </button>
            <button
              type="button"
              onClick={onExitToHome}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-slate-200 font-medium px-4 py-2.5 text-sm transition-colors"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              Return to Portal Home
            </button>
          </div>

          {/* Shot-by-Shot Review */}
          <section className="rounded-2xl border border-white/10 bg-[#0F142F]/95 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
              <h2 className="text-lg font-bold text-white">Shot-by-Shot Review</h2>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {sessionResult.shots.length} shots logged
              </span>
            </div>
            <ol className="mt-4 space-y-3">
              {sessionResult.shots.map((shot, i) => {
                const isHit = shot.outcome === 'correct' || shot.outcome === 'bullseye';
                const isWrong = shot.outcome === 'wrong';
                return (
                  <li
                    key={`${shot.questionId}-${i}`}
                    className={`rounded-xl border p-4 ${
                      isHit
                        ? 'border-emerald-500/35 bg-emerald-950/15'
                        : isWrong
                          ? 'border-rose-500/35 bg-rose-950/15'
                          : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                        <span className="font-bold text-[#F5C451]">#{i + 1}</span>
                        <span className="text-[#38BDF8] font-sans font-semibold">{shot.section}</span>
                        <span className="text-slate-400">{shot.distance}m</span>
                        {shot.windSpeedMs > 0 && (
                          <span className="text-cyan-300">
                            {shot.windDirection < 0 ? '←' : '→'} {shot.windSpeedMs.toFixed(1)} m/s
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums ${
                          isHit
                            ? 'text-emerald-400'
                            : isWrong
                              ? 'text-rose-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {isHit ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : isWrong ? (
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {shot.outcome === 'bullseye'
                          ? 'Bullseye +10 XP'
                          : shot.outcome === 'correct'
                            ? '+10 XP'
                            : shot.outcome === 'wrong'
                              ? '−5 XP'
                              : 'Timed Out 0 XP'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-white whitespace-pre-line break-words">
                      {shot.questionText}
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <p className="text-slate-300">
                        <span className="text-slate-400">Your shot: </span>
                        {shot.chosenOptionIndex === null ? (
                          <span className="text-slate-400 italic">No shot before timer</span>
                        ) : (
                          <span className={isHit ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                            {TARGET_LETTERS[shot.chosenOptionIndex]}. {shot.options[shot.chosenOptionIndex]}
                          </span>
                        )}
                      </p>
                      <p className="text-slate-300">
                        <span className="text-slate-400">Correct: </span>
                        <span className="text-emerald-300 font-semibold">
                          {TARGET_LETTERS[shot.correctOptionIndex]}. {shot.options[shot.correctOptionIndex]}
                        </span>
                      </p>
                    </div>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed flex items-start gap-1.5">
                      <ChevronRight className="w-3.5 h-3.5 text-[#F5C451] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{shot.explanation}</span>
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    );
  }

  return null;
};
