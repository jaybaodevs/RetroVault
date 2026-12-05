import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoryNav } from './CategoryNav';

const categories = [
  { id: 'recipes', ownerId: 'owner', name: 'Recipes', purpose: null, isPinned: true, createdAt: '', updatedAt: '' },
  { id: 'watch', ownerId: 'owner', name: 'Watch Later', purpose: 'watch_later' as const, isPinned: false, createdAt: '', updatedAt: '' },
  { id: 'skills', ownerId: 'owner', name: 'AI Skills', purpose: 'ai_skills' as const, isPinned: true, createdAt: '', updatedAt: '' },
];

function renderNav(overrides: Partial<Parameters<typeof CategoryNav>[0]> = {}) {
  return render(<CategoryNav
    categories={categories}
    tags={[]}
    categoryCounts={new Map()}
    tagCounts={new Map()}
    resourceCount={0}
    collectionCount={categories.length}
    tagTotalCount={0}
    favoriteCount={0}
    archivedCount={0}
    destination="home"
    onSelect={vi.fn()}
    onToggleCategoryPin={vi.fn().mockResolvedValue(true)}
    onRequestCreateCategory={vi.fn()}
    onRequestCreateTag={vi.fn()}
    onManage={vi.fn()}
    {...overrides}
  />);
}

describe('CategoryNav pinned categories', () => {
  beforeEach(() => window.localStorage.clear());

  it('shows pinned user and queue categories and hides unpinned categories', () => {
    renderNav();

    expect(screen.getByRole('heading', { name: 'Pinned' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open collection Recipes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open collection AI Skills' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Watch Later/ })).not.toBeInTheDocument();
  });

  it('shows guidance when no categories are pinned', () => {
    renderNav({ categories: categories.map((category) => ({ ...category, isPinned: false })) });

    expect(screen.getByText('No pinned collections')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open collection Recipes' })).not.toBeInTheDocument();
  });

  it('requests the new-collection dialog from the sidebar add button', () => {
    const onRequestCreateCategory = vi.fn();
    renderNav({ onRequestCreateCategory });

    fireEvent.click(screen.getByRole('button', { name: 'Add collection' }));
    expect(onRequestCreateCategory).toHaveBeenCalledOnce();
  });

  it('collapses pinned collections and tags independently and remembers the state', () => {
    const { unmount } = renderNav({ userId: 'owner' });
    const pinnedToggle = document.querySelector('[aria-controls="pinned-collections-list"]') as HTMLButtonElement;
    const tagsToggle = document.querySelector('[aria-controls="sidebar-tags-list"]') as HTMLButtonElement;

    fireEvent.click(pinnedToggle);
    expect(pinnedToggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('pinned-collections-list')).toHaveAttribute('aria-hidden', 'true');
    expect(tagsToggle).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(tagsToggle);
    expect(tagsToggle).toHaveAttribute('aria-expanded', 'false');
    unmount();

    renderNav({ userId: 'owner' });
    expect(document.querySelector('[aria-controls="pinned-collections-list"]')).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('[aria-controls="sidebar-tags-list"]')).toHaveAttribute('aria-expanded', 'false');
  });

  it('requests the new-tag dialog when Add tag is used', () => {
    const onRequestCreateTag = vi.fn();
    renderNav({ onRequestCreateTag });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));

    expect(onRequestCreateTag).toHaveBeenCalledOnce();
    expect(screen.queryByRole('textbox', { name: 'New tag name' })).not.toBeInTheDocument();
  });

  it('uses concise utility labels and keeps their navigation behavior', () => {
    const onManage = vi.fn();
    const onBackup = vi.fn();
    const onDuplicates = vi.fn();
    renderNav({ destination: 'duplicates', duplicateGroupCount: 3, onManage, onBackup, onDuplicates });

    expect(screen.getByRole('heading', { name: 'Utilities' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Manage library' }));
    fireEvent.click(screen.getByRole('button', { name: 'Backup & Restore' }));
    const duplicates = screen.getByRole('button', { name: 'Duplicates' });
    expect(duplicates).toHaveAttribute('aria-current', 'page');
    expect(duplicates).toHaveAttribute('aria-description', '3 possible duplicate groups');
    expect(duplicates).toHaveTextContent('3');
    fireEvent.click(duplicates);

    expect(onManage).toHaveBeenCalledOnce();
    expect(onBackup).toHaveBeenCalledOnce();
    expect(onDuplicates).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: /Manage collections & tags/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Duplicate review/ })).not.toBeInTheDocument();
  });

  it('gives primary, pinned, and utility links the same three navigation slots', () => {
    renderNav({ duplicateGroupCount: 2 });

    const items = document.querySelectorAll('.sidebar-nav-item');
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.children[0]).toHaveClass('sidebar-nav-icon-container');
      expect(item.children[1]).toHaveClass('sidebar-nav-label');
      expect(item.children[2]).toHaveClass('sidebar-nav-trailing');
    }
  });
});
