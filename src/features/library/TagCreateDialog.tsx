import { useState, type FormEvent } from 'react';
import type { Tag } from '../tags/tagService';

type TagCreateDialogProps = {
  onCreate(name: string): Promise<Tag>;
  onClose(): void;
  onCreated(): void;
};

export function TagCreateDialog({ onCreate, onClose, onCreated }: TagCreateDialogProps) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreate(value);
      onCreated();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Tag could not be created.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section className="modal-card category-create-dialog" role="dialog" aria-modal="true" aria-labelledby="tag-create-title">
        <div className="category-create-panel">
          <div className="dialog-heading">
            <h2 id="tag-create-title">New tag</h2>
            <button className="icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
          </div>
          <form className="category-create-form" onSubmit={(event) => void submit(event)}>
            <label htmlFor="new-tag-name">Tag name</label>
            <input autoFocus id="new-tag-name" maxLength={60} onChange={(event) => setName(event.target.value)} placeholder="e.g. AI Skill" required value={name} />
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <div className="form-actions">
              <button className="quiet-button action-button" disabled={busy} onClick={onClose} type="button">Cancel</button>
              <button className="primary-button action-button" disabled={busy || !name.trim()} type="submit">{busy ? 'Creating…' : 'Create tag'}</button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
