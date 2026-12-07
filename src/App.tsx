import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Settings,
} from 'lucide-react';
import { AppProvider, useAppStore } from './store/useAppStore';
import { Dashboard, NavTab } from './pages/Dashboard';
import { SyllabusTracker } from './pages/SyllabusTracker';
import { CaseExplorer } from './pages/CaseExplorer';
import { LaunchRequest, SbaQuiz } from './pages/SbaQuiz';
import { SettingsModal } from './components/SettingsModal';
import {
  BYRON_CHEER_QUIPS,
  REMI_CHEER_QUIPS,
  RemiAvatar,
} from './components/Mascots';
import { TooltipWrap } from './components/Tooltip';
import { CompanionCheer, CompanionToast } from './components/CompanionToast';

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'Dashboard | Remi & Grace · FFICM SBA Hub',
  syllabus: 'Syllabus Tracker | Remi & Grace · FFICM SBA Hub',
  cases: 'FICM Cases | Remi & Grace · FFICM SBA Hub',
  quiz: 'SBA Practice | Remi & Grace · FFICM SBA Hub',
};

const AppShell: React.FC = () => {
  const { state, overallReadiness } = useAppStore();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [focusTopicId, setFocusTopicId] = useState<string | null>(null);
  const [focusCaseId, setFocusCaseId] = useState<string | null>(null);
  const [launchRequest, setLaunchRequest] = useState<LaunchRequest | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cheer, setCheer] = useState<CompanionCheer | null>(null);

  const triggerCheer = useCallback(
    (contextLabel: string) => {
      if (!state.settings.doggoMode) return;
      const seed = Date.now();
      const who: 'remi' | 'byron' = seed % 2 === 0 ? 'remi' : 'byron';
      const pool = who === 'remi' ? REMI_CHEER_QUIPS : BYRON_CHEER_QUIPS;
      const msg = pool[Math.floor(seed / 2) % pool.length];
      setCheer({
        id: seed,
        who,
        message: `${contextLabel} — ${msg}`,
      });
    },
    [state.settings.doggoMode],
  );

  // Keep <title> updated for SPA accessibility (modern-web-guidance: accessibility)
  useEffect(() => {
    document.title = PAGE_TITLES[activeTab];
  }, [activeTab]);

  const jumpToTopic = useCallback((topicId: string) => {
    setFocusMode(false);
    setFocusTopicId(topicId);
    setActiveTab('syllabus');
  }, []);

  const openCase = useCallback((caseId: string) => {
    setFocusMode(false);
    setFocusCaseId(caseId);
    setActiveTab('cases');
  }, []);

  const startSprint = useCallback(
    (opts: Omit<LaunchRequest, 'nonce'>) => {
      setLaunchRequest({ ...opts, nonce: Date.now() });
      setActiveTab('quiz');
    },
    [],
  );

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { id: 'syllabus', label: 'Syllabus', icon: <ClipboardCheck className="h-5 w-5" /> },
    { id: 'cases', label: 'Cases', icon: <BookOpen className="h-5 w-5" /> },
    { id: 'quiz', label: 'SBA Quiz', icon: <FileText className="h-5 w-5" /> },
  ];

  const hideChrome = focusMode && activeTab === 'quiz';

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-main)]">
      <a href="#main-content" className="skip-link visually-hidden rounded-lg bg-teal-700 px-3 py-2 text-sm font-bold text-white">
        Skip to main content
      </a>

      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col lg:flex-row">
        {/* Desktop Sidebar (Windows ARM Laptop) */}
        {!hideChrome && (
          <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 lg:flex">
            <div>
              <div className="flex items-center gap-3 px-2 py-2">
                {state.settings.doggoMode && <RemiAvatar mood="happy" size={44} />}
                <div>
                  <p className="text-sm font-extrabold leading-tight text-teal-800 dark:text-teal-300">
                    FFICM SBA Hub
                  </p>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    {state.settings.userName}
                  </p>
                </div>
              </div>

              <nav aria-label="Primary" className="mt-6 space-y-1">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setFocusMode(false);
                        setActiveTab(item.id);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-teal-700 text-white dark:bg-teal-600'
                          : 'text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-700/70'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
                <p className="font-semibold">FICM-Unique Done</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-teal-800 dark:text-teal-300">
                  {overallReadiness.ficmUniqueCompleted}/{overallReadiness.ficmUniqueTotal}
                </p>
              </div>
              <TooltipWrap tip="Open Themes, Reading Comfort Mode, Remi & Byron toggle, JSON/Excel export & Google Drive Sync.">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-slate-700"
                >
                  <Settings className="h-4 w-4" />
                  Settings &amp; Sync
                </button>
              </TooltipWrap>
            </div>
          </aside>
        )}

        {/* Mobile Top Header (Android Smartphone) */}
        {!hideChrome && (
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 px-4 py-2.5 backdrop-blur-xs lg:hidden">
            <div className="flex items-center gap-2.5">
              {state.settings.doggoMode && <RemiAvatar mood="happy" size={34} />}
              <div>
                <p className="text-sm font-extrabold leading-tight text-teal-800 dark:text-teal-300">
                  FFICM SBA Hub
                </p>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  {state.settings.userName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings and Sync"
              className="touch-target inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold"
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
          </header>
        )}

        {/* Main Content */}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
          {activeTab === 'dashboard' && (
            <Dashboard
              onNavigate={(tab) => {
                setFocusMode(false);
                setActiveTab(tab);
              }}
              onJumpToTopic={jumpToTopic}
              onStartSprint={startSprint}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}
          {activeTab === 'syllabus' && (
            <SyllabusTracker
              focusTopicId={focusTopicId}
              onClearFocusTopic={() => setFocusTopicId(null)}
              onOpenCase={openCase}
              onStartTopicQuiz={(topicId) => startSprint({ topicId, count: 10 })}
              onCelebrateTick={(title) => triggerCheer(`Ticked "${title.slice(0, 32)}…"`)}
            />
          )}
          {activeTab === 'cases' && (
            <CaseExplorer
              focusCaseId={focusCaseId}
              onClearFocusCase={() => setFocusCaseId(null)}
              onJumpToTopic={jumpToTopic}
              onStartCaseQuiz={(caseId) => startSprint({ caseId })}
              onCelebrateCase={(caseNum) => triggerCheer(`Reviewed FICM Case #${caseNum}`)}
            />
          )}
          {activeTab === 'quiz' && (
            <SbaQuiz
              launchRequest={launchRequest}
              focusMode={focusMode}
              onToggleFocusMode={() => setFocusMode((f) => !f)}
              onJumpToTopic={jumpToTopic}
              onOpenCase={openCase}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        {!hideChrome && (
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 py-1 backdrop-blur-xs lg:hidden"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFocusMode(false);
                    setActiveTab(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`touch-target flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold ${
                    active
                      ? 'text-teal-700 dark:text-teal-300'
                      : 'text-stone-500 dark:text-slate-400'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CompanionToast cheer={cheer} onDismiss={() => setCheer(null)} />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
