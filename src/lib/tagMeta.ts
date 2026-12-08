import { FrcaOverlap } from '../types';

export const ALL_FRCA_OVERLAPS: FrcaOverlap[] = ['ficm-unique', 'partial', 'high-frca'];

export interface TagMeta {
  label: string;
  shortMeaning: string;
  weightLabel: string;
  badgeCls: string;
  activeFilterCls: string;
}

export const FRCA_TAG_META: Record<FrcaOverlap, TagMeta> = {
  'ficm-unique': {
    label: 'FICM-Unique',
    shortMeaning:
      'Unique to Intensive Care Medicine — not covered in FRCA (highest priority for FFICM prep).',
    weightLabel: '1.45× Priority',
    badgeCls: 'bg-teal-100 text-teal-900 dark:bg-teal-900/60 dark:text-teal-200',
    activeFilterCls: 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950',
  },
  partial: {
    label: 'Partial FRCA',
    shortMeaning:
      'Shared with FRCA foundations, but tested in deeper ICU-specific context for FFICM.',
    weightLabel: '1.0× Priority',
    badgeCls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
    activeFilterCls: 'bg-amber-500 text-stone-950 dark:bg-amber-400 dark:text-slate-950',
  },
  'high-frca': {
    label: 'High FRCA',
    shortMeaning:
      'Already heavily covered in Primary/Final FRCA (unselected by default so you save time).',
    weightLabel: '0.55× Priority',
    badgeCls: 'bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-300',
    activeFilterCls: 'bg-stone-700 text-white dark:bg-slate-300 dark:text-slate-900',
  },
};

export const EXAMINER_FLAG_META: TagMeta = {
  label: 'Examiner Flag',
  shortMeaning:
    'Highlighted in the March 2024, Oct 2024 & March 2025 FICM Examiner Reports as a topic where candidates commonly lost marks.',
  weightLabel: '+12 Priority',
  badgeCls: 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200',
  activeFilterCls: 'bg-rose-700 text-white dark:bg-rose-500 dark:text-white',
};
