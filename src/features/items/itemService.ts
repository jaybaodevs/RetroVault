import type { CategoryPurpose, Database } from '../../lib/database.types';
import { getSupabaseClient } from '../../lib/supabase';
import { listCategories, type Category } from '../categories/categoryService';
import { listTags, type Tag } from '../tags/tagService';
import { normalizeUrl } from './url';

type ItemRow = Database['public']['Tables']['saved_items']['Row'];
type MembershipRow = Database['public']['Tables']['item_categories']['Row'];
type ItemTagRow = Database['public']['Tables']['item_tags']['Row'];

export type ItemCategory = {
  categoryId: string;
  categoryName: string;
  categoryPurpose: CategoryPurpose | null;
  completedAt: string | null;
};

export type SavedItem = {
  id: string;
  ownerId: string;
  title: string;
  url: string;
  notes: string | null;
  isFavorite?: boolean;
  isQuickAccess?: boolean;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SavedItemWithCategories = SavedItem & { categories: ItemCategory[]; tags?: Tag[] };

export type SaveItemInput = {
  url: string;
  title?: string;
  notes?: string | null;
  categoryIds: string[];
  tagIds?: string[];
  isFavorite?: boolean;
  isQuickAccess?: boolean;
};

export type UpdateItemInput = SaveItemInput;

export type RestoreItemInput = SaveItemInput & {
  archivedAt: string | null;
  queues: Array<{ categoryId: string; completedAt: string | null }>;
};

function singleCategoryIds(categoryIds: string[]): string[] {
  const uniqueIds = [...new Set(categoryIds)];
  if (uniqueIds.length > 1) throw new Error('Choose one main collection for each resource.');
  return uniqueIds;
}

export class DuplicateUrlError extends Error {
  constructor() {
    super('That link is already saved. Open the existing item to edit it.');
    this.name = 'DuplicateUrlError';
  }
}

function mapItem(row: ItemRow): SavedItem {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    url: row.url,
    notes: row.notes,
    isFavorite: row.is_favorite,
    isQuickAccess: row.is_quick_access,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapItemTags(rows: ItemTagRow[], tags: Tag[]): Map<string, Tag[]> {
  const byId = new Map(tags.map((tag) => [tag.id, tag]));
  const tagsByItem = new Map<string, Tag[]>();
  for (const row of rows) {
    const tag = byId.get(row.tag_id);
    if (!tag) continue;
    const current = tagsByItem.get(row.saved_item_id) ?? [];
    current.push(tag);
    tagsByItem.set(row.saved_item_id, current);
  }
  return tagsByItem;
}

function mapMemberships(
  rows: MembershipRow[],
  categories: Category[],
): ItemCategory[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return rows.flatMap((row) => {
    const category = byId.get(row.category_id);
    if (!category) return [];
    return [{
      categoryId: category.id,
      categoryName: category.name,
      categoryPurpose: category.purpose,
      completedAt: row.completed_at,
    }];
  });
}

function titleFor(input: string | undefined, url: string): string {
  const title = input?.trim();
  return title || new URL(url).hostname;
}

function notesFor(notes: string | null | undefined): string | null {
  return notes?.trim() || null;
}

function throwItemError(error: { code?: string; message: string }): never {
  if (error.code === '23505') throw new DuplicateUrlError();
  throw new Error(error.message);
}

async function getItemById(id: string): Promise<SavedItemWithCategories> {
  const client = getSupabaseClient();
  const [{ data: row, error: itemError }, { data: memberships, error: membershipError }, { data: tagLinks, error: tagError }, categories, tags] = await Promise.all([
    client.from('saved_items').select('*').eq('id', id).single(),
    client.from('item_categories').select('*').eq('saved_item_id', id),
    client.from('item_tags').select('*').eq('saved_item_id', id),
    listCategories(),
    listTags(),
  ]);
  if (itemError) throw new Error(itemError.message);
  if (membershipError) throw new Error(membershipError.message);
  if (tagError) throw new Error(tagError.message);
  const tagsByItem = mapItemTags(tagLinks, tags);
  return { ...mapItem(row), categories: mapMemberships(memberships, categories), tags: tagsByItem.get(id) ?? [] };
}

export async function listItems(): Promise<SavedItemWithCategories[]> {
  const client = getSupabaseClient();
  const [{ data: rows, error: itemError }, { data: memberships, error: membershipError }, { data: tagLinks, error: tagError }, categories, tags] = await Promise.all([
    client.from('saved_items').select('*').order('updated_at', { ascending: false }),
    client.from('item_categories').select('*'),
    client.from('item_tags').select('*'),
    listCategories(),
    listTags(),
  ]);
  if (itemError) throw new Error(itemError.message);
  if (membershipError) throw new Error(membershipError.message);
  if (tagError) throw new Error(tagError.message);

  const categoriesByItem = new Map<string, MembershipRow[]>();
  for (const membership of memberships) {
    const existing = categoriesByItem.get(membership.saved_item_id) ?? [];
    existing.push(membership);
    categoriesByItem.set(membership.saved_item_id, existing);
  }
  const tagsByItem = mapItemTags(tagLinks, tags);
  return rows.map((row) => ({
    ...mapItem(row),
    categories: mapMemberships(categoriesByItem.get(row.id) ?? [], categories),
    tags: tagsByItem.get(row.id) ?? [],
  }));
}

export async function saveItem(input: SaveItemInput): Promise<SavedItemWithCategories> {
  const selectedCategoryIds = singleCategoryIds(input.categoryIds);
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!userData.user) throw new Error('Sign in before saving a link.');

  const url = normalizeUrl(input.url);
  const payload: Database['public']['Tables']['saved_items']['Insert'] = {
    owner_id: userData.user.id,
    title: titleFor(input.title, url),
    url,
    url_normalized: url,
    notes: notesFor(input.notes),
    is_favorite: Boolean(input.isFavorite),
  };
  if (input.isQuickAccess) payload.is_quick_access = true;
  let itemId: string;
  let isDuplicate = false;
  const { data: inserted, error: insertError } = await client
    .from('saved_items')
    .insert(payload)
    .select('id')
    .single();

  if (insertError?.code === '23505') {
    isDuplicate = true;
    const { data: existing, error } = await client
      .from('saved_items')
      .select('id')
      .eq('url_normalized', url)
      .single();
    if (error) throw new Error(error.message);
    itemId = existing.id;
  } else if (insertError) {
    throwItemError(insertError);
  } else {
    itemId = inserted.id;
  }

  let categoryIds = selectedCategoryIds;
  if (isDuplicate && categoryIds.length) {
    const { data: existingMemberships, error } = await client
      .from('item_categories')
      .select('category_id')
      .eq('saved_item_id', itemId);
    if (error) throw new Error(error.message);
    if (existingMemberships?.length) categoryIds = [];
  }
  if (categoryIds.length) {
    const { error } = await client.from('item_categories').upsert(
      categoryIds.map((categoryId) => ({
        owner_id: userData.user.id,
        saved_item_id: itemId,
        category_id: categoryId,
      })),
      { onConflict: 'saved_item_id,category_id', ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);
  }
  const tagIds = [...new Set(input.tagIds ?? [])];
  if (tagIds.length) {
    const { error } = await client.from('item_tags').upsert(
      tagIds.map((tagId) => ({ owner_id: userData.user.id, saved_item_id: itemId, tag_id: tagId })),
      { onConflict: 'saved_item_id,tag_id', ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);
  }
  return getItemById(itemId);
}

export async function restoreItemIfMissing(input: RestoreItemInput): Promise<{ created: boolean; item: SavedItemWithCategories }> {
  const selectedCategoryIds = singleCategoryIds(input.categoryIds);
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!userData.user) throw new Error('Sign in before restoring a backup.');

  const url = normalizeUrl(input.url);
  const { data: inserted, error: insertError } = await client.from('saved_items').insert({
    owner_id: userData.user.id,
    title: titleFor(input.title, url),
    url,
    url_normalized: url,
    notes: notesFor(input.notes),
    is_favorite: Boolean(input.isFavorite),
    is_quick_access: Boolean(input.isQuickAccess),
  }).select('id').single();

  if (insertError?.code === '23505') {
    const { data: existing, error } = await client.from('saved_items').select('id').eq('url_normalized', url).single();
    if (error) throw new Error(error.message);
    return { created: false, item: await getItemById(existing.id) };
  }
  if (insertError) throwItemError(insertError);

  const itemId = inserted.id;
  try {
    const categories = [
      ...selectedCategoryIds.map((categoryId) => ({ owner_id: userData.user.id, saved_item_id: itemId, category_id: categoryId })),
      ...input.queues.map(({ categoryId }) => ({ owner_id: userData.user.id, saved_item_id: itemId, category_id: categoryId })),
    ];
    if (categories.length) {
      const { error } = await client.from('item_categories').insert(categories);
      if (error) throw new Error(error.message);
    }
    const tagIds = [...new Set(input.tagIds ?? [])];
    if (tagIds.length) {
      const { error } = await client.from('item_tags').insert(tagIds.map((tagId) => ({ owner_id: userData.user.id, saved_item_id: itemId, tag_id: tagId })));
      if (error) throw new Error(error.message);
    }
    if (input.archivedAt) await setItemArchived(itemId, true, input.archivedAt);
    for (const queue of input.queues) {
      if (queue.completedAt) await setCategoryCompletion(itemId, queue.categoryId, true, queue.completedAt);
    }
    return { created: true, item: await getItemById(itemId) };
  } catch (error) {
    try { await deleteItem(itemId); } catch (rollbackError) {
      const detail = rollbackError instanceof Error ? rollbackError.message : 'unknown rollback error';
      throw new Error(`${error instanceof Error ? error.message : 'Backup item restore failed.'} The partial resource could not be rolled back: ${detail}`);
    }
    throw error;
  }
}

export async function updateItem(id: string, input: UpdateItemInput): Promise<SavedItemWithCategories> {
  const selectedCategoryIds = singleCategoryIds(input.categoryIds);
  const client = getSupabaseClient();
  const { data: current, error: currentError } = await client
    .from('saved_items')
    .select('id')
    .eq('id', id)
    .single();
  if (currentError) throw new Error(currentError.message);
  if (!current) throw new Error('Saved link not found.');

  const [{ data: previous, error: previousError }, { data: previousTags, error: previousTagsError }] = await Promise.all([
    client.from('item_categories').select('*').eq('saved_item_id', id),
    client.from('item_tags').select('*').eq('saved_item_id', id),
  ]);
  if (previousError) throw new Error(previousError.message);
  if (previousTagsError) throw new Error(previousTagsError.message);

  const url = normalizeUrl(input.url);
  const updatePayload: Database['public']['Tables']['saved_items']['Update'] = {
    title: titleFor(input.title, url),
    url,
    url_normalized: url,
    notes: notesFor(input.notes),
    updated_at: new Date().toISOString(),
  };
  if (input.isFavorite !== undefined) updatePayload.is_favorite = input.isFavorite;
  if (input.isQuickAccess !== undefined) updatePayload.is_quick_access = input.isQuickAccess;
  const { error: updateError } = await client
    .from('saved_items')
    .update(updatePayload)
    .eq('id', id);
  if (updateError) throwItemError(updateError);

  const nextIds = new Set(selectedCategoryIds);
  const previousIds = new Set(previous.map((membership) => membership.category_id));
  const removedIds = [...previousIds].filter((categoryId) => !nextIds.has(categoryId));
  const addedIds = [...nextIds].filter((categoryId) => !previousIds.has(categoryId));

  if (removedIds.length) {
    const { error } = await client
      .from('item_categories')
      .delete()
      .eq('saved_item_id', id)
      .in('category_id', removedIds);
    if (error) throw new Error(error.message);
  }
  if (addedIds.length) {
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError) throw new Error(userError.message);
    if (!userData.user) throw new Error('Sign in before editing a saved link.');
    const { error } = await client.from('item_categories').insert(
      addedIds.map((categoryId) => ({ owner_id: userData.user.id, saved_item_id: id, category_id: categoryId })),
    );
    if (error) throw new Error(error.message);
  }

  if (input.tagIds !== undefined) {
    const nextTagIds = new Set(input.tagIds);
    const previousTagIds = new Set(previousTags.map((link) => link.tag_id));
    const removedTagIds = [...previousTagIds].filter((tagId) => !nextTagIds.has(tagId));
    const addedTagIds = [...nextTagIds].filter((tagId) => !previousTagIds.has(tagId));
    if (removedTagIds.length) {
      const { error } = await client.from('item_tags').delete().eq('saved_item_id', id).in('tag_id', removedTagIds);
      if (error) throw new Error(error.message);
    }
    if (addedTagIds.length) {
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError) throw new Error(userError.message);
      if (!userData.user) throw new Error('Sign in before editing a saved link.');
      const { error } = await client.from('item_tags').insert(
        addedTagIds.map((tagId) => ({ owner_id: userData.user.id, saved_item_id: id, tag_id: tagId })),
      );
      if (error) throw new Error(error.message);
    }
  }
  return getItemById(id);
}

export async function setItemFavorite(id: string, favorite: boolean): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('saved_items')
    .update({ is_favorite: favorite, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function setItemArchived(id: string, archived: boolean, archivedAt?: string): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('saved_items')
    .update({ archived_at: archived ? archivedAt ?? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('The saved link could not be found or its archive status could not be updated.');
}

export async function deleteItem(id: string): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('saved_items')
    .delete()
    .eq('id', id)
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Saved link could not be deleted.');
}

export async function setCategoryCompletion(
  savedItemId: string,
  categoryId: string,
  completed: boolean,
  completedAt?: string,
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('item_categories')
    .update({ completed_at: completed ? completedAt ?? new Date().toISOString() : null })
    .eq('saved_item_id', savedItemId)
    .eq('category_id', categoryId);
  if (error) throw new Error(error.message);
}
