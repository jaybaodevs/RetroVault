import { useState } from 'react';
import type { Tag } from '../tags/tagService';

type TagManagerProps = {
  tags: Tag[];
  onRename(id: string, name: string): Promise<void>;
  onDelete(id: string): Promise<void>;
  onClose(): void;
};

export function TagManager({ tags, onRename, onDelete, onClose }: TagManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function saveRename(id: string) {
    setError('');
    try {
      await onRename(id, name);
      setEditingId(null);
      setName('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Tag could not be renamed.');
    }
  }

  async function remove(tag: Tag) {
    if (!window.confirm(`Delete “${tag.name}”? This removes the tag from your library.`)) return;
    setError('');
    try {
      await onDelete(tag.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Tag could not be deleted.');
    }
  }

  return (
    <section className="category-manager" aria-label="Manage tags">
      <div className="dialog-heading">
        <div><p className="eyebrow">YOUR INDEX</p><h2>Manage tags</h2></div>
        <button className="icon-button" aria-label="Close tag manager" onClick={onClose} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {tags.length ? <ul className="category-manager-list">
        {tags.map((tag) => (
          <li key={tag.id}>
            {editingId === tag.id ? (
              <div className="rename-row">
                <label className="visually-hidden" htmlFor={`rename-tag-${tag.id}`}>Tag name</label>
                <input id={`rename-tag-${tag.id}`} name="tag-name" autoComplete="off" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
                <button className="small-button" disabled={!name.trim()} onClick={() => void saveRename(tag.id)} type="button">Save</button>
                <button className="small-button quiet-button" onClick={() => setEditingId(null)} type="button">Cancel</button>
              </div>
            ) : (
              <>
                <span>{tag.name}</span>
                <div className="category-actions">
                  <button className="small-button quiet-button" onClick={() => { setEditingId(tag.id); setName(tag.name); }} type="button">Rename</button>
                  <button className="small-button danger-button" onClick={() => void remove(tag)} type="button">Delete</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul> : <p className="manager-note">No tags yet. Add a tag from here or while saving a resource.</p>}
      {tags.length ? <p className="manager-note">Deleting a tag removes that label from your library.</p> : null}
    </section>
  );
}
