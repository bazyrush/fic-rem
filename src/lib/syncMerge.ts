import {
  ActiveQuizSession,
  AppSettings,
  CaseProgress,
  QuestionAttempt,
  QuestionFlagEntry,
  QuestionRatingEntry,
  TopicProgress,
  UserProgressState,
} from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  userName: 'Dr Grace Monnery',
  theme: 'light',
  readingComfort: false,
  doggoMode: true,
  hideHighFrcaByDefault: true,
  prioritizeFicmUnique: true,
  googleClientId: (import.meta.env?.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '',
  autoSyncDrive: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export function createInitialProgressState(): UserProgressState {
  return {
    schemaVersion: 1,
    topicProgress: {},
    caseProgress: {},
    questionAttempts: [],
    questionFlags: {},
    questionRatings: {},
    activeSession: null,
    settings: { ...DEFAULT_SETTINGS },
    lastModifiedAt: new Date().toISOString(),
  };
}

function isNewer(a?: string, b?: string): boolean {
  if (!a) return false;
  if (!b) return true;
  return Date.parse(a) > Date.parse(b);
}

export function mergeProgressStates(
  local: UserProgressState,
  remote: Partial<UserProgressState> | null | undefined,
): UserProgressState {
  if (!remote || typeof remote !== 'object') return local;

  const topicProgress: Record<string, TopicProgress> = { ...local.topicProgress };
  if (remote.topicProgress) {
    for (const [id, rVal] of Object.entries(remote.topicProgress)) {
      const lVal = topicProgress[id];
      if (!lVal || isNewer(rVal.updatedAt, lVal.updatedAt)) {
        topicProgress[id] = rVal;
      }
    }
  }

  const caseProgress: Record<string, CaseProgress> = { ...local.caseProgress };
  if (remote.caseProgress) {
    for (const [id, rVal] of Object.entries(remote.caseProgress)) {
      const lVal = caseProgress[id];
      if (!lVal || isNewer(rVal.updatedAt, lVal.updatedAt)) {
        caseProgress[id] = rVal;
      }
    }
  }

  // Deduplicate attempts by attempt ID, preserving chronological order
  const attemptMap = new Map<string, QuestionAttempt>();
  for (const a of local.questionAttempts ?? []) {
    attemptMap.set(a.id, a);
  }
  for (const a of remote.questionAttempts ?? []) {
    if (a && a.id && !attemptMap.has(a.id)) {
      attemptMap.set(a.id, a);
    }
  }
  const questionAttempts = Array.from(attemptMap.values()).sort(
    (a, b) => Date.parse(a.answeredAt) - Date.parse(b.answeredAt),
  );

  const questionFlags: Record<string, QuestionFlagEntry> = { ...(local.questionFlags ?? {}) };
  if (remote.questionFlags) {
    for (const [id, rVal] of Object.entries(remote.questionFlags)) {
      const lVal = questionFlags[id];
      if (!lVal || isNewer(rVal.updatedAt, lVal.updatedAt)) {
        questionFlags[id] = rVal;
      }
    }
  }

  const questionRatings: Record<string, QuestionRatingEntry> = { ...(local.questionRatings ?? {}) };
  if (remote.questionRatings) {
    for (const [id, rVal] of Object.entries(remote.questionRatings)) {
      const lVal = questionRatings[id];
      if (!lVal || isNewer(rVal.updatedAt, lVal.updatedAt)) {
        questionRatings[id] = rVal;
      }
    }
  }

  let activeSession: ActiveQuizSession | null = local.activeSession;
  if (remote.activeSession) {
    if (!activeSession || isNewer(remote.activeSession.updatedAt, activeSession.updatedAt)) {
      activeSession = remote.activeSession;
    }
  }

  const settings: AppSettings =
    remote.settings && isNewer(remote.settings.updatedAt, local.settings.updatedAt)
      ? { ...DEFAULT_SETTINGS, ...remote.settings }
      : { ...DEFAULT_SETTINGS, ...local.settings };

  const lastModifiedAt = isNewer(remote.lastModifiedAt, local.lastModifiedAt)
    ? remote.lastModifiedAt!
    : local.lastModifiedAt;

  return {
    schemaVersion: 1,
    topicProgress,
    caseProgress,
    questionAttempts,
    questionFlags,
    questionRatings,
    activeSession,
    settings,
    lastModifiedAt,
  };
}
