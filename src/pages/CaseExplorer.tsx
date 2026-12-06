import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Play,
  Search,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FrcaOverlap } from '../types';
import { InfoBadge, Toggletip, TooltipWrap } from '../components/Tooltip';

interface CaseExplorerProps {
  focusCaseId: string | null;
  onClearFocusCase: () => void;
  onJumpToTopic: (topicId: string) => void;
  onStartCaseQuiz: (caseId: string) => void;
  onCelebrateCase?: (caseNumber: string) => void;
}

export const CaseExplorer: React.FC<CaseExplorerProps> = ({
  focusCaseId,
  onClearFocusCase,
  onJumpToTopic,
  onStartCaseQuiz,
  onCelebrateCase,
}) => {
  const { syllabus, cases, questions, state, toggleCaseRead } = useAppStore();

  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [frcaFilter, setFrcaFilter] = useState<'all' | FrcaOverlap>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const topicMap = useMemo(
    () => new Map(syllabus.topics.map((t) => [t.id, t])),
    [syllabus.topics],
  );

  const sbaCountByCase = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) {
      if (q.sourceCaseId) {
        map.set(q.sourceCaseId, (map.get(q.sourceCaseId) ?? 0) + 1);
      }
    }
    return map;
  }, [questions]);

  useEffect(() => {
    if (!focusCaseId) return;
    setSearch('');
    setDomainFilter('all');
    setFrcaFilter('all');
    setReadFilter('all');
    setExpanded((prev) => ({ ...prev, [focusCaseId]: true }));
    const timer = window.setTimeout(() => {
      document.getElementById(`case-${focusCaseId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      onClearFocusCase();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusCaseId, onClearFocusCase]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...cases]
      .sort((a, b) => b.sortOrder - a.sortOrder)
      .filter((c) => {
        const isRead = Boolean(state.caseProgress[c.id]?.read);
        if (readFilter === 'read' && !isRead) return false;
        if (readFilter === 'unread' && isRead) return false;
        if (frcaFilter !== 'all' && c.frcaOverlap !== frcaFilter) return false;

        if (domainFilter !== 'all') {
          const allTopicIds = [...c.primaryTopicIds, ...c.secondaryTopicIds];
          const matchesDomain = allTopicIds.some((tid) => topicMap.get(tid)?.domainId === domainFilter);
          if (!matchesDomain) return false;
        }

        if (q) {
          const hay = `${c.caseNumber} ${c.title} ${c.clinicalSummary} ${c.keywords.join(' ')} ${c.keyTakeHomes.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [cases, state.caseProgress, readFilter, frcaFilter, domainFilter, search, topicMap]);

  const totalRead = cases.filter((c) => state.caseProgress[c.id]?.read).length;

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
              FICM Case of the Month Archive
              <Toggletip
                label="How FICM Cases link to your syllabus and SBAs"
                tip="Every official FICM Case of the Month (#1–#67, including #45 Parts 1 & 2) is linked to ★ primary and secondary syllabus topics, and paired with 2 exam-style SBAs."
              />
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
              Every published case (#1–#67, including #45 Parts 1 &amp; 2) mapped to your syllabus and paired with exam-style SBAs.
            </p>
          </div>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold tabular-nums text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            {totalRead}/{cases.length} reviewed
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case title, number, keyword…"
              aria-label="Search FICM cases"
              className="w-full rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 text-sm dark:border-slate-600 dark:bg-slate-900"
            />
          </div>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            aria-label="Filter cases by syllabus domain"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
          >
            <option value="all">All Domains ({filteredCases.length})</option>
            {syllabus.domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id}: {d.shortTitle}
              </option>
            ))}
          </select>

          <select
            value={frcaFilter}
            onChange={(e) => setFrcaFilter(e.target.value as 'all' | FrcaOverlap)}
            aria-label="Filter cases by FRCA overlap"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
          >
            <option value="all">All FRCA Overlaps</option>
            <option value="ficm-unique">FICM-Unique Only</option>
            <option value="partial">Partial FRCA Overlap</option>
            <option value="high-frca">High FRCA Overlap</option>
          </select>

          <select
            value={readFilter}
            onChange={(e) => setReadFilter(e.target.value as 'all' | 'unread' | 'read')}
            aria-label="Filter cases by read status"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
          >
            <option value="all">Read &amp; Unread</option>
            <option value="unread">Unread Only</option>
            <option value="read">Reviewed Only</option>
          </select>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredCases.map((c) => {
          const isRead = Boolean(state.caseProgress[c.id]?.read);
          const isOpen = Boolean(expanded[c.id]);
          const sbaCount = sbaCountByCase.get(c.id) ?? 0;

          return (
            <article
              key={c.id}
              id={`case-${c.id}`}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                isRead
                  ? 'border-emerald-200 bg-emerald-50/20 dark:border-emerald-900/50 dark:bg-slate-800/80'
                  : 'border-stone-200 bg-white dark:border-slate-700 dark:bg-slate-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs font-bold dark:bg-slate-700">
                      Case #{c.caseNumber}
                    </span>
                    {c.frcaOverlap === 'ficm-unique' && (
                      <InfoBadge
                        tip="This case's primary topic is unique to Intensive Care Medicine (low FRCA overlap)."
                        className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-900 dark:bg-teal-900/60 dark:text-teal-200"
                      >
                        FICM-Unique
                      </InfoBadge>
                    )}
                    {c.publishDate && (
                      <span className="text-xs text-stone-400">{c.publishDate}</span>
                    )}
                  </div>

                  <TooltipWrap
                    tip={
                      isRead
                        ? 'Marked as reviewed — click to mark unread.'
                        : 'Mark this FICM Case of the Month as reviewed.'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => {
                        toggleCaseRead(c.id);
                        if (!isRead) onCelebrateCase?.(c.caseNumber);
                      }}
                      aria-pressed={isRead}
                      className={`touch-target inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isRead
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isRead ? 'Reviewed' : 'Mark Read'}
                    </button>
                  </TooltipWrap>
                </div>

                <h2 className="mt-2 text-base font-bold leading-snug">{c.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                  {c.clinicalSummary}
                </p>

                {/* Linked Topic Chips */}
                <div className="tooltip-group mt-3 flex flex-wrap gap-1.5">
                  {c.primaryTopicIds.map((tid) => {
                    const t = topicMap.get(tid);
                    if (!t) return null;
                    return (
                      <TooltipWrap key={tid} tip={`Primary syllabus topic — click to jump to ${t.code}: ${t.title}`} rich>
                        <button
                          type="button"
                          onClick={() => onJumpToTopic(tid)}
                          className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
                        >
                          ★ {t.code} {t.title.slice(0, 28)}
                          {t.title.length > 28 ? '…' : ''}
                        </button>
                      </TooltipWrap>
                    );
                  })}
                  {c.secondaryTopicIds.map((tid) => {
                    const t = topicMap.get(tid);
                    if (!t) return null;
                    return (
                      <TooltipWrap key={tid} tip={`Secondary syllabus topic — click to jump to ${t.code}: ${t.title}`} rich>
                        <button
                          type="button"
                          onClick={() => onJumpToTopic(tid)}
                          className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-stone-600 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
                        >
                          {t.code}
                        </button>
                      </TooltipWrap>
                    );
                  })}
                </div>

                {/* Expandable Take-Home Messages */}
                {isOpen && (
                  <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs dark:border-slate-600 dark:bg-slate-900/50">
                    <p className="font-semibold text-stone-800 dark:text-slate-200">
                      Key Take-Home Messages (FICM Case):
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-stone-600 dark:text-slate-300">
                      {c.keyTakeHomes.map((kh, idx) => (
                        <li key={idx}>{kh}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <TooltipWrap tip="Show or hide the key clinical take-home pearls extracted from this FICM case.">
                    <button
                      type="button"
                      onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))}
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-teal-700 dark:text-slate-300"
                    >
                      {isOpen ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" /> Hide Pearls
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" /> Key Pearls ({c.keyTakeHomes.length})
                        </>
                      )}
                    </button>
                  </TooltipWrap>

                  <TooltipWrap tip="Opens the original Case of the Month article on ficm.ac.uk in a new tab.">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:underline dark:text-teal-300"
                    >
                      Open FICM <ExternalLink className="h-3 w-3" />
                    </a>
                  </TooltipWrap>
                </div>

                {sbaCount > 0 && (
                  <TooltipWrap tip="Practice the exam-style SBAs derived from this specific case.">
                    <button
                      type="button"
                      onClick={() => onStartCaseQuiz(c.id)}
                      className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Case SBAs ({sbaCount})
                    </button>
                  </TooltipWrap>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
