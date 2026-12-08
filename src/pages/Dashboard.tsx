import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  Play,
  RefreshCw,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FRCA_TAG_META } from '../lib/tagMeta';
import {
  BYRON_DASHBOARD_QUIPS,
  BYRON_TITLES,
  ByronAvatar,
  REMI_DASHBOARD_QUIPS,
  REMI_TITLES,
  RemiAvatar,
} from '../components/Mascots';
import { InfoBadge, Toggletip, TooltipWrap } from '../components/Tooltip';

export type NavTab = 'dashboard' | 'syllabus' | 'cases' | 'quiz';

interface DashboardProps {
  onNavigate: (tab: NavTab) => void;
  onJumpToTopic: (topicId: string) => void;
  onStartSprint: (opts: { count?: number; topicId?: string; ficmUniqueOnly?: boolean; resume?: boolean }) => void;
  onOpenSettings: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  onJumpToTopic,
  onStartSprint,
  onOpenSettings,
}) => {
  const {
    syllabus,
    cases,
    state,
    topicMetrics,
    domainMetrics,
    overallReadiness,
    syncStatus,
  } = useAppStore();

  const casesReadCount = useMemo(
    () => cases.filter((c) => state.caseProgress[c.id]?.read).length,
    [cases, state.caseProgress],
  );

  // Top 5 priority topics ranked by Need Score
  const priorityQueue = useMemo(() => {
    return [...syllabus.topics]
      .map((t) => ({ topic: t, metric: topicMetrics[t.id] }))
      .sort((a, b) => (b.metric?.needScore ?? 0) - (a.metric?.needScore ?? 0))
      .slice(0, 5);
  }, [syllabus.topics, topicMetrics]);

  const topTopic = priorityQueue[0]?.topic;

  const [quipOffset, setQuipOffset] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => {
      setQuipOffset((prev) => prev + 1);
    }, 60000);
    return () => window.clearTimeout(id);
  }, [quipOffset]);

  const remiQuip =
    REMI_DASHBOARD_QUIPS[(state.questionAttempts.length + quipOffset) % REMI_DASHBOARD_QUIPS.length];
  const byronQuip =
    BYRON_DASHBOARD_QUIPS[(casesReadCount + quipOffset) % BYRON_DASHBOARD_QUIPS.length];
  const remiTitle =
    REMI_TITLES[(state.questionAttempts.length + quipOffset) % REMI_TITLES.length];
  const byronTitle =
    BYRON_TITLES[(casesReadCount + quipOffset) % BYRON_TITLES.length];

  const hasResumableSession = Boolean(state.activeSession && !state.activeSession.completedAt);

  return (
    <div className="space-y-6">
      {/* Greeting & Companion Header */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              {state.settings.doggoMode && (
                <RemiAvatar
                  mood={overallReadiness.attemptsThisWeek >= 10 ? 'happy' : 'sleepy'}
                  size={66}
                  className="shrink-0"
                />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                    Welcome back, {state.settings.userName}
                  </h1>
                  <TooltipWrap tip="Open Settings to configure automated Google Drive sync, download a JSON backup, or export Excel/CSV.">
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                    >
                      {syncStatus.state === 'synced' ? (
                        <Cloud className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <CloudOff className="h-3.5 w-3.5 text-stone-500" />
                      )}
                      <span>{syncStatus.message}</span>
                    </button>
                  </TooltipWrap>
                </div>
                <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
                  FRCA-smart FFICM SBA prep — focusing your energy on{' '}
                  <span className="font-semibold text-teal-800 dark:text-teal-300">
                    {overallReadiness.ficmUniqueTotal} FICM-unique topics
                  </span>{' '}
                  and <span className="font-semibold">{cases.length} FICM Cases of the Month</span>.
                </p>
              </div>
            </div>

            {state.settings.doggoMode && (
              <TooltipWrap tip="Cycle Remi & Byron's motivational quotes right now.">
                <button
                  type="button"
                  onClick={() => setQuipOffset((prev) => prev + 1)}
                  className="touch-target inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 sm:self-center dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
                  New pep talk
                </button>
              </TooltipWrap>
            )}
          </div>

          {state.settings.doggoMode && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/35">
                <RemiAvatar mood="happy" size={48} className="shrink-0" />
                <div className="min-w-0 text-xs">
                  <p className="flex items-center gap-1 font-bold text-amber-900 dark:text-amber-200">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    Remi ({remiTitle})
                  </p>
                  <p className="mt-0.5 leading-snug text-amber-950/90 dark:text-amber-100/90">
                    {remiQuip}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50/90 p-3 dark:border-slate-600 dark:bg-slate-700/50">
                <ByronAvatar mood="supervising" size={48} className="shrink-0" />
                <div className="min-w-0 text-xs">
                  <p className="font-bold text-stone-800 dark:text-slate-100">
                    Byron ({byronTitle})
                  </p>
                  <p className="mt-0.5 leading-snug text-stone-600 dark:text-slate-300">
                    {byronQuip}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ADHD "One Next Thing" Action Card */}
      <section className="rounded-2xl border-2 border-teal-600/30 bg-gradient-to-br from-teal-700 to-teal-900 p-5 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-teal-100">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              One Next Thing · Low-Friction Start
            </span>
            <h2 className="text-lg font-bold sm:text-xl">
              {hasResumableSession
                ? `Pick up your paused session (${Object.keys(state.activeSession?.submitted ?? {}).length}/${state.activeSession?.questionIds.length} done)`
                : 'Ready for a calm 5-minute SBA sprint?'}
            </h2>
            <p className="text-sm text-teal-100/90">
              5 hand-picked questions prioritising unseen or weak FICM-unique topics. Answers lock until you attempt each one.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {hasResumableSession && (
              <button
                type="button"
                onClick={() => onStartSprint({ resume: true })}
                className="touch-target inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-stone-950 shadow-xs hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Session
              </button>
            )}
            <TooltipWrap tip="Launches 5 SBAs automatically weighted toward unseen or low-scoring FICM-unique topics.">
              <button
                type="button"
                onClick={() => onStartSprint({ count: 5, ficmUniqueOnly: true })}
                className="touch-target inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-teal-900 shadow-xs hover:bg-teal-50"
              >
                <Play className="h-4 w-4 fill-current" />
                Start 5-Min Sprint (5 SBAs)
              </button>
            </TooltipWrap>
            {topTopic && (
              <TooltipWrap tip={`Open highest-priority topic in Syllabus Tracker: ${topTopic.title}`}>
                <button
                  type="button"
                  onClick={() => onJumpToTopic(topTopic.id)}
                  className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
                >
                  Top Topic: {topTopic.code}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </TooltipWrap>
            )}
          </div>
        </div>
      </section>

      {/* Non-Punitive Momentum & Core Readiness Metrics */}
      <section aria-label="Revision readiness metrics" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">FICM-Unique Topics Done</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-teal-800 dark:text-teal-300">
            {overallReadiness.ficmUniqueCompleted}
            <span className="text-sm font-normal text-stone-500"> / {overallReadiness.ficmUniqueTotal}</span>
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
            Overall syllabus: {overallReadiness.completedTopics}/{overallReadiness.totalTopics} ({overallReadiness.completionPct}%)
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-medium text-stone-500 dark:text-slate-400">Weighted SBA Score (1 &amp; 2 mk)</p>
            <Toggletip
              label="How Weighted SBA Score works"
              tip="Mirrors real FFICM marking: Short SBAs = 1 mark, Long clinical vignettes = 2 marks. Uses your latest attempt per question; typical Angoff pass mark is ~65–70%."
            />
          </div>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {overallReadiness.weightedScorePct !== null ? `${overallReadiness.weightedScorePct}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
            {overallReadiness.marksPossible > 0
              ? `${overallReadiness.marksEarned}/${overallReadiness.marksPossible} marks · FICM-unique: ${
                  overallReadiness.ficmWeightedScorePct !== null ? `${overallReadiness.ficmWeightedScorePct}%` : '—'
                }`
              : 'Attempt your first sprint to calibrate'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">FICM Cases Reviewed</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {casesReadCount}
            <span className="text-sm font-normal text-stone-500"> / {cases.length}</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('cases')}
            className="mt-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Browse Case Archive →
          </button>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-medium text-stone-500 dark:text-slate-400">7-Day Momentum</p>
            <Toggletip
              label="About 7-Day Momentum"
              tip="Tracks SBAs answered over the past 7 days with zero harsh daily streak resets — missing an on-call day never punishes your progress."
            />
          </div>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {overallReadiness.attemptsThisWeek}
            <span className="ml-1 text-sm font-normal text-stone-500">SBAs this week</span>
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
            {overallReadiness.uniqueQuestionsAttempted}/{overallReadiness.totalQuestions} unique SBAs seen
          </p>
        </div>
      </section>

      {/* Two-Column Analytics: Focus Next Priority Queue + Domain Readiness */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Focus Next Queue */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-5 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Target className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Focus Next (Priority Queue)
              <Toggletip
                label="How Focus Next priority is calculated"
                tip="Each topic gets a Need Score (0–100) combining syllabus status, your Red/Amb/Grn confidence, weighted SBA accuracy, Examiner Red Flags (+12), and 1.45× boost for FICM-unique topics."
              />
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Full Syllabus →
            </button>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
            Ranked by your completion status, confidence, weighted SBA accuracy, Examiner Flags, and FICM-unique weight.
          </p>

          <ul className="mt-4 space-y-2.5">
            {priorityQueue.map(({ topic, metric }) => (
              <li
                key={topic.id}
                className="rounded-xl border border-stone-200 p-3 transition hover:border-teal-500/50 dark:border-slate-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="tooltip-group flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs font-semibold dark:bg-slate-700">
                        {topic.code}
                      </span>
                      <InfoBadge
                        tip={topic.frcaRationale || FRCA_TAG_META[topic.frcaOverlap].shortMeaning}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${FRCA_TAG_META[topic.frcaOverlap].badgeCls}`}
                      >
                        {FRCA_TAG_META[topic.frcaOverlap].label}
                      </InfoBadge>
                      {topic.examinerFlag && (
                        <InfoBadge
                          tip={topic.examinerNote ?? 'Flagged in 2024–2025 FICM Examiner Reports.'}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900 dark:bg-rose-950/70 dark:text-rose-200"
                        >
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Examiner Flag
                        </InfoBadge>
                      )}
                    </div>
                    <TooltipWrap tip="Open this topic in the Syllabus Tracker to view checklist, cases & notes.">
                      <button
                        type="button"
                        onClick={() => onJumpToTopic(topic.id)}
                        className="mt-1 block text-left text-sm font-semibold leading-snug hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        {topic.title}
                      </button>
                    </TooltipWrap>
                    <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                      {metric.accuracyPct !== null
                        ? `SBA Score: ${metric.accuracyPct}% (${metric.marksEarned}/${metric.marksPossible} mks)`
                        : `${metric.totalLinkedQuestions} SBAs waiting · Not tested yet`}
                    </p>
                  </div>

                  <TooltipWrap tip={`Start a quick SBA drill specifically on ${topic.code}.`}>
                    <button
                      type="button"
                      onClick={() => onStartSprint({ count: 5, topicId: topic.id })}
                      className="touch-target shrink-0 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-200"
                    >
                      Drill
                    </button>
                  </TooltipWrap>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Domain Readiness Breakdown */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-7 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <BookOpen className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              Syllabus Coverage vs SBA Score by Domain
              <Toggletip
                label="How to read Domain Coverage vs SBA Score"
                tip="Left bar (teal) = % of syllabus topics ticked Done. Right bar = weighted SBA score (green ≥75%, amber 55–74%, rose <55%). Highlights domains where you ticked topics off but still drop SBA marks."
              />
            </h2>
            <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" /> Topics Done %
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Weighted SBA %
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {syllabus.domains.map((dom) => {
              const dm = domainMetrics.find((m) => m.domainId === dom.id);
              const cov = dm?.completionPct ?? 0;
              const acc = dm?.accuracyPct;
              return (
                <div key={dom.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-800 dark:text-slate-200">
                      <span className="font-mono text-stone-500 dark:text-slate-400">{dom.id}</span> · {dom.shortTitle}
                    </span>
                    <span className="tabular-nums text-stone-600 dark:text-slate-300">
                      {dm?.completedTopics ?? 0}/{dm?.totalTopics ?? 0} topics ·{' '}
                      <strong>{acc !== null && acc !== undefined ? `${acc}% SBA` : 'No SBAs yet'}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div
                      className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-slate-700"
                      title={`Topics done: ${cov}%`}
                    >
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
                        style={{ width: `${cov}%` }}
                      />
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-slate-700"
                      title={acc !== null && acc !== undefined ? `SBA Accuracy: ${acc}%` : 'Not yet attempted'}
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          acc === null || acc === undefined
                            ? 'bg-transparent'
                            : acc >= 70
                              ? 'bg-emerald-500'
                              : acc >= 55
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                        }`}
                        style={{ width: `${acc ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-xs text-stone-600 dark:bg-slate-700/50 dark:text-slate-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>
              Tip: If a domain shows high topic ticks (teal) but a lower SBA score (amber/rose), click <strong>Quick 5-Min Sprint</strong> or drill that domain to consolidate exam application.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
