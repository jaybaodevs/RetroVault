import { describe, expect, it } from 'vitest';
import { filterItems } from './librarySelectors';
import type { SavedItemWithCategories } from '../items/itemService';

const items: SavedItemWithCategories[] = [
  {
    id: 'a', ownerId: 'owner', title: 'Sourdough guide', url: 'https://bread.example/start', notes: 'Bake this weekend',
    createdAt: '', updatedAt: '',
    categories: [{ categoryId: 'recipes', categoryName: 'Recipes', categoryPurpose: null, completedAt: null }],
  },
  {
    id: 'b', ownerId: 'owner', title: 'React documentation', url: 'https://react.dev', notes: null,
    createdAt: '', updatedAt: '',
    categories: [{ categoryId: 'read', categoryName: 'Read Later', categoryPurpose: 'read_later', completedAt: null }],
  },
  {
    id: 'c', ownerId: 'owner', title: 'Old film review', url: 'https://film.example/review', notes: 'Read the final chapter',
    createdAt: '', updatedAt: '',
    categories: [{ categoryId: 'read', categoryName: 'Read Later', categoryPurpose: 'read_later', completedAt: '2026-12-01' }],
  },
];

describe('filterItems', () => {
  it('filters by category and combines it with case-insensitive search', () => {
    expect(filterItems(items, 'recipes', 'BAKE').map((item) => item.id)).toEqual(['a']);
    expect(filterItems(items, 'recipes', 'react')).toEqual([]);
  });

  it('searches titles, URLs, and notes and returns all items for an empty query', () => {
    expect(filterItems(items, null, 'REACT')).toHaveLength(1);
    expect(filterItems(items, null, 'final chapter')).toHaveLength(1);
    expect(filterItems(items, null, ' ')).toHaveLength(3);
  });

  it('filters queue items by active or completed membership state', () => {
    expect(filterItems(items, 'read', '', 'active').map((item) => item.id)).toEqual(['b']);
    expect(filterItems(items, 'read', '', 'completed').map((item) => item.id)).toEqual(['c']);
  });
});
