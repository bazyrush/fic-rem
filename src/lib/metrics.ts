import {
  DomainMetrics,
  FrcaOverlap,
  QuestionAttempt,
  SbaQuestion,
  SyllabusData,
  SyllabusTopic,
  TopicMetrics,
  TopicProgress,
} from '../types';

const STATUS_BASE: Record<string, number> = {
  not_started: 45,
  in_progress: 25,
  done: 8,
};

const CONFIDENCE_DELTA: Record<string, number> = {
  low: 20,
  medium: 8,
  high: -6,
};

const FRCA_MULTIPLIER: Record<FrcaOverlap, number> = {
  'ficm-unique': 1.45,
  partial: 1.0,
  'high-frca': 0.55,
};

/**
 * Computes per-topic weighted SBA performance (1-mark Short, 2-mark Long)
 * and a transparent priority Need Score (0-100) for Dr Grace Monnery.
 */
export function computeTopicMetrics(
  topic: SyllabusTopic,
  progress: TopicProgress | undefined,
  questions: SbaQuestion[],
  attempts: QuestionAttempt[],
  prioritizeFicmUnique: boolean,
): TopicMetrics {
  const linkedQuestions = questions.filter((q) => q.topicIds.includes(topic.id));
  const linkedQIds = new Set(linkedQuestions.map((q) => q.id));

  // Use latest attempt per question so re-attempting and mastering a topic improves metrics!
  const latestByQ = new Map<string, QuestionAttempt>();
  for (const a of attempts) {
    if (linkedQIds.has(a.questionId)) {
      latestByQ.set(a.questionId, a);
    }
  }

  let marksEarned = 0;
  let marksPossible = 0;
  for (const a of latestByQ.values()) {
    marksEarned += a.marksEarned;
    marksPossible += a.marksPossible;
  }

  const accuracyPct = marksPossible > 0 ? Math.round((marksEarned / marksPossible) * 100) : null;

  const status = progress?.status ?? 'not_started';
  const statusBase = STATUS_BASE[status] ?? 45;
  const confDelta = progress?.confidence ? (CONFIDENCE_DELTA[progress.confidence] ?? 0) : 10;

  let sbaComponent = 15;
  if (marksPossible > 0) {
    // Bayesian smoothing toward 0.60 with prior weight = 3 marks so 1 missed Q doesn't look catastrophic
    const priorWeight = 3;
    const smoothedAcc = (marksEarned + priorWeight * 0.6) / (marksPossible + priorWeight);
    sbaComponent = (1 - smoothedAcc) * 45;
  }

  let rawScore = statusBase + confDelta + sbaComponent;
  if (topic.examinerFlag && (marksPossible === 0 || (accuracyPct !== null && accuracyPct < 80))) {
    rawScore += 12;
  }

  const mult = prioritizeFicmUnique ? FRCA_MULTIPLIER[topic.frcaOverlap] : 1.0;
  const needScore = Math.max(0, Math.min(100, Math.round(rawScore * mult)));

  let readinessLabel: TopicMetrics['readinessLabel'] = 'Unstarted';
  if (status === 'not_started' && marksPossible === 0) {
    readinessLabel = 'Unstarted';
  } else if (
    (accuracyPct !== null && accuracyPct < 60) ||
    progress?.confidence === 'low' ||
    (status !== 'done' && marksPossible > 0 && (accuracyPct ?? 0) < 70)
  ) {
    readinessLabel = 'Needs Focus';
  } else if (
    status === 'done' &&
    (accuracyPct === null || accuracyPct >= 75)
  ) {
    readinessLabel = 'Strong';
  } else {
    readinessLabel = 'On Track';
  }

  return {
    topicId: topic.id,
    marksEarned,
    marksPossible,
    attemptsCount: attempts.filter((a) => linkedQIds.has(a.questionId)).length,
    uniqueQuestionsAttempted: latestByQ.size,
    totalLinkedQuestions: linkedQuestions.length,
    accuracyPct,
    needScore,
    readinessLabel,
  };
}

export function computeAllTopicMetrics(
  syllabus: SyllabusData,
  topicProgress: Record<string, TopicProgress>,
  questions: SbaQuestion[],
  attempts: QuestionAttempt[],
  prioritizeFicmUnique: boolean,
): Record<string, TopicMetrics> {
  const result: Record<string, TopicMetrics> = {};
  for (const topic of syllabus.topics) {
    result[topic.id] = computeTopicMetrics(
      topic,
      topicProgress[topic.id],
      questions,
      attempts,
      prioritizeFicmUnique,
    );
  }
  return result;
}

