import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type RetroAlertVariant = 'success' | 'error' | 'warning' | 'info';
export type RetroAlertOptions = { id: string; variant: RetroAlertVariant; title: string; message: string; actionLabel?: string; autoDismissMs?: number };
export type RetroAlertConfirmOptions = RetroAlertOptions & { confirmLabel: string; cancelLabel: string };
type BaseOptions = RetroAlertOptions;
type ConfirmOptions = RetroAlertConfirmOptions;
type Entry = { options: BaseOptions; resolve?: (value: boolean) => void; restoreFocus?: HTMLElement | null };
type AlertApi = { notify(options: BaseOptions): void; confirm(options: ConfirmOptions): Promise<boolean> };
const AlertContext = createContext<AlertApi | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useRetroAlert() {
  const value = useContext(AlertContext);
  if (!value) throw new Error('useRetroAlert must be used within RetroAlertProvider');
  return value;
}

export function RetroAlertProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Entry[]>([]);
  const queueRef = useRef<Entry[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const active = queue[0];

  useLayoutEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const add = useCallback((entry: Entry) => {
    entry.restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQueue((current) => current.some((item) => item.options.id === entry.options.id) ? current : [...current, entry]);
  }, []);
  const notify = useCallback((options: BaseOptions) => add({ options }), [add]);
  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => add({ options, resolve })), [add]);
  const close = useCallback((result: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = undefined;
    queueRef.current[0]?.resolve?.(result);
    setQueue((current) => current.slice(1));
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!active || !dialog) return;
    previousFocus.current = active.restoreFocus ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    if (active.options.autoDismissMs && !active.resolve) {
      timer.current = setTimeout(() => close(false), active.options.autoDismissMs);
    }
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = undefined;
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      previousFocus.current?.focus();
    };
  }, [active, close]);

  return <AlertContext.Provider value={{ notify, confirm }}>
    {children}
    <dialog ref={dialogRef} className="retro-alert" aria-modal="true" aria-labelledby="retro-alert-title" aria-describedby="retro-alert-message"
      onCancel={(event) => { event.preventDefault(); close(false); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(false); }}>
      {active ? <section className={`retro-alert-card retro-alert-${active.options.variant}`}>
        <p className="retro-alert-kicker">RETROVAULT.EXE</p>
        <h2 id="retro-alert-title">{active.options.title}</h2>
        <p id="retro-alert-message" role={active.resolve ? undefined : 'status'}>{active.options.message}</p>
        <div className="retro-alert-actions">
          {active.resolve ? <button className="quiet-button" onClick={() => close(false)} type="button">{(active.options as ConfirmOptions).cancelLabel}</button> : null}
          <button autoFocus className="primary-button" onClick={() => close(true)} type="button">{active.resolve ? (active.options as ConfirmOptions).confirmLabel : active.options.actionLabel ?? 'OK'}</button>
        </div>
      </section> : null}
    </dialog>
  </AlertContext.Provider>;
}
