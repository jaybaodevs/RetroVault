import type { SavedItemWithCategories } from '../items/itemService';

export type QueueFilter = 'active' | 'completed';

export function filterItems(
  items: SavedItemWithCategories[],
  categoryId: string | null,
  query: string,
  queueFilter?: QueueFilter,
): SavedItemWithCategories[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return items.filter((item) => {
    const selectedMembership = categoryId
      ? item.categories.find((category) => category.categoryId === categoryId)
      : undefined;
    if (categoryId && !selectedMembership) return false;
    if (queueFilter && selectedMembership && Boolean(selectedMembership.completedAt) !== (queueFilter === 'completed')) return false;
    if (!normalizedQuery) return true;
    return [item.title, item.url, item.notes ?? ''].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
  });
}
