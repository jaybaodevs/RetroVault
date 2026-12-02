import { useState, type FormEvent } from 'react';
import type { Category } from '../categories/categoryService';
import type { SaveItemInput, SavedItemWithCategories } from '../items/itemService';

type ItemFormProps = {
  categories: Category[];
  initialItem?: SavedItemWithCategories;
  onSave(input: SaveItemInput): Promise<void>;
  onCreateCategory(name: string): Promise<Category>;
  onCancel(): void;
};

export function ItemForm({ categories, initialItem, onSave, onCreateCategory, onCancel }: ItemFormProps) {
  const [url, setUrl] = useState(initialItem?.url ?? '');
  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [notes, setNotes] = useState(initialItem?.notes ?? '');
  const [categoryIds, setCategoryIds] = useState<string[]>(initialItem?.categories.map((category) => category.categoryId) ?? []);
  const [newCategory, setNewCategory] = useState('');
  const [showCategoryCreator, setShowCategoryCreator] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function toggleCategory(id: string) {
    setCategoryIds((current) => current.includes(id) ? current.filter((categoryId) => categoryId !== id) : [...current, id]);
  }

  async function createCategory() {
    setError('');
    try {
      const category = await onCreateCategory(newCategory);
      setCategoryIds((current) => [...new Set([...current, category.id])]);
      setNewCategory('');
      setShowCategoryCreator(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Category could not be created.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSave({ url, title, notes, categoryIds });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Link could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="item-form-panel" aria-labelledby="item-form-title">
      <div className="dialog-heading">
        <div><p className="eyebrow">{initialItem ? 'UPDATE YOUR LIBRARY' : 'ADD TO YOUR LIBRARY'}</p><h2 id="item-form-title">{initialItem ? 'Edit saved link' : 'Save a link'}</h2></div>
        <button className="icon-button" aria-label="Close form" onClick={onCancel} type="button">×</button>
      </div>
      <form className="item-form" onSubmit={(event) => void submit(event)}>
        <label htmlFor="item-url">Link <span className="required-mark">*</span></label>
        <input id="item-url" autoFocus autoComplete="url" inputMode="url" placeholder="https://example.com" required value={url} onChange={(event) => setUrl(event.target.value)} />
        <label htmlFor="item-title">Title <span className="optional-mark">Optional</span></label>
        <input id="item-title" maxLength={240} placeholder="Uses the site name if left blank" value={title} onChange={(event) => setTitle(event.target.value)} />
        <label htmlFor="item-notes">Notes <span className="optional-mark">Optional</span></label>
        <textarea id="item-notes" maxLength={5000} rows={3} placeholder="Why do you want to keep this?" value={notes} onChange={(event) => setNotes(event.target.value)} />
        <fieldset className="category-picker">
          <legend>Categories</legend>
          {categories.length ? categories.map((category) => (
            <label className="category-option" key={category.id}>
              <input checked={categoryIds.includes(category.id)} onChange={() => toggleCategory(category.id)} type="checkbox" />
              <span>{category.name}</span>
            </label>
          )) : <p className="muted-copy">No categories yet. Add one below.</p>}
          {showCategoryCreator ? (
            <div className="create-category-row">
              <label className="visually-hidden" htmlFor="new-category">New category name</label>
              <input id="new-category" autoFocus maxLength={60} placeholder="e.g. Recipes" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void createCategory(); } }} />
              <button className="small-button" disabled={!newCategory.trim()} onClick={() => void createCategory()} type="button">Add</button>
            </div>
          ) : (
            <button className="add-category-link" onClick={() => setShowCategoryCreator(true)} type="button">+ Create a category</button>
          )}
        </fieldset>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="form-actions">
          <button className="quiet-button action-button" onClick={onCancel} type="button">Cancel</button>
          <button className="primary-button action-button" disabled={busy} type="submit">{busy ? 'Saving…' : initialItem ? 'Save changes' : 'Save link'}</button>
        </div>
      </form>
    </section>
  );
}
