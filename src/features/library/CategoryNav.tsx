import { useCallback, useEffect, useRef, useState } from 'react';
import type { Category } from '../categories/categoryService';
import type { Tag } from '../tags/tagService';

export type LibraryDestination = 'home' | 'all' | 'collections' | 'tags' | 'favorites' | 'archive' | 'backup' | 'duplicates' | `category:${string}` | `tag:${string}`;

type CategoryNavProps = {
  categories: Category[];
  tags: Tag[];
  categoryCounts: ReadonlyMap<string, number>;
  tagCounts: ReadonlyMap<string, number>;
  resourceCount: number;
  collectionCount: number;
  tagTotalCount: number;
  favoriteCount: number;
  archivedCount: number;
  userId?: string;
  duplicateGroupCount?: number;
  destination: LibraryDestination;
  onSelect(destination: LibraryDestination): void;
  onToggleCategoryPin?(id: string, isPinned: boolean): Promise<boolean>;
  onToggleTagPin?(id: string, isPinned: boolean): Promise<boolean>;
  onRequestCreateCategory(): void;
  onRequestCreateTag(): void;
  onManage(): void;
  onBackup?(): void;
  onDuplicates?(): void;
};

const navItems = [
  { destination: 'home' as const, label: 'Home', icon: <path d="M3 10 12 3l9 7v10h-6v-6H9v6H3z" /> },
  { destination: 'all' as const, label: 'All Resources', icon: <><path d="m12 3 9 4-9 4-9-4z" /><path d="m3 12 9 4 9-4M3 17l9 4 9-4" /></> },
  { destination: 'collections' as const, label: 'Collections', icon: <><path d="M3 7h7l2 2h9v10H3z" /><path d="M3 7V5h7l2 2" /></> },
  { destination: 'tags' as const, label: 'Tags', icon: <><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /></> },
  { destination: 'favorites' as const, label: 'Favorites', icon: <path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /> },
  { destination: 'archive' as const, label: 'Archive', icon: <><path d="M3 5h18v4H3zM5 9v11h14V9" /><path d="M10 13h4" /></> },
];

function readCollapsedPreference(key: string) {
  try { return window.localStorage.getItem(key) === 'true'; } catch { return false; }
}

function useCollapsedPreference(userId: string | undefined, section: 'pinned' | 'tags') {
  const key = `retrovault-sidebar-${userId ?? 'guest'}-${section}-collapsed`;
  const [collapsed, setCollapsed] = useState(() => readCollapsedPreference(key));
  useEffect(() => { setCollapsed(readCollapsedPreference(key)); }, [key]);
  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try { window.localStorage.setItem(key, String(next)); } catch { /* Keep this preference in memory when storage is unavailable. */ }
      return next;
    });
  }, [key]);
  return [collapsed, toggle] as const;
}

function useScrollEdges(itemCount: number) {
  const listRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const update = useCallback(() => {
    const element = listRef.current;
    if (!element) return;
    const next = {
      top: element.scrollTop > 1,
      bottom: element.scrollTop + element.clientHeight < element.scrollHeight - 1,
    };
    setEdges((current) => current.top === next.top && current.bottom === next.bottom ? current : next);
  }, []);

  useEffect(() => {
    const element = listRef.current;
    if (!element) return;
    update();
    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    resizeObserver?.observe(element);
    if (element.firstElementChild) resizeObserver?.observe(element.firstElementChild);
    const mutationObserver = typeof MutationObserver === 'undefined' ? null : new MutationObserver(update);
    mutationObserver?.observe(element, { childList: true, subtree: true, characterData: true });
    return () => { resizeObserver?.disconnect(); mutationObserver?.disconnect(); };
  }, [itemCount, update]);

  return { listRef, edges, update };
}

function revealDestination(list: HTMLDivElement | null, destination: string) {
  const row = Array.from(list?.querySelectorAll<HTMLElement>('[data-destination]') ?? [])
    .find((element) => element.dataset.destination === destination);
  if (!list || !row) return;
  const listBounds = list.getBoundingClientRect();
  const rowBounds = row.getBoundingClientRect();
  if (rowBounds.top < listBounds.top) list.scrollTop -= listBounds.top - rowBounds.top;
  else if (rowBounds.bottom > listBounds.bottom) list.scrollTop += rowBounds.bottom - listBounds.bottom;
}

