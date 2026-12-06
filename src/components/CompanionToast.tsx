import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { ByronAvatar, RemiAvatar } from './Mascots';

export interface CompanionCheer {
  id: number;
  who: 'remi' | 'byron';
  message: string;
}

interface CompanionToastProps {
  cheer: CompanionCheer | null;
  onDismiss: () => void;
}

export const CompanionToast: React.FC<CompanionToastProps> = ({ cheer, onDismiss }) => {
  useEffect(() => {
    if (!cheer) return;
    const t = window.setTimeout(onDismiss, 4800);
    return () => window.clearTimeout(t);
  }, [cheer, onDismiss]);

  if (!cheer) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 z-40 flex max-w-sm items-center gap-3 rounded-2xl border border-amber-300 bg-white/95 p-3 shadow-lg backdrop-blur-xs lg:bottom-5 dark:border-amber-700 dark:bg-slate-800/95"
    >
      {cheer.who === 'remi' ? (
        <RemiAvatar mood="happy" size={44} className="shrink-0" />
      ) : (
        <ByronAvatar mood="mildly-impressed" size={44} className="shrink-0" />
      )}
      <div className="min-w-0 flex-1 text-xs">
        <p className="font-bold text-teal-800 dark:text-teal-300">
          {cheer.who === 'remi' ? 'Remi cheers:' : 'Byron chimes in:'}
        </p>
        <p className="mt-0.5 leading-snug text-stone-700 dark:text-slate-200">{cheer.message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss cheer"
        className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-slate-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
