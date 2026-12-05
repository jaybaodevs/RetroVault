import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Category } from '../categories/categoryService';
import type { SaveItemInput, SavedItemWithCategories } from '../items/itemService';
import { normalizeUrl } from '../items/url';
import type { Tag } from '../tags/tagService';
import { useRetroAlert } from '../retro-alert/RetroAlertProvider';

type ItemFormProps = {
  categories: Category[];
  categoryCounts?: ReadonlyMap<string, number>;
  tags?: Tag[];
  items?: SavedItemWithCategories[];
  initialItem?: SavedItemWithCategories;
  ownerId?: string;
  explicitCategoryId?: string | null;
  capturedUrl?: string;
  capturedTitle?: string;
  captureError?: string;
  requestCloseRef?: { current: () => void };
  onSave(input: SaveItemInput, options?: { addAnother: boolean }): Promise<void>;
  onCreateCategory(name: string, isPinned?: boolean): Promise<Category>;
  onCreateTag?(name: string): Promise<Tag>;
  onEditDuplicate?(item: SavedItemWithCategories): void;
  onViewDuplicate?(item: SavedItemWithCategories): void;
  onCancel(): void;
};

function storageKey(ownerId: string, part: string) {
  return 'retrovault:' + (ownerId || 'guest') + ':' + part;
}

function initialCategory(props: ItemFormProps): string | null {
  if (props.initialItem) {
    return props.initialItem.categories.length === 1 ? props.initialItem.categories[0].categoryId : props.initialItem.categories.length > 1 ? null : '';
  }
  if (props.explicitCategoryId && props.categories.some((category) => category.id === props.explicitCategoryId)) return props.explicitCategoryId;
  try {
    const remembered = window.localStorage.getItem(storageKey(props.ownerId ?? '', 'last-collection'));
    if (remembered && props.categories.some((category) => category.id === remembered)) return remembered;
  } catch { /* Storage can be unavailable; use no collection. */ }
  return '';
}

function urlMessage(value: string): string {
  if (!value.trim()) return 'Enter a link to save this resource.';
  try { normalizeUrl(value); return ''; }
  catch (error) { return error instanceof Error ? error.message : 'Enter a valid HTTP or HTTPS link.'; }
}

function collectionSuggestion(url: string, categories: Category[]): Category | undefined {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return undefined; }
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  const named = (value: string) => categories.find((category) => category.name.toLowerCase() === value);
  if (host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be') return categories.find((category) => category.purpose === 'watch_later') ?? named('watch later');
  if (host === 'github.com' || host.endsWith('.github.com')) {
    if (/skill|prompt|agent|openai|anthropic/.test(host + path)) return named('ai skills');
    return named('github repos') ?? named('github repositories');
  }
  if (host.includes('figma.com')) return named('design');
  if (/recipe|allrecipes|seriouseats|foodnetwork/.test(host)) return named('recipes');
  if (/arxiv|medium|dev\.to|docs|documentation|wikipedia/.test(host) || /article|guide/.test(path)) return categories.find((category) => category.purpose === 'read_later') ?? named('read later');
  if (/itch\.io|store\.steampowered|game/.test(host)) return named('games');
  if (/openai|anthropic|huggingface|replicate/.test(host)) return named('ai skills');
  return undefined;
}

function FolderIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v11H3z" /></svg>;
}

