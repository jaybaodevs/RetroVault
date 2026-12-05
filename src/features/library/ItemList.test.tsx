import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SavedItemWithCategories } from '../items/itemService';
import { ItemList } from './ItemList';

const item: SavedItemWithCategories = {
  id: 'resource-1',
  ownerId: 'user-1',
  title: 'Example video',
  url: 'https://www.youtube.com/watch?v=example',
  notes: null,
  createdAt: '2026-12-04T00:00:00.000Z',
  updatedAt: '2026-12-04T00:00:00.000Z',
  categories: [],
  tags: [],
};

describe('ItemList', () => {
  it('lets an open Home row menu extend beyond the list card', () => {
    render(<ItemList
      variant="home"
      items={[item]}
      selectedCategoryId={null}
      queuePurpose={null}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      onToggleCompletion={vi.fn()}
      onToggleFavorite={vi.fn()}
      onToggleArchive={vi.fn()}
      onSelectTag={vi.fn()}
    />);

    const list = screen.getByRole('region', { name: 'Saved links' });
    fireEvent.click(screen.getByLabelText('More actions for Example video'));
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();

    expect(list).toHaveClass('home-resource-list');
    expect((list as HTMLElement).style.overflow).toBe('visible');
  });
});
