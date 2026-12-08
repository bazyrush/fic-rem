import { describe, expect, it } from 'vitest';
import { computeDomainMetrics, computeOverallReadiness, computeTopicMetrics } from '../metrics';
import { QuestionAttempt, SbaQuestion, SyllabusData, SyllabusTopic } from '../../types';

const mockTopics: SyllabusTopic[] = [
  {
    id: '3.1-haem',
    domainId: 'D3',
    code: '3.1d',
    title: 'Haematology ICU (TTP/HLH)',
    hilloIds: [5, 6],
    subtopics: ['TTP', 'HLH'],
    frcaOverlap: 'ficm-unique',
    frcaRationale: 'FICM unique',
    examinerFlag: true,
    examinerNote: 'Iron studies',
  },
  {
    id: '5.2',
    domainId: 'D5',
    code: '5.2',
    title: 'Emergency airway',
    hilloIds: [5, 10],
    subtopics: ['RSI'],
    frcaOverlap: 'high-frca',
    frcaRationale: 'Core FRCA',
    examinerFlag: false,
  },
];

const mockSyllabus: SyllabusData = {
  version: 'test',
  sourceUrl: 'https://ficm.ac.uk',
  domains: [
    { id: 'D3', number: 3, title: 'Domain 3', shortTitle: 'Disease Mgmt', description: '' },
    { id: 'D5', number: 5, title: 'Domain 5', shortTitle: 'Procedures', description: '' },
  ],
  hillos: [],
  topics: mockTopics,
};

const mockQuestions: SbaQuestion[] = [
  {
    id: 'q1',
    type: 'short',
    marks: 1,
    stem: 'Short',
    leadIn: 'Q1?',
    options: { A: '1', B: '2', C: '3', D: '4', E: '5' },
    correctOption: 'A',
    keyTakeaway: 'K',
    explanation: 'E',
    distractorExplanations: { B: 'b', C: 'c', D: 'd', E: 'e' },
    topicIds: ['3.1-haem'],
    sourceCaseId: null,
    examinerFlag: true,
    difficulty: 'standard',
  },
  {
    id: 'q2',
    type: 'long',
    marks: 2,
    stem: 'Long',
    leadIn: 'Q2?',
    options: { A: '1', B: '2', C: '3', D: '4', E: '5' },
    correctOption: 'B',
    keyTakeaway: 'K',
    explanation: 'E',
    distractorExplanations: { A: 'a', C: 'c', D: 'd', E: 'e' },
    topicIds: ['3.1-haem'],
    sourceCaseId: null,
    examinerFlag: true,
    difficulty: 'challenging',
  },
];

describe('computeTopicMetrics', () => {
  it('applies 1-mark and 2-mark weighted scoring', () => {
    const attempts: QuestionAttempt[] = [
      {
        id: 'a1',
        questionId: 'q1',
        selectedOption: 'A',
        isCorrect: true,
        marksEarned: 1,
        marksPossible: 1,
        mode: 'sprint',
        answeredAt: '2026-12-06T10:00:00Z',
      },
      {
        id: 'a2',
        questionId: 'q2',
        selectedOption: 'A',
        isCorrect: false,
        marksEarned: 0,
        marksPossible: 2,
        mode: 'sprint',
        answeredAt: '2026-12-06T10:01:00Z',
      },
    ];

    const m = computeTopicMetrics(mockTopics[0], undefined, mockQuestions, attempts, true);
    expect(m.marksEarned).toBe(1);
    expect(m.marksPossible).toBe(3);
    expect(m.accuracyPct).toBe(33);
    expect(m.readinessLabel).toBe('Needs Focus');
  });

  it('uses latest attempt when a question is retried and mastered', () => {
    const attempts: QuestionAttempt[] = [
      {
        id: 'a1',
        questionId: 'q2',
        selectedOption: 'A',
        isCorrect: false,
        marksEarned: 0,
        marksPossible: 2,
        mode: 'sprint',
        answeredAt: '2026-12-06T10:00:00Z',
      },
      {
        id: 'a2',
        questionId: 'q2',
        selectedOption: 'B',
        isCorrect: true,
        marksEarned: 2,
        marksPossible: 2,
        mode: 'study',
        answeredAt: '2026-12-06T10:05:00Z',
      },
    ];

    const m = computeTopicMetrics(
      mockTopics[0],
      { status: 'done', confidence: 'high', notes: '', updatedAt: '2026-12-06T10:05:00Z' },
      mockQuestions,
      attempts,
      true,
    );
    expect(m.marksEarned).toBe(2);
    expect(m.marksPossible).toBe(2);
    expect(m.accuracyPct).toBe(100);
    expect(m.readinessLabel).toBe('Strong');
  });

  it('prioritises FICM-unique topics higher than High-FRCA topics when enabled', () => {
    const ficmMetric = computeTopicMetrics(mockTopics[0], undefined, mockQuestions, [], true);
    const frcaMetric = computeTopicMetrics(mockTopics[1], undefined, mockQuestions, [], true);
    expect(ficmMetric.needScore).toBeGreaterThan(frcaMetric.needScore);
  });

  it('computes domain and overall readiness splits', () => {
    const prog = {
      '3.1-haem': {
        status: 'done' as const,
        confidence: 'medium' as const,
        notes: '',
        updatedAt: '2026-12-06T10:00:00Z',
      },
    };
    const doms = computeDomainMetrics(mockSyllabus, prog, mockQuestions, []);
    expect(doms[0].completedTopics).toBe(1);
    expect(doms[0].completionPct).toBe(100);
    expect(doms[1].completedTopics).toBe(0);

    const overall = computeOverallReadiness(mockSyllabus, prog, mockQuestions, []);
    expect(overall.ficmUniqueTotal).toBe(1);
    expect(overall.ficmUniqueCompleted).toBe(1);
    expect(overall.ficmUniqueCompletionPct).toBe(100);
    expect(overall.completionPct).toBe(50);
  });
});
