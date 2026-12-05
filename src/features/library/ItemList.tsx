import type { CategoryPurpose } from '../../lib/database.types';
import type { SavedItemWithCategories } from '../items/itemService';
import type { Tag } from '../tags/tagService';
import { CompletionControl } from './CompletionControl';

type ItemListProps = {
  variant?: 'standard' | 'home';
  items: SavedItemWithCategories[];
  selectedCategoryId: string | null;
  queuePurpose: CategoryPurpose | null;
  onEdit(item: SavedItemWithCategories): void;
  onDelete(item: SavedItemWithCategories): void;
  onToggleCompletion(item: SavedItemWithCategories): Promise<void>;
  onToggleFavorite(item: SavedItemWithCategories): Promise<void>;
  onToggleArchive(item: SavedItemWithCategories): Promise<void>;
  onSelectTag(tag: Tag): void;
};

function savedDateLabel(value: string): string {
  const savedDate = new Date(value);
  if (Number.isNaN(savedDate.getTime())) return '';

  const now = new Date();
  const savedDay = Date.UTC(savedDate.getFullYear(), savedDate.getMonth(), savedDate.getDate());
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysAgo = Math.round((today - savedDay) / 86_400_000);

  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  return savedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function ResourceLabels({ item, onSelectTag, className = 'item-tags' }: { item: SavedItemWithCategories; onSelectTag(tag: Tag): void; className?: string }) {
  if (!item.categories.length && !item.tags?.length) return null;

  return <ul className={className} aria-label="Collections and tags">{item.categories.map((category) => <li className="item-category-chip" key={category.categoryId}>{category.categoryName}</li>)}{item.tags?.map((tag) => <li key={tag.id}><button onClick={() => onSelectTag(tag)} type="button">{tag.name}</button></li>)}</ul>;
}

export function ItemList({ variant = 'standard', items, selectedCategoryId, queuePurpose, onEdit, onDelete, onToggleCompletion, onToggleFavorite, onToggleArchive, onSelectTag }: ItemListProps) {
  const isHomeVariant = variant === 'home';
  const isQueueItem = queuePurpose === 'watch_later' || queuePurpose === 'read_later';

  return (
    <section className={`saved-item-list${isHomeVariant ? ' home-resource-list' : ''}`} aria-label="Saved links" style={isHomeVariant ? { overflow: 'visible' } : undefined}>
      {items.map((item) => {
        const hostname = new URL(item.url).hostname;
        const displayHostname = hostname.replace(/^www\./, '');
        const siteInitial = displayHostname.charAt(0).toUpperCase();

        return (
          <article className={`saved-item${isHomeVariant ? ' home-resource-row' : ''}${isQueueItem ? ' queue-item' : ''}`} key={item.id}>
            {isHomeVariant ? <button className={`icon-button favorite-toggle${item.isFavorite ? ' is-favorite' : ''}`} aria-label={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={Boolean(item.isFavorite)} onClick={() => void onToggleFavorite(item)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /></svg></button> : null}
            {isHomeVariant ? <span className="home-site-mark" aria-hidden="true">{siteInitial}</span> : null}

            <div className="saved-item-content">
              <h2><a href={item.url} target="_blank" rel="noreferrer" title={isHomeVariant ? item.title : undefined}>{item.title}</a></h2>
              <a className="item-url" href={item.url} target="_blank" rel="noreferrer">{isHomeVariant ? displayHostname : hostname}</a>
              {item.notes ? <p className="item-notes">{item.notes}</p> : null}
              {!isHomeVariant ? <ResourceLabels item={item} onSelectTag={onSelectTag} /> : null}
            </div>

            {isHomeVariant ? <div className="home-resource-categories"><ResourceLabels className="home-resource-tags" item={item} onSelectTag={onSelectTag} /></div> : null}
            {isHomeVariant ? <time className="home-resource-date" dateTime={item.createdAt}>{savedDateLabel(item.createdAt)}</time> : null}
            {isHomeVariant ? <details className="home-row-menu">
              <summary aria-label={`More actions for ${item.title}`}><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></svg></summary>
              <div className="home-row-menu-panel">
                <button onClick={(event) => { const menu = event.currentTarget.closest('details'); if (menu) menu.open = false; onEdit(item); }} type="button">Edit</button>
                <button onClick={(event) => { const menu = event.currentTarget.closest('details'); if (menu) menu.open = false; void onToggleArchive(item); }} type="button">Archive</button>
                <button className="home-row-delete" onClick={(event) => { const menu = event.currentTarget.closest('details'); if (menu) menu.open = false; onDelete(item); }} type="button">Delete</button>
              </div>
            </details> : isQueueItem ? <div className="saved-item-actions queue-item-actions">
              <CompletionControl completedAt={item.categories.find((category) => category.categoryId === selectedCategoryId)?.completedAt ?? null} completionLabel={queuePurpose === 'watch_later' ? 'watched' : 'read'} onToggle={() => onToggleCompletion(item)} />
              <button className={`icon-button favorite-toggle${item.isFavorite ? ' is-favorite' : ''}`} aria-label={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={Boolean(item.isFavorite)} onClick={() => void onToggleFavorite(item)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /></svg></button>
              <details className="home-row-menu queue-item-menu">
                <summary aria-label={`More actions for ${item.title}`}><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></svg></summary>
                <div className="home-row-menu-panel">
                  <button onClick={(event) => { const menu = event.currentTarget.closest('details'); if (menu) menu.open = false; onEdit(item); }} type="button">Edit</button>
                  <button onClick={(event) => { const menu = event.currentTarget.closest('details'); if (menu) menu.open = false; void onToggleArchive(item); }} type="button">Archive</button>
                  <button className="home-row-delete" onClick={(event) => { const menu = event.currentTarget.closest('details'); if (menu) menu.open = false; onDelete(item); }} type="button">Delete</button>
                </div>
              </details>
            </div> : <div className="saved-item-actions">
              <button className={`icon-button favorite-toggle${item.isFavorite ? ' is-favorite' : ''}`} aria-label={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={Boolean(item.isFavorite)} onClick={() => void onToggleFavorite(item)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" /></svg></button>
              <button className="small-button quiet-button" onClick={() => onEdit(item)} type="button">Edit</button>
              <button className="small-button quiet-button" onClick={() => void onToggleArchive(item)} type="button">{item.archivedAt ? 'Restore' : 'Archive'}</button>
              <button className="small-button quiet-button" onClick={() => onDelete(item)} type="button">Delete</button>
            </div>}
          </article>
        );
      })}
    </section>
  );
}
