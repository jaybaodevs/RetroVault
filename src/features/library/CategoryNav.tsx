import { useRef, useState, type FormEvent } from 'react';
import type { Category } from '../categories/categoryService';
import { MAX_PINNED_CATEGORIES } from '../categories/categoryService';
import type { Tag } from '../tags/tagService';

export type LibraryDestination = 'home' | 'all' | 'collections' | 'tags' | 'favorites' | 'archive' | `category:${string}` | `tag:${string}`;

type CategoryNavProps = {
  categories: Category[];
  tags: Tag[];
  categoryCounts: ReadonlyMap<string, number>;
  tagCounts: ReadonlyMap<string, number>;
  favoriteCount: number;
  archivedCount: number;
  canPinNewCategory?: boolean;
  destination: LibraryDestination;
  onSelect(destination: LibraryDestination): void;
  onToggleCategoryPin?(id: string, isPinned: boolean): Promise<void>;
  onCreateCategory(name: string, isPinned?: boolean): Promise<unknown>;
  onCreateTag(name: string): Promise<Tag>;
  onManage(): void;
};

const navItems = [
  { destination: 'home' as const, label: 'Home', icon: <path d="M3 10 12 3l9 7v10h-6v-6H9v6H3z" /> },
  { destination: 'all' as const, label: 'All Resources', icon: <><path d="m12 3 9 4-9 4-9-4z" /><path d="m3 12 9 4 9-4M3 17l9 4 9-4" /></> },
  { destination: 'collections' as const, label: 'Collections', icon: <><path d="M3 7h7l2 2h9v10H3z" /><path d="M3 7V5h7l2 2" /></> },
  { destination: 'tags' as const, label: 'Tags', icon: <><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /></> },
  { destination: 'favorites' as const, label: 'Favorites', icon: <path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /> },
  { destination: 'archive' as const, label: 'Archive', icon: <><path d="M3 5h18v4H3zM5 9v11h14V9" /><path d="M10 13h4" /></> },
];

