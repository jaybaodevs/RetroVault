import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { useRetroAlert } from '../retro-alert/RetroAlertProvider';
import { useTheme } from '../theme/ThemeProvider';
import {
  createCategory,
  deleteCategory,
  ensureDefaultCategories,
  listCategories,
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
import { createTag, deleteTag, listTags, renameTag, setTagPinned, type Tag } from '../tags/tagService';
import { CategoryManager } from './CategoryManager';
import { TagManager } from './TagManager';
import { CategoryCreateDialog } from './CategoryCreateDialog';
import { TagCreateDialog } from './TagCreateDialog';
import { CategoryNav, type LibraryDestination } from './CategoryNav';
import { ItemForm } from './ItemForm';
import { filterItems, sortItems, type QueueFilter, type ResourceSort } from './librarySelectors';
import { ItemList } from './ItemList';
import { PixelMazeArt } from './PixelMazeArt';
import { ResourceBrowseControls } from './ResourceBrowseControls';
import { QuickSaveDialog } from './QuickSaveDialog';
import { LibraryManager } from './LibraryManager';
import { buildQuickSaveBookmarklet, clearQuickSaveCapture, readQuickSaveCapture } from './quickSaveBookmarklet';
import { BackupPage } from '../backup/BackupPage';
import { createVaultBackup, restoreVaultBackup } from '../backup/backupService';
import { downloadVaultBackup } from '../backup/downloadBackup';
import type { VaultBackup } from '../backup/backupFormat';
import type { RestoreSummary } from '../backup/backupService';
import { DuplicateReviewPage, type ArchiveCopiesResult } from '../duplicates/DuplicateReviewPage';
import { findDuplicateGroups } from '../duplicates/duplicateCandidates';

export function LibraryPage() {
  const { signOut, session } = useAuth();
  const { confirm, notify } = useRetroAlert();
  const { theme, toggleTheme } = useTheme();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [items, setItems] = useState<SavedItemWithCategories[]>([]);
  const [destination, setDestination] = useState<LibraryDestination>('home');
  const [query, setQuery] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('active');
  const [resourceSort, setResourceSort] = useState<ResourceSort>('newest');
  const [resourceCollectionFilter, setResourceCollectionFilter] = useState('all');
  const [resourceTagFilter, setResourceTagFilter] = useState('all');
  const [resourceFavoritesOnly, setResourceFavoritesOnly] = useState(false);
  const [captureCapturedAtLoad] = useState(() => readQuickSaveCapture(window.location.hash));
  const [captureDraft, setCaptureDraft] = useState(captureCapturedAtLoad);
  const [editingItem, setEditingItem] = useState<SavedItemWithCategories | null>(null);
  const [showForm, setShowForm] = useState(Boolean(captureCapturedAtLoad));
  const [showQuickSave, setShowQuickSave] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [showLibraryManager, setShowLibraryManager] = useState(false);
  const [showCategoryCreator, setShowCategoryCreator] = useState(false);
  const [showTagCreator, setShowTagCreator] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const requestCloseFormRef = useRef<() => void>(() => {});
  const resourceAlertSequence = useRef(0);
  const searchModifier = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform) ? '⌘' : 'Ctrl';

  useEffect(() => {
    if (destination === 'all') return;
    setResourceSort('newest');
    setResourceCollectionFilter('all');
    setResourceTagFilter('all');
    setResourceFavoritesOnly(false);
  }, [destination]);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const target = event.target;
      const isEditing = target instanceof HTMLElement && (
        target.isContentEditable || target.closest('[role="dialog"]') !== null || target.matches('input, textarea, select, [contenteditable="true"]')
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
  const selectedTag = tags.find((tag) => tag.id === tagId);
  const isQueue = selectedCategory?.purpose === 'watch_later' || selectedCategory?.purpose === 'read_later';
  const isHome = destination === 'home';
  const isAllResources = destination === 'all';
  const isArchive = destination === 'archive';
  const isCollections = destination === 'collections';
  const isTags = destination === 'tags';
  const isBackup = destination === 'backup';
  const isDuplicates = destination === 'duplicates';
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
  const duplicateGroups = useMemo(() => findDuplicateGroups(activeItems), [activeItems]);
  const quickAccessItems = useMemo(() => activeItems.filter((item) => item.isQuickAccess), [activeItems]);
  const effectiveResourceCollectionFilter = resourceCollectionFilter !== 'all' && resourceCollectionFilter !== 'none' && !categories.some((category) => category.id === resourceCollectionFilter) ? 'all' : resourceCollectionFilter;
  const effectiveResourceTagFilter = resourceTagFilter !== 'all' && !tags.some((tag) => tag.id === resourceTagFilter) ? 'all' : resourceTagFilter;
  const hasResourceBrowseFilters = isAllResources && (effectiveResourceCollectionFilter !== 'all' || effectiveResourceTagFilter !== 'all' || resourceFavoritesOnly);
  const collectionFilterId = isAllResources && effectiveResourceCollectionFilter !== 'all' && effectiveResourceCollectionFilter !== 'none' ? effectiveResourceCollectionFilter : categoryId;
  const tagFilterId = isAllResources ? effectiveResourceTagFilter === 'all' ? undefined : effectiveResourceTagFilter : tagId;
  const visibleItems = useMemo(() => {
    const filtered = filterItems(items, collectionFilterId, query, isQueue ? queueFilter : undefined, {
      archivedOnly: isArchive,
      favoritesOnly: destination === 'favorites' || (isAllResources && resourceFavoritesOnly),
      noCollectionOnly: isAllResources && effectiveResourceCollectionFilter === 'none',
      tagId: tagFilterId,
    });
    return isAllResources ? sortItems(filtered, resourceSort) : filtered;
  }, [collectionFilterId, destination, effectiveResourceCollectionFilter, isAllResources, isArchive, isQueue, items, query, queueFilter, resourceFavoritesOnly, resourceSort, tagFilterId]);
  const recentItems = useMemo(() => [...visibleItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [visibleItems]);
  const heading = isHome ? 'Home' : destination === 'all' ? 'All Resources' : destination === 'favorites' ? 'Favorites' : isArchive ? 'Archive' : isCollections ? 'Collections' : isTags ? 'Tags' : isBackup ? 'Backup & Restore' : isDuplicates ? 'Duplicate Review' : selectedCategory?.name ?? selectedTag?.name ?? 'Your library';

  function clearCaptureDraft() {
    if (!captureDraft) return;
    clearQuickSaveCapture();
    setCaptureDraft(null);
  }

  async function save(input: Parameters<typeof saveItem>[0], options: { addAnother: boolean } = { addAnother: false }) {
    const isUpdate = Boolean(editingItem);
    if (editingItem) await updateItem(editingItem.id, input);
    else await saveItem(input);
    clearCaptureDraft();
    if (!isUpdate && input.categoryIds[0]) {
      try { window.localStorage.setItem(`retrovault:${session?.user.id ?? 'guest'}:last-collection`, input.categoryIds[0]); } catch { /* The preference is optional. */ }
    }
    notify({ id: `resource-saved-${++resourceAlertSequence.current}`, variant: 'success', title: isUpdate ? 'RESOURCE UPDATED' : 'RESOURCE SAVED', message: isUpdate ? 'Your changes have been saved.' : 'Added to your private library.', autoDismissMs: 2200 });
    try { await refresh(); }
    catch { setError('The resource was saved, but the library could not refresh. Try reloading the page.'); }
    if (options.addAnother) return;
    setShowForm(false);
    setEditingItem(null);
  }

  async function addCategory(name: string, isPinned = false) {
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

  async function changeTagName(id: string, name: string) {
    await renameTag(id, name);
    await refresh();
  }

  async function changeCategoryPin(id: string, isPinned: boolean): Promise<boolean> {
    try {
      const updated = await setCategoryPinned(id, isPinned);
      setCategories((current) => current.map((category) => category.id === id ? updated : category));
      setError('');
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the sidebar pin.');
      return false;
    }
  }

  async function changeTagPin(id: string, isPinned: boolean): Promise<boolean> {
    try {
      const updated = await setTagPinned(id, isPinned);
      setTags((current) => current.map((tag) => tag.id === id ? updated : tag));
      setError('');
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the tag pin.');
      return false;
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
      <button className="collection-pin-button" aria-label={`${pinAction} ${category.name} ${pinLocation} sidebar`} aria-pressed={category.isPinned} onClick={() => void changeCategoryPin(category.id, !category.isPinned)} type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3zM12 14v6" /></svg>
      </button>
    </article>;
  }

  function tagCard(tag: Tag, index: number) {
    const pinAction = tag.isPinned ? 'Unpin' : 'Pin';
    const pinLocation = tag.isPinned ? 'from' : 'to';
    return <article className="collection-overview-card collection-card tag-card" data-color-index={index % 5} key={tag.id}>
      <button className="collection-open-button" aria-label={`Open ${tag.name}`} onClick={() => selectDestination(`tag:${tag.id}`)} type="button">
        <span className="collection-folder" aria-hidden="true">#</span>
        <span><strong>{tag.name}</strong><small>{tagCounts.get(tag.id) ?? 0} resources</small></span>
        <span className="collection-open-arrow" aria-hidden="true">→</span>
      </button>
      <button className="collection-pin-button" aria-label={`${pinAction} ${tag.name} ${pinLocation} sidebar`} aria-pressed={tag.isPinned} onClick={() => void changeTagPin(tag.id, !tag.isPinned)} type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3zM12 14v6" /></svg>
      </button>
    </article>;
  }

  async function removeCategory(id: string) {
    await deleteCategory(id);
    if (destination === `category:${id}`) setDestination('all');
    await refresh();
  }

  async function removeTag(id: string) {
    await deleteTag(id);
    if (destination === `tag:${id}`) setDestination('all');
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
    clearCaptureDraft();
    setShowForm(false);
    setEditingItem(null);
  }

  function viewDuplicate(item: SavedItemWithCategories) {
    clearCaptureDraft();
    setDestination(item.categories[0] ? `category:${item.categories[0].categoryId}` : 'all');
    setShowForm(false);
    setEditingItem(null);
  }

  function selectDestination(next: LibraryDestination) {
    setDestination(next);
    setQueueFilter('active');
    setMobileNavOpen(false);
  }

  function clearResourceBrowseFilters() {
    setResourceCollectionFilter('all');
    setResourceTagFilter('all');
    setResourceFavoritesOnly(false);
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

  async function archiveDuplicateCopies(ids: string[]): Promise<ArchiveCopiesResult> {
    const result: ArchiveCopiesResult = { archivedIds: [], failures: [] };
    for (const id of ids) {
      try {
        await setItemArchived(id, true);
        result.archivedIds.push(id);
      } catch (caught) {
        result.failures.push({ id, message: caught instanceof Error ? caught.message : 'This link could not be archived.' });
      }
    }
    try { await refresh(); }
    catch { setError('The archive action finished, but the library could not refresh. Reload the page to see the latest results.'); }
    if (result.archivedIds.length) {
      const count = result.archivedIds.length;
      notify({
        id: `duplicate-review-archive-${++resourceAlertSequence.current}`,
        variant: result.failures.length ? 'error' : 'success',
        title: result.failures.length ? 'SOME COPIES ARCHIVED' : 'COPIES ARCHIVED',
        message: `${count} ${count === 1 ? 'link was' : 'links were'} moved to Archive.`,
        autoDismissMs: 2600,
      });
    }
    return result;
  }

  async function exportBackup() {
    setExportingBackup(true);
    try {
      downloadVaultBackup(await createVaultBackup());
      setError('');
      notify({ id: 'backup-downloaded', variant: 'success', title: 'BACKUP DOWNLOADED', message: 'Your private library backup is ready.', autoDismissMs: 2600 });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your backup could not be prepared.');
    } finally {
      setExportingBackup(false);
    }
  }

  async function importBackup(backup: VaultBackup, onProgress: (completed: number, total: number) => void): Promise<RestoreSummary | null> {
    const accepted = await confirm({
      id: 'confirm-vault-restore',
      variant: 'warning',
      title: 'Restore this backup?',
      message: 'Missing links and relationships will be added to this account. Existing links keep their current details, and nothing is deleted.',
      confirmLabel: 'Restore backup',
      cancelLabel: 'Cancel',
    });
    if (!accepted) return null;
    setImportingBackup(true);
    try {
      const summary = await restoreVaultBackup(backup, onProgress);
      try { await refresh(); }
      catch { setError('The backup restored, but the library could not refresh. Reload the page to see the restored data.'); }
      return summary;
    } finally {
      setImportingBackup(false);
    }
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
        <CategoryNav categories={categories} tags={tags} categoryCounts={categoryCounts} tagCounts={tagCounts} resourceCount={activeItems.length} collectionCount={categories.length} tagTotalCount={tags.length} favoriteCount={activeItems.filter((item) => item.isFavorite).length} archivedCount={items.length - activeItems.length} duplicateGroupCount={duplicateGroups.length} userId={session?.user.id} destination={destination} onSelect={selectDestination} onToggleCategoryPin={changeCategoryPin} onToggleTagPin={changeTagPin} onRequestCreateCategory={() => setShowCategoryCreator(true)} onRequestCreateTag={() => setShowTagCreator(true)} onManage={() => setShowLibraryManager(true)} onBackup={() => selectDestination('backup')} onDuplicates={() => selectDestination('duplicates')} />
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
            <button className="primary-button add-button" onClick={() => setShowForm(true)} type="button"><span aria-hidden="true">+</span> Add resource</button>
            <button className="topbar-icon-button quick-save-open" aria-label="Set up Quick Save" data-tooltip="Set up Quick Save" onClick={() => setShowQuickSave(true)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3.5h12v17l-6-3.8-6 3.8z" /><path d="M12 7v6m-3-3h6" /></svg></button>
            <button className="topbar-icon-button" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} data-tooltip={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} onClick={toggleTheme} type="button">
              {theme === 'light' ? <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.1 15.4A8.2 8.2 0 0 1 8.6 3.9 8.6 8.6 0 1 0 20.1 15.4Z" /></svg> : <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>}
            </button>
            <button className="topbar-signout-button" aria-label="Sign out" data-tooltip="Sign out" onClick={() => void handleSignOut()} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h8v18h-8" /></svg><span>Sign out</span></button>
          </div>
        </header>

        <div className="library-content" id="library-content" tabIndex={-1}>
          <div className={`library-heading-row${isHome ? ' home-heading' : ''}${isCollections ? ' collections-heading' : ''}${isTags ? ' tags-heading' : ''}`}>
            <div><h1>{isHome ? 'Your library at a glance' : heading}</h1><p className="library-subtitle">{isHome ? 'Your saved links, queues, and collections in one place.' : isArchive ? 'Archived resources stay here until you restore them.' : isCollections ? 'Browse your collections and pick up where you left off.' : isBackup ? 'Keep a portable copy of your private library.' : isDuplicates ? 'Review repeated links and archive the copies you no longer need.' : 'A place for the things you want to come back to.'}</p></div>
            <div className="page-heading-tools">
              {isCollections ? <button className="primary-button heading-add-card" aria-label="Add collection" onClick={() => setShowCategoryCreator(true)} type="button"><span className="heading-add-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7.5h7l2 2H21v10H3z" /><path d="M12 12.5v5M9.5 15h5" /></svg></span><span className="heading-add-copy"><strong>Add collection</strong><small>Create a new category</small></span></button> : null}
              {isTags ? <button className="primary-button heading-add-card" aria-label="Add tag" onClick={() => setShowTagCreator(true)} type="button"><span className="heading-add-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /><path d="M15.5 5.5v5M13 8h5" /></svg></span><span className="heading-add-copy"><strong>Add tag</strong><small>Create a new tag</small></span></button> : null}
              <div className="heading-art"><PixelMazeArt /></div>
            </div>
          </div>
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
                <section className="rail-card home-queue-card"><h2>Quick access</h2>{quickAccessItems.length ? <div className="home-resource-pins"><h3>Pinned links</h3>{quickAccessItems.map((item) => { let host = ''; try { host = new URL(item.url).hostname; } catch { /* Saved URLs are validated at write time. */ } return <a aria-label={item.title} className="rail-link pinned-resource-link" href={item.url} key={item.id} rel="noopener noreferrer" target="_blank"><span><span className="pinned-resource-title">{item.title}</span><small>{host}</small></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M13 5h6v6m0-6L11 13" /><path d="M18 13v5H6V6h5" /></svg></a>; })}</div> : null}{(['watch_later', 'read_later'] as const).map((purpose) => { const category = categories.find((entry) => entry.purpose === purpose); return category ? <button className="rail-link" key={purpose} onClick={() => selectDestination(`category:${category.id}`)} type="button"><span>{category.name}</span><strong>{queueCounts[purpose]}</strong></button> : null; })}</section>
                <section className="rail-card home-collections-card"><div className="rail-card-heading"><h2>Collections</h2><button onClick={() => selectDestination('collections')} type="button">Browse</button></div>{categories.filter((category) => category.purpose === null).slice(0, 6).map((category) => <button className="rail-link" key={category.id} onClick={() => selectDestination(`category:${category.id}`)} type="button"><span>{category.name}</span><strong>{categoryCounts.get(category.id) ?? 0}</strong></button>)}{!categories.some((category) => category.purpose === null) ? <p className="rail-empty">Create a collection while adding a resource.</p> : null}</section>
              </aside>
            </div>
          </> : isBackup ? <BackupPage accountEmail={session?.user.email} exporting={exportingBackup} importing={importingBackup} onExport={exportBackup} onRestore={importBackup} /> : isDuplicates ? <DuplicateReviewPage groups={duplicateGroups} onArchiveCopies={archiveDuplicateCopies} /> : isCollections || isTags ? <section className="collection-overview" aria-label={isTags ? 'Your tags' : 'Your collections'}>{isCollections ? categories.map(collectionCard) : tags.map(tagCard)}{isTags ? <button className="collection-create-card" onClick={() => setShowTagManager(true)} type="button">Manage tags</button> : <button className="collection-create-card" onClick={() => setShowManager(true)} type="button">Manage collections</button>}</section> : <section className="library-primary full-resource-list" aria-label={heading}>
            {isAllResources ? <ResourceBrowseControls categories={categories} tags={tags} sort={resourceSort} collectionId={effectiveResourceCollectionFilter} tagId={effectiveResourceTagFilter} favoritesOnly={resourceFavoritesOnly} onSortChange={setResourceSort} onCollectionChange={setResourceCollectionFilter} onTagChange={setResourceTagFilter} onFavoritesChange={setResourceFavoritesOnly} onClearFilters={clearResourceBrowseFilters} /> : null}
            <div className="results-heading"><h2>{isQueue ? queueFilter === 'active' ? 'Still to go' : 'Completed' : selectedTag ? `Tagged ${selectedTag.name}` : isArchive ? 'Archived resources' : heading}</h2><span className="item-count">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span></div>
            {isQueue ? <div className="queue-filters" role="group" aria-label={(selectedCategory?.name ?? 'Queue') + ' items'}><button aria-pressed={queueFilter === 'active'} onClick={() => setQueueFilter('active')} type="button">To {selectedCategory?.purpose === 'watch_later' ? 'watch' : 'read'}</button><button aria-pressed={queueFilter === 'completed'} onClick={() => setQueueFilter('completed')} type="button">{selectedCategory?.purpose === 'watch_later' ? 'Watched' : 'Read'}</button></div> : null}
            {visibleItems.length ? itemList(visibleItems) : isAllResources && activeItems.length > 0 && hasResourceBrowseFilters ? <div className="empty-library filtered-empty-library"><h2>No matching resources</h2><p>Try changing your search or filters.</p><button className="primary-button" onClick={clearResourceBrowseFilters} type="button">Clear filters</button></div> : <div className="empty-library"><h2>{query ? 'No resources found' : isArchive ? 'Nothing archived' : selectedCategory || selectedTag ? 'Nothing here yet' : 'No resources yet'}</h2><p>{query ? 'Try a different word or clear your search.' : isArchive ? 'Resources you archive will be available here to restore.' : 'Save a resource and choose a collection or tag so it is easy to find later.'}</p>{!query && !isArchive && destination !== 'favorites' ? <button className="primary-button" onClick={() => setShowForm(true)} type="button">Add a resource</button> : null}</div>}
          </section>}
        </div>
      </section>

      {showForm ? <div className="modal-backdrop resource-editor-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) requestCloseFormRef.current(); }}><div className="modal-card resource-editor-modal-card" role="dialog" aria-modal="true" aria-labelledby="item-form-title"><ItemForm key={editingItem?.id ?? 'new-resource'} categories={categories} categoryCounts={categoryCounts} tags={tags} items={items} ownerId={session?.user.id} explicitCategoryId={editingItem ? null : categoryId} capturedUrl={editingItem ? undefined : captureDraft?.url} capturedTitle={editingItem ? undefined : captureDraft?.title} captureError={editingItem ? undefined : captureDraft?.error} requestCloseRef={requestCloseFormRef} initialItem={editingItem ?? undefined} onSave={save} onCreateCategory={addCategory} onCreateTag={addTag} onEditDuplicate={(item) => { setEditingItem(item); setShowForm(true); }} onViewDuplicate={viewDuplicate} onCancel={closeForm} /></div></div> : null}
      {showQuickSave ? <QuickSaveDialog bookmarklet={buildQuickSaveBookmarklet(window.location.origin)} onClose={() => setShowQuickSave(false)} /> : null}
      {showCategoryCreator ? <CategoryCreateDialog onCreate={addCategory} onCreated={() => selectDestination('collections')} onClose={() => setShowCategoryCreator(false)} /> : null}
      {showTagCreator ? <TagCreateDialog onCreate={addTag} onCreated={() => selectDestination('tags')} onClose={() => setShowTagCreator(false)} /> : null}
      {showManager ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowManager(false); }}><div className="modal-card" role="dialog" aria-modal="true" aria-label="Manage collections"><CategoryManager categories={categories} onRename={changeCategoryName} onDelete={removeCategory} onClose={() => setShowManager(false)} /></div></div> : null}
      {showTagManager ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowTagManager(false); }}><div className="modal-card" role="dialog" aria-modal="true" aria-label="Manage tags"><TagManager tags={tags} onRename={changeTagName} onDelete={removeTag} onClose={() => setShowTagManager(false)} /></div></div> : null}
      {showLibraryManager ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowLibraryManager(false); }}><div className="modal-card library-manager-modal" role="dialog" aria-modal="true" aria-label="Manage collections and tags"><LibraryManager categories={categories} tags={tags} onRenameCategory={changeCategoryName} onDeleteCategory={removeCategory} onRenameTag={changeTagName} onDeleteTag={removeTag} onClose={() => setShowLibraryManager(false)} /></div></div> : null}
    </main>
  );
}
