import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ItemForm } from './ItemForm';
import { RetroAlertProvider } from '../retro-alert/RetroAlertProvider';

const categories = [
  { id: 'watch', name: 'Watch Later', purpose: 'watch_later' as const, isPinned: false, ownerId: 'owner', createdAt: '', updatedAt: '' },
  { id: 'recipes', name: 'Recipes', purpose: null, isPinned: false, ownerId: 'owner', createdAt: '', updatedAt: '' },
];

describe('ItemForm', () => {
  beforeEach(() => window.localStorage.clear());

  function renderForm(props: React.ComponentProps<typeof ItemForm>) {
    return render(<RetroAlertProvider><ItemForm {...props} /></RetroAlertProvider>);
  }

  it('submits the URL and selected categories while leaving title optional', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderForm({ categories, onSave, onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: 'Select collection' }));
    fireEvent.click(screen.getByRole('option', { name: /Recipes/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save resource/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://recipes.example/pie', categoryIds: ['recipes'] }), { addAnother: false }));
  });

  it('creates a category in place and selects it immediately', async () => {
    const onCreateCategory = vi.fn().mockResolvedValue({ ...categories[1], id: 'new-category', name: 'Recipes' });
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderForm({ categories: categories.slice(0, 1), onSave, onCreateCategory, onCancel: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: 'Select collection' }));
    fireEvent.click(screen.getByRole('button', { name: /create a collection/i }));
    fireEvent.change(screen.getByLabelText('New collection name'), { target: { value: 'Recipes' } });
    fireEvent.click(screen.getByRole('button', { name: /^Create$/ }));
    await waitFor(() => expect(onCreateCategory).toHaveBeenCalledWith('Recipes'));
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: /Save resource/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ categoryIds: ['new-category'] }), { addAnother: false }));
  });

  it('shows URL validation errors returned by the save service', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Only HTTP and HTTPS URLs are supported.'));
    renderForm({ categories: [], onSave, onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: /Save resource/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/only http and https/i);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps tags and notes collapsed until More options is opened', () => {
    renderForm({ categories, tags: [], onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    expect(screen.queryByLabelText('Notes')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /more options/i })).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: /more options/i }));
    expect(screen.getByRole('button', { name: /fewer options/i })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText(/Notes/)).toBeInTheDocument();
  });

  it('preserves the selected collection when saving and adding another', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderForm({ categories, onSave, onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: /select collection/i }));
    fireEvent.click(screen.getByRole('option', { name: /recipes/i }));
    fireEvent.click(screen.getByRole('button', { name: /save and add another/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://recipes.example/pie',
      categoryIds: ['recipes'],
    }), { addAnother: true }));
    await waitFor(() => expect(screen.getByLabelText(/Link/)).toHaveValue(''));
    expect(screen.getByRole('button', { name: /select collection/i })).toHaveTextContent('Recipes');
  });

  it('suggests a matching existing collection without selecting it automatically', () => {
    renderForm({ categories, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://www.youtube.com/watch?v=1' } });
    expect(screen.getByText('Suggested collection')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /select collection/i })).toHaveTextContent('No collection');
  });

  it('closes the active collection dropdown with Escape before the editor', () => {
    renderForm({ categories, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: 'Select collection' }));
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search collections' }), { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Main collection Optional · choose one' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'SAVE A LINK' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'DISCARD ENTRY?' })).not.toBeInTheDocument();
  });

  it('asks before dismissing a changed entry and keeps all fields when editing is resumed', async () => {
    const onCancel = vi.fn();
    renderForm({ categories, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close resource editor' }));
    expect(await screen.findByRole('heading', { name: 'DISCARD ENTRY?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Link/)).toHaveValue('https://recipes.example/pie');
  });

  it('persists a favorite toggle with the saved resource', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderForm({ categories, onSave, onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: /more options/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Favorite' }));
    fireEvent.click(screen.getByRole('button', { name: /Save resource/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ isFavorite: true }), { addAnother: false }));
  });

  it('persists a resource Quick Access pin independently of its favorite status', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderForm({ categories, onSave, onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: /more options/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Quick Access' }));
    fireEvent.click(screen.getByRole('button', { name: /Save resource/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ isFavorite: false, isQuickAccess: true }), { addAnother: false }));
  });

  it('explains how to fix a missing Quick Access database column', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("Could not find the 'is_quick_access' column of 'saved_items' in the schema cache"));
    renderForm({ categories, onSave, onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://recipes.example/pie' } });
    fireEvent.click(screen.getByRole('button', { name: /more options/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Quick Access' }));
    fireEvent.click(screen.getByRole('button', { name: /Save resource/ }));
    expect(await screen.findByText(/Apply supabase\/migrations\/202612040001_resource_quick_access\.sql/)).toBeInTheDocument();
  });

  it('filters, selects, and removes multiple tags', () => {
    const tags = [
      { id: 'ai', ownerId: 'owner', name: 'AI Skill', isPinned: false, createdAt: '' },
      { id: 'project', ownerId: 'owner', name: 'My Project', isPinned: false, createdAt: '' },
      { id: 'design', ownerId: 'owner', name: 'Design', isPinned: false, createdAt: '' },
    ];
    renderForm({ categories, tags, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    const search = screen.getByRole('combobox', { name: 'Tags Optional · add multiple' });
    fireEvent.change(search, { target: { value: 'AI' } });
    expect(screen.getByRole('option', { name: 'AI Skill' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'My Project' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: 'AI Skill' }));
    fireEvent.change(search, { target: { value: 'Project' } });
    fireEvent.click(screen.getByRole('option', { name: 'My Project' }));
    expect(screen.getByRole('button', { name: 'Remove AI Skill' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove My Project' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove AI Skill' }));
    expect(screen.queryByRole('button', { name: 'Remove AI Skill' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove My Project' })).toBeInTheDocument();
  });

  it('does not highlight a tag until the user moves through the options', () => {
    const tags = [{ id: 'anime', ownerId: 'owner', name: 'Anime', isPinned: false, createdAt: '' }];
    renderForm({ categories, tags, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    const search = screen.getByRole('combobox', { name: 'Tags Optional · add multiple' });
    fireEvent.click(search);
    expect(screen.getByRole('option', { name: 'Anime' })).not.toHaveClass('is-active');
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: 'Anime' })).toHaveClass('is-active');
  });

  it('closes the tag dropdown when clicking outside it', () => {
    const tags = [{ id: 'anime', ownerId: 'owner', name: 'Anime', isPinned: false, createdAt: '' }];
    renderForm({ categories, tags, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    const search = screen.getByRole('combobox', { name: 'Tags Optional · add multiple' });
    fireEvent.click(search);
    expect(screen.getByRole('option', { name: 'Anime' })).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByLabelText(/Link/));
    expect(screen.queryByRole('option', { name: 'Anime' })).not.toBeInTheDocument();
  });

  it('closes the collection dropdown when clicking outside it', () => {
    renderForm({ categories, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: 'Select collection' }));
    expect(screen.getByRole('option', { name: /Recipes/ })).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByLabelText(/Link/));
    expect(screen.queryByRole('option', { name: /Recipes/ })).not.toBeInTheDocument();
  });

  it('offers tag creation directly from the tag dropdown', async () => {
    const createdTag = { id: 'new-tag', ownerId: 'owner', name: 'New topic', isPinned: false, createdAt: '' };
    const onCreateTag = vi.fn().mockResolvedValue(createdTag);
    renderForm({ categories, onCreateTag, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.click(screen.getByRole('combobox', { name: 'Tags Optional · add multiple' }));
    fireEvent.click(screen.getByRole('button', { name: /Add a new tag/i }));
    fireEvent.change(screen.getByLabelText('New tag name'), { target: { value: 'New topic' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create tag' }));
    await waitFor(() => expect(onCreateTag).toHaveBeenCalledWith('New topic'));
    expect(screen.queryByLabelText('New tag name')).not.toBeInTheDocument();
  });

  it('blocks a saved duplicate and ignores the item being edited', () => {
    const existing = { id: 'existing', ownerId: 'owner', title: 'Saved recipe', url: 'https://recipes.example/pie', notes: null, isFavorite: false, archivedAt: null, createdAt: '', updatedAt: '', categories: [] };
    const { rerender } = renderForm({ categories, items: [existing], onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://RECIPES.example:443/pie' } });
    expect(screen.getByText('ALREADY SAVED')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save resource/ })).toBeDisabled();
    rerender(<RetroAlertProvider><ItemForm categories={categories} items={[existing]} initialItem={existing} onSave={vi.fn()} onCreateCategory={vi.fn()} onCancel={vi.fn()} /></RetroAlertProvider>);
    expect(screen.queryByText('ALREADY SAVED')).not.toBeInTheDocument();
  });

  it('blocks changing an edited resource to another resource URL', () => {
    const current = { id: 'current', ownerId: 'owner', title: 'Current', url: 'https://example.com/current', notes: null, isFavorite: false, archivedAt: null, createdAt: '', updatedAt: '', categories: [] };
    const existing = { ...current, id: 'existing', title: 'Already saved', url: 'https://example.com/other' };
    renderForm({ categories, items: [current, existing], initialItem: current, onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    fireEvent.change(screen.getByLabelText(/Link/), { target: { value: 'https://example.com/other' } });
    expect(screen.getByText('ALREADY SAVED')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save changes/ })).toBeDisabled();
  });

  it('uses a remembered collection unless the current page provides one', () => {
    window.localStorage.setItem('retrovault:user-1:last-collection', 'recipes');
    const { unmount } = renderForm({ categories, ownerId: 'user-1', onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    expect(screen.getByRole('button', { name: 'Select collection' })).toHaveTextContent('Recipes');
    unmount();
    renderForm({ categories, ownerId: 'user-1', explicitCategoryId: 'watch', onSave: vi.fn(), onCreateCategory: vi.fn(), onCancel: vi.fn() });
    expect(screen.getByRole('button', { name: 'Select collection' })).toHaveTextContent('Watch Later');
  });
});
