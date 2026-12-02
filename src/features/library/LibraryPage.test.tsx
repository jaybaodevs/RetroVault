import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryPage } from './LibraryPage';

const { service, signOut } = vi.hoisted(() => ({
  service: {
    ensureDefaultCategories: vi.fn(),
    listCategories: vi.fn(),
    listItems: vi.fn(),
  },
  signOut: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ signOut }) }));
vi.mock('../categories/categoryService', () => ({
  createCategory: vi.fn(), deleteCategory: vi.fn(), ensureDefaultCategories: service.ensureDefaultCategories,
  listCategories: service.listCategories, renameCategory: vi.fn(),
}));
vi.mock('../items/itemService', () => ({ deleteItem: vi.fn(), listItems: service.listItems, saveItem: vi.fn(), setCategoryCompletion: vi.fn(), updateItem: vi.fn() }));

const recipes = { id: 'recipes', ownerId: 'user', name: 'Recipes', purpose: null, createdAt: '', updatedAt: '' };
const watch = { id: 'watch', ownerId: 'user', name: 'Watch Later', purpose: 'watch_later', createdAt: '', updatedAt: '' };
const item = {
  id: 'item', ownerId: 'user', title: 'Weeknight soup', url: 'https://food.example/soup', notes: 'Try this soon', createdAt: '', updatedAt: '',
  categories: [{ categoryId: 'recipes', categoryName: 'Recipes', categoryPurpose: null, completedAt: null }],
};

describe('LibraryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    service.ensureDefaultCategories.mockResolvedValue([watch, recipes]);
    service.listCategories.mockResolvedValue([recipes, watch]);
    service.listItems.mockResolvedValue([item]);
  });

  it('initializes default categories and browses saved links by category', async () => {
    render(<LibraryPage />);
    expect(await screen.findByRole('heading', { name: 'All items' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Weeknight soup' })).toBeInTheDocument();
    expect(service.ensureDefaultCategories).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Recipes' }));
    expect(await screen.findByRole('heading', { name: 'Recipes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Weeknight soup' })).toBeInTheDocument();
  });

  it('searches saved titles and notes', async () => {
    render(<LibraryPage />);
    await screen.findByRole('heading', { name: 'Weeknight soup' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search your library' }), { target: { value: 'noodles' } });
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Weeknight soup' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'No links found' })).toBeInTheDocument();
  });
});