export function CategoryNav({ categories, tags, categoryCounts, tagCounts, resourceCount, collectionCount, tagTotalCount, favoriteCount, archivedCount, userId, duplicateGroupCount = 0, destination, onSelect, onToggleCategoryPin, onToggleTagPin, onRequestCreateCategory, onRequestCreateTag, onManage, onBackup, onDuplicates }: CategoryNavProps) {
  const addCollectionRef = useRef<HTMLButtonElement>(null);
  const addTagRef = useRef<HTMLButtonElement>(null);
  const [pinnedCollapsed, togglePinnedCollapsed] = useCollapsedPreference(userId, 'pinned');
  const [tagsCollapsed, toggleTagsCollapsed] = useCollapsedPreference(userId, 'tags');
  const pinnedList = useScrollEdges(categories.filter((category) => category.isPinned).length);
  const pinnedTags = tags.filter((tag) => tag.isPinned);
  const tagList = useScrollEdges(pinnedTags.length);
  const pinnedCount = categories.filter((category) => category.isPinned).length;
  useEffect(() => {
    if (destination.startsWith('category:') && !pinnedCollapsed) revealDestination(pinnedList.listRef.current, destination);
    if (destination.startsWith('tag:') && !tagsCollapsed) revealDestination(tagList.listRef.current, destination);
  }, [destination, pinnedCollapsed, tagsCollapsed, pinnedCount, pinnedTags.length, pinnedList.listRef, tagList.listRef]);

  return (
    <nav className="category-nav" aria-label="Your library">
      <div className="primary-nav-links">
        {navItems.map((item) => {
          const count = item.destination === 'home' ? undefined
            : item.destination === 'all' ? resourceCount
            : item.destination === 'collections' ? collectionCount
              : item.destination === 'tags' ? tagTotalCount
                : item.destination === 'favorites' ? favoriteCount
                  : archivedCount;
          return <button className={`category-link${destination === item.destination ? ' is-selected' : ''}`} aria-current={destination === item.destination ? 'page' : undefined} key={item.destination} onClick={() => onSelect(item.destination)} type="button">
            <svg className="category-nav-icon" aria-hidden="true" viewBox="0 0 24 24">{item.icon}</svg><span>{item.label}</span>{count !== undefined ? <span className="category-count">{count}</span> : null}
          </button>;
        })}
      </div>

      <section className="sidebar-section pinned-section" aria-label="Pinned collections">
        <div className="category-nav-heading">
          <button className="sidebar-section-toggle" aria-expanded={!pinnedCollapsed} aria-controls="pinned-collections-list" onClick={togglePinnedCollapsed} type="button">
            <svg className="sidebar-section-chevron" aria-hidden="true" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5" /></svg><h2>Pinned</h2><span className="pinned-category-limit" aria-label={`${pinnedCount} pinned`}>{pinnedCount}</span>
          </button>
          <button ref={addCollectionRef} className="add-category-button" aria-label="Add collection" data-tooltip="Add collection" onClick={onRequestCreateCategory} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button>
        </div>
        <div className={`sidebar-section-content${pinnedCollapsed ? ' is-collapsed' : ''}${pinnedCount > 1 ? ' has-list-items' : ''}`}>
          <div className="sidebar-section-inner">
            <div className="sidebar-scroll-region" data-overflow-top={pinnedList.edges.top} data-overflow-bottom={pinnedList.edges.bottom}>
              <div className="sidebar-scroll-list" id="pinned-collections-list" ref={pinnedList.listRef} onScroll={pinnedList.update} role="region" aria-label="Pinned collections" tabIndex={pinnedList.edges.top || pinnedList.edges.bottom ? 0 : undefined} aria-hidden={pinnedCollapsed} inert={pinnedCollapsed}>
                <div className="sidebar-list-content">
                  {categories.filter((category) => category.isPinned).map((category, index) => <div className="pinned-category-row" key={category.id}>
                    <button className={`category-link${destination === `category:${category.id}` ? ' is-selected' : ''}`} aria-label={`Open collection ${category.name}`} title={category.name} aria-current={destination === `category:${category.id}` ? 'page' : undefined} data-color-index={index % 5} data-purpose={category.purpose} data-destination={`category:${category.id}`} onClick={() => onSelect(`category:${category.id}`)} type="button">
                      <svg className="category-folder" aria-hidden="true" viewBox="0 0 24 24"><path d="M2.5 6.5h7l2 2H21v10.8H2.5z" /></svg><span className="category-name">{category.name}</span><span className="category-count">{categoryCounts.get(category.id) ?? 0}</span>
                    </button>
                    <button className="pinned-category-unpin" aria-label={`Unpin ${category.name} in sidebar`} data-tooltip={`Unpin ${category.name}`} onClick={async () => { if (await onToggleCategoryPin?.(category.id, false)) addCollectionRef.current?.focus(); }} type="button">
                      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h8l-1 6 3 3v2H6v-2l3-3zM12 14v6" /><path d="m5 5 14 14" /></svg>
                    </button>
                  </div>)}
                  {!pinnedCount ? <p className="category-empty-hint">No pinned collections</p> : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sidebar-section tags-section" aria-label="Pinned tags">
        <div className="category-nav-heading">
          <button className="sidebar-section-toggle" aria-expanded={!tagsCollapsed} aria-controls="sidebar-tags-list" onClick={toggleTagsCollapsed} type="button">
            <svg className="sidebar-section-chevron" aria-hidden="true" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5" /></svg><h2>Pinned tags</h2><span className="pinned-category-limit" aria-label={`${pinnedTags.length} pinned tags`}>{pinnedTags.length}</span>
          </button>
          <button ref={addTagRef} className="add-category-button" aria-label="Add tag" data-tooltip="Add tag" onClick={onRequestCreateTag} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button>
        </div>
        <div className={`sidebar-section-content${tagsCollapsed ? ' is-collapsed' : ''}${pinnedTags.length > 1 ? ' has-list-items' : ''}`}>
          <div className="sidebar-section-inner">
            <div className="sidebar-scroll-region" data-overflow-top={tagList.edges.top} data-overflow-bottom={tagList.edges.bottom}>
              <div className="sidebar-scroll-list" id="sidebar-tags-list" ref={tagList.listRef} onScroll={tagList.update} role="region" aria-label="Tags list" tabIndex={tagList.edges.top || tagList.edges.bottom ? 0 : undefined} aria-hidden={tagsCollapsed} inert={tagsCollapsed}>
                <div className="sidebar-list-content tag-list">
                  {pinnedTags.map((tag, index) => <div className="pinned-category-row" key={tag.id}>
                    <button className={`category-link${destination === `tag:${tag.id}` ? ' is-selected' : ''}`} title={tag.name} aria-label={`Open tag ${tag.name}`} aria-current={destination === `tag:${tag.id}` ? 'page' : undefined} data-color-index={index % 5} data-destination={`tag:${tag.id}`} onClick={() => onSelect(`tag:${tag.id}`)} type="button"><svg className="category-nav-icon tag-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /></svg><span className="category-name">{tag.name}</span><span className="category-count">{tagCounts.get(tag.id) ?? 0}</span></button>
                    <button className="pinned-category-unpin" aria-label={`Unpin ${tag.name} from sidebar`} data-tooltip={`Unpin ${tag.name}`} onClick={async () => { if (await onToggleTagPin?.(tag.id, false)) addTagRef.current?.focus(); }} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h8l-1 6 3 3v2H6v-2l3-3zM12 14v6" /><path d="m4 4 16 16" /></svg></button>
                  </div>)}
                  {!pinnedTags.length ? <p className="category-empty-hint">No pinned tags</p> : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="sidebar-tools-links">
        <button className="category-manage-link library-manager-link" onClick={onManage} type="button"><svg className="category-nav-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M2.5 8h7l1.5 2H14v9H2.5z" /><path d="m17.5 3 4 4-4 4-4-4z" /><circle cx="17.5" cy="7" r=".6" /></svg><span>Manage collections &amp; tags</span></button>
        <button className={`category-manage-link${destination === 'backup' ? ' is-selected' : ''}`} aria-current={destination === 'backup' ? 'page' : undefined} onClick={() => onBackup?.()} type="button"><svg className="category-nav-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 4h12l3 3v13H4V4z" /><path d="M8 4v6h8V4M8 20v-6h8v6" /></svg><span>Backup &amp; Restore</span></button>
        <button className={`category-manage-link duplicate-review-link${destination === 'duplicates' ? ' is-selected' : ''}`} aria-current={destination === 'duplicates' ? 'page' : undefined} onClick={() => onDuplicates?.()} type="button"><svg className="category-nav-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5h12v15H8z" /><path d="M4 16V3h12" /><path d="M11 10h6M11 14h6" /></svg><span>Duplicate review</span><span className="category-count" aria-label={`${duplicateGroupCount} possible duplicate groups`}>{duplicateGroupCount}</span></button>
      </div>
    </nav>
  );

}
