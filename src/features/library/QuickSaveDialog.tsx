import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

export function QuickSaveDialog({ bookmarklet, onClose }: { bookmarklet: string; onClose(): void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copyStatus, setCopyStatus] = useState('The page URL and title stay in the browser until you save or cancel.');

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);

  async function copyBookmarklet() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.');
      await navigator.clipboard.writeText(bookmarklet);
      setCopyStatus('Copied. Create a bookmark and paste this into its address field.');
    } catch {
      codeRef.current?.focus();
      codeRef.current?.select();
      setCopyStatus('Clipboard access was blocked. The code is selected; copy it with Ctrl+C or ⌘C.');
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled)')];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  return <div className="modal-backdrop quick-save-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="modal-card quick-save-dialog" role="dialog" aria-modal="true" aria-labelledby="quick-save-title" onKeyDown={handleKeyDown}>
      <div className="quick-save-dialog-heading">
        <div><p className="eyebrow">BROWSER TOOL</p><h2 id="quick-save-title">QUICK SAVE</h2></div>
        <button ref={closeRef} className="icon-button" aria-label="Close Quick Save setup" onClick={onClose} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      </div>
      <p className="quick-save-intro">Save the page you are viewing to RetroVault with one bookmark.</p>
      <ol className="quick-save-steps">
        <li>Copy the bookmarklet code below.</li>
        <li>Create a browser bookmark named <strong>Save to RetroVault</strong>.</li>
        <li>Paste the code into the bookmark’s address or URL field and save it.</li>
        <li>While viewing a page, select that bookmark to open its link in RetroVault.</li>
      </ol>
      <label className="quick-save-code-label" htmlFor="quick-save-bookmarklet">Bookmarklet code</label>
      <textarea ref={codeRef} id="quick-save-bookmarklet" className="quick-save-code" readOnly spellCheck={false} value={bookmarklet} onFocus={(event) => event.currentTarget.select()} />
      <p className="quick-save-copy-status" role="status" aria-live="polite">{copyStatus}</p>
      <div className="quick-save-actions"><button className="quiet-button" onClick={onClose} type="button">Close</button><button className="primary-button" onClick={() => void copyBookmarklet()} type="button">Copy bookmarklet</button></div>
    </section>
  </div>;
}
