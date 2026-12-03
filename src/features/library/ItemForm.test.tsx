import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ItemForm } from './ItemForm';

const categories = [
  { id: 'watch', name: 'Watch Later', purpose: 'watch_later' as const, isPinned: false, ownerId: 'owner', createdAt: '', updatedAt: '' },
  { id: 'recipes', name: 'Recipes', purpose: null, isPinned: false, ownerId: 'owner', createdAt: '', updatedAt: '' },
];

describe('ItemForm', () => {
  it('submits the URL and selected categories while leaving title optional', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ItemForm categories={categories} onSave={onSave} onCreateCategory={vi.fn()} onCancel={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Link *'), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByLabelText('Recipes'));
    fireEvent.click(screen.getByRole('button', { name: 'Save link' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ url: 'https://recipes.example/pie', title: '', notes: '', categoryIds: ['recipes'], tagIds: [] }));
  });

  it('creates a category in place and selects it immediately', async () => {
    const onCreateCategory = vi.fn().mockResolvedValue({ ...categories[1], id: 'new-category', name: 'Recipes' });
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ItemForm categories={categories.slice(0, 1)} onSave={onSave} onCreateCategory={onCreateCategory} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /create a category/i }));
    fireEvent.change(screen.getByLabelText('New category name'), { target: { value: 'Recipes' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/ }));
    await waitFor(() => expect(onCreateCategory).toHaveBeenCalledWith('Recipes'));
    fireEvent.change(screen.getByLabelText('Link *'), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save link' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ categoryIds: ['new-category'] })));
  });

  it('shows URL validation errors returned by the save service', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Only HTTP and HTTPS URLs are supported.'));
    render(<ItemForm categories={[]} onSave={onSave} onCreateCategory={vi.fn()} onCancel={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Link *'), { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/only http and https/i);
  });
});
