import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Filter,
  FileText,
  Play,
  Search,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ConfidenceLevel, FrcaOverlap, TopicStatus } from '../types';
import { ALL_FRCA_OVERLAPS, EXAMINER_FLAG_META, FRCA_TAG_META } from '../lib/tagMeta';
import { InfoBadge, Toggletip, TooltipWrap } from '../components/Tooltip';

type StatusFilter = 'all' | 'incomplete' | 'done' | 'weak-sba' | 'has-cases';
type GroupByMode = 'domain' | 'hillo';

interface SyllabusTrackerProps {
  focusTopicId: string | null;
  onClearFocusTopic: () => void;
  onOpenCase: (caseId: string) => void;
  onStartTopicQuiz: (topicId: string) => void;
  onCelebrateTick?: (topicTitle: string) => void;
}

export const SyllabusTracker: React.FC<SyllabusTrackerProps> = ({
  focusTopicId,
  onClearFocusTopic,
  onOpenCase,
  onStartTopicQuiz,
  onCelebrateTick,
}) => {
  const {
    syllabus,
    cases,
    state,
    topicMetrics,
    setTopicStatus,
    setTopicConfidence,
    setTopicNotes,
    toggleCaseRead,
  } = useAppStore();

  const [groupBy, setGroupBy] = useState<GroupByMode>('domain');
  const [selectedFrca, setSelectedFrca] = useState<FrcaOverlap[]>(
    state.settings.hideHighFrcaByDefault ? ['ficm-unique', 'partial'] : ALL_FRCA_OVERLAPS,
  );
  const [onlyExaminerFlags, setOnlyExaminerFlags] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Jump/expand specific topic if navigated from Dashboard or Case Explorer
  useEffect(() => {
    if (!focusTopicId) return;
    setSelectedFrca(ALL_FRCA_OVERLAPS);
    setOnlyExaminerFlags(false);
    setStatusFilter('all');
    setSearch('');
    setExpandedTopics((prev) => ({ ...prev, [focusTopicId]: true }));
    const timer = window.setTimeout(() => {
      document.getElementById(`topic-${focusTopicId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      onClearFocusTopic();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusTopicId, onClearFocusTopic]);

  const casesByTopic = useMemo(() => {
    const map = new Map<string, typeof cases>();
    for (const c of cases) {
      for (const tid of [...c.primaryTopicIds, ...c.secondaryTopicIds]) {
        const list = map.get(tid) ?? [];
        if (!list.some((x) => x.id === c.id)) list.push(c);
        map.set(tid, list);
      }
    }
    return map;
  }, [cases]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return syllabus.topics.filter((t) => {
      if (!selectedFrca.includes(t.frcaOverlap)) return false;
      if (onlyExaminerFlags && !t.examinerFlag) return false;

      const prog = state.topicProgress[t.id];
      const st: TopicStatus = prog?.status ?? 'not_started';
      const met = topicMetrics[t.id];

      if (statusFilter === 'incomplete' && st === 'done') return false;
      if (statusFilter === 'done' && st !== 'done') return false;
      if (statusFilter === 'weak-sba' && !(met?.accuracyPct !== null && met.accuracyPct < 65)) return false;
      if (statusFilter === 'has-cases' && !(casesByTopic.get(t.id)?.length)) return false;

      if (q) {
        const hay = `${t.code} ${t.title} ${t.subtopics.join(' ')} ${t.frcaRationale}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    syllabus.topics,
    selectedFrca,
    onlyExaminerFlags,
    statusFilter,
    search,
    state.topicProgress,
    topicMetrics,
    casesByTopic,
  ]);

  const frcaCounts = useMemo(() => {
    let ficm = 0;
    let partial = 0;
    let high = 0;
    let flags = 0;
    for (const t of syllabus.topics) {
      if (t.frcaOverlap === 'ficm-unique') ficm += 1;
      else if (t.frcaOverlap === 'partial') partial += 1;
      else high += 1;
      if (t.examinerFlag) flags += 1;
    }
    return {
      byTier: { 'ficm-unique': ficm, partial, 'high-frca': high } as Record<FrcaOverlap, number>,
      flags,
      total: syllabus.topics.length,
    };
  }, [syllabus.topics]);

  const toggleFrca = (tier: FrcaOverlap) => {
    setSelectedFrca((prev) =>
      prev.includes(tier) ? prev.filter((x) => x !== tier) : [...prev, tier],
    );
  };

  const groups = useMemo(() => {
    if (groupBy === 'domain') {
      return syllabus.domains
        .map((dom) => ({
          id: dom.id,
          title: dom.title,
          subtitle: dom.description,
          topics: filteredTopics.filter((t) => t.domainId === dom.id),
        }))
        .filter((g) => g.topics.length > 0);
    }
    return syllabus.hillos
      .map((h) => ({
        id: `HiLLO-${h.number}`,
        title: `HiLLO ${h.number} (${h.category === 'generic' ? 'Generic' : 'Clinical'})`,
        subtitle: h.title,
        topics: filteredTopics.filter((t) => t.hilloIds.includes(h.number)),
      }))
      .filter((g) => g.topics.length > 0);
  }, [groupBy, syllabus.domains, syllabus.hillos, filteredTopics]);

  const cycleTopicTick = (topicId: string, topicTitle: string, current: TopicStatus) => {
    const next: TopicStatus = current === 'done' ? 'not_started' : 'done';
    setTopicStatus(topicId, next);
    if (next === 'done') {
      onCelebrateTick?.(topicTitle);
    }
  };

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">FFICM Curriculum &amp; Syllabus Tracker</h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
              All {syllabus.topics.length} official syllabus topics mapped to the 12 Domains, 14 HiLLOs, FRCA overlap, Examiner Flags, and FICM Cases.
            </p>
          </div>
          <div className="tooltip-group flex rounded-xl border border-stone-200 bg-stone-50 p-1 text-xs font-semibold dark:border-slate-600 dark:bg-slate-700">
            <TooltipWrap tip="Organise topics by the 12 official FFICM Exam Syllabus Domains plus Basic Sciences.">
              <button
                type="button"
                onClick={() => setGroupBy('domain')}
                className={`rounded-lg px-3 py-1.5 ${
                  groupBy === 'domain'
                    ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-800 dark:text-teal-300'
                    : 'text-stone-600 dark:text-slate-300'
                }`}
              >
                12 Domains + Sci
              </button>
            </TooltipWrap>
            <TooltipWrap tip="Organise topics by the 14 High-Level Learning Outcomes (HiLLOs) from the 2021 ICM Curriculum.">
              <button
                type="button"
                onClick={() => setGroupBy('hillo')}
                className={`rounded-lg px-3 py-1.5 ${
                  groupBy === 'hillo'
                    ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-800 dark:text-teal-300'
                    : 'text-stone-600 dark:text-slate-300'
                }`}
              >
                2021 14 HiLLOs
              </button>
            </TooltipWrap>
          </div>
        </div>

        {/* FRCA Overlap & Examiner Flag Filter Controls */}
        <div className="mt-4 space-y-2.5">
          <div className="tooltip-group flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-stone-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Filter:
            </span>
            <TooltipWrap tip="Select all three FRCA overlap tiers.">
              <button
                type="button"
                onClick={() => setSelectedFrca(ALL_FRCA_OVERLAPS)}
                aria-pressed={selectedFrca.length === ALL_FRCA_OVERLAPS.length}
                className={`touch-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  selectedFrca.length === ALL_FRCA_OVERLAPS.length
                    ? 'border-teal-800 bg-teal-800 text-white shadow-xs dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {selectedFrca.length === ALL_FRCA_OVERLAPS.length && (
                  <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                )}
                All ({frcaCounts.total})
              </button>
            </TooltipWrap>
            {ALL_FRCA_OVERLAPS.map((tier) => {
              const meta = FRCA_TAG_META[tier];
              const active = selectedFrca.includes(tier);
              return (
                <TooltipWrap key={tier} tip={`${meta.shortMeaning} (${meta.weightLabel})`} rich>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    onClick={() => toggleFrca(tier)}
                    className={`touch-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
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
                    {meta.label} ({frcaCounts.byTier[tier]})
                  </button>
                </TooltipWrap>
              );
            })}

            <span className="mx-0.5 hidden h-4 w-px bg-stone-200 sm:inline-block dark:bg-slate-600" aria-hidden="true" />

            <TooltipWrap tip={`${EXAMINER_FLAG_META.shortMeaning} (${EXAMINER_FLAG_META.weightLabel})`} rich>
              <button
                type="button"
                role="checkbox"
                aria-checked={onlyExaminerFlags}
                onClick={() => setOnlyExaminerFlags((v) => !v)}
                className={`touch-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  onlyExaminerFlags
                    ? `border-transparent shadow-xs ${EXAMINER_FLAG_META.activeFilterCls}`
                    : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
                    onlyExaminerFlags
                      ? 'border-current/40 bg-white/90 text-stone-900'
                      : 'border-stone-400 bg-white dark:border-slate-500 dark:bg-slate-900'
                  }`}
                >
                  {onlyExaminerFlags && <Check className="h-2.5 w-2.5 stroke-[3.5]" />}
                </span>
                <AlertTriangle
                  className={`h-3 w-3 ${onlyExaminerFlags ? 'text-current' : 'text-rose-600 dark:text-rose-400'}`}
                  aria-hidden="true"
                />
                Examiner Flag ({frcaCounts.flags})
              </button>
            </TooltipWrap>
          </div>

          <div className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600 dark:bg-slate-900/50 dark:text-slate-300">
            <p className="flex flex-wrap items-center gap-2">
              <span>
                Showing <strong>{filteredTopics.length}</strong> of {syllabus.topics.length} topics
                {onlyExaminerFlags ? ' · Examiner Flag' : ''}
              </span>
              <span className="inline-flex items-center gap-1 text-stone-500 dark:text-slate-400">
                · Confidence pills (<strong>Red / Amb / Grn</strong>) tune your Priority Queue
                <Toggletip
                  label="Explain status, tick-off, and Red/Amb/Grn confidence controls"
                  tip="Tick the checkbox on the left when you finish revising a topic. Use Red (low confidence), Amb (medium), or Grn (high) to adjust how aggressively the Dashboard schedules it in Focus Next."
                />
              </span>
            </p>

            <details className="mt-1.5">
              <summary className="cursor-pointer font-semibold text-teal-800 hover:underline dark:text-teal-300">
                Tag &amp; Filter Guide (what each badge means)
              </summary>
              <div className="clinical-table-wrapper mt-2 bg-white dark:bg-slate-800">
                <table>
                  <caption className="visually-hidden">
                    Syllabus tag meanings and Priority Queue weights
                  </caption>
                  <thead>
                    <tr className="bg-stone-100 text-left text-[11px] uppercase tracking-wider text-stone-600 dark:bg-slate-700 dark:text-slate-300">
                      <th scope="col" className="px-3 py-1.5">
                        Tag
                      </th>
                      <th scope="col" className="px-3 py-1.5">
                        What It Means
                      </th>
                      <th scope="col" className="px-3 py-1.5">
                        Priority Queue Weight
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-slate-700">
                    {ALL_FRCA_OVERLAPS.map((tier) => {
                      const m = FRCA_TAG_META[tier];
                      return (
                        <tr key={tier}>
                          <td className="px-3 py-1.5 whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.badgeCls}`}
                            >
                              {m.label}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 text-stone-700 dark:text-slate-200">
                            {m.shortMeaning}
                          </td>
                          <td className="px-3 py-1.5 font-mono text-[11px] whitespace-nowrap text-stone-600 dark:text-slate-300">
                            {m.weightLabel}
                          </td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${EXAMINER_FLAG_META.badgeCls}`}
                        >
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          {EXAMINER_FLAG_META.label}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-stone-700 dark:text-slate-200">
                        {EXAMINER_FLAG_META.shortMeaning}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-[11px] whitespace-nowrap text-stone-600 dark:text-slate-300">
                        {EXAMINER_FLAG_META.weightLabel}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search syllabus topics, sub-bullets, drugs, or conditions…"
                aria-label="Search syllabus topics"
                className="w-full rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 text-sm dark:border-slate-600 dark:bg-slate-900"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Filter by completion or score status"
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            >
              <option value="all">All Statuses ({filteredTopics.length} shown)</option>
              <option value="incomplete">Incomplete Only</option>
              <option value="done">Ticked Done Only</option>
              <option value="weak-sba">Weak SBA Score (&lt;65%)</option>
              <option value="has-cases">Has Linked FICM Cases</option>
            </select>
          </div>
        </div>
      </header>

      {/* Grouped Accordion List */}
      <div className="space-y-4">
        {groups.length === 0 && (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            No topics match your current filter. Try clicking &ldquo;All&rdquo; under FRCA Overlap or clearing your filters.
          </div>
        )}

        {groups.map((grp) => {
          const isCollapsed = Boolean(collapsedGroups[grp.id]);
          const doneCount = grp.topics.filter(
            (t) => state.topicProgress[t.id]?.status === 'done',
          ).length;

          return (
            <section
              key={grp.id}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white dark:border-slate-700 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() =>
                  setCollapsedGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))
                }
                aria-expanded={!isCollapsed}
                className="flex w-full items-center justify-between gap-3 bg-stone-50/80 px-4 py-3.5 text-left hover:bg-stone-100 dark:bg-slate-800/90 dark:hover:bg-slate-700/70"
              >
                <div className="min-w-0">
                  <h2 className="text-sm font-bold sm:text-base">{grp.title}</h2>
                  <p className="truncate text-xs text-stone-500 dark:text-slate-400">
                    {grp.subtitle}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                    {doneCount}/{grp.topics.length} ticked
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-stone-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-stone-500" />
                  )}
                </div>
              </button>

              {!isCollapsed && (
                <ul className="divide-y divide-stone-200 dark:divide-slate-700">
                  {grp.topics.map((topic) => {
                    const prog = state.topicProgress[topic.id];
                    const status: TopicStatus = prog?.status ?? 'not_started';
                    const confidence: ConfidenceLevel = prog?.confidence ?? null;
                    const metric = topicMetrics[topic.id];
                    const linkedCases = casesByTopic.get(topic.id) ?? [];
                    const isOpen = Boolean(expandedTopics[topic.id]);
                    const badge = FRCA_TAG_META[topic.frcaOverlap];
                    const zeroSbaTip =
                      topic.frcaOverlap === 'high-frca'
                        ? '0 SBAs — High FRCA overlap topic, intentionally deprioritised in the FFICM SBA bank so your time stays focused on FICM-unique areas.'
                        : topic.domainId === 'D11' || topic.domainId === 'D12'
                          ? '0 SBAs — Workplace/professional competency primarily assessed via WPBAs, portfolio, or SOE rather than SBAs.'
                          : '0 SBAs — Partial FRCA topic with no directly linked SBA yet. Use the syllabus checklist, notes, and any linked Cases to cover it.';

                    return (
                      <li
                        key={topic.id}
                        id={`topic-${topic.id}`}
                        className={`p-3.5 sm:px-4 ${
                          status === 'done' ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {/* Primary Tick-off Checkbox */}
                          <TooltipWrap
                            tip={
                              status === 'done'
                                ? 'Ticked Done — click to unmark back to Not Started.'
                                : 'Tick off this topic once you have covered it.'
                            }
                          >
                            <button
                              type="button"
                              onClick={() => cycleTopicTick(topic.id, topic.title, status)}
                              aria-label={`Mark ${topic.code} ${topic.title} as ${
                                status === 'done' ? 'not done' : 'done'
                              }`}
                              aria-pressed={status === 'done'}
                              className={`touch-target mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${
                                status === 'done'
                                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                                  : 'border-stone-300 bg-white hover:border-teal-600 dark:border-slate-500 dark:bg-slate-900'
                              }`}
                            >
                              {status === 'done' && <Check className="h-4 w-4 stroke-[3]" />}
                            </button>
                          </TooltipWrap>

                          <div className="min-w-0 flex-1">
                            {/* Top Metadata Row: Left = Code/FRCA/Examiner, Right = Linked Cases, Linked SBAs & Score */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="tooltip-group flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs font-bold dark:bg-slate-700">
                                  {topic.code}
                                </span>
                                <InfoBadge
                                  tip={topic.frcaRationale}
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.badgeCls}`}
                                >
                                  {badge.label}
                                </InfoBadge>
                                {topic.examinerFlag && (
                                  <InfoBadge
                                    tip={
                                      topic.examinerNote ??
                                      'Flagged as a recent FFICM Examiner Report weak area.'
                                    }
                                    className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900 dark:bg-rose-950/70 dark:text-rose-200"
                                  >
                                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                    Examiner Flag
                                  </InfoBadge>
                                )}
                              </div>

                              <div className="tooltip-group flex flex-wrap items-center gap-1.5">
                                <InfoBadge
                                  tip={
                                    linkedCases.length > 0
                                      ? `Click Details to view ${linkedCases.length} linked FICM Case(s) of the Month for this topic.`
                                      : 'No FICM Cases of the Month directly linked to this topic yet.'
                                  }
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                                    linkedCases.length > 0
                                      ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                                      : 'bg-stone-100 text-stone-500 dark:bg-slate-700 dark:text-slate-400'
                                  }`}
                                >
                                  {linkedCases.length} {linkedCases.length === 1 ? 'Case' : 'Cases'}
                                </InfoBadge>
                                <InfoBadge
                                  tip={
                                    (metric?.totalLinkedQuestions ?? 0) > 0
                                      ? `${metric.totalLinkedQuestions} exam-fidelity SBA(s) linked to this topic (${metric.uniqueQuestionsAttempted} attempted so far).`
                                      : zeroSbaTip
                                  }
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                                    (metric?.totalLinkedQuestions ?? 0) > 0
                                      ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                                      : 'bg-stone-100 text-stone-500 dark:bg-slate-700 dark:text-slate-400'
                                  }`}
                                >
                                  {metric?.totalLinkedQuestions ?? 0}{' '}
                                  {(metric?.totalLinkedQuestions ?? 0) === 1 ? 'SBA' : 'SBAs'}
                                </InfoBadge>
                                {metric?.accuracyPct !== null && metric?.accuracyPct !== undefined && (
                                  <InfoBadge
                                    tip={`Weighted SBA score across latest attempts (${metric.marksEarned}/${metric.marksPossible} marks; Short=1 mk, Long=2 mks).`}
                                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                                      metric.accuracyPct >= 75
                                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                                        : metric.accuracyPct >= 55
                                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                                          : 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200'
                                    }`}
                                  >
                                    Score: {metric.accuracyPct}% ({metric.marksEarned}/{metric.marksPossible})
                                  </InfoBadge>
                                )}
                              </div>
                            </div>

                            {/* Consistent Two-Column Body: Title left, Fixed Control Rail right */}
                            <div className="mt-2 flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTopics((prev) => ({ ...prev, [topic.id]: !prev[topic.id] }))
                                }
                                aria-expanded={isOpen}
                                className="min-w-0 flex-1 text-left text-sm font-semibold leading-snug hover:text-teal-700 dark:hover:text-teal-300"
                              >
                                {topic.title}
                              </button>

                              {/* Quick Status + Confidence Pills (fixed alignment across all rows) */}
                              <div className="flex shrink-0 flex-wrap items-center gap-1.5 md:flex-nowrap">
                                <select
                                  value={status}
                                  aria-label={`Status for ${topic.code}`}
                                  onChange={(e) => {
                                    const val = e.target.value as TopicStatus;
                                    setTopicStatus(topic.id, val);
                                    if (val === 'done') onCelebrateTick?.(topic.title);
                                  }}
                                  className="w-[112px] rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-medium dark:border-slate-600 dark:bg-slate-700"
                                >
                                  <option value="not_started">Not Started</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="done">Done</option>
                                </select>

                                <div className="tooltip-group inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-slate-600 dark:bg-slate-700">
                                  {(
                                    [
                                      [
                                        'low',
                                        'Red',
                                        'bg-rose-600 text-white',
                                        'Low confidence (+20 priority in Focus Next queue).',
                                      ],
                                      [
                                        'medium',
                                        'Amb',
                                        'bg-amber-500 text-stone-950',
                                        'Medium confidence (+8 priority in Focus Next queue).',
                                      ],
                                      [
                                        'high',
                                        'Grn',
                                        'bg-emerald-600 text-white',
                                        'High confidence (-6 priority so other weak areas rise up).',
                                      ],
                                    ] as const
                                  ).map(([lvl, short, activeCls, tipText]) => (
                                    <TooltipWrap key={lvl} tip={tipText}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setTopicConfidence(topic.id, confidence === lvl ? null : lvl)
                                        }
                                        aria-pressed={confidence === lvl}
                                        className={`w-[36px] rounded-md py-0.5 text-center text-[11px] font-semibold ${
                                          confidence === lvl
                                            ? activeCls
                                            : 'text-stone-500 hover:text-stone-900 dark:text-slate-300'
                                        }`}
                                      >
                                        {short}
                                      </button>
                                    </TooltipWrap>
                                  ))}
                                </div>

                                <TooltipWrap tip="Expand official syllabus checklist, linked FICM Cases, personal notes & topic SBAs.">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedTopics((prev) => ({ ...prev, [topic.id]: !prev[topic.id] }))
                                    }
                                    className="w-[62px] rounded-lg px-2 py-1 text-center text-xs font-medium text-teal-800 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/50"
                                  >
                                    {isOpen ? 'Hide' : 'Details'}
                                  </button>
                                </TooltipWrap>
                              </div>
                            </div>

                            {/* Expanded Progressive Disclosure Drawer */}
                            {isOpen && (
                              <div className="mt-3 space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs dark:border-slate-600 dark:bg-slate-900/50">
                                {topic.examinerNote && (
                                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                                    <strong>Examiner Report Alert:</strong> {topic.examinerNote}
                                  </div>
                                )}

                                <p className="text-stone-600 dark:text-slate-300">
                                  <strong>FRCA vs FFICM Note:</strong> {topic.frcaRationale}{' '}
                                  <span className="text-stone-400">
                                    (HiLLOs: {topic.hilloIds.join(', ')})
                                  </span>
                                </p>

                                <div>
                                  <p className="font-semibold text-stone-700 dark:text-slate-200">
                                    Official Syllabus Checklist:
                                  </p>
                                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-stone-600 dark:text-slate-300">
                                    {topic.subtopics.map((s, idx) => (
                                      <li key={idx}>{s}</li>
                                    ))}
                                  </ul>
                                </div>

                                {linkedCases.length > 0 && (
                                  <div>
                                    <p className="font-semibold text-stone-700 dark:text-slate-200">
                                      Linked FICM Cases of the Month:
                                    </p>
                                    <div className="mt-1.5 space-y-1.5">
                                      {linkedCases.map((c) => {
                                        const isRead = Boolean(state.caseProgress[c.id]?.read);
                                        return (
                                          <div
                                            key={c.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800"
                                          >
                                            <div className="flex items-center gap-2">
                                              <input
                                                type="checkbox"
                                                checked={isRead}
                                                onChange={() => toggleCaseRead(c.id)}
                                                aria-label={`Mark Case #${c.caseNumber} as read`}
                                                className="h-4 w-4"
                                              />
                                              <button
                                                type="button"
                                                onClick={() => onOpenCase(c.id)}
                                                className="text-left font-medium text-teal-800 hover:underline dark:text-teal-300"
                                              >
                                                Case #{c.caseNumber}: {c.title}
                                              </button>
                                            </div>
                                            <a
                                              href={c.url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 hover:text-teal-700 dark:text-slate-400"
                                            >
                                              ficm.ac.uk <ExternalLink className="h-3 w-3" />
                                            </a>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                <div>
                                  <label
                                    htmlFor={`notes-${topic.id}`}
                                    className="flex items-center gap-1 font-semibold text-stone-700 dark:text-slate-200"
                                  >
                                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                    Personal Revision Notes (auto-saved)
                                  </label>
                                  <textarea
                                    id={`notes-${topic.id}`}
                                    rows={2}
                                    value={prog?.notes ?? ''}
                                    onChange={(e) => setTopicNotes(topic.id, e.target.value)}
                                    placeholder="Key guidelines, mnemonics, doses, or pearls for this topic…"
                                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white p-2 text-xs dark:border-slate-600 dark:bg-slate-800"
                                  />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <span className="text-stone-500 dark:text-slate-400">
                                    Linked SBAs: {metric?.totalLinkedQuestions ?? 0} questions
                                  </span>
                                  {(metric?.totalLinkedQuestions ?? 0) > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => onStartTopicQuiz(topic.id)}
                                      className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                                    >
                                      <Play className="h-3.5 w-3.5 fill-current" />
                                      Practice Topic SBAs
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
