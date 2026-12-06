import React, { useEffect, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { Toggletip, TooltipWrap } from './Tooltip';
import { BREAK_QUIPS } from './Mascots';

interface FocusTimerProps {
  defaultMinutes?: 5 | 15 | 25;
  compact?: boolean;
}

export const FocusTimer: React.FC<FocusTimerProps> = ({ defaultMinutes = 5, compact = false }) => {
  const [minutes, setMinutes] = useState<5 | 15 | 25>(defaultMinutes);
  const [secondsLeft, setSecondsLeft] = useState(defaultMinutes * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (mins: 5 | 15 | 25) => {
    setMinutes(mins);
    setSecondsLeft(mins * 60);
    setRunning(false);
    setFinished(false);
  };

  const reset = () => {
    setSecondsLeft(minutes * 60);
    setRunning(false);
    setFinished(false);
  };

  const total = minutes * 60;
  const pct = Math.max(0, Math.min(100, ((total - secondsLeft) / total) * 100));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div
      className={`rounded-xl border border-stone-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 ${
        compact ? 'px-3 py-2' : 'p-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-slate-200">
          <Timer className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <span>Focus Sprint</span>
          <Toggletip
            label="About the ADHD Focus Sprint timer"
            tip="Optional gentle body-doubling timer (no jarring alarm). When the bar fills, it nudges you to stretch, hydrate, or go fuss Remi."
          />
          <span className="font-mono text-base font-semibold tabular-nums text-teal-800 dark:text-teal-300">
            {mm}:{ss}
          </span>
        </div>

        <div className="tooltip-group flex items-center gap-1.5">
          {([5, 15, 25] as const).map((m) => (
            <TooltipWrap key={m} tip={`Set gentle sprint length to ${m} minutes.`}>
              <button
                type="button"
                onClick={() => selectPreset(m)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                  minutes === m
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {m}m
              </button>
            </TooltipWrap>
          ))}
          <button
            type="button"
            onClick={() => {
              if (finished) reset();
              setRunning((r) => !r);
            }}
            className="touch-target inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="touch-target rounded-md p-1.5 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-700"
            aria-label="Reset focus timer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Calm visual progress bar */}
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
        <div
          className="h-full rounded-full bg-teal-600 transition-all duration-500 dark:bg-teal-400"
          style={{ width: `${pct}%` }}
        />
      </div>

      {finished && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-teal-800 dark:text-teal-300">
          <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{BREAK_QUIPS[minutes % BREAK_QUIPS.length]}</span>
        </p>
      )}
    </div>
  );
};