export function CategoryNav({ categories, tags, categoryCounts, tagCounts, favoriteCount, archivedCount, canPinNewCategory = true, destination, onSelect, onToggleCategoryPin, onCreateCategory, onCreateTag, onManage }: CategoryNavProps) {
  const [adding, setAdding] = useState<'category' | 'tag' | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pinNewCategory, setPinNewCategory] = useState(false);
  const addCollectionRef = useRef<HTMLButtonElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    setBusy(true);
    setError('');
    try {
      if (adding === 'category') {
        if (pinNewCategory) await onCreateCategory(value, true);
        else await onCreateCategory(value);
        onSelect('collections');
      }
      if (adding === 'tag') await onCreateTag(value);
      setName('');
      setPinNewCategory(false);
      setAdding(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create it.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <nav className="category-nav" aria-label="Your library">
      <div className="primary-nav-links">
        {navItems.map((item) => {
          const count = item.destination === 'favorites' ? favoriteCount : item.destination === 'archive' ? archivedCount : undefined;
          return <button className={`category-link${destination === item.destination ? ' is-selected' : ''}`} aria-current={destination === item.destination ? 'page' : undefined} key={item.destination} onClick={() => onSelect(item.destination)} type="button">
            <svg className="category-nav-icon" aria-hidden="true" viewBox="0 0 24 24">{item.icon}</svg><span>{item.label}</span>{count !== undefined ? <span className="category-count">{count}</span> : null}
          </button>;
        })}
      </div>

      <div className="category-nav-heading">
        <h2>Pinned</h2><span className="pinned-category-limit" aria-label={`${categories.filter((category) => category.isPinned).length} of ${MAX_PINNED_CATEGORIES} pinned`}>{categories.filter((category) => category.isPinned).length}/{MAX_PINNED_CATEGORIES}</span>
        <button ref={addCollectionRef} className="add-category-button" aria-label="Add collection" onClick={() => { setAdding('category'); setError(''); setPinNewCategory(false); }} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button>
      </div>
      {adding === 'category' ? <form className="sidebar-category-form" onSubmit={(event) => void submit(event)}><label className="visually-hidden" htmlFor="sidebar-new-category">New collection name</label><input autoFocus id="sidebar-new-category" maxLength={60} onChange={(event) => setName(event.target.value)} placeholder="e.g. Recipes…" required value={name} /><button className="sidebar-category-submit" aria-label="Save collection" disabled={busy} type="submit">✓</button><label className={`pin-new-category${!canPinNewCategory ? ' is-disabled' : ''}`}><input checked={pinNewCategory} disabled={!canPinNewCategory || busy} onChange={(event) => setPinNewCategory(event.target.checked)} type="checkbox" /><span>Pin in sidebar</span></label>{!canPinNewCategory ? <span className="pin-capacity-note">Sidebar full ({MAX_PINNED_CATEGORIES}/{MAX_PINNED_CATEGORIES})</span> : null}<button className="sidebar-category-cancel" onClick={() => { setAdding(null); setName(''); setPinNewCategory(false); }} type="button">Cancel</button></form> : null}
      <div className="category-list">
        {categories.filter((category) => category.isPinned).map((category, index) => <div className="pinned-category-row" key={category.id}>
          <button className={'category-link' + (destination === 'category:' + category.id ? ' is-selected' : '')} aria-current={destination === 'category:' + category.id ? 'page' : undefined} data-color-index={index % 5} data-purpose={category.purpose} onClick={() => onSelect(`category:${category.id}`)} type="button">
            <svg className="category-folder" aria-hidden="true" viewBox="0 0 24 24"><path d="M2.5 6.5h7l2 2H21v10.8H2.5z" /></svg><span className="category-name">{category.name}</span><span className="category-count">{categoryCounts.get(category.id) ?? 0}</span>
          </button>
          <button className="pinned-category-unpin" aria-label={'Unpin ' + category.name + ' in sidebar'} onClick={async () => { await onToggleCategoryPin?.(category.id, false); addCollectionRef.current?.focus(); }} type="button">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h8l-1 6 3 3v2H6v-2l3-3zM12 14v6" /><path d="m5 5 14 14" /></svg>
          </button>
        </div>)}
        {!categories.some((category) => category.isPinned) ? <p className="category-empty-hint">Pin categories from Collections to keep them handy here.</p> : null}
      </div>

      <div className="category-nav-heading tag-nav-heading"><h2>Tags</h2><button className="add-category-button" aria-label="Add tag" onClick={() => { setAdding('tag'); setError(''); }} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button></div>
      {adding === 'tag' ? <form className="sidebar-category-form" onSubmit={(event) => void submit(event)}><label className="visually-hidden" htmlFor="sidebar-new-tag">New tag name</label><input autoFocus id="sidebar-new-tag" maxLength={60} onChange={(event) => setName(event.target.value)} placeholder="e.g. Read this week…" required value={name} /><button className="sidebar-category-submit" aria-label="Save tag" disabled={busy} type="submit">✓</button><button className="sidebar-category-cancel" onClick={() => { setAdding(null); setName(''); }} type="button">Cancel</button></form> : null}
      {error ? <p className="sidebar-category-error" role="alert">{error}</p> : null}
      <div className="category-list tag-list">{tags.map((tag, index) => <button className={`category-link${destination === `tag:${tag.id}` ? ' is-selected' : ''}`} aria-current={destination === `tag:${tag.id}` ? 'page' : undefined} data-color-index={index % 5} key={tag.id} onClick={() => onSelect(`tag:${tag.id}`)} type="button"><svg className="category-nav-icon tag-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m20 13-7 7L3 10V4h6z" /><circle cx="7.5" cy="7.5" r="1" /></svg><span className="category-name">{tag.name}</span><span className="category-count">{tagCounts.get(tag.id) ?? 0}</span></button>)}</div>
      <button className="category-manage-link" onClick={onManage} type="button">Manage collections</button>
    </nav>
  );
}
