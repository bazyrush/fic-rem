import { describe, expect, it } from 'vitest';
import { createInitialProgressState, mergeProgressStates } from '../syncMerge';

describe('mergeProgressStates', () => {
  it('merges topicProgress using newest updatedAt timestamp per topic', () => {
    const local = createInitialProgressState();
    local.topicProgress['3.1-haem'] = {
      status: 'in_progress',
      confidence: 'low',
      notes: 'old local note',
      updatedAt: '2026-12-06T09:00:00.000Z',
    };
    local.topicProgress['4.7'] = {
      status: 'done',
      confidence: 'high',
      notes: 'newer local note',
      updatedAt: '2026-12-06T12:00:00.000Z',
    };

    const remote = createInitialProgressState();
    remote.topicProgress['3.1-haem'] = {
      status: 'done',
      confidence: 'high',
      notes: 'newer remote note',
      updatedAt: '2026-12-06T11:00:00.000Z',
    };
    remote.topicProgress['4.7'] = {
      status: 'not_started',
      confidence: null,
      notes: 'stale remote note',
      updatedAt: '2026-12-06T08:00:00.000Z',
    };

    const merged = mergeProgressStates(local, remote);
    expect(merged.topicProgress['3.1-haem'].notes).toBe('newer remote note');
    expect(merged.topicProgress['3.1-haem'].status).toBe('done');
    expect(merged.topicProgress['4.7'].notes).toBe('newer local note');
    expect(merged.topicProgress['4.7'].status).toBe('done');
  });

  it('deduplicates questionAttempts by id across devices', () => {
    const local = createInitialProgressState();
    local.questionAttempts = [
      {
        id: 'att-1',
        questionId: 'q1',
        selectedOption: 'A',
        isCorrect: true,
        marksEarned: 1,
        marksPossible: 1,
        mode: 'sprint',
        answeredAt: '2026-12-06T10:00:00Z',
      },
    ];

    const remote = createInitialProgressState();
    remote.questionAttempts = [
      {
        id: 'att-1',
        questionId: 'q1',
        selectedOption: 'A',
        isCorrect: true,
        marksEarned: 1,
        marksPossible: 1,
        mode: 'sprint',
        answeredAt: '2026-12-06T10:00:00Z',
      },
      {
        id: 'att-2',
        questionId: 'q2',
        selectedOption: 'C',
        isCorrect: false,
        marksEarned: 0,
        marksPossible: 2,
        mode: 'study',
        answeredAt: '2026-12-06T10:05:00Z',
      },
    ];

    const merged = mergeProgressStates(local, remote);
    expect(merged.questionAttempts).toHaveLength(2);
    expect(merged.questionAttempts.map((a) => a.id)).toEqual(['att-1', 'att-2']);
  });

  it('merges questionFlags (learning/suspicious/note) using newest updatedAt', () => {
    const local = createInitialProgressState();
    local.questionFlags['sba-c1-01'] = {
      learning: true,
      suspicious: false,
      note: 'old',
      updatedAt: '2026-12-06T09:00:00.000Z',
    };

    const remote = createInitialProgressState();
    remote.questionFlags['sba-c1-01'] = {
      learning: true,
      suspicious: true,
      note: 'Check updated NICE dose',
      updatedAt: '2026-12-06T12:00:00.000Z',
    };

    const merged = mergeProgressStates(local, remote);
    expect(merged.questionFlags['sba-c1-01'].suspicious).toBe(true);
    expect(merged.questionFlags['sba-c1-01'].note).toBe('Check updated NICE dose');
  });

  it('merges questionRatings using newest updatedAt and tolerates missing field', () => {
    const local = createInitialProgressState();
    local.questionRatings['sba-hd-01'] = {
      rating: 'hard',
      updatedAt: '2026-12-08T08:00:00.000Z',
    };
    local.questionRatings['sba-c1-01'] = {
      rating: 'fair',
      updatedAt: '2026-12-08T10:00:00.000Z',
    };

    const remote = createInitialProgressState();
    remote.questionRatings['sba-hd-01'] = {
      rating: 'fair',
      updatedAt: '2026-12-08T11:00:00.000Z',
    };
    remote.questionRatings['sba-c1-01'] = {
      rating: 'too-easy',
      updatedAt: '2026-12-08T09:00:00.000Z',
    };

    const merged = mergeProgressStates(local, remote);
    expect(merged.questionRatings['sba-hd-01'].rating).toBe('fair');
    expect(merged.questionRatings['sba-c1-01'].rating).toBe('fair');
  });
});
