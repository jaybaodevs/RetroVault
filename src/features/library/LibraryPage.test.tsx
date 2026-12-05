import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryPage } from './LibraryPage';
import { RetroAlertProvider } from '../retro-alert/RetroAlertProvider';
import { ThemeProvider } from '../theme/ThemeProvider';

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
  isQuickAccess: true,
  categories: [{ categoryId: 'recipes', categoryName: 'Recipes', categoryPurpose: null, completedAt: null }],
};

describe('LibraryPage', () => {
  function renderLibrary() { return render(<ThemeProvider><RetroAlertProvider><LibraryPage /></RetroAlertProvider></ThemeProvider>); }
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    service.ensureDefaultCategories.mockResolvedValue([watch, recipes]);
    service.listCategories.mockResolvedValue([recipes, watch]);
    service.listItems.mockResolvedValue([item]);
    service.listTags.mockResolvedValue([]);
  });

  it('initializes default categories and browses saved links by category', async () => {
    renderLibrary();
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
    renderLibrary();
    await screen.findByRole('heading', { name: 'Weeknight soup' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search your library' }), { target: { value: 'noodles' } });
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Weeknight soup' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'No links found' })).toBeInTheDocument();
  });

  it('shows pinned resources in the Home Quick Access area', async () => {
    renderLibrary();
    const quickAccess = await screen.findByRole('complementary', { name: 'Quick access' });
    expect(within(quickAccess).getByRole('link', { name: 'Weeknight soup' })).toHaveAttribute('href', item.url);
    expect(within(quickAccess).getByText('Pinned links')).toBeInTheDocument();
  });

  it('groups search and actions in the top bar and keeps sidebar controls unique', async () => {
    renderLibrary();
    await screen.findByRole('heading', { name: 'Your library at a glance' });
    const topbar = document.querySelector<HTMLElement>('.library-topbar')!;
    const sidebar = document.querySelector<HTMLElement>('.library-sidebar')!;

    expect(within(topbar).getByRole('searchbox', { name: 'Search your library' })).toBeInTheDocument();
    expect(within(topbar).getByRole('button', { name: 'Add resource' })).toBeInTheDocument();
    expect(within(topbar).getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument();
    expect(within(topbar).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(topbar.querySelector('.search-shortcut')).toHaveTextContent(/^(Ctrl|⌘)\+K$/);
    expect(sidebar.querySelector('.theme-sidebar-toggle')).not.toBeInTheDocument();
    expect(sidebar.querySelector('.signout-link')).not.toBeInTheDocument();
    expect(sidebar).toHaveTextContent('Private library');

    fireEvent.click(within(topbar).getByRole('button', { name: 'Add resource' }));
    expect(await screen.findByRole('dialog', { name: /save a link/i })).toBeInTheDocument();
  });

  it.each([
    ['Ctrl+K', { ctrlKey: true }],
    ['Cmd+K', { metaKey: true }],
  ])('focuses global search for %s outside editable controls', async (_shortcut, modifiers) => {
    renderLibrary();
    const search = await screen.findByRole('searchbox', { name: 'Search your library' });
    fireEvent.keyDown(window, { key: 'k', ...modifiers });
    expect(search).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Add resource' }));
    const url = await screen.findByLabelText(/Link/);
    url.focus();
    fireEvent.keyDown(url, { key: 'k', ctrlKey: true });
    expect(url).toHaveFocus();
  });

  it('toggles and persists the theme from the top bar', async () => {
    renderLibrary();
    await screen.findByRole('heading', { name: 'Your library at a glance' });

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(window.localStorage.getItem('retrovault-theme')).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  });

  it('pins a category from Collections and keeps it in the full list and sidebar', async () => {
    service.setCategoryPinned.mockResolvedValue({ ...recipes, isPinned: true });
    renderLibrary();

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

  it('allows more than five collections to be pinned', async () => {
    const pinned = Array.from({ length: 5 }, (_, index) => ({
      ...recipes,
      id: `pinned-${index}`,
      name: `Pinned ${index + 1}`,
      isPinned: true,
    }));
    const unpinned = { ...recipes, id: 'sixth', name: 'Sixth collection' };
    service.setCategoryPinned.mockResolvedValue({ ...unpinned, isPinned: true });
    service.ensureDefaultCategories.mockResolvedValue([watch, ...pinned, unpinned]);
    service.listCategories.mockResolvedValue([watch, ...pinned, unpinned]);
    renderLibrary();

    fireEvent.click(await screen.findByRole('button', { name: 'Collections' }));

    const pinButton = screen.getByRole('button', { name: 'Pin Sixth collection to sidebar' });
    expect(pinButton).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Unpin Pinned 1 from sidebar' })).toBeEnabled();
    fireEvent.click(pinButton);
    await waitFor(() => expect(service.setCategoryPinned).toHaveBeenCalledWith('sixth', true));
    expect(await screen.findByRole('button', { name: 'Unpin Sixth collection from sidebar' })).toBeEnabled();
    expect(screen.getByRole('navigation', { name: 'Your library' })).toHaveTextContent('6');
  });

  it('asks before signing out and leaves the session alone when cancelled', async () => {
    renderLibrary();
    await screen.findByRole('heading', { name: 'Your library at a glance' });
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stay' }));
    expect(signOut).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('heading', { name: 'Lock your vault?' });
    fireEvent.click(document.querySelector('.retro-alert .primary-button')!);
    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
  });

  it('keeps the library open and reports failure when sign-out fails', async () => {
    signOut.mockRejectedValueOnce(new Error('network'));
    renderLibrary();
    await screen.findByRole('heading', { name: 'Your library at a glance' });
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('heading', { name: 'Lock your vault?' });
    fireEvent.click(document.querySelector('.retro-alert .primary-button')!);
    expect(await screen.findByRole('heading', { name: 'Could not sign out' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your library at a glance' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Vault locked' })).not.toBeInTheDocument();
  });

  it('does not show a success popup after sign-out succeeds', async () => {
    let finishSignOut!: () => void;
    signOut.mockImplementationOnce(() => new Promise<void>((resolve) => { finishSignOut = resolve; }));
    renderLibrary();
    await screen.findByRole('heading', { name: 'Your library at a glance' });
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stay' }));
    expect(screen.queryByRole('heading', { name: 'Vault locked' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    fireEvent.click(document.querySelector('.retro-alert .primary-button')!);
    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
    expect(screen.queryByRole('heading', { name: 'Vault locked' })).not.toBeInTheDocument();
    finishSignOut();
    expect(screen.queryByRole('heading', { name: 'Vault locked' })).not.toBeInTheDocument();
  });
});