function CollectionCombobox({ categories, value, counts, onChange, onCreateCategory }: {
  categories: Category[]; value: string | null; counts?: ReadonlyMap<string, number>; onChange(id: string): void;
  onCreateCategory(name: string, isPinned?: boolean): Promise<Category>;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [pinNew, setPinNew] = useState(false);
  const [error, setError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const selected = categories.find((category) => category.id === value);
  const options = useMemo(() => {
    const noneMatches = !search.trim() || 'no collection'.includes(search.trim().toLowerCase());
    return [...(noneMatches ? [null] : []), ...categories.filter((category) => category.name.toLowerCase().includes(search.trim().toLowerCase()))];
  }, [categories, search]);

  useEffect(() => { if (open && !creating) searchRef.current?.focus(); }, [creating, open]);
  useEffect(() => {
    if (!open) return;
    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !controlRef.current?.contains(event.target)) {
        setOpen(false);
        setSearch('');
        setCreating(false);
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open]);

  function select(id: string) { onChange(id); setOpen(false); setSearch(''); setCreating(false); }
  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((current) => Math.min(current + 1, options.length - 1)); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((current) => Math.max(current - 1, 0)); }
    else if (event.key === 'Enter' && options.length) { event.preventDefault(); select(options[activeIndex]?.id ?? ''); }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); setSearch(''); }
  }
  async function create() {
    setError('');
    try { const category = pinNew ? await onCreateCategory(newName, true) : await onCreateCategory(newName); select(category.id); setNewName(''); setPinNew(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Collection could not be created.'); }
  }
  return <div className="resource-collection-control" ref={controlRef}>
    <label className="resource-editor-label" id="main-collection-label">Main collection <span>Optional · choose one</span></label>
    <button aria-controls="collection-options" aria-expanded={open} aria-haspopup="listbox" aria-label="Select collection" className="collection-combobox-trigger" onClick={() => { setOpen((current) => !current); setError(''); }} type="button">
      <span className="collection-trigger-icon" data-color-index={Math.max(0, categories.findIndex((category) => category.id === value)) % 5} aria-hidden="true"><FolderIcon /></span><span className="collection-trigger-name">{selected?.name ?? 'No collection'}</span><svg aria-hidden="true" className="combobox-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open ? <div className="combobox-popover collection-popover" onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); setSearch(''); } }}>
      {!creating ? <>
        <label className="visually-hidden" htmlFor="collection-search">Search collections</label>
        <input ref={searchRef} id="collection-search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="collection-options" aria-activedescendant={options[activeIndex] === null ? 'collection-option-none' : options[activeIndex] ? 'collection-option-' + options[activeIndex].id : undefined} className="combobox-search" onChange={(event) => { setSearch(event.target.value); setActiveIndex(0); }} onKeyDown={onSearchKeyDown} placeholder="Search collections…" value={search} />
        <div id="collection-options" className="combobox-options" role="listbox" aria-labelledby="main-collection-label">
          {options.map((category, index) => <button id={'collection-option-' + (category?.id ?? 'none')} key={category?.id ?? 'none'} aria-selected={(category?.id ?? '') === (value ?? '')} className={'combobox-option' + (index === activeIndex ? ' is-active' : '')} onClick={() => select(category?.id ?? '')} role="option" type="button">
            <span className="collection-option-icon" data-color-index={index % 5} aria-hidden="true"><FolderIcon /></span><span className="combobox-option-name">{category?.name ?? 'No collection'}</span>{category ? <span className="combobox-option-count">{counts?.get(category.id) ?? 0}</span> : null}{(category?.id ?? '') === (value ?? '') ? <svg aria-label="Selected" className="combobox-check" role="img" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg> : null}
          </button>)}
          {!options.length ? <p className="combobox-empty">No collections match “{search}”.</p> : null}
        </div>
        <button className="combobox-create-action" onClick={() => { setCreating(true); setError(''); }} type="button">+ Create a collection</button>
      </> : <div className="combobox-create-panel">
        <label className="visually-hidden" htmlFor="new-category">New collection name</label>
        <input id="new-category" autoComplete="off" maxLength={60} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void create(); } }} placeholder="e.g. Recipes…" value={newName} />
        <label className="pin-new-category"><input checked={pinNew} onChange={(event) => setPinNew(event.target.checked)} type="checkbox" /><span>Pin in sidebar</span></label>
        <div className="combobox-create-actions"><button className="quiet-button" onClick={() => setCreating(false)} type="button">Back</button><button className="small-button" disabled={!newName.trim()} onClick={() => void create()} type="button">Create</button></div>
      </div>}
      {error ? <p className="form-error combobox-error" role="alert">{error}</p> : null}
    </div> : null}
  </div>;
}

