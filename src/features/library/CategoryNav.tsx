import { useCallback, useEffect, useRef, useState } from 'react';
import type { Category } from '../categories/categoryService';
import type { Tag } from '../tags/tagService';
import { SidebarNavItem } from './SidebarNavItem';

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
  const [preference, setPreference] = useState(() => ({ key, collapsed: readCollapsedPreference(key) }));
  const collapsed = preference.key === key ? preference.collapsed : readCollapsedPreference(key);
  const toggle = useCallback(() => {
    const next = !collapsed;
    setPreference({ key, collapsed: next });
    try { window.localStorage.setItem(key, String(next)); } catch { /* Keep this preference in memory when storage is unavailable. */ }
  }, [collapsed, key]);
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

  return [listRef, edges, update] as const;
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
  const [pinnedListRef, pinnedListEdges, updatePinnedList] = useScrollEdges(categories.filter((category) => category.isPinned).length);
  const pinnedTags = tags.filter((tag) => tag.isPinned);
  const [tagListRef, tagListEdges, updateTagList] = useScrollEdges(pinnedTags.length);
  const pinnedCount = categories.filter((category) => category.isPinned).length;
  useEffect(() => {
    if (destination.startsWith('category:') && !pinnedCollapsed) revealDestination(pinnedListRef.current, destination);
    if (destination.startsWith('tag:') && !tagsCollapsed) revealDestination(tagListRef.current, destination);
  }, [destination, pinnedCollapsed, tagsCollapsed, pinnedCount, pinnedTags.length, pinnedListRef, tagListRef]);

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
          const countDescription = count === undefined ? undefined
            : item.destination === 'all' ? `${count} saved resources`
            : item.destination === 'collections' ? `${count} collections`
              : item.destination === 'tags' ? `${count} tags`
                : item.destination === 'favorites' ? `${count} favorite resources`
                  : `${count} archived resources`;
          return <SidebarNavItem
            key={item.destination}
            label={item.label}
            icon={<svg className="category-nav-icon" viewBox="0 0 24 24">{item.icon}</svg>}
            count={count}
            description={countDescription}
            selected={destination === item.destination}
            current={destination === item.destination}
            onClick={() => onSelect(item.destination)}
          />;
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
            <div className="sidebar-scroll-region" data-overflow-top={pinnedListEdges.top} data-overflow-bottom={pinnedListEdges.bottom}>
              <div className="sidebar-scroll-list" id="pinned-collections-list" ref={pinnedListRef} onScroll={updatePinnedList} role="region" aria-label="Pinned collections" tabIndex={pinnedListEdges.top || pinnedListEdges.bottom ? 0 : undefined} aria-hidden={pinnedCollapsed} inert={pinnedCollapsed}>
                <div className="sidebar-list-content">
                  {categories.filter((category) => category.isPinned).map((category, index) => <div className="pinned-category-row" key={category.id}>
                    <SidebarNavItem
                      className="pinned-category-link"
                      label={category.name}
                      ariaLabel={`Open collection ${category.name}`}
                      description={`${categoryCounts.get(category.id) ?? 0} resources`}
                      icon={<svg className="category-folder" viewBox="0 0 24 24"><path d="M2.5 6.5h7l2 2H21v10.8H2.5z" /></svg>}
                      count={categoryCounts.get(category.id) ?? 0}
                      selected={destination === `category:${category.id}`}
                      current={destination === `category:${category.id}`}
                      colorIndex={index % 5}
                      purpose={category.purpose}
                      destination={`category:${category.id}`}
                      onClick={() => onSelect(`category:${category.id}`)}
                    />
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
            <div className="sidebar-scroll-region" data-overflow-top={tagListEdges.top} data-overflow-bottom={tagListEdges.bottom}>
              <div className="sidebar-scroll-list" id="sidebar-tags-list" ref={tagListRef} onScroll={updateTagList} role="region" aria-label="Tags list" tabIndex={tagListEdges.top || tagListEdges.bottom ? 0 : undefined} aria-hidden={tagsCollapsed} inert={tagsCollapsed}>
                <div className="sidebar-list-content tag-list">
                  {pinnedTags.map((tag, index) => <div className="pinned-category-row" key={tag.id}>
                    <SidebarNavItem
                      className="pinned-tag-link"
                      label={tag.name}
                      ariaLabel={`Open tag ${tag.name}`}
                      description={`${tagCounts.get(tag.id) ?? 0} resources`}
                      icon={<svg className="category-nav-icon tag-icon" viewBox="0 0 24 24"><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /></svg>}
                      count={tagCounts.get(tag.id) ?? 0}
                      selected={destination === `tag:${tag.id}`}
                      current={destination === `tag:${tag.id}`}
                      colorIndex={index % 5}
                      destination={`tag:${tag.id}`}
                      onClick={() => onSelect(`tag:${tag.id}`)}
                    />
                    <button className="pinned-category-unpin" aria-label={`Unpin ${tag.name} from sidebar`} data-tooltip={`Unpin ${tag.name}`} onClick={async () => { if (await onToggleTagPin?.(tag.id, false)) addTagRef.current?.focus(); }} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h8l-1 6 3 3v2H6v-2l3-3zM12 14v6" /><path d="m4 4 16 16" /></svg></button>
                  </div>)}
                  {!pinnedTags.length ? <p className="category-empty-hint">No pinned tags</p> : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sidebar-tools-links" aria-labelledby="sidebar-tools-heading">
        <h2 className="sidebar-tools-heading" id="sidebar-tools-heading">Utilities</h2>
        <SidebarNavItem className="utility-nav-item" label="Manage library" icon={<svg className="category-nav-icon" viewBox="0 0 24 24"><path d="M3 8h6.5l2 2H21v9H3z" /><path d="M5 5h6.5l2 2H19" /></svg>} onClick={onManage} />
        <SidebarNavItem className="utility-nav-item" label="Backup & Restore" icon={<svg className="category-nav-icon" viewBox="0 0 24 24"><path d="M5 4h12l3 3v13H4V4z" /><path d="M8 4v6h8V4M8 20v-6h8v6" /></svg>} selected={destination === 'backup'} current={destination === 'backup'} onClick={() => onBackup?.()} />
        <SidebarNavItem className="utility-nav-item" label="Duplicates" icon={<svg className="category-nav-icon" viewBox="0 0 24 24"><path d="M8 5h12v15H8z" /><path d="M4 16V3h12" /><path d="M11 10h6M11 14h6" /></svg>} count={duplicateGroupCount} description={`${duplicateGroupCount} possible duplicate groups`} selected={destination === 'duplicates'} current={destination === 'duplicates'} onClick={() => onDuplicates?.()} />
      </section>
    </nav>
  );

}
