import type { SavedItemWithCategories } from '../items/itemService';

export type QueueFilter = 'active' | 'completed';
export type ResourceSort = 'newest' | 'oldest' | 'title-asc' | 'title-desc';

export type LibraryItemFilter = {
  tagId?: string;
  favoritesOnly?: boolean;
  archivedOnly?: boolean;
  noCollectionOnly?: boolean;
};

export function filterItems(
  items: SavedItemWithCategories[],
  categoryId: string | null,
  query: string,
  queueFilter?: QueueFilter,
  filter: LibraryItemFilter = {},
): SavedItemWithCategories[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return items.filter((item) => {
    if (filter.archivedOnly ? !item.archivedAt : Boolean(item.archivedAt)) return false;
    if (filter.favoritesOnly && !item.isFavorite) return false;
    if (filter.tagId && !item.tags?.some((tag) => tag.id === filter.tagId)) return false;
    if (filter.noCollectionOnly && item.categories.length > 0) return false;
    const selectedMembership = categoryId
      ? item.categories.find((category) => category.categoryId === categoryId)
      : undefined;
    if (categoryId && !selectedMembership) return false;
    if (queueFilter && selectedMembership && Boolean(selectedMembership.completedAt) !== (queueFilter === 'completed')) return false;
    if (!normalizedQuery) return true;
    return [item.title, item.url, item.notes ?? '', ...item.categories.map((category) => category.categoryName), ...(item.tags ?? []).map((tag) => tag.name)]
      .some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
  });
}

export function sortItems(items: SavedItemWithCategories[], sort: ResourceSort): SavedItemWithCategories[] {
  return [...items].sort((a, b) => {
    if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
    if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
    const titleOrder = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    if (titleOrder !== 0) return sort === 'title-asc' ? titleOrder : -titleOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });
}
