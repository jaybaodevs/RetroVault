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
    favoriteCount={0}
    archivedCount={0}
    destination="home"
    onSelect={vi.fn()}
    onToggleCategoryPin={vi.fn().mockResolvedValue(true)}
    onRequestCreateCategory={vi.fn()}
    onCreateTag={vi.fn().mockResolvedValue({ id: 'tag', ownerId: 'owner', name: 'Tag', createdAt: '' })}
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
    const pinnedToggle = screen.getByRole('button', { name: /Pinned/ });
    const tagsToggle = document.querySelector('[aria-controls="sidebar-tags-list"]') as HTMLButtonElement;

    fireEvent.click(pinnedToggle);
    expect(pinnedToggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('pinned-collections-list')).toHaveAttribute('aria-hidden', 'true');
    expect(tagsToggle).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(tagsToggle);
    expect(tagsToggle).toHaveAttribute('aria-expanded', 'false');
    unmount();

    renderNav({ userId: 'owner' });
    expect(screen.getByRole('button', { name: /Pinned/ })).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('[aria-controls="sidebar-tags-list"]')).toHaveAttribute('aria-expanded', 'false');
  });

  it('reopens tags when Add tag is used while the section is collapsed', () => {
    renderNav({ userId: 'owner' });
    const tagsToggle = document.querySelector('[aria-controls="sidebar-tags-list"]') as HTMLButtonElement;

    fireEvent.click(tagsToggle);
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));

    expect(tagsToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: 'New tag name' })).toBeInTheDocument();
  });
});