function TagMultiSelect({ tags, selectedIds, onToggle, onCreateTag }: {
  tags: Tag[]; selectedIds: string[]; onToggle(id: string): void; onCreateTag?(name: string): Promise<Tag>;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const matches = tags.filter((tag) => tag.name.toLowerCase().includes(search.trim().toLowerCase()));
  const exact = tags.some((tag) => tag.name.toLowerCase() === search.trim().toLowerCase());
  const canCreate = Boolean(search.trim() && !exact && onCreateTag);

  useEffect(() => {
    if (!open) return;
    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !controlRef.current?.contains(event.target)) {
        setOpen(false);
        setCreating(false);
        setSearch('');
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open]);

  async function createTag(value = search.trim()) {
    if (!onCreateTag || !value) return;
    setError('');
    try { const tag = await onCreateTag(value); onToggle(tag.id); setSearch(''); setActiveIndex(-1); setCreating(false); setNewTagName(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Tag could not be created.'); }
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); setSearch(''); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((current) => matches.length ? Math.min(current + 1, matches.length - 1) : -1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((current) => matches.length ? current <= 0 ? matches.length - 1 : current - 1 : -1); }
    else if (event.key === 'Enter') { event.preventDefault(); if (canCreate) void createTag(); else if (activeIndex >= 0 && matches[activeIndex]) { onToggle(matches[activeIndex].id); setSearch(''); setActiveIndex(-1); } }
    else if (event.key === 'Backspace' && !search && selectedIds.length) onToggle(selectedIds[selectedIds.length - 1]);
  }
  return <div className="resource-tag-control" ref={controlRef}>
    <label className="resource-editor-label" htmlFor="tag-search">Tags <span>Optional · add multiple</span></label>
    <div className="tag-select-shell" onClick={() => { setOpen(true); inputRef.current?.focus(); }}>
      <div className="tag-chip-list">{selectedIds.map((id, index) => { const tag = tags.find((entry) => entry.id === id); if (!tag) return null; return <span className="resource-tag-chip" data-color-index={index % 5} key={id}>{tag.name}<button aria-label={'Remove ' + tag.name} onClick={(event) => { event.stopPropagation(); onToggle(id); }} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button></span>; })}
        <input ref={inputRef} id="tag-search" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="tag-options" aria-activedescendant={activeIndex >= 0 && matches[activeIndex] ? 'tag-option-' + matches[activeIndex].id : undefined} autoComplete="off" onChange={(event) => { setSearch(event.target.value); setActiveIndex(-1); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} placeholder={selectedIds.length ? 'Add a tag…' : 'Search or create a tag…'} value={search} />
      </div>
    </div>
    {open ? <div className="combobox-popover tag-popover" onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); setSearch(''); } }}>
      <div id="tag-options" className="combobox-options" role="listbox" aria-label="Tags" aria-multiselectable="true">
        {matches.map((tag, index) => <button id={'tag-option-' + tag.id} key={tag.id} aria-selected={selectedIds.includes(tag.id)} className={'combobox-option' + (index === activeIndex ? ' is-active' : '')} onClick={() => { onToggle(tag.id); setSearch(''); setActiveIndex(-1); inputRef.current?.focus(); }} role="option" type="button"><span className="tag-option-dot" data-color-index={index % 5} aria-hidden="true" /><span className="combobox-option-name">{tag.name}</span>{selectedIds.includes(tag.id) ? <svg aria-label="Selected" className="combobox-check" role="img" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg> : null}</button>)}
        {!matches.length && !canCreate ? <p className="combobox-empty">No tags yet. Add one below.</p> : null}
      </div>
      {canCreate ? <button className="combobox-create-action" onClick={() => void createTag()} type="button">+ Create “{search.trim()}” tag</button> : null}
      {onCreateTag ? <button className="combobox-create-action" onClick={() => { setCreating(true); setNewTagName(search.trim()); setError(''); }} type="button">+ Add a new tag</button> : null}
      {creating ? <div className="combobox-create-panel">
        <label className="visually-hidden" htmlFor="new-tag-name">New tag name</label>
        <input id="new-tag-name" autoComplete="off" maxLength={60} onChange={(event) => setNewTagName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); void createTag(newTagName.trim()); } }} placeholder="e.g. My Project" value={newTagName} />
        <div className="combobox-create-actions"><button className="quiet-button" onClick={() => setCreating(false)} type="button">Cancel</button><button className="small-button" disabled={!newTagName.trim()} onClick={() => void createTag(newTagName.trim())} type="button">Create tag</button></div>
      </div> : null}
      {error ? <p className="form-error combobox-error" role="alert">{error}</p> : null}
      <button className="combobox-done" onClick={() => setOpen(false)} type="button">Done</button>
    </div> : null}
  </div>;
}

