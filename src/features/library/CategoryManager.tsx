import { useState } from 'react';
import type { Category } from '../categories/categoryService';

type CategoryManagerProps = {
  categories: Category[];
  onRename(id: string, name: string): Promise<void>;
  onDelete(id: string): Promise<void>;
  onClose(): void;
};

export function CategoryManager({ categories, onRename, onDelete, onClose }: CategoryManagerProps) {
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
      setError(caught instanceof Error ? caught.message : 'Category could not be renamed.');
    }
  }

  async function remove(category: Category) {
    if (!window.confirm(`Delete “${category.name}”? Saved items will stay in All Items.`)) return;
    setError('');
    try {
      await onDelete(category.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Category could not be deleted.');
    }
  }

  return (
    <section className="category-manager" aria-label="Manage categories">
      <div className="dialog-heading">
        <div><p className="eyebrow">YOUR INDEX</p><h2>Manage categories</h2></div>
        <button className="icon-button" aria-label="Close category manager" onClick={onClose} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <ul className="category-manager-list">
        {categories.map((category) => (
          <li key={category.id}>
            {editingId === category.id ? (
              <div className="rename-row">
                <label className="visually-hidden" htmlFor={`rename-${category.id}`}>Category name</label>
                <input id={`rename-${category.id}`} name="category-name" autoComplete="off" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
                <button className="small-button" onClick={() => void saveRename(category.id)} type="button">Save</button>
                <button className="small-button quiet-button" onClick={() => setEditingId(null)} type="button">Cancel</button>
              </div>
            ) : (
              <>
                <span>{category.name}</span>
                <div className="category-actions">
                  <button className="small-button quiet-button" onClick={() => { setEditingId(category.id); setName(category.name); }} type="button">Rename</button>
                  {category.purpose !== 'watch_later' && category.purpose !== 'read_later' ? (
                    <button className="small-button danger-button" onClick={() => void remove(category)} type="button">Delete</button>
                  ) : null}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="manager-note">Deleting a category leaves its saved items in All Items.</p>
    </section>
  );
}
