import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { useRetroAlert } from '../retro-alert/RetroAlertProvider';
import { useTheme } from '../theme/ThemeProvider';
import {
  createCategory,
  deleteCategory,
  ensureDefaultCategories,
  listCategories,
  MAX_PINNED_CATEGORIES,
  renameCategory,
  setCategoryPinned,
  type Category,
} from '../categories/categoryService';
import {
  deleteItem,
  listItems,
  saveItem,
  setCategoryCompletion,
  setItemArchived,
  setItemFavorite,
  updateItem,
  type SavedItemWithCategories,
} from '../items/itemService';
import { createTag, listTags, type Tag } from '../tags/tagService';
import { CategoryManager } from './CategoryManager';
import { CategoryNav, type LibraryDestination } from './CategoryNav';
import { ItemForm } from './ItemForm';
import { filterItems, type QueueFilter } from './librarySelectors';
import { ItemList } from './ItemList';
import { PixelMazeArt } from './PixelMazeArt';

export function LibraryPage() {
  const { signOut } = useAuth();
  const { confirm, notify } = useRetroAlert();
  const { theme, toggleTheme } = useTheme();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [items, setItems] = useState<SavedItemWithCategories[]>([]);
  const [destination, setDestination] = useState<LibraryDestination>('home');
  const [query, setQuery] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('active');
  const [editingItem, setEditingItem] = useState<SavedItemWithCategories | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const searchModifier = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform) ? '⌘' : 'Ctrl';

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const target = event.target;
      const isEditing = target instanceof HTMLElement && (
        target.isContentEditable || target.matches('input, textarea, select, [contenteditable="true"]')
      );
      if ((!event.ctrlKey && !event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k' || isEditing) return;
      const searchInput = searchRef.current;
      if (!searchInput) return;
      event.preventDefault();
      searchInput.focus();
    }

    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  async function handleSignOut() {
    const confirmed = await confirm({ id: 'confirm-sign-out', variant: 'warning', title: 'Lock your vault?', message: 'You will need to sign in again to open your private library.', confirmLabel: 'Sign out', cancelLabel: 'Stay' });
    if (!confirmed) return;
    try {
      await signOut();
      notify({ id: 'sign-out-success', variant: 'success', title: 'Vault locked', message: 'You have been signed out securely.', autoDismissMs: 2600 });
    } catch {
      notify({ id: 'sign-out-error', variant: 'error', title: 'Could not sign out', message: 'Your session is still active. Try signing out again.', autoDismissMs: 0 });
    }
  }

  async function refresh() {
    const [nextCategories, nextTags, nextItems] = await Promise.all([listCategories(), listTags(), listItems()]);
    setCategories(nextCategories);
    setTags(nextTags);
    setItems(nextItems);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await ensureDefaultCategories();
        const [nextCategories, nextTags, nextItems] = await Promise.all([listCategories(), listTags(), listItems()]);
        if (active) {
          setCategories(nextCategories);
          setTags(nextTags);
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

  const categoryId = destination.startsWith('category:') ? destination.slice('category:'.length) : null;
  const tagId = destination.startsWith('tag:') ? destination.slice('tag:'.length) : undefined;
  const selectedCategory = categories.find((category) => category.id === categoryId);
  const pinnedCategoryCount = categories.filter((category) => category.isPinned).length;
  const selectedTag = tags.find((tag) => tag.id === tagId);
  const isQueue = selectedCategory?.purpose === 'watch_later' || selectedCategory?.purpose === 'read_later';
  const isHome = destination === 'home';
  const isArchive = destination === 'archive';
  const isCollections = destination === 'collections';
  const isTags = destination === 'tags';
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>(categories.map((category) => [category.id, 0] as const));
    for (const item of items) {
      if (item.archivedAt) continue;
      for (const category of item.categories) counts.set(category.categoryId, (counts.get(category.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [categories, items]);
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>(tags.map((tag) => [tag.id, 0] as const));
    for (const item of items) {
      if (item.archivedAt) continue;
      for (const tag of item.tags ?? []) counts.set(tag.id, (counts.get(tag.id) ?? 0) + 1);
    }
    return counts;
  }, [items, tags]);
  const queueCounts = useMemo(() => {
    const counts = { watch_later: 0, read_later: 0 };
    for (const item of items) {
      if (item.archivedAt) continue;
      for (const category of item.categories) {
        const purpose = categories.find((entry) => entry.id === category.categoryId)?.purpose;
        if (purpose === 'watch_later' && !category.completedAt) counts.watch_later += 1;
        if (purpose === 'read_later' && !category.completedAt) counts.read_later += 1;
      }
    }
    return counts;
  }, [categories, items]);
  const activeItems = useMemo(() => items.filter((item) => !item.archivedAt), [items]);
  const visibleItems = useMemo(() => filterItems(items, categoryId, query, isQueue ? queueFilter : undefined, {
    archivedOnly: isArchive,
    favoritesOnly: destination === 'favorites',
    tagId,
  }), [categoryId, destination, isArchive, isQueue, items, query, queueFilter, tagId]);
  const recentItems = useMemo(() => [...visibleItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [visibleItems]);
  const heading = isHome ? 'Home' : destination === 'all' ? 'All Resources' : destination === 'favorites' ? 'Favorites' : isArchive ? 'Archive' : isCollections ? 'Collections' : isTags ? 'Tags' : selectedCategory?.name ?? selectedTag?.name ?? 'Your library';

  async function save(input: Parameters<typeof saveItem>[0]) {
    if (editingItem) await updateItem(editingItem.id, input);
    else await saveItem(input);
    await refresh();
    setShowForm(false);
    setEditingItem(null);
  }

  async function addCategory(name: string, isPinned = false) {
    if (isPinned && pinnedCategoryCount >= MAX_PINNED_CATEGORIES) {
      throw new Error('Unpin a collection before pinning another.');
    }
    const category = await createCategory(name, isPinned);
    setCategories((current) => [...current, category].sort((a, b) => a.name.localeCompare(b.name)));
    return category;
  }

  async function addTag(name: string) {
    const tag = await createTag(name);
    setTags((current) => [...current, tag].sort((a, b) => a.name.localeCompare(b.name)));
    return tag;
  }

  async function changeCategoryName(id: string, name: string) {
    await renameCategory(id, name);
    await refresh();
  }

  async function changeCategoryPin(id: string, isPinned: boolean) {
    if (isPinned && pinnedCategoryCount >= MAX_PINNED_CATEGORIES) return;
    try {
      const updated = await setCategoryPinned(id, isPinned);
      setCategories((current) => current.map((category) => category.id === id ? updated : category));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the sidebar pin.');
    }
  }

  function collectionCard(category: Category, index: number) {
    const pinAction = category.isPinned ? 'Unpin' : 'Pin';
    const pinLocation = category.isPinned ? 'from' : 'to';
    return <article className="collection-overview-card collection-card" data-color-index={index % 5} key={category.id}>
      <button className="collection-open-button" aria-label={`Open ${category.name}`} onClick={() => selectDestination(`category:${category.id}`)} type="button">
        <span className="collection-folder" aria-hidden="true">▰</span>
        <span><strong>{category.name}</strong><small>{categoryCounts.get(category.id) ?? 0} resources</small></span>
        <span className="collection-open-arrow" aria-hidden="true">→</span>
      </button>
      <button className="collection-pin-button" aria-label={`${pinAction} ${category.name} ${pinLocation} sidebar`} aria-pressed={category.isPinned} disabled={!category.isPinned && pinnedCategoryCount >= MAX_PINNED_CATEGORIES} title={!category.isPinned && pinnedCategoryCount >= MAX_PINNED_CATEGORIES ? 'Unpin a collection before pinning another.' : undefined} onClick={() => void changeCategoryPin(category.id, !category.isPinned)} type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3zM12 14v6" /></svg>
      </button>
    </article>;
  }

  async function removeCategory(id: string) {
    await deleteCategory(id);
    if (destination === `category:${id}`) setDestination('all');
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

  function selectDestination(next: LibraryDestination) {
    setDestination(next);
    setQueueFilter('active');
    setMobileNavOpen(false);
  }

  async function toggleCompletion(item: SavedItemWithCategories) {
    if (!categoryId) return;
    const membership = item.categories.find((category) => category.categoryId === categoryId);
    if (!membership) return;
    try {
      await setCategoryCompletion(item.id, categoryId, !membership.completedAt);
      await refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Completion could not be updated.'); }
  }

  async function toggleFavorite(item: SavedItemWithCategories) {
    try { await setItemFavorite(item.id, !item.isFavorite); await refresh(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Favorite could not be updated.'); }
  }

  async function toggleArchive(item: SavedItemWithCategories) {
    try { await setItemArchived(item.id, !item.archivedAt); await refresh(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Archive status could not be updated.'); }
  }

  if (loading) return <main className="library-loading" role="status">Opening your library…</main>;

  const itemList = (list: SavedItemWithCategories[], variant: 'standard' | 'home' = 'standard') => <ItemList
    variant={variant}
    items={list}
    selectedCategoryId={categoryId}
    queuePurpose={isQueue ? selectedCategory?.purpose ?? null : null}
    onEdit={(item) => { setEditingItem(item); setShowForm(true); }}
    onDelete={(item) => void removeItem(item)}
    onToggleCompletion={toggleCompletion}
    onToggleFavorite={toggleFavorite}
    onToggleArchive={toggleArchive}
    onSelectTag={(tag) => selectDestination(`tag:${tag.id}`)}
  />;

  return (
    <main className="library-shell">
      <a className="skip-link" href="#library-content">Skip to saved resources</a>
      <aside className={`library-sidebar${mobileNavOpen ? ' mobile-open' : ''}`}>
        <a className="brand-mark" href="#library" onClick={() => selectDestination('home')}>
          <svg aria-hidden="true" viewBox="0 0 64 64"><path d="M7 18h19l6 6h25v29H7z" /><path d="M14 12h19l5 6h20v29" /></svg>
          <span className="brand-name">RetroVault</span><span className="brand-subtitle">YOUR PRIVATE LIBRARY</span>
        </a>
        <CategoryNav categories={categories} tags={tags} categoryCounts={categoryCounts} tagCounts={tagCounts} favoriteCount={activeItems.filter((item) => item.isFavorite).length} archivedCount={items.length - activeItems.length} canPinNewCategory={pinnedCategoryCount < MAX_PINNED_CATEGORIES} destination={destination} onSelect={selectDestination} onCreateCategory={addCategory} onCreateTag={addTag} onManage={() => setShowManager(true)} />
        <div className="sidebar-footer"><span className="privacy-mark">Private library</span></div>
        <div className="sidebar-checkerboard" aria-hidden="true" />
      </aside>
      {mobileNavOpen ? <button aria-label="Close navigation" className="mobile-nav-scrim" onClick={() => setMobileNavOpen(false)} type="button" /> : null}
      <section className="library-main" id="library">
        <header className="library-topbar">
          <div className="topbar-search-group">
            <button className="mobile-menu-button" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen((open) => !open)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg><span>Browse</span></button>
            <label className="search-box"><svg className="search-symbol" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.7" /><path d="m16 16 5 5" /></svg><span className="visually-hidden">Search your library</span><input ref={searchRef} autoComplete="off" name="search" placeholder="Search titles, links, notes, collections, tags…" type="search" value={query} onChange={(event) => setQuery(event.target.value)} /><span className="search-shortcut" aria-hidden="true"><kbd>{searchModifier}</kbd><span>+</span><kbd>K</kbd></span></label>
          </div>
          <div className="topbar-actions">
            <button className="primary-button add-button" title="Add resource" onClick={() => setShowForm(true)} type="button"><span aria-hidden="true">+</span> Add resource</button>
            <button className="topbar-icon-button" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} data-tooltip={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} onClick={toggleTheme} type="button">
              {theme === 'light' ? <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.1 15.4A8.2 8.2 0 0 1 8.6 3.9 8.6 8.6 0 1 0 20.1 15.4Z" /></svg> : <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>}
            </button>
            <button className="topbar-signout-button" aria-label="Sign out" data-tooltip="Sign out" onClick={() => void handleSignOut()} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h8v18h-8" /></svg><span>Sign out</span></button>
          </div>
        </header>

        <div className="library-content" id="library-content" tabIndex={-1}>
          <div className={`library-heading-row${isHome ? ' home-heading' : ''}`}><div><h1>{isHome ? 'Your library at a glance' : heading}</h1><p className="library-subtitle">{isHome ? 'Your saved links, queues, and collections in one place.' : isArchive ? 'Archived resources stay here until you restore them.' : isCollections ? 'Browse your collections and pick up where you left off.' : 'A place for the things you want to come back to.'}</p>{isCollections && pinnedCategoryCount >= MAX_PINNED_CATEGORIES ? <p className="pin-limit-hint">5 of 5 sidebar spots used. Unpin a collection to pin another.</p> : null}</div><div className="heading-art"><PixelMazeArt /></div></div>
          {error ? <div className="library-error" role="alert"><span>{error}</span><button onClick={() => setError('')} type="button" aria-label="Dismiss error"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div> : null}

          {isHome ? <>
            <section className="library-summary home-summary" aria-label="Library overview">
              <button className="summary-card summary-card-lavender" onClick={() => selectDestination('all')} type="button"><svg className="summary-card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3.5h12v17l-6-3.8-6 3.8z" /></svg><span className="summary-card-copy"><span className="summary-value">{activeItems.length}</span><span className="summary-label">Resources</span></span></button>
              <button className="summary-card summary-card-yellow" onClick={() => selectDestination('collections')} type="button"><svg className="summary-card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M2.5 6.5h7l2 2H21v10.8H2.5z" /></svg><span className="summary-card-copy"><span className="summary-value">{categories.length}</span><span className="summary-label">Collections</span></span></button>
              <button className="summary-card summary-card-mint" onClick={() => selectDestination('tags')} type="button"><svg className="summary-card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /></svg><span className="summary-card-copy"><span className="summary-value">{tags.length}</span><span className="summary-label">Tags</span></span></button>
              <button className="summary-card summary-card-pink" onClick={() => selectDestination('favorites')} type="button"><svg className="summary-card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /></svg><span className="summary-card-copy"><span className="summary-value">{activeItems.filter((item) => item.isFavorite).length}</span><span className="summary-label">Favorites</span></span></button>
            </section>
            <div className="library-dashboard-grid home-dashboard-grid">
              <section className="library-primary home-recent" aria-label="Recently added resources"><div className="results-heading"><h2>Recently added</h2><button className="text-link" onClick={() => selectDestination('all')} type="button">All resources</button></div>{query ? <p className="search-context">Search results in your recent resources</p> : null}{recentItems.length ? itemList(recentItems.slice(0, 5), 'home') : <div className="empty-library"><h2>{query ? 'No links found' : 'Your library is ready'}</h2><p>{query ? 'Try a different word or clear your search.' : 'Save a resource and choose a collection so it is easy to find later.'}</p>{!query ? <button className="primary-button" onClick={() => setShowForm(true)} type="button">Save your first link</button> : null}</div>}</section>
              <aside className="library-utility-rail" aria-label="Quick access">
                <section className="rail-card home-queue-card"><h2>Quick access</h2>{(['watch_later', 'read_later'] as const).map((purpose) => { const category = categories.find((entry) => entry.purpose === purpose); return category ? <button className="rail-link" key={purpose} onClick={() => selectDestination(`category:${category.id}`)} type="button"><span>{category.name}</span><strong>{queueCounts[purpose]}</strong></button> : null; })}</section>
                <section className="rail-card home-collections-card"><div className="rail-card-heading"><h2>Collections</h2><button onClick={() => selectDestination('collections')} type="button">Browse</button></div>{categories.filter((category) => category.purpose === null).slice(0, 6).map((category) => <button className="rail-link" key={category.id} onClick={() => selectDestination(`category:${category.id}`)} type="button"><span>{category.name}</span><strong>{categoryCounts.get(category.id) ?? 0}</strong></button>)}{!categories.some((category) => category.purpose === null) ? <p className="rail-empty">Create a collection while adding a resource.</p> : null}</section>
              </aside>
            </div>
          </> : isCollections || isTags ? <section className="collection-overview" aria-label={isTags ? 'Your tags' : 'Your collections'}>{isCollections ? categories.map(collectionCard) : tags.map((tag, index) => <button className="collection-overview-card tag-overview-card" data-color-index={index % 5} key={tag.id} onClick={() => selectDestination(`tag:${tag.id}`)} type="button"><span className="collection-folder" aria-hidden="true">#</span><span><strong>{tag.name}</strong><small>{tagCounts.get(tag.id) ?? 0} resources</small></span><span aria-hidden="true">→</span></button>)}{isTags ? <p className="tag-overview-hint">Create tags in the sidebar or while saving a resource.</p> : <button className="collection-create-card" onClick={() => setShowManager(true)} type="button">+ Create or manage collections</button>}</section> : <section className="library-primary full-resource-list" aria-label={heading}>
            <div className="results-heading"><h2>{isQueue ? queueFilter === 'active' ? 'Still to go' : 'Completed' : selectedTag ? `Tagged ${selectedTag.name}` : isArchive ? 'Archived resources' : heading}</h2><span className="item-count">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span></div>
            {isQueue ? <div className="queue-filters" role="group" aria-label={(selectedCategory?.name ?? 'Queue') + ' items'}><button aria-pressed={queueFilter === 'active'} onClick={() => setQueueFilter('active')} type="button">To {selectedCategory?.purpose === 'watch_later' ? 'watch' : 'read'}</button><button aria-pressed={queueFilter === 'completed'} onClick={() => setQueueFilter('completed')} type="button">{selectedCategory?.purpose === 'watch_later' ? 'Watched' : 'Read'}</button></div> : null}
            {visibleItems.length ? itemList(visibleItems) : <div className="empty-library"><h2>{query ? 'No resources found' : isArchive ? 'Nothing archived' : selectedCategory || selectedTag ? 'Nothing here yet' : 'No resources yet'}</h2><p>{query ? 'Try a different word or clear your search.' : isArchive ? 'Resources you archive will be available here to restore.' : 'Save a resource and choose a collection or tag so it is easy to find later.'}</p>{!query && !isArchive ? <button className="primary-button" onClick={() => setShowForm(true)} type="button">Add a resource</button> : null}</div>}
          </section>}
        </div>
      </section>

      {showForm ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="item-form-title"><ItemForm categories={categories} canPinNewCategory={pinnedCategoryCount < MAX_PINNED_CATEGORIES} tags={tags} initialItem={editingItem ?? undefined} onSave={save} onCreateCategory={addCategory} onCreateTag={addTag} onCancel={closeForm} /></div></div> : null}
      {showManager ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowManager(false); }}><div className="modal-card" role="dialog" aria-modal="true" aria-label="Manage collections"><CategoryManager categories={categories} onRename={changeCategoryName} onDelete={removeCategory} onClose={() => setShowManager(false)} /></div></div> : null}
    </main>
  );
}
