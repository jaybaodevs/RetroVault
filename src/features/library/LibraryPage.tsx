import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import {
  createCategory,
  deleteCategory,
  ensureDefaultCategories,
  listCategories,
  renameCategory,
  type Category,
} from '../categories/categoryService';
import {
  deleteItem,
  listItems,
  saveItem,
  setCategoryCompletion,
  updateItem,
  type SavedItemWithCategories,
} from '../items/itemService';
import { CategoryManager } from './CategoryManager';
import { CategoryNav } from './CategoryNav';
import { ItemForm } from './ItemForm';
import { filterItems, type QueueFilter } from './librarySelectors';
import { ItemList } from './ItemList';

export function LibraryPage() {
  const { signOut } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<SavedItemWithCategories[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('active');
  const [editingItem, setEditingItem] = useState<SavedItemWithCategories | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function refresh() {
    const [nextCategories, nextItems] = await Promise.all([listCategories(), listItems()]);
    setCategories(nextCategories);
    setItems(nextItems);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await ensureDefaultCategories();
        const [nextCategories, nextItems] = await Promise.all([listCategories(), listItems()]);
        if (active) {
          setCategories(nextCategories);
          setItems(nextItems);
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : 'Your library could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, []);

  const selectedCategory = categories.find((category) => category.id === selectedCategoryId);
  const isQueue = selectedCategory?.purpose === 'watch_later' || selectedCategory?.purpose === 'read_later';
  const visibleItems = useMemo(
    () => filterItems(items, selectedCategoryId, query, isQueue ? queueFilter : undefined),
    [items, isQueue, query, queueFilter, selectedCategoryId],
  );

  async function save(input: Parameters<typeof saveItem>[0]) {
    if (editingItem) await updateItem(editingItem.id, input);
    else await saveItem(input);
    await refresh();
    setShowForm(false);
    setEditingItem(null);
  }

  async function addCategory(name: string) {
    const category = await createCategory(name);
    setCategories((current) => [...current, category].sort((a, b) => a.name.localeCompare(b.name)));
    return category;
  }

  async function changeCategoryName(id: string, name: string) {
    await renameCategory(id, name);
    await refresh();
  }

  async function removeCategory(id: string) {
    await deleteCategory(id);
    if (selectedCategoryId === id) setSelectedCategoryId(null);
    await refresh();
  }

  async function removeItem(item: SavedItemWithCategories) {
    if (!window.confirm(`Delete “${item.title}” from your library?`)) return;
    try {
      await deleteItem(item.id);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Saved link could not be deleted.');
    }
  }

  function closeForm() {
    setShowForm(false);
    setEditingItem(null);
  }

  function selectCategory(id: string | null) {
    setSelectedCategoryId(id);
    setQueueFilter('active');
    setMobileNavOpen(false);
  }

  async function toggleCompletion(item: SavedItemWithCategories) {
    if (!selectedCategoryId) return;
    const membership = item.categories.find((category) => category.categoryId === selectedCategoryId);
    if (!membership) return;
    try {
      await setCategoryCompletion(item.id, selectedCategoryId, !membership.completedAt);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Completion could not be updated.');
    }
  }

  if (loading) return <main className="library-loading" role="status">Opening your library…</main>;

  return (
    <main className="library-shell">
      <aside className={`library-sidebar${mobileNavOpen ? ' mobile-open' : ''}`}>
        <a className="brand-mark" href="#library" onClick={() => selectCategory(null)}><span className="brand-symbol">R</span><span>RetroVault</span></a>
        <CategoryNav categories={categories} selectedCategoryId={selectedCategoryId} onSelect={selectCategory} onManage={() => setShowManager(true)} />
        <div className="sidebar-footer"><span className="privacy-mark">Private library</span><button className="signout-link" onClick={() => void signOut()} type="button">Sign out</button></div>
      </aside>
      {mobileNavOpen ? <button aria-label="Close navigation" className="mobile-nav-scrim" onClick={() => setMobileNavOpen(false)} type="button" /> : null}
      <section className="library-main" id="library">
        <header className="library-topbar">
          <button className="mobile-menu-button" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen((open) => !open)} type="button">Categories</button>
          <label className="search-box">
            <span className="search-symbol" aria-hidden="true">⌕</span>
            <span className="visually-hidden">Search your library</span>
            <input placeholder="Search your library" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <button className="primary-button add-button" onClick={() => setShowForm(true)} type="button"><span aria-hidden="true">+</span> Add link</button>
        </header>

        <div className="library-content">
          <div className="library-heading-row">
            <div>
              <p className="library-context">YOUR PERSONAL INDEX</p>
              <h1>{selectedCategory?.name ?? 'All items'}</h1>
              <p className="library-subtitle">A place for the things you want to come back to.</p>
            </div>
            <span className="item-count">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span>
          </div>

          {error ? <div className="library-error" role="alert"><span>{error}</span><button onClick={() => setError('')} type="button" aria-label="Dismiss error">×</button></div> : null}

          {isQueue ? (
            <div className="queue-filters" role="group" aria-label={`${selectedCategory?.name} items`}>
              <button aria-pressed={queueFilter === 'active'} onClick={() => setQueueFilter('active')} type="button">To {selectedCategory?.purpose === 'watch_later' ? 'watch' : 'read'}</button>
              <button aria-pressed={queueFilter === 'completed'} onClick={() => setQueueFilter('completed')} type="button">{selectedCategory?.purpose === 'watch_later' ? 'Watched' : 'Read'}</button>
            </div>
          ) : null}

          {visibleItems.length ? (
            <ItemList
              items={visibleItems}
              selectedCategoryId={selectedCategoryId}
              queuePurpose={isQueue ? selectedCategory?.purpose ?? null : null}
              onEdit={(item) => { setEditingItem(item); setShowForm(true); }}
              onDelete={(item) => void removeItem(item)}
              onToggleCompletion={toggleCompletion}
            />
          ) : (
            <div className="empty-library">
              <div className="empty-mark" aria-hidden="true">↳</div>
              <h2>{query ? 'No links found' : selectedCategory ? `Nothing in ${selectedCategory.name} yet` : 'Your library is ready'}</h2>
              <p>{query ? 'Try a different word or clear your search.' : 'Save a link and choose a category so it is easy to find later.'}</p>
              {!query ? <button className="primary-button" onClick={() => setShowForm(true)} type="button">Save your first link</button> : null}
            </div>
          )}
        </div>
      </section>

      {showForm ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}><div className="modal-card" role="dialog" aria-modal="true"><ItemForm categories={categories} initialItem={editingItem ?? undefined} onSave={save} onCreateCategory={addCategory} onCancel={closeForm} /></div></div> : null}
      {showManager ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowManager(false); }}><div className="modal-card" role="dialog" aria-modal="true"><CategoryManager categories={categories} onRename={changeCategoryName} onDelete={removeCategory} onClose={() => setShowManager(false)} /></div></div> : null}
    </main>
  );
}
