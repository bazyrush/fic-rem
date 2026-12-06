/**
 * Conditionally loads `popover` and `interestfor` polyfills only when native
 * browser support is missing, applies the `popover="hint"` -> `"auto"` fallback
 * for click-opened toggletips in browsers lacking `hint`, and keeps
 * `aria-expanded` in sync on toggletip triggers via a capturing `toggle` listener.
 */
export function initTooltipSupport(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // 1. Conditional popover polyfill (feature-detect HTMLElement.prototype.popover)
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    void import('@oddbird/popover-polyfill');
  }

  // 2. Conditional interestfor polyfill (feature-detect HTMLButtonElement.prototype.interestForElement)
  if (!('interestForElement' in HTMLButtonElement.prototype)) {
    void import('interestfor');
  }

  // 3. Fallback when popover="hint" is unsupported (falls back to "manual" natively)
  const probe = document.createElement('div');
  probe.setAttribute('popover', 'hint');
  if (probe.popover !== 'hint') {
    document.addEventListener(
      'beforetoggle',
      (ev) => {
        const target = ev.target as HTMLElement | null;
        if (!target || !target.id) return;
        const newState = (ev as unknown as { newState?: string }).newState;
        const isToggletip =
          target.getAttribute('popover') === 'hint' &&
          Boolean(document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`));
        if (newState === 'open' && isToggletip) {
          target.popover = 'auto';
        }
      },
      true,
    );
  }

  // 4. Keep aria-expanded synchronised on toggletip triggers from the popover's toggle event
  document.addEventListener(
    'toggle',
    (ev) => {
      const target = ev.target as HTMLElement | null;
      if (!target || !target.id) return;
      const newState = (ev as unknown as { newState?: string }).newState;
      const expanded = newState === 'open' ? 'true' : 'false';
      const triggers = document.querySelectorAll<HTMLElement>(
        `[data-toggletip-trigger][interestfor="${CSS.escape(target.id)}"]`,
      );
      triggers.forEach((btn) => {
        btn.setAttribute('aria-expanded', expanded);
      });
    },
    true,
  );
}
