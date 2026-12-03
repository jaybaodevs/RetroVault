import type { SavedItemWithCategories } from '../items/itemService';

export type QueueFilter = 'active' | 'completed';

export type LibraryItemFilter = {
  tagId?: string;
  favoritesOnly?: boolean;
  archivedOnly?: boolean;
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
