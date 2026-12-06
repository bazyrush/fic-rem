import { CaseItem, SyllabusData, TopicMetrics, UserProgressState } from '../types';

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
