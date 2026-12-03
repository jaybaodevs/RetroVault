import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
    onCreateCategory={vi.fn().mockResolvedValue(undefined)}
    onCreateTag={vi.fn().mockResolvedValue({ id: 'tag', ownerId: 'owner', name: 'Tag', createdAt: '' })}
    onManage={vi.fn()}
    {...overrides}
  />);
}

describe('CategoryNav pinned categories', () => {
  it('shows pinned user and queue categories and hides unpinned categories', () => {
    renderNav();

    expect(screen.getByRole('heading', { name: 'Pinned' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Recipes/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /AI Skills/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Watch Later/ })).not.toBeInTheDocument();
  });

  it('shows guidance when no categories are pinned', () => {
    renderNav({ categories: categories.map((category) => ({ ...category, isPinned: false })) });

    expect(screen.getByText('Pin categories from Collections to keep them handy here.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Recipes/ })).not.toBeInTheDocument();
  });

  it('opens the full Collections page after creating a new unpinned category', async () => {
    const onSelect = vi.fn();
    const onCreateCategory = vi.fn().mockResolvedValue(undefined);
    renderNav({ onSelect, onCreateCategory });

    fireEvent.click(screen.getByRole('button', { name: 'Add collection' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'New collection name' }), { target: { value: 'Cooking' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save collection' }));

    await waitFor(() => {
      expect(onCreateCategory).toHaveBeenCalledWith('Cooking');
      expect(onSelect).toHaveBeenCalledWith('collections');
    });
  });
});
