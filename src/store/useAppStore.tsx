import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import syllabusRaw from '../data/syllabus.json';
import casesRaw from '../data/cases.json';
import questionsRaw from '../data/questions.json';
import {
  ActiveQuizSession,
  AppSettings,
  CaseItem,
  ConfidenceLevel,
  DomainMetrics,
  QuestionAttempt,
  SbaOptionKey,
  SbaQuestion,
  SyllabusData,
  SyncStatus,
  TopicMetrics,
  TopicStatus,
  UserDifficultyRating,
  UserProgressState,
} from '../types';
import {
  computeAllTopicMetrics,
  computeDomainMetrics,
  computeOverallReadiness,
} from '../lib/metrics';
import {
  createInitialProgressState,
  DEFAULT_SETTINGS,
  mergeProgressStates,
} from '../lib/syncMerge';
import {
  disconnectGoogleDrive,
  isDrivePreviouslyConnected,
  syncWithGoogleDrive,
} from '../lib/googleDriveSync';

const STORAGE_KEY = 'grace_fficm_sba_progress_v1';

const syllabus = syllabusRaw as SyllabusData;
const cases = casesRaw as CaseItem[];
const questions = questionsRaw as SbaQuestion[];

function loadStoredState(): UserProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgressState();
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    return mergeProgressStates(createInitialProgressState(), parsed);
  } catch {
    return createInitialProgressState();
  }
}

interface AppContextValue {
  syllabus: SyllabusData;
  cases: CaseItem[];
  questions: SbaQuestion[];
  state: UserProgressState;
  topicMetrics: Record<string, TopicMetrics>;
  domainMetrics: DomainMetrics[];
  overallReadiness: ReturnType<typeof computeOverallReadiness>;
  syncStatus: SyncStatus;
  setTopicStatus: (topicId: string, status: TopicStatus) => void;
  setTopicConfidence: (topicId: string, confidence: ConfidenceLevel) => void;
  setTopicNotes: (topicId: string, notes: string) => void;
  toggleCaseRead: (caseId: string, read?: boolean) => void;
  setCaseNotes: (caseId: string, notes: string) => void;
  recordAttempt: (attempt: Omit<QuestionAttempt, 'id' | 'answeredAt'>) => void;
  toggleQuestionFlag: (questionId: string, flagType: 'learning' | 'suspicious') => void;
  setQuestionFlagNote: (questionId: string, note: string) => void;
  setQuestionRating: (questionId: string, rating: UserDifficultyRating | null) => void;
  setActiveSession: (session: ActiveQuizSession | null) => void;
  updateActiveSession: (updater: (prev: ActiveQuizSession | null) => ActiveQuizSession | null) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  importAndMerge: (remote: Partial<UserProgressState>) => void;
  resetAllProgress: () => void;
  connectAndSyncDrive: () => Promise<void>;
  triggerDriveSync: (interactive?: boolean) => Promise<void>;
  disconnectDrive: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserProgressState>(loadStoredState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => ({
    state: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle',
    message: isDrivePreviouslyConnected() ? 'Drive linked — ready to sync' : 'Local-first storage active',
    lastSyncedAt: null,
    connectedEmail: null,
  }));

