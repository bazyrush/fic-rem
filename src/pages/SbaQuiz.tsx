import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Eye,
  EyeOff,
  FileSearch,
  Flag,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Strikethrough,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  ActiveQuizSession,
  QuestionDifficulty,
  SbaOptionKey,
  SbaQuestion,
  UserDifficultyRating,
} from '../types';
import { buildDifficultyCalibrationReport } from '../lib/exportUtils';
import { EXAMINER_FLAG_META } from '../lib/tagMeta';
import { FocusTimer } from '../components/FocusTimer';
import {
  BYRON_CHEER_QUIPS,
  BYRON_MISS_QUIPS,
  ByronAvatar,
  REMI_CHEER_QUIPS,
  REMI_MISS_QUIPS,
  RemiAvatar,
} from '../components/Mascots';
import { InfoBadge, Toggletip, TooltipWrap } from '../components/Tooltip';

const OPTION_KEYS: SbaOptionKey[] = ['A', 'B', 'C', 'D', 'E'];

const ALL_DIFFICULTIES: QuestionDifficulty[] = ['core', 'standard', 'challenging'];

const DIFFICULTY_META: Record<
  QuestionDifficulty,
  { label: string; tip: string; badgeCls: string; activeFilterCls: string }
> = {
  core: {
    label: 'Core',
    tip: 'Single-step recall, classic guideline lookup, or foundational knowledge check.',
    badgeCls: 'bg-stone-200 text-stone-800 dark:bg-slate-700 dark:text-slate-200',
    activeFilterCls: 'bg-stone-800 text-white dark:bg-slate-200 dark:text-slate-900',
  },
  standard: {
    label: 'Standard',
    tip: 'Typical FFICM Final MCQ pass standard: 2-step judgement and UK SI data interpretation.',
    badgeCls: 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200',
    activeFilterCls: 'bg-sky-700 text-white dark:bg-sky-500 dark:text-slate-950',
  },
  challenging: {
    label: 'Challenging',
    tip: 'Consultant-level nuance: competing physiological priorities, calculations, legal/DNC traps & close distractors.',
    badgeCls: 'bg-violet-100 text-violet-900 dark:bg-violet-950/70 dark:text-violet-200',
    activeFilterCls: 'bg-violet-700 text-white dark:bg-violet-500 dark:text-slate-950',
  },
};

const RATING_OPTIONS: Array<{ value: UserDifficultyRating; label: string }> = [
  { value: 'too-easy', label: 'Too Easy' },
  { value: 'fair', label: 'Spot On' },
  { value: 'hard', label: 'Hard' },
];

function hashQuestionId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

export interface LaunchRequest {
  nonce: number;
  count?: number;
  topicId?: string;
  caseId?: string;
  ficmUniqueOnly?: boolean;
  resume?: boolean;
}

interface SbaQuizProps {
  launchRequest: LaunchRequest | null;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onJumpToTopic: (topicId: string) => void;
  onOpenCase: (caseId: string) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const SbaQuiz: React.FC<SbaQuizProps> = ({
  launchRequest,
  focusMode,
  onToggleFocusMode,
  onJumpToTopic,
  onOpenCase,
}) => {
  const {
    syllabus,
    cases,
    questions,
    state,
    topicMetrics,
    recordAttempt,
    toggleQuestionFlag,
    setQuestionFlagNote,
    setQuestionRating,
    setActiveSession,
    updateActiveSession,
  } = useAppStore();

  const [domainFilter, setDomainFilter] = useState('all');
  const [qTypeFilter, setQTypeFilter] = useState<'all' | 'short' | 'long'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'case' | 'de-novo'>('all');
  const [selectedDifficulties, setSelectedDifficulties] =
    useState<QuestionDifficulty[]>(ALL_DIFFICULTIES);
  const [onlyFicmUnique, setOnlyFicmUnique] = useState(false);
  const [onlyUnseenOrWrong, setOnlyUnseenOrWrong] = useState(false);
  const [customCount, setCustomCount] = useState(10);
  const [showSummary, setShowSummary] = useState(false);
  const [showDerivation, setShowDerivation] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedCalibration, setCopiedCalibration] = useState(false);

  const topicMap = useMemo(() => new Map(syllabus.topics.map((t) => [t.id, t])), [syllabus.topics]);
  const caseMap = useMemo(() => new Map(cases.map((c) => [c.id, c])), [cases]);
  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const latestAttemptByQ = useMemo(() => {
    const m = new Map<string, (typeof state.questionAttempts)[number]>();
    for (const a of state.questionAttempts) {
      m.set(a.questionId, a);
    }
    return m;
  }, [state.questionAttempts]);

  const startSession = useCallback(
    (
      title: string,
      mode: ActiveQuizSession['mode'],
      pool: SbaQuestion[],
      count: number | null,
      timeLimitSeconds: number | null,
    ) => {
      if (pool.length === 0) return;
      // Prioritise unseen / incorrect / higher need-score topics when picking a sprint
      const scored = pool.map((q) => {
        const latest = latestAttemptByQ.get(q.id);
        const unseenBoost = !latest ? 40 : !latest.isCorrect ? 30 : 0;
        const maxNeed = Math.max(...q.topicIds.map((tid) => topicMetrics[tid]?.needScore ?? 40), 0);
        return { q, priority: unseenBoost + maxNeed + Math.random() * 15 };
      });
      scored.sort((a, b) => b.priority - a.priority);
      const selected = (count ? scored.slice(0, count) : shuffle(pool)).map((x) =>
        'q' in x ? x.q.id : (x as SbaQuestion).id,
      );

      const now = new Date().toISOString();
      setShowSummary(false);
      setActiveSession({
        id: `sess_${Date.now()}`,
        mode,
        title,
        questionIds: selected,
        currentIndex: 0,
        answers: {},
        submitted: {},
        crossedOut: {},
        flagged: {},
        timeLimitSeconds,
        elapsedSeconds: 0,
        startedAt: now,
        updatedAt: now,
      });
    },
    [latestAttemptByQ, topicMetrics, setActiveSession],
  );

