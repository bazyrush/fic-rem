import {
  CaseItem,
  QuestionAttempt,
  QuestionDifficulty,
  SbaQuestion,
  SyllabusData,
  TopicMetrics,
  UserDifficultyRating,
  UserProgressState,
} from '../types';

export function buildProgressExportPayload(state: UserProgressState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedProgressJson(rawText: string): Partial<UserProgressState> {
  const parsed = JSON.parse(rawText) as Partial<UserProgressState>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }
  if (
    parsed.topicProgress === undefined &&
    parsed.caseProgress === undefined &&
    parsed.questionAttempts === undefined
  ) {
    throw new Error('File does not look like a FFICM SBA Hub progress backup.');
  }
  return parsed;
}

function csvCell(val: string | number | boolean | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTrackerCsv(
  syllabus: SyllabusData,
  cases: CaseItem[],
  state: UserProgressState,
  metrics: Record<string, TopicMetrics>,
): string {
  const domainMap = new Map(syllabus.domains.map((d) => [d.id, d]));
  const headers = [
    'Domain',
    'Code',
    'Topic',
    'HiLLOs',
    'FRCA Overlap',
    'Examiner Red Flag',
    'Revision Status',
    'Confidence',
    'SBA Marks Earned',
    'SBA Marks Possible',
    'SBA Accuracy %',
    'Readiness',
    'Need Score',
    'Linked FICM Cases',
    'Personal Notes',
  ];

  const rows = [headers.map(csvCell).join(',')];

  for (const topic of syllabus.topics) {
    const dom = domainMap.get(topic.domainId);
    const prog = state.topicProgress[topic.id];
    const met = metrics[topic.id];
    const linkedCases = cases
      .filter((c) => c.primaryTopicIds.includes(topic.id) || c.secondaryTopicIds.includes(topic.id))
      .map((c) => `#${c.caseNumber} ${c.title}`)
      .join(' | ');

    rows.push(
      [
        dom?.shortTitle ?? topic.domainId,
        topic.code,
        topic.title,
        topic.hilloIds.join('; '),
        topic.frcaOverlap,
        topic.examinerFlag ? 'YES' : 'No',
        prog?.status ?? 'not_started',
        prog?.confidence ?? '',
        met?.marksEarned ?? 0,
        met?.marksPossible ?? 0,
        met?.accuracyPct !== null && met?.accuracyPct !== undefined ? `${met.accuracyPct}%` : '',
        met?.readinessLabel ?? 'Unstarted',
        met?.needScore ?? 0,
        linkedCases,
        prog?.notes ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  }

  // UTF-8 BOM for clean Excel opening on Windows
  return '\uFEFF' + rows.join('\r\n');
}

export interface TierCalibrationSummary {
  totalQuestions: number;
  attemptedUnique: number;
  marksEarned: number;
  marksPossible: number;
  accuracyPct: number | null;
  userRatings: Record<UserDifficultyRating, number>;
}

export interface DifficultyCalibrationReport {
  generatedAt: string;
  summaryByTier: Record<QuestionDifficulty, TierCalibrationSummary>;
  ratedOrAttemptedQuestions: Array<{
    id: string;
    difficulty: QuestionDifficulty;
    type: 'short' | 'long';
    marks: 1 | 2;
    origin: 'ficm-case' | 'de-novo';
    attempts: number;
    latestCorrect: boolean | null;
    userRating: UserDifficultyRating | null;
    ratedAt: string | null;
  }>;
}

export function buildDifficultyCalibrationReport(
  questions: SbaQuestion[],
  state: UserProgressState,
): DifficultyCalibrationReport {
  const attemptCounts = new Map<string, number>();
  const latestByQ = new Map<string, QuestionAttempt>();
  for (const a of state.questionAttempts) {
    attemptCounts.set(a.questionId, (attemptCounts.get(a.questionId) ?? 0) + 1);
    latestByQ.set(a.questionId, a);
  }

  const makeEmptyTier = (): TierCalibrationSummary => ({
    totalQuestions: 0,
    attemptedUnique: 0,
    marksEarned: 0,
    marksPossible: 0,
    accuracyPct: null,
    userRatings: { 'too-easy': 0, fair: 0, hard: 0 },
  });

  const summaryByTier: Record<QuestionDifficulty, TierCalibrationSummary> = {
    core: makeEmptyTier(),
    standard: makeEmptyTier(),
    challenging: makeEmptyTier(),
  };

  const ratedOrAttemptedQuestions: DifficultyCalibrationReport['ratedOrAttemptedQuestions'] = [];

  for (const q of questions) {
    const tier = summaryByTier[q.difficulty];
    tier.totalQuestions += 1;

    const latest = latestByQ.get(q.id);
    if (latest) {
      tier.attemptedUnique += 1;
      tier.marksEarned += latest.marksEarned;
      tier.marksPossible += latest.marksPossible;
    }

    const ratingEntry = state.questionRatings?.[q.id];
    if (ratingEntry) {
      tier.userRatings[ratingEntry.rating] += 1;
    }

    if (latest || ratingEntry) {
      ratedOrAttemptedQuestions.push({
        id: q.id,
        difficulty: q.difficulty,
        type: q.type,
        marks: q.marks,
        origin: q.provenance?.origin ?? (q.sourceCaseId ? 'ficm-case' : 'de-novo'),
        attempts: attemptCounts.get(q.id) ?? 0,
        latestCorrect: latest ? latest.isCorrect : null,
        userRating: ratingEntry?.rating ?? null,
        ratedAt: ratingEntry?.updatedAt ?? null,
      });
    }
  }

  for (const diff of ['core', 'standard', 'challenging'] as const) {
    const tier = summaryByTier[diff];
    tier.accuracyPct =
      tier.marksPossible > 0 ? Math.round((tier.marksEarned / tier.marksPossible) * 100) : null;
  }

  return {
    generatedAt: new Date().toISOString(),
    summaryByTier,
    ratedOrAttemptedQuestions,
  };
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
