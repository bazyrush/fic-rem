import { describe, expect, it } from 'vitest';
import {
  buildDifficultyCalibrationReport,
  buildProgressExportPayload,
  buildTrackerCsv,
  parseImportedProgressJson,
} from '../exportUtils';
import { createInitialProgressState } from '../syncMerge';
import { SbaQuestion, SyllabusData } from '../../types';

describe('exportUtils', () => {
  it('round-trips progress JSON cleanly', () => {
    const state = createInitialProgressState();
    state.topicProgress['4.7'] = {
      status: 'done',
      confidence: 'medium',
      notes: 'Citrate toxicity check',
      updatedAt: '2026-12-06T12:00:00Z',
    };
    const json = buildProgressExportPayload(state);
    const parsed = parseImportedProgressJson(json);
    expect(parsed.topicProgress?.['4.7']?.notes).toBe('Citrate toxicity check');
  });

  it('escapes commas and quotes in Excel CSV export', () => {
    const state = createInitialProgressState();
    state.topicProgress['4.7'] = {
      status: 'in_progress',
      confidence: 'low',
      notes: 'Check "citrate", Ca2+ ratio',
      updatedAt: '2026-12-06T12:00:00Z',
    };
    const syllabus: SyllabusData = {
      version: '1',
      sourceUrl: '',
      domains: [{ id: 'D4', number: 4, title: 'D4', shortTitle: 'Organ Support', description: '' }],
      hillos: [],
      topics: [
        {
          id: '4.7',
          domainId: 'D4',
          code: '4.7',
          title: 'Renal replacement therapy',
          hilloIds: [6, 11],
          subtopics: [],
          frcaOverlap: 'ficm-unique',
          frcaRationale: '',
          examinerFlag: true,
        },
      ],
    };
    const csv = buildTrackerCsv(syllabus, [], state, {});
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Check ""citrate"", Ca2+ ratio"');
  });

  it('builds DifficultyCalibrationReport aggregating accuracy and personal ratings by tier', () => {
    const sampleQuestions: SbaQuestion[] = [
      {
        id: 'q-core',
        type: 'short',
        marks: 1,
        stem: 'Core stem',
        leadIn: 'Core leadIn?',
        options: { A: '1', B: '2', C: '3', D: '4', E: '5' },
        correctOption: 'A',
        keyTakeaway: 'K',
        explanation: 'E',
        distractorExplanations: { B: 'b', C: 'c', D: 'd', E: 'e' },
        topicIds: ['1.1'],
        sourceCaseId: null,
        examinerFlag: false,
        difficulty: 'core',
      },
      {
        id: 'q-chal',
        type: 'long',
        marks: 2,
        stem: 'Challenging stem',
        leadIn: 'Chal leadIn?',
        options: { A: '1', B: '2', C: '3', D: '4', E: '5' },
        correctOption: 'B',
        keyTakeaway: 'K',
        explanation: 'E',
        distractorExplanations: { A: 'a', C: 'c', D: 'd', E: 'e' },
        topicIds: ['4.7'],
        sourceCaseId: null,
        examinerFlag: true,
        difficulty: 'challenging',
      },
    ];
    const state = createInitialProgressState();
    state.questionAttempts = [
      {
        id: 'a1',
        questionId: 'q-core',
        selectedOption: 'A',
        isCorrect: true,
        marksEarned: 1,
        marksPossible: 1,
        mode: 'sprint',
        answeredAt: '2026-12-08T08:00:00Z',
      },
      {
        id: 'a2',
        questionId: 'q-chal',
        selectedOption: 'A',
        isCorrect: false,
        marksEarned: 0,
        marksPossible: 2,
        mode: 'sprint',
        answeredAt: '2026-12-08T08:01:00Z',
      },
    ];
    state.questionRatings = {
      'q-core': { rating: 'too-easy', updatedAt: '2026-12-08T08:00:10Z' },
      'q-chal': { rating: 'hard', updatedAt: '2026-12-08T08:01:10Z' },
    };

    const report = buildDifficultyCalibrationReport(sampleQuestions, state);
    expect(report.summaryByTier.core.accuracyPct).toBe(100);
    expect(report.summaryByTier.core.userRatings['too-easy']).toBe(1);
    expect(report.summaryByTier.challenging.accuracyPct).toBe(0);
    expect(report.summaryByTier.challenging.userRatings.hard).toBe(1);
    expect(report.summaryByTier.standard.accuracyPct).toBeNull();
    expect(report.ratedOrAttemptedQuestions).toHaveLength(2);
  });
});