  const startFullMock = useCallback(() => {
    const shorts = shuffle(questions.filter((q) => q.type === 'short')).slice(0, 80);
    const longs = shuffle(questions.filter((q) => q.type === 'long')).slice(0, 50);
    const combined = [...shorts, ...longs];
    const now = new Date().toISOString();
    setShowSummary(false);
    setActiveSession({
      id: `mock_${Date.now()}`,
      mode: 'mock',
      title: 'Full FFICM Final MCQ Mock (130 SBAs · 180 Marks)',
      questionIds: combined.map((q) => q.id),
      currentIndex: 0,
      answers: {},
      submitted: {},
      crossedOut: {},
      flagged: {},
      timeLimitSeconds: 3 * 60 * 60,
      elapsedSeconds: 0,
      startedAt: now,
      updatedAt: now,
    });
  }, [questions, setActiveSession]);

  // Handle direct sprint/topic/case launches from Dashboard, Syllabus, or Case Explorer
  useEffect(() => {
    if (!launchRequest) return;
    if (launchRequest.resume && state.activeSession) {
      setShowSummary(false);
      return;
    }
    if (launchRequest.caseId) {
      const pool = questions.filter((q) => q.sourceCaseId === launchRequest.caseId);
      const c = caseMap.get(launchRequest.caseId);
      startSession(
        c ? `Case #${c.caseNumber} SBAs` : 'Case SBAs',
        'study',
        pool,
        pool.length,
        null,
      );
      return;
    }
    if (launchRequest.topicId) {
      const pool = questions.filter((q) => q.topicIds.includes(launchRequest.topicId!));
      const t = topicMap.get(launchRequest.topicId);
      startSession(
        t ? `Topic ${t.code} Drill` : 'Topic Drill',
        'sprint',
        pool,
        launchRequest.count ?? pool.length,
        null,
      );
      return;
    }
    const pool = launchRequest.ficmUniqueOnly
      ? questions.filter((q) => q.topicIds.some((tid) => topicMap.get(tid)?.frcaOverlap === 'ficm-unique'))
      : questions;
    startSession(
      launchRequest.ficmUniqueOnly ? '5-Min FICM-Unique Sprint' : 'Quick 5-Q Sprint',
      'sprint',
      pool,
      launchRequest.count ?? 5,
      null,
    );
  }, [launchRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mock countdown / elapsed timer tick
  const session = state.activeSession;
  useEffect(() => {
    if (!session || session.completedAt || session.mode !== 'mock') return;
    const id = window.setInterval(() => {
      updateActiveSession((prev) => {
        if (!prev || prev.completedAt) return prev;
        return {
          ...prev,
          elapsedSeconds: prev.elapsedSeconds + 1,
          updatedAt: new Date().toISOString(),
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [session?.id, session?.completedAt, session?.mode, updateActiveSession]);

  const customPool = useMemo(() => {
    return questions.filter((q) => {
      if (!selectedDifficulties.includes(q.difficulty)) return false;
      if (qTypeFilter !== 'all' && q.type !== qTypeFilter) return false;
      if (sourceFilter === 'case' && !q.sourceCaseId) return false;
      if (sourceFilter === 'de-novo' && q.sourceCaseId !== null) return false;
      if (
        domainFilter !== 'all' &&
        !q.topicIds.some((tid) => topicMap.get(tid)?.domainId === domainFilter)
      ) {
        return false;
      }
      if (
        onlyFicmUnique &&
        !q.topicIds.some((tid) => topicMap.get(tid)?.frcaOverlap === 'ficm-unique')
      ) {
        return false;
      }
      if (onlyUnseenOrWrong) {
        const latest = latestAttemptByQ.get(q.id);
        if (latest?.isCorrect) return false;
      }
      return true;
    });
  }, [
    questions,
    selectedDifficulties,
    qTypeFilter,
    sourceFilter,
    domainFilter,
    onlyFicmUnique,
    onlyUnseenOrWrong,
    topicMap,
    latestAttemptByQ,
  ]);

  const calibrationReport = useMemo(
    () => buildDifficultyCalibrationReport(questions, state),
    [questions, state],
  );

  const currentQuestion = session ? questionMap.get(session.questionIds[session.currentIndex]) : undefined;

  const selectOption = (opt: SbaOptionKey) => {
    if (!session || !currentQuestion) return;
    if (session.submitted[currentQuestion.id]) return; // Locked after submit!
    updateActiveSession((prev) =>
      prev
        ? {
            ...prev,
            answers: { ...prev.answers, [currentQuestion.id]: opt },
            updatedAt: new Date().toISOString(),
          }
        : null,
    );
  };

  const toggleCrossOut = (opt: SbaOptionKey) => {
    if (!session || !currentQuestion) return;
    if (session.submitted[currentQuestion.id]) return;
    updateActiveSession((prev) => {
      if (!prev) return null;
      const cur = prev.crossedOut[currentQuestion.id] ?? [];
      const next = cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt];
      return {
        ...prev,
        crossedOut: { ...prev.crossedOut, [currentQuestion.id]: next },
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const submitCurrentAnswer = () => {
    if (!session || !currentQuestion) return;
    const chosen = session.answers[currentQuestion.id];
    if (!chosen || session.submitted[currentQuestion.id]) return;

    const isCorrect = chosen === currentQuestion.correctOption;
    recordAttempt({
      questionId: currentQuestion.id,
      selectedOption: chosen,
      isCorrect,
      marksEarned: isCorrect ? currentQuestion.marks : 0,
      marksPossible: currentQuestion.marks,
      mode: session.mode,
    });

    updateActiveSession((prev) =>
      prev
        ? {
            ...prev,
            submitted: { ...prev.submitted, [currentQuestion.id]: true },
            updatedAt: new Date().toISOString(),
          }
        : null,
    );
  };

  const finishSession = () => {
    if (!session) return;
    // Record any selected-but-unsubmitted answers in mock mode
    if (session.mode === 'mock') {
      for (const qid of session.questionIds) {
        const q = questionMap.get(qid);
        const chosen = session.answers[qid];
        if (q && chosen && !session.submitted[qid]) {
          const isCorrect = chosen === q.correctOption;
          recordAttempt({
            questionId: qid,
            selectedOption: chosen,
            isCorrect,
            marksEarned: isCorrect ? q.marks : 0,
            marksPossible: q.marks,
            mode: 'mock',
          });
        }
      }
    }

    updateActiveSession((prev) => {
      if (!prev) return null;
      const allSub = { ...prev.submitted };
      for (const qid of prev.questionIds) {
        if (prev.answers[qid]) allSub[qid] = true;
      }
      return {
        ...prev,
        submitted: allSub,
        completedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
    setShowSummary(true);
  };

  // Keyboard shortcuts during active quiz: A-E / 1-5 select, Enter submits or advances, F flags
  useEffect(() => {
    if (!session || showSummary || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toUpperCase();
      const mapNum: Record<string, SbaOptionKey> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E' };
      const opt = OPTION_KEYS.includes(key as SbaOptionKey) ? (key as SbaOptionKey) : mapNum[key];

      if (opt) {
        selectOption(opt);
      } else if (e.key === 'Enter') {
        if (!session.submitted[currentQuestion.id] && session.answers[currentQuestion.id]) {
          e.preventDefault();
          submitCurrentAnswer();
        } else if (
          session.submitted[currentQuestion.id] &&
          session.currentIndex < session.questionIds.length - 1
        ) {
          e.preventDefault();
          updateActiveSession((p) => (p ? { ...p, currentIndex: p.currentIndex + 1 } : null));
        }
      } else if (key === 'F') {
        toggleQuestionFlag(currentQuestion.id, 'learning');
      } else if (key === 'S') {
        toggleQuestionFlag(currentQuestion.id, 'suspicious');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Reset Derivation drawer collapsed whenever changing question
  useEffect(() => {
    setShowDerivation(false);
  }, [currentQuestion?.id]);

  // 1) SUMMARY SCREEN
  if (session && showSummary) {
    let earned = 0;
    let possible = 0;
    const wrongIds: string[] = [];
    for (const qid of session.questionIds) {
      const q = questionMap.get(qid);
      if (!q) continue;
      possible += q.marks;
      const chosen = session.answers[qid];
      if (chosen === q.correctOption) earned += q.marks;
      else wrongIds.push(qid);
    }
    const pct = possible > 0 ? Math.round((earned / possible) * 100) : 0;

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-800">
          {state.settings.doggoMode && (
            <div className="mb-3 flex items-center justify-center gap-4">
              <RemiAvatar mood={pct >= 65 ? 'happy' : 'sleepy'} size={78} />
              <ByronAvatar mood={pct >= 65 ? 'mildly-impressed' : 'supervising'} size={66} />
            </div>
          )}
          <h1 className="text-2xl font-bold">Sprint Complete, Grace!</h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">{session.title}</p>

          <div className="mt-5 inline-flex items-baseline gap-2 rounded-2xl bg-teal-50 px-6 py-4 dark:bg-teal-950/60">
            <span className="text-4xl font-extrabold tabular-nums text-teal-800 dark:text-teal-300">
              {pct}%
            </span>
            <span className="text-sm font-semibold text-teal-900 dark:text-teal-200">
              ({earned} / {possible} weighted marks)
            </span>
          </div>

          <p className="mt-3 text-xs text-stone-500 dark:text-slate-400">
            Typical FFICM Angoff pass benchmark is ~65–70%.{' '}
            {pct >= 68
              ? 'Strong exam-standard performance!'
              : 'Every missed SBA here directly updates your Focus Next queue.'}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {wrongIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  startSession(
                    'Review Missed SBAs',
                    'study',
                    wrongIds.map((id) => questionMap.get(id)!).filter(Boolean),
                    wrongIds.length,
                    null,
                  )
                }
                className="touch-target inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                Retry {wrongIds.length} Missed Questions
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const pool = questions.filter((q) =>
                  q.topicIds.some((tid) => topicMap.get(tid)?.frcaOverlap === 'ficm-unique'),
                );
                startSession('5-Min FICM-Unique Sprint', 'sprint', pool, 5, null);
              }}
              className="touch-target inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
            >
              <Play className="h-4 w-4 fill-current" />
              Another 5-Q Sprint
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSummary(false);
                setActiveSession(null);
              }}
              className="touch-target rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              Back to Quiz Hub
            </button>
          </div>
        </section>
      </div>
    );
  }

  // 2) ACTIVE QUIZ VIEW
  if (session && currentQuestion) {
    const chosen = session.answers[currentQuestion.id];
    const isSubmitted = Boolean(session.submitted[currentQuestion.id]);
    const crossed = session.crossedOut[currentQuestion.id] ?? [];
    const qFlag = state.questionFlags[currentQuestion.id] ?? {
      learning: false,
      suspicious: false,
      note: '',
      updatedAt: '',
    };
    const isLearningFlagged = qFlag.learning;
    const isSuspiciousFlagged = qFlag.suspicious;
    const sourceCase = currentQuestion.sourceCaseId
      ? caseMap.get(currentQuestion.sourceCaseId)
      : undefined;
    const provenanceOrigin =
      currentQuestion.provenance?.origin ??
      (currentQuestion.sourceCaseId ? 'ficm-case' : 'de-novo');

    const remainingSecs =
      session.timeLimitSeconds !== null
        ? Math.max(0, session.timeLimitSeconds - session.elapsedSeconds)
        : null;
    const fmtClock = (secs: number) => {
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const answeredCount = Object.keys(session.submitted).length;

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Quiz Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              className="touch-target inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Exit
            </button>
            <span className="text-xs font-bold text-stone-800 dark:text-slate-100">
              Q {session.currentIndex + 1} / {session.questionIds.length}
            </span>
            <InfoBadge
              tip={
                currentQuestion.type === 'long'
                  ? 'Long clinical scenario SBA worth 2 marks in the FFICM Final MCQ (50 per real exam).'
                  : 'Short applied-science SBA worth 1 mark in the FFICM Final MCQ (80 per real exam).'
              }
              className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
            >
              {currentQuestion.type === 'long' ? 'Long SBA · 2 marks' : 'Short SBA · 1 mark'}
            </InfoBadge>
          </div>

          <div className="tooltip-group flex flex-wrap items-center gap-2">
            {remainingSecs !== null && (
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-xs font-bold tabular-nums dark:bg-slate-700">
                {fmtClock(remainingSecs)}
              </span>
            )}
            <TooltipWrap tip="Flag for your own learning & later revision (keyboard shortcut: F).">
              <button
                type="button"
                onClick={() => toggleQuestionFlag(currentQuestion.id, 'learning')}
                aria-pressed={isLearningFlagged}
                className={`touch-target inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  isLearningFlagged
                    ? 'bg-amber-100 text-amber-950 ring-1 ring-amber-400 dark:bg-amber-900/60 dark:text-amber-200'
                    : 'text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {isLearningFlagged ? 'Learning' : 'Learn (F)'}
              </button>
            </TooltipWrap>

            <TooltipWrap tip="Flag as clinically questionable or needs checking against current UK guidelines (keyboard shortcut: S).">
              <button
                type="button"
                onClick={() => toggleQuestionFlag(currentQuestion.id, 'suspicious')}
                aria-pressed={isSuspiciousFlagged}
                className={`touch-target inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  isSuspiciousFlagged
                    ? 'bg-rose-100 text-rose-950 ring-1 ring-rose-400 dark:bg-rose-950/70 dark:text-rose-200'
                    : 'text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {isSuspiciousFlagged ? 'Suspicious' : 'Suspect (S)'}
              </button>
            </TooltipWrap>

            <TooltipWrap tip="Hide sidebar and bottom navigation bar for distraction-free ADHD study.">
              <button
                type="button"
                onClick={onToggleFocusMode}
                className="touch-target inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
              >
                {focusMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {focusMode ? 'Show Nav' : 'Focus Mode'}
              </button>
            </TooltipWrap>
          </div>
        </div>

        {/* Optional Suspicious Question Note Banner */}
        {isSuspiciousFlagged && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs dark:border-rose-900 dark:bg-rose-950/30">
            <label htmlFor="suspect-note" className="font-semibold text-rose-900 dark:text-rose-200">
              Flagged as Suspicious — optional note for double-checking ({currentQuestion.id}):
            </label>
            <input
              id="suspect-note"
              type="text"
              value={qFlag.note}
              onChange={(e) => setQuestionFlagNote(currentQuestion.id, e.target.value)}
              placeholder="e.g. Check current BTS / NICE dose or unit…"
              className="mt-1 w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs dark:border-rose-800 dark:bg-slate-900"
            />
          </div>
        )}

        {/* Calm progress bar + optional ADHD focus timer */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
            style={{ width: `${((session.currentIndex + 1) / session.questionIds.length) * 100}%` }}
          />
        </div>

        {session.mode !== 'mock' && <FocusTimer defaultMinutes={5} compact />}

        {/* Question Card */}
        <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-slate-800">
          <div className="tooltip-group mb-3 flex flex-wrap items-center gap-1.5">
            <InfoBadge
              tip={
                provenanceOrigin === 'ficm-case'
                  ? isSubmitted && sourceCase
                    ? `Derived from official FICM Case of the Month #${sourceCase.caseNumber}: "${sourceCase.title}". Click "Show Derivation & Guidelines" below after submitting for full references.`
                    : 'Derived from an official FICM Case of the Month (case number & guideline links appear after you submit so nothing spoils the diagnosis).'
                  : 'De novo SBA authored from the official FFICM Syllabus v1.0 & UK guidelines. Click "Show Derivation & Guidelines" after submitting to inspect references.'
              }
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                provenanceOrigin === 'ficm-case'
                  ? 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-200'
                  : 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-200'
              }`}
            >
              {provenanceOrigin === 'ficm-case'
                ? isSubmitted && sourceCase
                  ? `FICM Case #${sourceCase.caseNumber}`
                  : 'FICM Case-Derived'
                : 'De Novo · Syllabus'}
            </InfoBadge>
            {currentQuestion.examinerFlag && (
              <InfoBadge
                tip={EXAMINER_FLAG_META.shortMeaning}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${EXAMINER_FLAG_META.badgeCls}`}
              >
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                {EXAMINER_FLAG_META.label}
              </InfoBadge>
            )}
            {currentQuestion.topicIds.map((tid) => {
              const t = topicMap.get(tid);
              return (
                <span
                  key={tid}
                  className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-slate-700 dark:text-slate-300"
                >
                  {t ? `${t.code} · ${t.title.slice(0, 34)}` : tid}
                </span>
              );
            })}
          </div>

          <p className="text-base leading-relaxed text-stone-900 dark:text-slate-100">
            {currentQuestion.stem}
          </p>

          {/* Structured Clinical Data Table (ADHD-friendly scanning for Long SBAs) */}
          {currentQuestion.clinicalData && currentQuestion.clinicalData.length > 0 && (
            <div
              tabIndex={0}
              role="region"
              aria-label="Clinical observations and laboratory results"
              className="clinical-table-wrapper mt-4 bg-stone-50/70 dark:bg-slate-900/60"
            >
              <table>
                <caption className="visually-hidden">Clinical observations and investigations</caption>
                <thead>
                  <tr className="bg-stone-100 text-left text-xs uppercase tracking-wider text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                    <th scope="col" className="px-3 py-2">
                      Parameter
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Result
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-slate-700">
                  {currentQuestion.clinicalData.map((row, idx) => (
                    <tr key={idx}>
                      <th scope="row" className="px-3 py-1.5 text-left font-medium text-stone-700 dark:text-slate-300">
                        {row.label}
                      </th>
                      <td
                        className={`px-3 py-1.5 font-mono text-xs font-semibold ${
                          row.flag === 'high'
                            ? 'text-rose-700 dark:text-rose-300'
                            : row.flag === 'low'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-stone-900 dark:text-slate-100'
                        }`}
                      >
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-base font-bold text-teal-900 dark:text-teal-200">
            {currentQuestion.leadIn}
          </p>

          {/* Options A-E with Distractor Cross-Out */}
          <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Answer options">
            {OPTION_KEYS.map((key) => {
              const text = currentQuestion.options[key];
              const isSelected = chosen === key;
              const isCrossed = crossed.includes(key);
              const isCorrectOpt = currentQuestion.correctOption === key;

              let borderCls = 'border-stone-200 bg-white hover:border-teal-500 dark:border-slate-600 dark:bg-slate-900/40';
              if (isSubmitted) {
                if (isCorrectOpt) {
                  borderCls = 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40';
                } else if (isSelected && !isCorrectOpt) {
                  borderCls = 'border-rose-500 bg-rose-50/70 dark:border-rose-500 dark:bg-rose-950/40';
                }
              } else if (isSelected) {
                borderCls = 'border-teal-700 bg-teal-50/80 ring-2 ring-teal-600/30 dark:border-teal-400 dark:bg-teal-950/50';
              }

              return (
                <div
                  key={key}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    toggleCrossOut(key);
                  }}
                  className={`flex items-stretch gap-2 rounded-xl border p-1 transition ${borderCls}`}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isSubmitted}
                    onClick={() => selectOption(key)}
                    className="touch-target flex flex-1 items-start gap-3 rounded-lg px-3 py-2 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isSubmitted && isCorrectOpt
                          ? 'bg-emerald-600 text-white'
                          : isSubmitted && isSelected && !isCorrectOpt
                            ? 'bg-rose-600 text-white'
                            : isSelected
                              ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'bg-stone-100 text-stone-700 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {key}
                    </span>
                    <span
                      className={`text-sm leading-snug ${
                        isCrossed && !isSubmitted ? 'text-stone-400 line-through dark:text-slate-500' : ''
                      }`}
                    >
                      {text}
                    </span>
                  </button>

                  {!isSubmitted && (
                    <TooltipWrap tip="Cross out this option as a ruled-out distractor (or right-click anywhere on the option row).">
                      <button
                        type="button"
                        onClick={() => toggleCrossOut(key)}
                        aria-label={`Cross out option ${key}`}
                        aria-pressed={isCrossed}
                        className={`touch-target shrink-0 rounded-lg px-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-slate-700 ${
                          isCrossed ? 'text-amber-600 dark:text-amber-400' : ''
                        }`}
                      >
                        <Strikethrough className="h-4 w-4" />
                      </button>
                    </TooltipWrap>
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-2 text-[11px] text-stone-400">
            Shortcuts: keys <kbd className="rounded border px-1">A</kbd>–<kbd className="rounded border px-1">E</kbd> select ·{' '}
            <kbd className="rounded border px-1">Enter</kbd> submits / next · tap <Strikethrough className="inline h-3 w-3" /> to cross out distractors.
          </p>

          {/* Action Row */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              disabled={session.currentIndex === 0}
              onClick={() =>
                updateActiveSession((p) => (p ? { ...p, currentIndex: p.currentIndex - 1 } : null))
              }
              className="touch-target inline-flex items-center gap-1 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold disabled:opacity-40 dark:border-slate-600"
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {!isSubmitted ? (
                <TooltipWrap tip="Locks in your choice, records your weighted marks, and reveals the correct answer, UK guideline logic & distractor breakdown.">
                  <button
                    type="button"
                    disabled={!chosen}
                    onClick={submitCurrentAnswer}
                    className="touch-target rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-teal-800 disabled:opacity-40"
                  >
                    Submit Answer
                  </button>
                </TooltipWrap>
              ) : session.currentIndex < session.questionIds.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    updateActiveSession((p) => (p ? { ...p, currentIndex: p.currentIndex + 1 } : null))
                  }
                  className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                >
                  Next Question <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishSession}
                  className="touch-target rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400"
                >
                  Finish &amp; View Score
                </button>
              )}

              {(answeredCount > 0 || session.mode === 'mock') &&
                session.currentIndex < session.questionIds.length - 1 && (
                  <button
                    type="button"
                    onClick={finishSession}
                    className="touch-target rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
                  >
                    End Session
                  </button>
                )}
            </div>
          </div>
        </article>

        {/* Post-Attempt Answer & Logic Reveal (strictly hidden until submitted!) */}
        {isSubmitted && (
          <section
            aria-live="polite"
            className={`space-y-3 rounded-2xl border-2 p-5 ${
              chosen === currentQuestion.correctOption
                ? 'border-emerald-400 bg-emerald-50/60 dark:border-emerald-700 dark:bg-emerald-950/30'
                : 'border-rose-300 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {chosen === currentQuestion.correctOption ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold">
                    {chosen === currentQuestion.correctOption
                      ? `Correct! Option ${currentQuestion.correctOption} (+${currentQuestion.marks} ${
                          currentQuestion.marks === 1 ? 'mark' : 'marks'
                        })`
                      : `Incorrect — Best Answer is Option ${currentQuestion.correctOption}`}
                  </h2>
                  <InfoBadge
                    tip={DIFFICULTY_META[currentQuestion.difficulty].tip}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      DIFFICULTY_META[currentQuestion.difficulty].badgeCls
                    }`}
                  >
                    {DIFFICULTY_META[currentQuestion.difficulty].label}
                  </InfoBadge>
                </div>
              </div>
              {state.settings.doggoMode &&
                (session.currentIndex % 2 === 0 ? (
                  <RemiAvatar
                    mood={chosen === currentQuestion.correctOption ? 'happy' : 'sleepy'}
                    size={44}
                  />
                ) : (
                  <ByronAvatar
                    mood={chosen === currentQuestion.correctOption ? 'mildly-impressed' : 'supervising'}
                    size={44}
                  />
                ))}
            </div>

            {state.settings.doggoMode && (
              <p className="rounded-xl bg-white/75 px-3 py-2 text-xs font-medium text-stone-700 dark:bg-slate-800/75 dark:text-slate-200">
                {(() => {
                  const qHash = hashQuestionId(currentQuestion.id);
                  const showRemi = session.currentIndex % 2 === 0;
                  if (chosen === currentQuestion.correctOption) {
                    return showRemi
                      ? REMI_CHEER_QUIPS[qHash % REMI_CHEER_QUIPS.length]
                      : BYRON_CHEER_QUIPS[qHash % BYRON_CHEER_QUIPS.length];
                  }
                  return showRemi
                    ? REMI_MISS_QUIPS[qHash % REMI_MISS_QUIPS.length]
                    : BYRON_MISS_QUIPS[qHash % BYRON_MISS_QUIPS.length];
                })()}
              </p>
            )}

            {/* Optional Post-Answer Perceived Difficulty Rating */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3.5 py-2.5 text-xs dark:bg-slate-800/80">
              <span className="font-semibold text-stone-700 dark:text-slate-200">
                How did this question feel? <span className="font-normal text-stone-500 dark:text-slate-400">(optional)</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Rate perceived question difficulty">
                {RATING_OPTIONS.map((opt) => {
                  const activeRating = state.questionRatings?.[currentQuestion.id]?.rating;
                  const isActive = activeRating === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        setQuestionRating(currentQuestion.id, isActive ? null : opt.value)
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        isActive
                          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-white/90 p-3.5 text-sm dark:bg-slate-800/90">
              <p className="font-bold text-teal-900 dark:text-teal-200">
                Key Pearl: {currentQuestion.keyTakeaway}
              </p>
              <p className="mt-2 leading-relaxed text-stone-700 dark:text-slate-200">
                {currentQuestion.explanation}
              </p>
            </div>

            <details open className="rounded-xl bg-white/80 p-3.5 text-xs dark:bg-slate-800/80">
              <summary className="cursor-pointer font-bold text-stone-800 dark:text-slate-200">
                Why the other options are less appropriate
              </summary>
              <ul className="mt-2 space-y-1.5 text-stone-600 dark:text-slate-300">
                {OPTION_KEYS.filter((k) => k !== currentQuestion.correctOption).map((k) => (
                  <li key={k}>
                    <strong>Option {k}:</strong>{' '}
                    {currentQuestion.distractorExplanations[k] ?? 'Less appropriate in this scenario.'}
                  </li>
                ))}
              </ul>
            </details>

            {/* Hidden-until-answered Provenance, Derivation & External Guidelines */}
            {currentQuestion.provenance && (
              <div className="rounded-xl border border-stone-200 bg-white/85 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/85">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDerivation((v) => !v)}
                    aria-expanded={showDerivation}
                    className="inline-flex items-center gap-1.5 font-bold text-teal-800 hover:underline dark:text-teal-300"
                  >
                    <FileSearch className="h-4 w-4" />
                    {showDerivation
                      ? 'Hide Question Derivation & Guidelines'
                      : 'Show Question Derivation & Guidelines'}
                  </button>
                  <span className="font-mono text-[11px] text-stone-400">
                    ID: {currentQuestion.id}
                  </span>
                </div>

                {showDerivation && (
                  <div className="mt-2.5 space-y-2 border-t border-stone-200 pt-2.5 dark:border-slate-700">
                    <p className="leading-relaxed text-stone-700 dark:text-slate-200">
                      {currentQuestion.provenance.derivationNote}
                    </p>
                    {currentQuestion.difficultyRationale && (
                      <p className="rounded-lg bg-stone-50 px-2.5 py-1.5 text-stone-600 dark:bg-slate-900/60 dark:text-slate-300">
                        <strong>Difficulty ({DIFFICULTY_META[currentQuestion.difficulty].label}):</strong>{' '}
                        {currentQuestion.difficultyRationale}
                      </p>
                    )}
                    <div>
                      <p className="font-semibold text-stone-700 dark:text-slate-300">
                        Guidance &amp; Source References:
                      </p>
                      <ul className="mt-1 space-y-1">
                        {currentQuestion.provenance.references.map((ref, idx) => (
                          <li key={idx}>
                            <a
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-teal-800 hover:underline dark:text-teal-300"
                            >
                              {ref.title}
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              {sourceCase && (
                <button
                  type="button"
                  onClick={() => onOpenCase(sourceCase.id)}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-900 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
                >
                  Source: Case #{sourceCase.caseNumber} ({sourceCase.title}) →
                </button>
              )}
              {currentQuestion.topicIds.map((tid) => {
                const t = topicMap.get(tid);
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => onJumpToTopic(tid)}
                    className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
                  >
                    Syllabus: {t ? `${t.code} ${t.title.slice(0, 36)}` : tid} →
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // 3) LAUNCHER VIEW
  const shortCount = questions.filter((q) => q.type === 'short').length;
  const longCount = questions.filter((q) => q.type === 'long').length;
  const coreCount = calibrationReport.summaryByTier.core.totalQuestions;
  const standardCount = calibrationReport.summaryByTier.standard.totalQuestions;
  const challengingCount = calibrationReport.summaryByTier.challenging.totalQuestions;
  const challengingQuestions = questions.filter((q) => q.difficulty === 'challenging');
  const learningFlaggedQuestions = questions.filter(
    (q) => state.questionFlags[q.id]?.learning,
  );
  const suspiciousFlaggedQuestions = questions.filter(
    (q) => state.questionFlags[q.id]?.suspicious,
  );

  const toggleDifficultyFilter = (diff: QuestionDifficulty) => {
    setSelectedDifficulties((prev) =>
      prev.includes(diff) ? prev.filter((d) => d !== diff) : [...prev, diff],
    );
  };

  const copySuspiciousReport = async () => {
    const report = suspiciousFlaggedQuestions.map((q) => ({
      id: q.id,
      stem: q.stem,
      correctOption: q.correctOption,
      note: state.questionFlags[q.id]?.note ?? '',
      origin: q.provenance?.origin ?? (q.sourceCaseId ? 'ficm-case' : 'de-novo'),
    }));
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const copyCalibrationFeedback = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(calibrationReport, null, 2));
      setCopiedCalibration(true);
      window.setTimeout(() => setCopiedCalibration(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
              FFICM SBA Practice &amp; Mock Simulator
              <Toggletip
                label="How the SBA Quiz & Mock Simulator work"
                tip="Short SBAs = 1 mark; Long Clinical Vignettes = 2 marks (no negative marking). Answers and rationale stay hidden until you submit each question, and every attempt updates your Dashboard Readiness metrics."
              />
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
              {questions.length} exam-fidelity SBAs ({shortCount} Short · 1 mark, {longCount} Long · 2 marks ·{' '}
              {coreCount} Core, {standardCount} Standard, {challengingCount} Challenging) aligned to UK guidelines and official March 2022 FICM style.
            </p>
          </div>
          {state.settings.doggoMode && <RemiAvatar mood="focused" size={56} />}
        </div>
      </header>

      {/* Quick ADHD Sprints */}
      <section className="tooltip-group grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TooltipWrap tip="Picks 5 unseen or low-scoring FICM-unique SBAs (~4 mins) — low-friction start for ADHD study days." rich>
          <button
            type="button"
            onClick={() => {
              const pool = questions.filter((q) =>
                q.topicIds.some((tid) => topicMap.get(tid)?.frcaOverlap === 'ficm-unique'),
              );
              startSession('5-Min FICM-Unique Sprint', 'sprint', pool, 5, null);
            }}
            className="touch-target flex flex-col justify-between rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-left transition hover:border-teal-500 dark:border-teal-800 dark:bg-teal-950/40"
          >
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <Sparkles className="h-3 w-3" /> Recommended
            </span>
            <div className="mt-3">
              <h2 className="font-bold text-teal-950 dark:text-teal-200">5-Q Micro-Sprint</h2>
              <p className="mt-0.5 text-xs text-teal-800/80 dark:text-teal-300/80">
                ~4 mins · Targets unseen &amp; weak FICM-unique topics
              </p>
            </div>
          </button>
        </TooltipWrap>

        <TooltipWrap tip="10 SBAs focused on topics flagged in the March 2024, Oct 2024 & March 2025 FICM Examiner Reports (iron studies, dexmedetomidine, CVVH, CPR in pregnancy, etc.)." rich>
          <button
            type="button"
            onClick={() => {
              const pool = questions.filter((q) => q.examinerFlag);
              startSession('Examiner Red-Flags Drill', 'sprint', pool, 10, null);
            }}
            className="touch-target flex flex-col justify-between rounded-2xl border border-rose-200 bg-rose-50/60 p-4 text-left transition hover:border-rose-400 dark:border-rose-900 dark:bg-rose-950/30"
          >
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-rose-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <AlertTriangle className="h-3 w-3" /> 2024–25 Reports
            </span>
            <div className="mt-3">
              <h2 className="font-bold text-rose-950 dark:text-rose-200">Examiner Red Flags (10 Qs)</h2>
              <p className="mt-0.5 text-xs text-rose-800/80 dark:text-rose-300/80">
                Drills topics candidates failed most recently
              </p>
            </div>
          </button>
        </TooltipWrap>

        <TooltipWrap tip="Prioritises questions you have not attempted yet or previously got wrong so you never waste time repeating already-mastered items." rich>
          <button
            type="button"
            onClick={() => {
              const pool = questions.filter((q) => !latestAttemptByQ.get(q.id)?.isCorrect);
              startSession('Unseen & Missed Catch-Up', 'study', pool.length ? pool : questions, 10, null);
            }}
            className="touch-target flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-left transition hover:border-amber-400 dark:border-amber-900 dark:bg-amber-950/30"
          >
            <span className="inline-flex w-fit rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-stone-950">
              Smart Review
            </span>
            <div className="mt-3">
              <h2 className="font-bold text-amber-950 dark:text-amber-200">Unseen / Incorrect (10 Qs)</h2>
              <p className="mt-0.5 text-xs text-amber-900/80 dark:text-amber-300/80">
                Clear your blind spots without repeats
              </p>
            </div>
          </button>
        </TooltipWrap>

        <TooltipWrap tip="Full TestReach-style timed simulation: 80 Short (1-mk) + 50 Long (2-mk) SBAs = 180 marks over 3 hours." rich>
          <button
            type="button"
            onClick={startFullMock}
            className="touch-target flex flex-col justify-between rounded-2xl border border-stone-300 bg-stone-900 p-4 text-left text-white transition hover:bg-stone-800 dark:border-slate-600 dark:bg-slate-700"
          >
            <span className="inline-flex w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              Exam Simulation
            </span>
            <div className="mt-3">
              <h2 className="font-bold">Full Timed FFICM Mock</h2>
              <p className="mt-0.5 text-xs text-stone-300">
                80 Short + 50 Long · 180 marks · 3-hr countdown
              </p>
            </div>
          </button>
        </TooltipWrap>
      </section>

      {/* Quick Drills & Flagged Questions Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <div className="tooltip-group flex flex-wrap items-center gap-2">
          <TooltipWrap tip="Launch 10 consultant-level Challenging SBAs prioritising unseen or previously missed hard questions." rich>
            <button
              type="button"
              disabled={challengingQuestions.length === 0}
              onClick={() =>
                startSession(
                  'Challenging Drill (10 Qs)',
                  'sprint',
                  challengingQuestions,
                  10,
                  null,
                )
              }
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-950 hover:bg-violet-100 disabled:opacity-45 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200"
            >
              <Flame className="h-3.5 w-3.5" />
              Challenging Drill (10 Qs)
            </button>
          </TooltipWrap>

          <TooltipWrap tip="Review every SBA you bookmarked for your own learning & revision (shortcut F).">
            <button
              type="button"
              disabled={learningFlaggedQuestions.length === 0}
              onClick={() =>
                startSession(
                  'Flagged for Learning',
                  'study',
                  learningFlaggedQuestions,
                  learningFlaggedQuestions.length,
                  null,
                )
              }
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-45 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <Bookmark className="h-3.5 w-3.5" />
              Flagged for Learning ({learningFlaggedQuestions.length})
            </button>
          </TooltipWrap>

          <TooltipWrap tip="Review SBAs you marked as suspicious or needing guideline verification (shortcut S).">
            <button
              type="button"
              disabled={suspiciousFlaggedQuestions.length === 0}
              onClick={() =>
                startSession(
                  'Flagged as Suspicious',
                  'study',
                  suspiciousFlaggedQuestions,
                  suspiciousFlaggedQuestions.length,
                  null,
                )
              }
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-950 hover:bg-rose-100 disabled:opacity-45 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <Flag className="h-3.5 w-3.5" />
              Flagged as Suspicious ({suspiciousFlaggedQuestions.length})
            </button>
          </TooltipWrap>
        </div>

        {suspiciousFlaggedQuestions.length > 0 && (
          <TooltipWrap tip="Copies all Suspicious-flagged question IDs and your notes as JSON so you can verify or report them.">
            <button
              type="button"
              onClick={() => void copySuspiciousReport()}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              {copiedReport ? 'Copied Report!' : 'Copy Suspicious Report'}
            </button>
          </TooltipWrap>
        )}
      </section>

      {/* Difficulty & Calibration Summary */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <h2 className="text-sm font-bold">Difficulty &amp; Calibration Summary</h2>
            <Toggletip
              label="How Difficulty Calibration works"
              tip="Compares your actual weighted SBA score in each difficulty tier against your optional post-answer ratings (Too Easy / Spot On / Hard) so you can tune your revision."
            />
          </div>
          <TooltipWrap tip="Copy a JSON summary of your accuracy and Too Easy / Spot On / Hard ratings across all 3 tiers.">
            <button
              type="button"
              onClick={() => void copyCalibrationFeedback()}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              {copiedCalibration ? 'Copied Feedback!' : 'Copy Difficulty Feedback'}
            </button>
          </TooltipWrap>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {ALL_DIFFICULTIES.map((tier) => {
            const s = calibrationReport.summaryByTier[tier];
            const meta = DIFFICULTY_META[tier];
            return (
              <div
                key={tier}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-900/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${meta.badgeCls}`}>
                    {meta.label} ({s.totalQuestions})
                  </span>
                  <span className="font-bold tabular-nums text-stone-800 dark:text-slate-100">
                    {s.accuracyPct !== null ? `${s.accuracyPct}%` : '—'}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-stone-600 dark:text-slate-300">
                  Attempted: <strong>{s.attemptedUnique}</strong>/{s.totalQuestions}
                  {s.marksPossible > 0 && ` · ${s.marksEarned}/${s.marksPossible} mks`}
                </p>
                <p className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">
                  Rated: Easy {s.userRatings['too-easy']} · Spot On {s.userRatings.fair} · Hard{' '}
                  {s.userRatings.hard}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Session Builder */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="text-base font-bold">Custom Study Builder</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="quiz-domain" className="mb-1 block text-xs font-medium">
              Syllabus Domain
            </label>
            <select
              id="quiz-domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="all">All Domains</option>
              {syllabus.domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id}: {d.shortTitle}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quiz-type" className="mb-1 block text-xs font-medium">
              SBA Format
            </label>
            <select
              id="quiz-type"
              value={qTypeFilter}
              onChange={(e) => setQTypeFilter(e.target.value as 'all' | 'short' | 'long')}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="all">Short (1 mk) + Long (2 mk)</option>
              <option value="short">Short SBAs Only (1 mark)</option>
              <option value="long">Long Vignettes Only (2 marks)</option>
            </select>
          </div>

          <div>
            <label htmlFor="quiz-source" className="mb-1 block text-xs font-medium">
              Question Origin
            </label>
            <select
              id="quiz-source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'all' | 'case' | 'de-novo')}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="all">All Sources</option>
              <option value="case">FICM Case-Derived Only</option>
              <option value="de-novo">De Novo Syllabus Gaps Only</option>
            </select>
          </div>

          <div>
            <label htmlFor="quiz-count" className="mb-1 block text-xs font-medium">
              Questions in Set
            </label>
            <select
              id="quiz-count"
              value={customCount}
              onChange={(e) => setCustomCount(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            >
              {[5, 10, 20, 40, 100].map((n) => (
                <option key={n} value={n}>
                  Up to {n} questions
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="tooltip-group mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-600 dark:text-slate-300">
            Difficulty Tiers:
          </span>
          <TooltipWrap tip="Select all three difficulty tiers (Core, Standard, and Challenging).">
            <button
              type="button"
              aria-pressed={selectedDifficulties.length === ALL_DIFFICULTIES.length}
              onClick={() => setSelectedDifficulties(ALL_DIFFICULTIES)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                selectedDifficulties.length === ALL_DIFFICULTIES.length
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {selectedDifficulties.length === ALL_DIFFICULTIES.length && (
                <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
              )}
              All ({questions.length})
            </button>
          </TooltipWrap>
          {ALL_DIFFICULTIES.map((tier) => {
            const active = selectedDifficulties.includes(tier);
            const meta = DIFFICULTY_META[tier];
            const tierCount = calibrationReport.summaryByTier[tier].totalQuestions;
            return (
              <TooltipWrap key={tier} tip={meta.tip}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={active}
                  onClick={() => toggleDifficultyFilter(tier)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? `border-transparent shadow-xs ${meta.activeFilterCls}`
                      : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
                      active
                        ? 'border-current/40 bg-white/90 text-stone-900'
                        : 'border-stone-400 bg-white dark:border-slate-500 dark:bg-slate-900'
                    }`}
                  >
                    {active && <Check className="h-2.5 w-2.5 stroke-[3.5]" />}
                  </span>
                  {meta.label} ({tierCount})
                </button>
              </TooltipWrap>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-4 text-xs">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={onlyFicmUnique}
              onChange={(e) => setOnlyFicmUnique(e.target.checked)}
              className="h-4 w-4"
            />
            FICM-Unique Topics Only
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={onlyUnseenOrWrong}
              onChange={(e) => setOnlyUnseenOrWrong(e.target.checked)}
              className="h-4 w-4"
            />
            Unseen or Previously Incorrect Only
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4 dark:border-slate-700">
          <span className="text-xs text-stone-500 dark:text-slate-400">
            Matching pool: <strong>{customPool.length}</strong> SBAs available
          </span>
          <button
            type="button"
            disabled={customPool.length === 0}
            onClick={() =>
              startSession('Custom Study Set', 'study', customPool, customCount, null)
            }
            className="touch-target inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Custom Set
          </button>
        </div>
      </section>
    </div>
  );
};
