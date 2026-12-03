import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryPage } from './LibraryPage';

const { service, signOut } = vi.hoisted(() => ({
  service: {
    ensureDefaultCategories: vi.fn(),
    listCategories: vi.fn(),
    listItems: vi.fn(),
    listTags: vi.fn(),
    setCategoryPinned: vi.fn(),
  },
  signOut: vi.fn(),
}));

vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ signOut }) }));
vi.mock('../categories/categoryService', () => ({
  createCategory: vi.fn(), deleteCategory: vi.fn(), ensureDefaultCategories: service.ensureDefaultCategories,
  listCategories: service.listCategories, renameCategory: vi.fn(), setCategoryPinned: service.setCategoryPinned,
}));
vi.mock('../items/itemService', () => ({ deleteItem: vi.fn(), listItems: service.listItems, saveItem: vi.fn(), setCategoryCompletion: vi.fn(), updateItem: vi.fn() }));
vi.mock('../tags/tagService', () => ({
  createTag: vi.fn(),
  listTags: service.listTags,
}));

const recipes = { id: 'recipes', ownerId: 'user', name: 'Recipes', purpose: null, isPinned: false, createdAt: '', updatedAt: '' };
const watch = { id: 'watch', ownerId: 'user', name: 'Watch Later', purpose: 'watch_later', isPinned: false, createdAt: '', updatedAt: '' };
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
    service.listTags.mockResolvedValue([]);
  });

  it('initializes default categories and browses saved links by category', async () => {
    render(<LibraryPage />);
    expect(await screen.findByRole('heading', { name: 'Your library at a glance' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Weeknight soup' })).toBeInTheDocument();
    expect(service.ensureDefaultCategories).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Collections' }));
    expect(await screen.findByRole('heading', { name: 'Collections' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open Recipes' }));
    expect(await screen.findByRole('heading', { name: 'Recipes', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Weeknight soup' })).toBeInTheDocument();
  });

  it('searches saved titles and notes', async () => {
    render(<LibraryPage />);
    await screen.findByRole('heading', { name: 'Weeknight soup' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search your library' }), { target: { value: 'noodles' } });
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Weeknight soup' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'No links found' })).toBeInTheDocument();
  });

  it('pins a category from Collections and keeps it in the full list and sidebar', async () => {
    service.setCategoryPinned.mockResolvedValue({ ...recipes, isPinned: true });
    render(<LibraryPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Collections' }));
    const pinButton = await screen.findByRole('button', { name: 'Pin Recipes to sidebar' });
    expect(pinButton).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(pinButton);

    await waitFor(() => expect(service.setCategoryPinned).toHaveBeenCalledWith('recipes', true));
    expect(await screen.findByRole('button', { name: 'Unpin Recipes from sidebar' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Open Recipes' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Your library' })).toHaveTextContent('Recipes');
    expect(screen.getByRole('heading', { name: 'Collections' })).toBeInTheDocument();
  });
});
