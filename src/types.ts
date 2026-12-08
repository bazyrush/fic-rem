export type FrcaOverlap = 'ficm-unique' | 'partial' | 'high-frca';

export type TopicStatus = 'not_started' | 'in_progress' | 'done';

export type ConfidenceLevel = 'low' | 'medium' | 'high' | null;

export interface SyllabusDomain {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
}

export interface HilloItem {
  id: number;
  number: number;
  category: 'generic' | 'clinical';
  title: string;
}

export interface SyllabusTopic {
  id: string;
  domainId: string;
  code: string;
  title: string;
  hilloIds: number[];
  subtopics: string[];
  frcaOverlap: FrcaOverlap;
  frcaRationale: string;
  examinerFlag: boolean;
  examinerNote?: string;
}

export interface SyllabusData {
  version: string;
  sourceUrl: string;
  domains: SyllabusDomain[];
  hillos: HilloItem[];
  topics: SyllabusTopic[];
}

export interface CaseItem {
  id: string;
  caseNumber: string;
  sortOrder: number;
  title: string;
  publishDate: string;
  authors: string;
  url: string;
  keywords: string[];
  sectionHeadings: string[];
  clinicalSummary: string;
  keyTakeHomes: string[];
  primaryTopicIds: string[];
  secondaryTopicIds: string[];
  frcaOverlap: FrcaOverlap;
}

export type SbaOptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export type QuestionDifficulty = 'core' | 'standard' | 'challenging';

export type UserDifficultyRating = 'too-easy' | 'fair' | 'hard';

export interface QuestionRatingEntry {
  rating: UserDifficultyRating;
  updatedAt: string;
}

export interface ClinicalDataRow {
  label: string;
  value: string;
  flag?: 'high' | 'low' | 'normal';
}

export interface QuestionReference {
  title: string;
  url: string;
}

export interface QuestionProvenance {
  origin: 'ficm-case' | 'de-novo';
  derivationNote: string;
  references: QuestionReference[];
}

export interface SbaQuestion {
  id: string;
  type: 'short' | 'long';
  marks: 1 | 2;
  stem: string;
  clinicalData?: ClinicalDataRow[];
  leadIn: string;
  options: Record<SbaOptionKey, string>;
  correctOption: SbaOptionKey;
  keyTakeaway: string;
  explanation: string;
  distractorExplanations: Partial<Record<SbaOptionKey, string>>;
  topicIds: string[];
  sourceCaseId: string | null;
  examinerFlag: boolean;
  provenance?: QuestionProvenance;
  difficulty: QuestionDifficulty;
  difficultyRationale?: string;
}

export interface TopicProgress {
  status: TopicStatus;
  confidence: ConfidenceLevel;
  notes: string;
  updatedAt: string;
}

export interface CaseProgress {
  read: boolean;
  notes: string;
  updatedAt: string;
}

export interface QuestionAttempt {
  id: string;
  questionId: string;
  selectedOption: SbaOptionKey;
  isCorrect: boolean;
  marksEarned: number;
  marksPossible: 1 | 2;
  mode: 'study' | 'sprint' | 'mock';
  answeredAt: string;
}

export interface ActiveQuizSession {
  id: string;
  mode: 'study' | 'sprint' | 'mock';
  title: string;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, SbaOptionKey>;
  submitted: Record<string, boolean>;
  crossedOut: Record<string, SbaOptionKey[]>;
  flagged: Record<string, boolean>;
  timeLimitSeconds: number | null;
  elapsedSeconds: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface AppSettings {
  userName: string;
  theme: ThemePreference;
  readingComfort: boolean;
  doggoMode: boolean;
  hideHighFrcaByDefault: boolean;
  prioritizeFicmUnique: boolean;
  googleClientId: string;
  autoSyncDrive: boolean;
  updatedAt: string;
}

export interface QuestionFlagEntry {
  learning: boolean;
  suspicious: boolean;
  note: string;
  updatedAt: string;
}

export interface UserProgressState {
  schemaVersion: number;
  topicProgress: Record<string, TopicProgress>;
  caseProgress: Record<string, CaseProgress>;
  questionAttempts: QuestionAttempt[];
  questionFlags: Record<string, QuestionFlagEntry>;
  questionRatings: Record<string, QuestionRatingEntry>;
  activeSession: ActiveQuizSession | null;
  settings: AppSettings;
  lastModifiedAt: string;
}

export interface TopicMetrics {
  topicId: string;
  marksEarned: number;
  marksPossible: number;
  attemptsCount: number;
  uniqueQuestionsAttempted: number;
  totalLinkedQuestions: number;
  accuracyPct: number | null;
  needScore: number;
  readinessLabel: 'Strong' | 'On Track' | 'Needs Focus' | 'Unstarted';
}

export interface DomainMetrics {
  domainId: string;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  completionPct: number;
  marksEarned: number;
  marksPossible: number;
  accuracyPct: number | null;
  ficmUniqueTotal: number;
  ficmUniqueCompleted: number;
}

export interface SyncStatus {
  state: 'idle' | 'syncing' | 'synced' | 'offline' | 'needs_reconnect' | 'error';
  message: string;
  lastSyncedAt: string | null;
  connectedEmail: string | null;
}
