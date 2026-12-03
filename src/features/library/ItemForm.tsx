import { useState, type FormEvent } from 'react';
import type { Category } from '../categories/categoryService';
import type { SaveItemInput, SavedItemWithCategories } from '../items/itemService';
import type { Tag } from '../tags/tagService';

type ItemFormProps = {
  categories: Category[];
  canPinNewCategory?: boolean;
  tags?: Tag[];
  initialItem?: SavedItemWithCategories;
  onSave(input: SaveItemInput): Promise<void>;
  onCreateCategory(name: string, isPinned?: boolean): Promise<Category>;
  onCreateTag?(name: string): Promise<Tag>;
  onCancel(): void;
};

export function ItemForm({ categories, canPinNewCategory = true, tags = [], initialItem, onSave, onCreateCategory, onCreateTag, onCancel }: ItemFormProps) {
  const [url, setUrl] = useState(initialItem?.url ?? '');
  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [notes, setNotes] = useState(initialItem?.notes ?? '');
  const [categoryIds, setCategoryIds] = useState<string[]>(initialItem?.categories.map((category) => category.categoryId) ?? []);
  const [tagIds, setTagIds] = useState<string[]>(initialItem?.tags?.map((tag) => tag.id) ?? []);
  const [newCategory, setNewCategory] = useState('');
  const [pinNewCategory, setPinNewCategory] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [showCategoryCreator, setShowCategoryCreator] = useState(false);
  const [showTagCreator, setShowTagCreator] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function toggleCategory(id: string) {
    setCategoryIds((current) => current.includes(id) ? current.filter((categoryId) => categoryId !== id) : [...current, id]);
  }

  function toggleTag(id: string) {
    setTagIds((current) => current.includes(id) ? current.filter((tagId) => tagId !== id) : [...current, id]);
  }

  async function createCategory() {
    setError('');
    try {
      const category = pinNewCategory ? await onCreateCategory(newCategory, true) : await onCreateCategory(newCategory);
      setCategoryIds((current) => [...new Set([...current, category.id])]);
      setNewCategory('');
      setPinNewCategory(false);
      setShowCategoryCreator(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Category could not be created.');
    }
  }

  async function createTag() {
    setError('');
    try {
      if (!onCreateTag) throw new Error('Tag creation is unavailable.');
      const tag = await onCreateTag(newTag);
      setTagIds((current) => [...new Set([...current, tag.id])]);
      setNewTag('');
      setShowTagCreator(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Tag could not be created.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSave({ url, title, notes, categoryIds, tagIds });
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
        <button className="icon-button" aria-label="Close form" onClick={onCancel} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      </div>
      <form className="item-form" onSubmit={(event) => void submit(event)}>
        <label htmlFor="item-url">Link <span className="required-mark">*</span></label>
        <input id="item-url" name="url" autoFocus autoComplete="url" inputMode="url" placeholder="https://example.com" required value={url} onChange={(event) => setUrl(event.target.value)} />
        <label htmlFor="item-title">Title <span className="optional-mark">Optional</span></label>
        <input id="item-title" name="title" autoComplete="off" maxLength={240} placeholder="Uses the site name if left blank…" value={title} onChange={(event) => setTitle(event.target.value)} />
        <label htmlFor="item-notes">Notes <span className="optional-mark">Optional</span></label>
        <textarea id="item-notes" name="notes" autoComplete="off" maxLength={5000} rows={3} placeholder="Why are you saving this?…" value={notes} onChange={(event) => setNotes(event.target.value)} />
        <fieldset className="category-picker">
          <legend>Categories</legend>
          {categories.length ? categories.map((category) => (
            <label className="category-option" key={category.id}>
              <input checked={categoryIds.includes(category.id)} onChange={() => toggleCategory(category.id)} type="checkbox" />
              <span>{category.name}</span>
            </label>
          )) : <p className="muted-copy">No categories yet. Add one below.</p>}
          {showCategoryCreator ? (
            <>
              <div className="create-category-row">
                <label className="visually-hidden" htmlFor="new-category">New category name</label>
                <input id="new-category" name="new-category" autoFocus autoComplete="off" maxLength={60} placeholder="e.g. Recipes…" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void createCategory(); } }} />
                <button className="small-button" disabled={!newCategory.trim()} onClick={() => void createCategory()} type="button">Add</button>
              </div>
              <label className={`pin-new-category${!canPinNewCategory ? ' is-disabled' : ''}`}><input checked={pinNewCategory} disabled={!canPinNewCategory || busy} onChange={(event) => setPinNewCategory(event.target.checked)} type="checkbox" /><span>Pin in sidebar</span></label>
              {!canPinNewCategory ? <span className="pin-capacity-note">Sidebar full (5/5)</span> : null}
            </>
          ) : (
            <button className="add-category-link" onClick={() => setShowCategoryCreator(true)} type="button">+ Create a category</button>
          )}
        </fieldset>
        <fieldset className="category-picker tag-picker">
          <legend>Tags <span className="optional-mark">Optional</span></legend>
          {tags.length ? tags.map((tag) => (
            <label className="category-option" key={tag.id}>
              <input checked={tagIds.includes(tag.id)} onChange={() => toggleTag(tag.id)} type="checkbox" />
              <span>{tag.name}</span>
            </label>
          )) : <p className="muted-copy">No tags yet. Add one below.</p>}
          {showTagCreator ? (
            <div className="create-category-row">
              <label className="visually-hidden" htmlFor="new-tag">New tag name</label>
              <input id="new-tag" name="new-tag" autoFocus autoComplete="off" maxLength={60} placeholder="e.g. Beginner friendly…" value={newTag} onChange={(event) => setNewTag(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void createTag(); } }} />
              <button className="small-button" disabled={!newTag.trim()} onClick={() => void createTag()} type="button">Add</button>
            </div>
          ) : (
            <button className="add-category-link" onClick={() => setShowTagCreator(true)} type="button">+ Create a tag</button>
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