export function computeDomainMetrics(
  syllabus: SyllabusData,
  topicProgress: Record<string, TopicProgress>,
  questions: SbaQuestion[],
  attempts: QuestionAttempt[],
): DomainMetrics[] {
  const latestByQ = new Map<string, QuestionAttempt>();
  for (const a of attempts) {
    latestByQ.set(a.questionId, a);
  }

  return syllabus.domains.map((domain) => {
    const domTopics = syllabus.topics.filter((t) => t.domainId === domain.id);
    const domTopicIds = new Set(domTopics.map((t) => t.id));
    let completedTopics = 0;
    let inProgressTopics = 0;
    let ficmUniqueTotal = 0;
    let ficmUniqueCompleted = 0;

    for (const t of domTopics) {
      const st = topicProgress[t.id]?.status ?? 'not_started';
      if (st === 'done') completedTopics += 1;
      else if (st === 'in_progress') inProgressTopics += 1;

      if (t.frcaOverlap === 'ficm-unique') {
        ficmUniqueTotal += 1;
        if (st === 'done') ficmUniqueCompleted += 1;
      }
    }

    let marksEarned = 0;
    let marksPossible = 0;
    for (const q of questions) {
      if (q.topicIds.some((tid) => domTopicIds.has(tid))) {
        const latest = latestByQ.get(q.id);
        if (latest) {
          marksEarned += latest.marksEarned;
          marksPossible += latest.marksPossible;
        }
      }
    }

    const totalTopics = domTopics.length;
    return {
      domainId: domain.id,
      totalTopics,
      completedTopics,
      inProgressTopics,
      completionPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      marksEarned,
      marksPossible,
      accuracyPct: marksPossible > 0 ? Math.round((marksEarned / marksPossible) * 100) : null,
      ficmUniqueTotal,
      ficmUniqueCompleted,
    };
  });
}

export function computeOverallReadiness(
  syllabus: SyllabusData,
  topicProgress: Record<string, TopicProgress>,
  questions: SbaQuestion[],
  attempts: QuestionAttempt[],
) {
  const latestByQ = new Map<string, QuestionAttempt>();
  for (const a of attempts) {
    latestByQ.set(a.questionId, a);
  }

  const topicMap = new Map(syllabus.topics.map((t) => [t.id, t]));
  const totalTopics = syllabus.topics.length;
  let completedTopics = 0;
  let ficmUniqueTotal = 0;
  let ficmUniqueCompleted = 0;

  for (const t of syllabus.topics) {
    const done = topicProgress[t.id]?.status === 'done';
    if (done) completedTopics += 1;
    if (t.frcaOverlap === 'ficm-unique') {
      ficmUniqueTotal += 1;
      if (done) ficmUniqueCompleted += 1;
    }
  }

  let marksEarned = 0;
  let marksPossible = 0;
  let ficmMarksEarned = 0;
  let ficmMarksPossible = 0;

  for (const q of questions) {
    const latest = latestByQ.get(q.id);
    if (!latest) continue;
    marksEarned += latest.marksEarned;
    marksPossible += latest.marksPossible;

    const isFicmUnique = q.topicIds.some((tid) => topicMap.get(tid)?.frcaOverlap === 'ficm-unique');
    if (isFicmUnique) {
      ficmMarksEarned += latest.marksEarned;
      ficmMarksPossible += latest.marksPossible;
    }
  }

  // Questions answered in the last 7 days (non-punitive momentum)
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const attemptsThisWeek = attempts.filter((a) => Date.parse(a.answeredAt) >= sevenDaysAgo).length;

  return {
    totalTopics,
    completedTopics,
    completionPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
    ficmUniqueTotal,
    ficmUniqueCompleted,
    ficmUniqueCompletionPct:
      ficmUniqueTotal > 0 ? Math.round((ficmUniqueCompleted / ficmUniqueTotal) * 100) : 0,
    uniqueQuestionsAttempted: latestByQ.size,
    totalQuestions: questions.length,
    marksEarned,
    marksPossible,
    weightedScorePct: marksPossible > 0 ? Math.round((marksEarned / marksPossible) * 100) : null,
    ficmMarksEarned,
    ficmMarksPossible,
    ficmWeightedScorePct:
      ficmMarksPossible > 0 ? Math.round((ficmMarksEarned / ficmMarksPossible) * 100) : null,
    attemptsThisWeek,
  };
}
