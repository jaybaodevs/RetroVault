import type { CategoryPurpose } from '../../lib/database.types';
import type { SavedItemWithCategories } from '../items/itemService';
import { CompletionControl } from './CompletionControl';

type ItemListProps = {
  items: SavedItemWithCategories[];
  selectedCategoryId: string | null;
  queuePurpose: CategoryPurpose | null;
  onEdit(item: SavedItemWithCategories): void;
  onDelete(item: SavedItemWithCategories): void;
  onToggleCompletion(item: SavedItemWithCategories): Promise<void>;
};

export function ItemList({ items, selectedCategoryId, queuePurpose, onEdit, onDelete, onToggleCompletion }: ItemListProps) {
  return (
    <div className="saved-item-list" aria-label="Saved links">
      {items.map((item) => (
        <article className="saved-item" key={item.id}>
          <div className="saved-item-content">
            <h2><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></h2>
            <a className="item-url" href={item.url} target="_blank" rel="noreferrer">{new URL(item.url).hostname}</a>
            {item.notes ? <p className="item-notes">{item.notes}</p> : null}
            {item.categories.length ? <ul className="item-tags" aria-label="Categories">{item.categories.map((category) => <li key={category.categoryId}>{category.categoryName}</li>)}</ul> : null}
          </div>
          <div className="saved-item-actions">
            {queuePurpose === 'watch_later' || queuePurpose === 'read_later' ? (
              <CompletionControl
                completedAt={item.categories.find((category) => category.categoryId === selectedCategoryId)?.completedAt ?? null}
                completionLabel={queuePurpose === 'watch_later' ? 'watched' : 'read'}
                onToggle={() => onToggleCompletion(item)}
              />
            ) : null}
            <button className="small-button quiet-button" onClick={() => onEdit(item)} type="button">Edit</button>
            <button className="small-button quiet-button" onClick={() => onDelete(item)} type="button">Delete</button>
          </div>
        </article>
      ))}
    </div>
  );
}
