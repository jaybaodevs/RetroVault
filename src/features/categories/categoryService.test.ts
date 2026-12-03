import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createCategory,
  deleteCategory,
  ensureDefaultCategories,
  renameCategory,
  setCategoryPinned,
} from './categoryService';

const { supabaseMock } = vi.hoisted(() => ({
  supabaseMock: {
    auth: { getUser: vi.fn() },
    rpc: vi.fn(),
    from: vi.fn(),
  },
}));

vi.mock('../../lib/supabase', () => ({
  supabase: supabaseMock,
  supabaseConfigured: true,
  getSupabaseClient: () => supabaseMock,
}));

const categoryRow = {
  id: 'category-1',
  owner_id: 'user-1',
  name: 'Recipes',
  purpose: null,
  is_pinned: false,
  created_at: '2026-12-03T00:00:00.000Z',
  updated_at: '2026-12-03T00:00:00.000Z',
};

const defaultRows = [
  { ...categoryRow, name: 'Watch Later', purpose: 'watch_later' as const },
  { ...categoryRow, id: 'category-2', name: 'Read Later', purpose: 'read_later' as const },
  { ...categoryRow, id: 'category-3', name: 'GitHub Repos', purpose: 'github_repos' as const },
  { ...categoryRow, id: 'category-4', name: 'AI Skills', purpose: 'ai_skills' as const },
];

describe('categoryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseMock.auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    });
  });

  it('loads the four seeded categories through the idempotent initializer', async () => {
    supabaseMock.rpc.mockResolvedValue({ data: defaultRows, error: null });

    const categories = await ensureDefaultCategories();

    expect(supabaseMock.rpc).toHaveBeenCalledWith('ensure_default_categories');
    expect(categories).toHaveLength(4);
    expect(categories[0]).toMatchObject({ ownerId: 'user-1', name: 'Watch Later', purpose: 'watch_later' });
  });

  it('trims category names and assigns the current owner', async () => {
    const single = vi.fn().mockResolvedValue({ data: categoryRow, error: null });
    const select = vi.fn().mockReturnValue({ single });
    const insert = vi.fn().mockReturnValue({ select });
    supabaseMock.from.mockReturnValue({ insert });

    const category = await createCategory('  Recipes  ');

    expect(insert).toHaveBeenCalledWith({
      owner_id: 'user-1',
      name: 'Recipes',
      purpose: null,
      is_pinned: false,
    });
    expect(category).toMatchObject({ name: 'Recipes', isPinned: false });
  });

  it('reports an existing category name as a conflict', async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    });
    const select = vi.fn().mockReturnValue({ single });
    const insert = vi.fn().mockReturnValue({ select });
    supabaseMock.from.mockReturnValue({ insert });

    await expect(createCategory('recipes')).rejects.toThrow('A category with that name already exists.');
  });

  it('renames a category without changing its purpose', async () => {
    const single = vi.fn().mockResolvedValue({
      data: { ...categoryRow, name: 'Food' },
      error: null,
    });
    const select = vi.fn().mockReturnValue({ single });
    const eq = vi.fn().mockReturnValue({ select });
    const update = vi.fn().mockReturnValue({ eq });
    supabaseMock.from.mockReturnValue({ update });

    const category = await renameCategory('category-1', ' Food ');

    expect(update).toHaveBeenCalledWith({ name: 'Food' });
    expect(category.name).toBe('Food');
  });

  it.each([true, false])('updates the owner category pinned state to %s', async (isPinned) => {
    const single = vi.fn().mockResolvedValue({
      data: { ...categoryRow, is_pinned: isPinned },
      error: null,
    });
    const select = vi.fn().mockReturnValue({ single });
    const eq = vi.fn().mockReturnValue({ select });
    const update = vi.fn().mockReturnValue({ eq });
    supabaseMock.from.mockReturnValue({ update });

    const category = await setCategoryPinned('category-1', isPinned);

    expect(supabaseMock.from).toHaveBeenCalledWith('categories');
    expect(update).toHaveBeenCalledWith({ is_pinned: isPinned });
    expect(eq).toHaveBeenCalledWith('id', 'category-1');
    expect(category).toMatchObject({ id: 'category-1', isPinned });
  });

  it('prevents deleting a queue category', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { ...categoryRow, purpose: 'read_later' },
      error: null,
    });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    supabaseMock.from.mockReturnValue({ select });

    await expect(deleteCategory('category-1')).rejects.toThrow(/queue category/i);
  });

  it('deletes a custom category while retaining database cascade behavior for its memberships', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: categoryRow, error: null });
    const readEq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq: readEq });

    const single = vi.fn().mockResolvedValue({ data: { id: 'category-1' }, error: null });
    const deleteSelect = vi.fn().mockReturnValue({ single });
    const deleteEq = vi.fn().mockReturnValue({ select: deleteSelect });
    const remove = vi.fn().mockReturnValue({ eq: deleteEq });

    supabaseMock.from
      .mockReturnValueOnce({ select })
      .mockReturnValueOnce({ delete: remove });

    await expect(deleteCategory('category-1')).resolves.toBeUndefined();
    expect(remove).toHaveBeenCalled();
  });
});
