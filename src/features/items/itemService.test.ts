import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DuplicateUrlError,
  deleteItem,
  listItems,
  saveItem,
  setCategoryCompletion,
  updateItem,
} from './itemService';

const { supabaseMock, listCategoriesMock, listTagsMock } = vi.hoisted(() => ({
  supabaseMock: {
    auth: { getUser: vi.fn() },
    from: vi.fn(),
  },
  listCategoriesMock: vi.fn(),
  listTagsMock: vi.fn(),
}));

vi.mock('../../lib/supabase', () => ({
  getSupabaseClient: () => supabaseMock,
}));

vi.mock('../categories/categoryService', () => ({
  listCategories: listCategoriesMock,
}));

vi.mock('../tags/tagService', () => ({
  listTags: listTagsMock,
}));

type QueryResult = {
  data: unknown;
  error: { code?: string; message: string } | null;
};

type QueryBuilder = {
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  upsert: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
  in: ReturnType<typeof vi.fn>;
  order: ReturnType<typeof vi.fn>;
  single: ReturnType<typeof vi.fn>;
  maybeSingle: ReturnType<typeof vi.fn>;
  then: (
    onfulfilled?: ((value: QueryResult) => unknown) | null,
    onrejected?: ((reason: unknown) => unknown) | null,
  ) => PromiseLike<unknown>;
};

const builders: QueryBuilder[] = [];
const resultsByTable = new Map<string, QueryResult[]>();

const categories = [
  { id: 'cat-read', name: 'Read Later', purpose: 'read_later' as const },
  { id: 'cat-watch', name: 'Watch Later', purpose: 'watch_later' as const },
  { id: 'cat-recipes', name: 'Recipes', purpose: null },
];

const itemRow = {
  id: 'item-1',
  owner_id: 'user-1',
  title: 'example.com',
  url: 'https://example.com/recipe',
  url_normalized: 'https://example.com/recipe',
  notes: null,
  is_favorite: false,
  is_quick_access: false,
  created_at: '2026-12-03T00:00:00.000Z',
  updated_at: '2026-12-03T00:00:00.000Z',
};

function queueResults(table: string, ...results: QueryResult[]) {
  resultsByTable.set(table, results);
}

function result(data: unknown, error: QueryResult['error'] = null): QueryResult {
  return { data, error };
}

function makeBuilder(response: QueryResult): QueryBuilder {
  const builder = {} as QueryBuilder;
  const chain = vi.fn(() => builder);
  builder.select = chain;
  builder.insert = chain;
  builder.update = vi.fn(() => builder);
  builder.delete = vi.fn(() => builder);
  builder.upsert = chain;
  builder.eq = chain;
  builder.in = chain;
  builder.order = chain;
  builder.single = vi.fn().mockResolvedValue(response);
  builder.maybeSingle = vi.fn().mockResolvedValue(response);
  builder.then = (onfulfilled, onrejected) => Promise.resolve(response).then(onfulfilled, onrejected);
  builders.push(builder);
  return builder;
}

