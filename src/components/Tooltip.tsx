import React, { useId } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipWrapProps {
  tip: React.ReactNode;
  children: React.ReactElement<Record<string, unknown>>;
  rich?: boolean;
}

/**
 * Attaches an accessible `popover="hint"` hover/focus tooltip (`interestfor` +
 * `aria-describedby`) to an interactive action control (`<button>` or `<a>`).
 */
export const TooltipWrap: React.FC<TooltipWrapProps> = ({ tip, children, rich = false }) => {
  const rawId = useId();
  const id = `tip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const existingDescribedBy = children.props['aria-describedby'] as string | undefined;
  const mergedDescribedBy = existingDescribedBy ? `${existingDescribedBy} ${id}` : id;

  const cloned = React.cloneElement(children, {
    interestfor: id,
    'aria-describedby': mergedDescribedBy,
  });

  return (
    <>
      {cloned}
      <div
        id={id}
        role="tooltip"
        {...({ popover: 'hint' } as Record<string, string>)}
        className={`app-tooltip ${rich ? 'app-tooltip-rich' : ''}`}
      >
        {tip}
      </div>
    </>
  );
};

interface ToggletipProps {
  label: string;
  tip: React.ReactNode;
  className?: string;
}

/**
 * Explicit `?` toggletip button for supplemental explanations — opens on hover,
 * keyboard focus, long-press (`interestfor`), AND click/tap (`popovertarget="show"`).
 */
export const Toggletip: React.FC<ToggletipProps> = ({ label, tip, className = '' }) => {
  const rawId = useId();
  const id = `toggletip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <>
      <button
        type="button"
        data-toggletip-trigger="true"
        aria-expanded="false"
        aria-label={label}
        {...({
          interestfor: id,
          popovertarget: id,
          popovertargetaction: 'show',
        } as Record<string, string>)}
        className={`toggletip-btn inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-200/70 hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-teal-300 ${className}`}
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div
        id={id}
        role="tooltip"
        {...({ popover: 'hint' } as Record<string, string>)}
        className="app-tooltip app-tooltip-rich"
      >
        {tip}
      </div>
    </>
  );
};

interface InfoBadgeProps {
  tip: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Interactive badge (`FICM-Unique`, `Examiner Flag`, `SBA Score`, etc.) that
 * reveals its full clinical/scoring rationale on hover, focus, or tap.
 */
export const InfoBadge: React.FC<InfoBadgeProps> = ({ tip, className = '', children }) => {
  const rawId = useId();
  const id = `badge-tip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <>
      <button
        type="button"
        data-toggletip-trigger="true"
        aria-expanded="false"
        {...({
          interestfor: id,
          popovertarget: id,
          popovertargetaction: 'show',
        } as Record<string, string>)}
        className={`cursor-help transition hover:brightness-95 ${className}`}
      >
        {children}
      </button>
      <div
        id={id}
        role="tooltip"
        {...({ popover: 'hint' } as Record<string, string>)}
        className="app-tooltip app-tooltip-rich"
      >
        {tip}
      </div>
    </>
  );
};