  // Persist locally immediately
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Apply theme & ADHD Reading Comfort to <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const pref = state.settings.theme;
      const resolved =
        pref === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : pref;
      root.setAttribute('data-theme', resolved);
    };
    applyTheme();
    root.setAttribute('data-reading-comfort', state.settings.readingComfort ? 'true' : 'false');

    if (state.settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [state.settings.theme, state.settings.readingComfort]);

  const triggerDriveSync = useCallback(async (interactive = false) => {
    const clientId = stateRef.current.settings.googleClientId.trim();
    if (!clientId) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'offline',
        message: 'Offline — changes saved locally',
      }));
      return;
    }

    setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'Syncing with Google Drive…' }));
    try {
      const { merged, syncedAt } = await syncWithGoogleDrive(clientId, stateRef.current, interactive);
      setState(merged);
      setSyncStatus({
        state: 'synced',
        message: 'Synced to Google Drive',
        lastSyncedAt: syncedAt,
        connectedEmail: null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed';
      const needsReconnect =
        msg === 'TOKEN_EXPIRED' ||
        msg.toLowerCase().includes('consent') ||
        msg.toLowerCase().includes('interaction_required');
      setSyncStatus((prev) => ({
        ...prev,
        state: needsReconnect ? 'needs_reconnect' : 'error',
        message: needsReconnect ? 'Tap to reconnect Drive' : msg,
      }));
    }
  }, []);

  const connectAndSyncDrive = useCallback(async () => {
    await triggerDriveSync(true);
  }, [triggerDriveSync]);

  const disconnectDrive = useCallback(() => {
    disconnectGoogleDrive();
    setSyncStatus({
      state: 'idle',
      message: 'Disconnected from Google Drive (local data kept)',
      lastSyncedAt: null,
      connectedEmail: null,
    });
  }, []);

  // Debounced background sync on state edits (3 seconds)
  const syncTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!state.settings.autoSyncDrive || !state.settings.googleClientId.trim() || !isDrivePreviouslyConnected()) {
      return;
    }
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void triggerDriveSync(false);
    }, 3000);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [state.lastModifiedAt, state.settings.autoSyncDrive, state.settings.googleClientId, triggerDriveSync]);

  // Auto-sync when returning to tab or coming back online
  useEffect(() => {
    const onResume = () => {
      if (
        document.visibilityState === 'visible' &&
        navigator.onLine &&
        stateRef.current.settings.autoSyncDrive &&
        stateRef.current.settings.googleClientId.trim() &&
        isDrivePreviouslyConnected()
      ) {
        void triggerDriveSync(false);
      }
    };
    const onOffline = () => {
      setSyncStatus((prev) => ({ ...prev, state: 'offline', message: 'Offline — saved locally' }));
    };
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('online', onResume);
    window.addEventListener('offline', onOffline);
    return () => {
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('online', onResume);
      window.removeEventListener('offline', onOffline);
    };
  }, [triggerDriveSync]);

  const touchState = useCallback((updater: (prev: UserProgressState) => UserProgressState) => {
    setState((prev) => {
      const next = updater(prev);
      return { ...next, lastModifiedAt: new Date().toISOString() };
    });
  }, []);

  const setTopicStatus = useCallback(
    (topicId: string, status: TopicStatus) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.topicProgress[topicId] ?? {
          status: 'not_started',
          confidence: null,
          notes: '',
          updatedAt: now,
        };
        return {
          ...prev,
          topicProgress: {
            ...prev.topicProgress,
            [topicId]: { ...cur, status, updatedAt: now },
          },
        };
      });
    },
    [touchState],
  );

  const setTopicConfidence = useCallback(
    (topicId: string, confidence: ConfidenceLevel) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.topicProgress[topicId] ?? {
          status: 'not_started',
          confidence: null,
          notes: '',
          updatedAt: now,
        };
        return {
          ...prev,
          topicProgress: {
            ...prev.topicProgress,
            [topicId]: { ...cur, confidence, updatedAt: now },
          },
        };
      });
    },
    [touchState],
  );

  const setTopicNotes = useCallback(
    (topicId: string, notes: string) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.topicProgress[topicId] ?? {
          status: 'not_started',
          confidence: null,
          notes: '',
          updatedAt: now,
        };
        return {
          ...prev,
          topicProgress: {
            ...prev.topicProgress,
            [topicId]: { ...cur, notes, updatedAt: now },
          },
        };
      });
    },
    [touchState],
  );

  const toggleCaseRead = useCallback(
    (caseId: string, read?: boolean) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.caseProgress[caseId] ?? { read: false, notes: '', updatedAt: now };
        return {
          ...prev,
          caseProgress: {
            ...prev.caseProgress,
            [caseId]: { ...cur, read: read !== undefined ? read : !cur.read, updatedAt: now },
          },
        };
      });
    },
    [touchState],
  );

  const setCaseNotes = useCallback(
    (caseId: string, notes: string) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.caseProgress[caseId] ?? { read: false, notes: '', updatedAt: now };
        return {
          ...prev,
          caseProgress: {
            ...prev.caseProgress,
            [caseId]: { ...cur, notes, updatedAt: now },
          },
        };
      });
    },
    [touchState],
  );

  const recordAttempt = useCallback(
    (attempt: Omit<QuestionAttempt, 'id' | 'answeredAt'>) => {
      const now = new Date().toISOString();
      const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      touchState((prev) => ({
        ...prev,
        questionAttempts: [...prev.questionAttempts, { ...attempt, id, answeredAt: now }],
      }));
    },
    [touchState],
  );

  const toggleQuestionFlag = useCallback(
    (questionId: string, flagType: 'learning' | 'suspicious') => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.questionFlags[questionId] ?? {
          learning: false,
          suspicious: false,
          note: '',
          updatedAt: now,
        };
        return {
          ...prev,
          questionFlags: {
            ...prev.questionFlags,
            [questionId]: {
              ...cur,
              [flagType]: !cur[flagType],
              updatedAt: now,
            },
          },
        };
      });
    },
    [touchState],
  );

  const setQuestionFlagNote = useCallback(
    (questionId: string, note: string) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const cur = prev.questionFlags[questionId] ?? {
          learning: false,
          suspicious: false,
          note: '',
          updatedAt: now,
        };
        return {
          ...prev,
          questionFlags: {
            ...prev.questionFlags,
            [questionId]: {
              ...cur,
              note,
              updatedAt: now,
            },
          },
        };
      });
    },
    [touchState],
  );

  const setQuestionRating = useCallback(
    (questionId: string, rating: UserDifficultyRating | null) => {
      const now = new Date().toISOString();
      touchState((prev) => {
        const next = { ...(prev.questionRatings ?? {}) };
        if (rating === null) {
          delete next[questionId];
        } else {
          next[questionId] = { rating, updatedAt: now };
        }
        return {
          ...prev,
          questionRatings: next,
        };
      });
    },
    [touchState],
  );

  const setActiveSession = useCallback(
    (session: ActiveQuizSession | null) => {
      touchState((prev) => ({ ...prev, activeSession: session }));
    },
    [touchState],
  );

  const updateActiveSession = useCallback(
    (updater: (prev: ActiveQuizSession | null) => ActiveQuizSession | null) => {
      touchState((prev) => ({ ...prev, activeSession: updater(prev.activeSession) }));
    },
    [touchState],
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const now = new Date().toISOString();
      touchState((prev) => ({
        ...prev,
        settings: { ...DEFAULT_SETTINGS, ...prev.settings, ...patch, updatedAt: now },
      }));
    },
    [touchState],
  );

  const importAndMerge = useCallback((remote: Partial<UserProgressState>) => {
    setState((prev) => mergeProgressStates(prev, remote));
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = createInitialProgressState();
    setState((prev) => ({ ...fresh, settings: prev.settings }));
  }, []);

  const topicMetrics = useMemo(
    () =>
      computeAllTopicMetrics(
        syllabus,
        state.topicProgress,
        questions,
        state.questionAttempts,
        state.settings.prioritizeFicmUnique,
      ),
    [state.topicProgress, state.questionAttempts, state.settings.prioritizeFicmUnique],
  );

  const domainMetrics = useMemo(
    () => computeDomainMetrics(syllabus, state.topicProgress, questions, state.questionAttempts),
    [state.topicProgress, state.questionAttempts],
  );

  const overallReadiness = useMemo(
    () => computeOverallReadiness(syllabus, state.topicProgress, questions, state.questionAttempts),
    [state.topicProgress, state.questionAttempts],
  );

  const value: AppContextValue = {
    syllabus,
    cases,
    questions,
    state,
    topicMetrics,
    domainMetrics,
    overallReadiness,
    syncStatus,
    setTopicStatus,
    setTopicConfidence,
    setTopicNotes,
    toggleCaseRead,
    setCaseNotes,
    recordAttempt,
    toggleQuestionFlag,
    setQuestionFlagNote,
    setQuestionRating,
    setActiveSession,
    updateActiveSession,
    updateSettings,
    importAndMerge,
    resetAllProgress,
    connectAndSyncDrive,
    triggerDriveSync,
    disconnectDrive,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

// Re-export SbaOptionKey helper for convenience
export type { SbaOptionKey };