describe('itemService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    builders.length = 0;
    resultsByTable.clear();
    supabaseMock.auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    });
    supabaseMock.from.mockImplementation((table: string) => {
      const response = resultsByTable.get(table)?.shift() ?? result(table === 'item_tags' ? [] : null);
      return makeBuilder(response);
    });
    listCategoriesMock.mockResolvedValue(categories);
    listTagsMock.mockResolvedValue([]);
  });

  it('saves a normalized link with hostname title fallback and category membership', async () => {
    const membership = {
      owner_id: 'user-1',
      saved_item_id: 'item-1',
      category_id: 'cat-recipes',
      completed_at: null,
      created_at: '2026-12-03T00:00:00.000Z',
    };
    queueResults('saved_items', result(itemRow), result(itemRow));
    queueResults('item_categories', result(null), result([membership]));

    const item = await saveItem({
      url: ' HTTPS://EXAMPLE.com:443/recipe ',
      title: '  ',
      notes: '  ',
      categoryIds: ['cat-recipes'],
    });

    expect(item.title).toBe('example.com');
    expect(item.url).toBe('https://example.com/recipe');
    expect(item.categories).toEqual([
      { categoryId: 'cat-recipes', categoryName: 'Recipes', categoryPurpose: null, completedAt: null },
    ]);
    expect(builders[0]?.insert).toHaveBeenCalledWith({
      owner_id: 'user-1',
      title: 'example.com',
      url: 'https://example.com/recipe',
      url_normalized: 'https://example.com/recipe',
      notes: null,
      is_favorite: false,
    });
    expect(builders[1]?.upsert).toHaveBeenCalledWith(
      [{ owner_id: 'user-1', saved_item_id: 'item-1', category_id: 'cat-recipes' }],
      { onConflict: 'saved_item_id,category_id', ignoreDuplicates: true },
    );
  });

  it('persists the favorite toggle when creating a resource', async () => {
    queueResults('saved_items', result({ ...itemRow, is_favorite: true }), result({ ...itemRow, is_favorite: true }));
    queueResults('item_categories', result([]));
    queueResults('item_tags', result([]));

    const item = await saveItem({ url: itemRow.url, title: 'Recipe', categoryIds: [], isFavorite: true });

    expect(builders[0]?.insert).toHaveBeenCalledWith(expect.objectContaining({ is_favorite: true }));
    expect(item.isFavorite).toBe(true);
  });

  it('persists the Quick Access toggle when creating a resource', async () => {
    queueResults('saved_items', result({ ...itemRow, is_quick_access: true }), result({ ...itemRow, is_quick_access: true }));
    queueResults('item_categories', result([]));
    queueResults('item_tags', result([]));

    const item = await saveItem({ url: itemRow.url, title: 'Recipe', categoryIds: [], isQuickAccess: true });

    expect(builders[0]?.insert).toHaveBeenCalledWith(expect.objectContaining({ is_quick_access: true }));
    expect(item.isQuickAccess).toBe(true);
  });

  it('persists the Quick Access toggle when updating a resource', async () => {
    queueResults('saved_items', result({ id: 'item-1' }), result(null), result(itemRow));
    queueResults('item_categories', result([]), result([]));
    queueResults('item_tags', result([]), result([]));

    await updateItem('item-1', { url: itemRow.url, title: 'Recipe', categoryIds: [], isQuickAccess: true });

    expect(builders.find((query) => query.update.mock.calls.length > 0)?.update).toHaveBeenCalledWith(expect.objectContaining({ is_quick_access: true }));
  });

  it('persists the favorite toggle when updating a resource', async () => {
    queueResults('saved_items', result({ id: 'item-1' }), result(null), result(itemRow));
    queueResults('item_categories', result([]), result([]));
    queueResults('item_tags', result([]), result([]));

    await updateItem('item-1', { url: itemRow.url, title: 'Recipe', categoryIds: [], isFavorite: true });

    expect(builders.find((query) => query.update.mock.calls.length > 0)?.update).toHaveBeenCalledWith(expect.objectContaining({ is_favorite: true }));
  });

  it('preserves an existing favorite when an update omits the favorite field', async () => {
    queueResults('saved_items', result({ id: 'item-1' }), result(null), result(itemRow));
    queueResults('item_categories', result([]), result([]));
    queueResults('item_tags', result([]), result([]));

    await updateItem('item-1', { url: itemRow.url, title: 'Recipe', categoryIds: [] });

    const updatePayload = builders.find((query) => query.update.mock.calls.length > 0)?.update.mock.calls[0]?.[0];
    expect(updatePayload).not.toHaveProperty('is_favorite');
    expect(updatePayload).not.toHaveProperty('is_quick_access');
  });

  it('reuses a duplicate normalized URL without overwriting saved details', async () => {
    const existing = { ...itemRow, title: 'Original title', notes: 'Original notes' };
    const membership = {
      owner_id: 'user-1',
      saved_item_id: 'item-1',
      category_id: 'cat-read',
      completed_at: '2026-12-02T00:00:00.000Z',
      created_at: '2026-12-01T00:00:00.000Z',
    };
    queueResults(
      'saved_items',
      result(null, { code: '23505', message: 'duplicate URL' }),
      result(existing),
      result(existing),
    );
    queueResults('item_categories', result(null), result(null), result([membership]));

    const item = await saveItem({
      url: 'https://EXAMPLE.com:443/recipe',
      title: 'New title',
      notes: 'New note',
      categoryIds: ['cat-read'],
    });

    expect(item.title).toBe('Original title');
    expect(item.notes).toBe('Original notes');
    expect(item.categories[0]?.completedAt).toBe('2026-12-02T00:00:00.000Z');
    expect(builders.filter((query) => query.update.mock.calls.length > 0)).toHaveLength(0);
  });

  it('lists saved items with their category names and completion state', async () => {
    const membership = {
      owner_id: 'user-1',
      saved_item_id: 'item-1',
      category_id: 'cat-read',
      completed_at: '2026-12-02T00:00:00.000Z',
      created_at: '2026-12-01T00:00:00.000Z',
    };
    queueResults('saved_items', result([itemRow]));
    queueResults('item_categories', result([membership]));

    const items = await listItems();

    expect(items).toHaveLength(1);
    expect(items[0]?.categories[0]).toEqual({
      categoryId: 'cat-read',
      categoryName: 'Read Later',
      categoryPurpose: 'read_later',
      completedAt: '2026-12-02T00:00:00.000Z',
    });
  });

  it('reduces a legacy multi-collection resource to its chosen main collection', async () => {
    const oldMemberships = [
      {
        owner_id: 'user-1',
        saved_item_id: 'item-1',
        category_id: 'cat-read',
        completed_at: '2026-12-02T00:00:00.000Z',
        created_at: '2026-12-01T00:00:00.000Z',
      },
      {
        owner_id: 'user-1',
        saved_item_id: 'item-1',
        category_id: 'cat-watch',
        completed_at: null,
        created_at: '2026-12-01T00:00:00.000Z',
      },
    ];
    const finalMemberships = [
      {
        owner_id: 'user-1',
        saved_item_id: 'item-1',
        category_id: 'cat-recipes',
        completed_at: null,
        created_at: '2026-12-03T00:00:00.000Z',
      },
    ];
    queueResults('saved_items', result(itemRow), result(itemRow), result(itemRow));
    queueResults(
      'item_categories',
      result(oldMemberships),
      result(null),
      result(null),
      result(finalMemberships),
    );

    const item = await updateItem('item-1', {
      url: itemRow.url,
      title: 'Recipe',
      notes: null,
      categoryIds: ['cat-recipes'],
    });

    expect(item.categories.map((category) => category.categoryId)).toEqual(['cat-recipes']);
    expect(builders.some((query) => query.delete.mock.calls.length > 0)).toBe(true);
    expect(builders.flatMap((query) => query.insert.mock.calls.map(([payload]) => payload))).toContainEqual([
      { owner_id: 'user-1', saved_item_id: 'item-1', category_id: 'cat-recipes' },
    ]);
  });

  it('deletes a saved item by id', async () => {
    queueResults('saved_items', result({ id: 'item-1' }));

    await expect(deleteItem('item-1')).resolves.toBeUndefined();
    expect(builders[0]?.delete).toHaveBeenCalled();
  });

  it('rejects an edit that changes the URL to another saved item', async () => {
    queueResults('saved_items', result({ id: 'item-1' }), result(null, { code: '23505', message: 'duplicate URL' }));
    queueResults('item_categories', result([]));

    await expect(updateItem('item-1', {
      url: 'https://another.example/page',
      title: 'Other page',
      notes: null,
      categoryIds: [],
    })).rejects.toBeInstanceOf(DuplicateUrlError);
  });

  it('clears completion on only the selected item/category membership', async () => {
    queueResults('item_categories', result(null));

    await setCategoryCompletion('item-1', 'cat-read', false);

    expect(builders[0]?.update).toHaveBeenCalledWith({ completed_at: null });
    expect(builders[0]?.eq).toHaveBeenCalledWith('saved_item_id', 'item-1');
    expect(builders[0]?.eq).toHaveBeenCalledWith('category_id', 'cat-read');
  });
});
