import { useState, type FormEvent } from 'react';
import type { Category } from '../categories/categoryService';

type CategoryCreateDialogProps = {
  onCreate(name: string, isPinned: boolean): Promise<Category>;
  onClose(): void;
  onCreated(): void;
};

export function CategoryCreateDialog({ onCreate, onClose, onCreated }: CategoryCreateDialogProps) {
  const [name, setName] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreate(value, isPinned);
      onCreated();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Collection could not be created.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section className="modal-card category-create-dialog" role="dialog" aria-modal="true" aria-labelledby="category-create-title">
        <div className="category-create-panel">
          <div className="dialog-heading">
            <h2 id="category-create-title">New collection</h2>
            <button className="icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
          </div>
          <form className="category-create-form" onSubmit={(event) => void submit(event)}>
            <label htmlFor="new-collection-name">Collection name</label>
            <input autoFocus id="new-collection-name" maxLength={60} onChange={(event) => setName(event.target.value)} placeholder="e.g. Recipes" required value={name} />
            <div className="category-create-pin-choice">
              <label className="pin-new-category">
                <input checked={isPinned} disabled={busy} onChange={(event) => setIsPinned(event.target.checked)} type="checkbox" />
                <span>Pin in sidebar</span>
              </label>
              <p className="category-create-hint">Pinned collections stay handy in your sidebar.</p>
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <div className="form-actions">
              <button className="quiet-button action-button" disabled={busy} onClick={onClose} type="button">Cancel</button>
              <button className="primary-button action-button" disabled={busy || !name.trim()} type="submit">{busy ? 'Creating…' : 'Create collection'}</button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
