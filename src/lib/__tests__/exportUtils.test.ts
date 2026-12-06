import { describe, expect, it } from 'vitest';
import { buildProgressExportPayload, buildTrackerCsv, parseImportedProgressJson } from '../exportUtils';
import { createInitialProgressState } from '../syncMerge';
import { SyllabusData } from '../../types';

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
});