export function ItemForm(props: ItemFormProps) {
  const { categories, tags = [], items = [], initialItem, ownerId = '', onSave, onCreateCategory, onCreateTag, onEditDuplicate, onViewDuplicate, onCancel, requestCloseRef } = props;
  const { notify, confirm } = useRetroAlert();
  const [url, setUrl] = useState(initialItem?.url ?? props.capturedUrl ?? '');
  const [title, setTitle] = useState(initialItem?.title ?? props.capturedTitle ?? '');
  const [titleTouched, setTitleTouched] = useState(Boolean(initialItem || props.capturedTitle));
  const [captureBaseline, setCaptureBaseline] = useState(() => ({ url: props.capturedUrl ?? '', title: props.capturedTitle ?? '' }));
  const [notes, setNotes] = useState(initialItem?.notes ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(() => initialCategory(props));
  const [tagIds, setTagIds] = useState<string[]>(initialItem?.tags?.map((tag) => tag.id) ?? []);
  const [urlError, setUrlError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(props.captureError ?? '');
  const [moreOpen, setMoreOpen] = useState(() => {
    if (initialItem && (initialItem.notes || initialItem.isFavorite || initialItem.isQuickAccess)) return true;
    try { return window.localStorage.getItem(storageKey(ownerId, 'editor-details')) === 'open'; } catch { return false; }
  });
  const [favorite, setFavorite] = useState(initialItem?.isFavorite ?? false);
  const [quickAccess, setQuickAccess] = useState(initialItem?.isQuickAccess ?? false);
  const urlRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const originalFocusRef = useRef<HTMLElement | null>(null);
  const confirmingDismissRef = useRef(false);
  const alertSequence = useRef(0);
  const alertId = (kind: string) => 'resource-editor-' + kind + '-' + (++alertSequence.current);

  const normalizedUrl = useMemo(() => { try { return normalizeUrl(url); } catch { return ''; } }, [url]);
  const duplicate = useMemo(() => items.find((item) => item.id !== initialItem?.id && (() => { try { return normalizeUrl(item.url) === normalizedUrl; } catch { return false; } })()), [initialItem?.id, items, normalizedUrl]);
  const suggestion = useMemo(() => collectionSuggestion(normalizedUrl, categories), [categories, normalizedUrl]);
  const hostname = useMemo(() => { try { return normalizedUrl ? new URL(normalizedUrl).hostname : ''; } catch { return ''; } }, [normalizedUrl]);
  const advancedHasValues = Boolean(notes.trim() || favorite || quickAccess);
  const initialCollection = initialItem ? initialItem.categories.length === 1 ? initialItem.categories[0].categoryId : initialItem.categories.length > 1 ? null : '' : initialCategory(props);
  const dirty = url !== (initialItem?.url ?? captureBaseline.url) || title !== (initialItem?.title ?? captureBaseline.title) || notes !== (initialItem?.notes ?? '') || categoryId !== initialCollection || JSON.stringify(tagIds) !== JSON.stringify(initialItem?.tags?.map((tag) => tag.id) ?? []) || favorite !== Boolean(initialItem?.isFavorite) || quickAccess !== Boolean(initialItem?.isQuickAccess);

  useEffect(() => {
    originalFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    urlRef.current?.focus();
    return () => originalFocusRef.current?.focus();
  }, []);
  useEffect(() => { if (requestCloseRef) requestCloseRef.current = () => { void requestClose(); }; return () => { if (requestCloseRef) requestCloseRef.current = () => {}; }; });
  useEffect(() => { try { window.localStorage.setItem(storageKey(ownerId, 'editor-details'), moreOpen ? 'open' : 'closed'); } catch { /* Preferences are optional. */ } }, [moreOpen, ownerId]);

  function toggleTag(id: string) { setTagIds((current) => current.includes(id) ? current.filter((tagId) => tagId !== id) : [...current, id]); }
  async function confirmDiscardIfDirty(): Promise<boolean> {
    if (!dirty) return true;
    if (confirmingDismissRef.current) return false;
    confirmingDismissRef.current = true;
    try { return await confirm({ id: alertId('discard'), variant: 'warning', title: 'DISCARD ENTRY?', message: 'Your changes haven\'t been saved.', confirmLabel: 'Discard', cancelLabel: 'Keep editing' }); }
    finally { confirmingDismissRef.current = false; }
  }
  async function requestClose() {
    if (busy || !(await confirmDiscardIfDirty())) return;
    onCancel();
  }
  async function openDuplicate(action?: (item: SavedItemWithCategories) => void) {
    if (busy || !duplicate || !(await confirmDiscardIfDirty())) return;
    action?.(duplicate);
  }
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      if ((event.target as HTMLElement).closest('[role="listbox"]')) return;
      event.preventDefault();
      if (!busy) panelRef.current?.querySelector<HTMLFormElement>('form')?.requestSubmit();
    } else if (event.key === 'Escape') {
      const dropdown = panelRef.current?.querySelector<HTMLElement>('.combobox-popover');
      if (dropdown) return;
      event.preventDefault(); void requestClose();
    } else if (event.key === 'Tab' && panelRef.current) {
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled)')].filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await saveResource(false);
  }
  async function saveResource(addAnother: boolean) {
    setError('');
    const validation = urlMessage(url); setUrlError(validation);
    if (validation) { urlRef.current?.focus(); return; }
    if (categoryId === null) { setError('Choose one main collection to keep, or choose No collection.'); return; }
    if (duplicate) { setError('This link is already saved. Edit or view the existing resource first.'); return; }
    if (busy) return;
    setBusy(true);
    try {
      await onSave({ url, title, notes, categoryIds: categoryId ? [categoryId] : [], tagIds, isFavorite: favorite, isQuickAccess: quickAccess }, { addAnother });
      if (addAnother) {
        setUrl(''); setTitle(''); setTitleTouched(false); setNotes(''); setTagIds([]); setFavorite(false); setQuickAccess(false); setUrlError(''); setError('');
        if (!initialItem) setCaptureBaseline({ url: '', title: '' });
        window.requestAnimationFrame(() => urlRef.current?.focus());
      }
    } catch (cause) {
      const isDuplicate = cause instanceof Error && /already saved|duplicate/i.test(cause.message);
      const missingQuickAccessColumn = cause instanceof Error && /is_quick_access|PGRST204/i.test(cause.message);
      setError(isDuplicate
        ? 'This link is already saved. Open the existing resource to edit it.'
        : missingQuickAccessColumn
          ? 'Quick Access needs a Supabase update. Apply supabase/migrations/202612040001_resource_quick_access.sql, then try again.'
          : 'Your information is still here. Please check your connection and try saving again.');
      if (isDuplicate) notify({ id: alertId('duplicate'), variant: 'warning', title: 'ALREADY SAVED', message: 'This link already exists in your vault.' });
    } finally { setBusy(false); }
  }
  async function pasteLink() {
    try { const text = await navigator.clipboard.readText(); if (text.trim()) changeUrl(text.trim()); else setError('The clipboard is empty.'); }
    catch { setError('Clipboard access was denied. Paste the link into the field instead.'); }
  }
  function changeUrl(value: string) {
    setUrl(value); setUrlError(value.trim() ? urlMessage(value) : '');
    if (props.captureError) setError('');
    if (!titleTouched) { try { setTitle(new URL(value).hostname); } catch { setTitle(''); } }
  }

  return <section className="resource-editor-window" aria-labelledby="item-form-title" onKeyDownCapture={handleKeyDown} ref={panelRef}>
    <header className="resource-editor-titlebar"><div className="resource-editor-app-name"><span aria-hidden="true" className="editor-app-icon"><FolderIcon /></span><span>RESOURCE_EDITOR.EXE</span></div><button aria-label="Close resource editor" className="resource-editor-close" disabled={busy} onClick={() => void requestClose()} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button></header>
    <form aria-busy={busy} className="resource-editor-form" noValidate onSubmit={(event) => void submit(event)}>
      <div className="resource-editor-scroll" inert={busy}>
        <div className="resource-editor-heading"><div><h2 id="item-form-title">{initialItem ? 'EDIT A LINK' : 'SAVE A LINK'}</h2><p>{initialItem ? 'Update the details in your private library.' : 'Add a link now. Organize the details when you need them.'}</p></div><span className="editor-status-mark" aria-hidden="true">SYS 01</span></div>
        <div className="resource-editor-field"><label className="resource-editor-label" htmlFor="item-url">Link <span className="required-mark">Required</span></label><div className={'resource-url-control' + (urlError ? ' has-error' : '')}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.2 1.2M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20l1.2-1.2" /></svg><input ref={urlRef} aria-describedby={urlError ? 'url-error' : 'url-help'} aria-invalid={Boolean(urlError)} id="item-url" name="url" autoComplete="url" inputMode="url" onBlur={() => setUrlError(urlMessage(url))} onChange={(event) => changeUrl(event.target.value)} placeholder="https://example.com" value={url} /><button className="paste-link-button" aria-label="Paste link from clipboard" disabled={busy} onClick={() => void pasteLink()} type="button">Paste</button></div><span id="url-help" className="visually-hidden">Enter a public web link beginning with HTTP or HTTPS.</span>{urlError ? <p className="form-error inline-field-error" id="url-error" role="alert">{urlError}</p> : null}</div>
        {hostname ? <div className="resource-metadata-preview" aria-live="polite"><span className="metadata-favicon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 5h6v6m0-6L11 13" /><path d="M18 13v5H6V6h5" /></svg></span><span><strong>{title.trim() || hostname}</strong><small>{hostname} · title can be changed below</small></span></div> : null}
        {duplicate ? <div className="duplicate-resource-warning" role="status"><strong>ALREADY SAVED</strong><span>“{duplicate.title}” already exists in your vault.</span><div><button onClick={() => void openDuplicate(onEditDuplicate)} type="button">Edit existing</button><button onClick={() => void openDuplicate(onViewDuplicate)} type="button">View existing</button></div></div> : null}
        <div className="resource-editor-field"><label className="resource-editor-label" htmlFor="item-title">Title <span>Optional</span></label><input className="resource-text-input" id="item-title" name="title" autoComplete="off" maxLength={240} onChange={(event) => { setTitle(event.target.value); setTitleTouched(true); }} placeholder="Uses the site name if left blank…" value={title} /></div>
        <CollectionCombobox categories={categories} value={categoryId} counts={props.categoryCounts} onChange={setCategoryId} onCreateCategory={onCreateCategory} />
        {suggestion && suggestion.id !== categoryId ? <button className="collection-suggestion" onClick={() => setCategoryId(suggestion.id)} type="button"><span>Suggested collection</span><strong><FolderIcon /> {suggestion.name}</strong><span>Use suggestion</span></button> : null}
        {initialItem && initialItem.categories.length > 1 && categoryId === null ? <p className="field-hint legacy-category-hint" role="status">This resource is in multiple collections. Choose one collection to keep, or choose No collection.</p> : null}
        <div className="resource-editor-field"><TagMultiSelect tags={tags} selectedIds={tagIds} onToggle={toggleTag} onCreateTag={onCreateTag} /></div>
        <button aria-controls="resource-more-options" aria-expanded={moreOpen} className={'more-options-toggle' + (advancedHasValues ? ' has-values' : '')} onClick={() => setMoreOpen((current) => !current)} type="button"><span><strong>{moreOpen ? 'Fewer options' : 'More options'}</strong>{advancedHasValues && !moreOpen ? <small>Contains saved details</small> : null}</span><span className="more-options-arrow" aria-hidden="true">{moreOpen ? '−' : '+'}</span></button>
        <div className={'resource-additional-options' + (moreOpen ? ' is-open' : '')} id="resource-more-options" aria-hidden={!moreOpen} inert={!moreOpen}>
          <div className="resource-editor-field"><label className="resource-editor-label" htmlFor="item-notes">Notes <span>Optional</span></label><textarea className="resource-text-input resource-notes-input" id="item-notes" name="notes" autoComplete="off" maxLength={5000} rows={4} onChange={(event) => setNotes(event.target.value)} placeholder="Why are you saving this?…" value={notes} /></div>
          <div className="resource-toggle-row"><div><svg aria-hidden="true" className={'resource-toggle-icon favorite-icon' + (favorite ? ' is-on' : '')} viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /></svg><span><strong>Favorite</strong><small>Show this link in Favorites</small></span></div><button aria-label="Favorite" aria-pressed={favorite} className={'resource-switch favorite-switch' + (favorite ? ' is-on' : '')} onClick={() => setFavorite((current) => !current)} type="button"><span /></button></div>
          <div className="resource-toggle-row"><div><svg aria-hidden="true" className={'resource-toggle-icon quick-access-icon' + (quickAccess ? ' is-on' : '')} viewBox="0 0 24 24"><path d="M8 4h8l-1 6 3 3v2H6v-2l3-3zM12 15v5" /></svg><span><strong>Quick Access</strong><small>Pin this link on Home for one-click access</small></span></div><button aria-label="Quick Access" aria-pressed={quickAccess} className={'resource-switch quick-access-switch' + (quickAccess ? ' is-on' : '')} onClick={() => setQuickAccess((current) => !current)} type="button"><span /></button></div>
        </div>
        {error ? <p className="form-error resource-form-error" role="alert">{error}</p> : null}
      </div>
      <footer className="resource-editor-footer"><button className="quiet-button resource-cancel-button" disabled={busy} onClick={() => void requestClose()} type="button">Cancel</button><div className="resource-editor-actions"><button className="secondary-button save-another-button" disabled={busy || Boolean(duplicate)} onClick={() => void saveResource(true)} type="button">Save and add another</button><button className="primary-button resource-save-button" disabled={busy || Boolean(duplicate)} type="submit">{busy ? <><span className="pixel-loader" aria-hidden="true" /> Saving…</> : initialItem ? 'Save changes' : 'Save resource'}<span className="shortcut-hint">Ctrl/⌘ + ↵</span></button></div></footer>
    </form>
  </section>;
}
