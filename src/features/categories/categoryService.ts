import type { CategoryPurpose, Database } from '../../lib/database.types';
import { getSupabaseClient } from '../../lib/supabase';

type CategoryRow = Database['public']['Tables']['categories']['Row'];

export type Category = {
  id: string;
  ownerId: string;
  name: string;
  purpose: CategoryPurpose | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
};

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    purpose: row.purpose,
    isPinned: row.is_pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeName(name: string): string {
  const normalized = name.trim();
  if (!normalized) throw new Error('Enter a category name.');
  if (normalized.length > 60) throw new Error('Category names must be 60 characters or fewer.');
  return normalized;
}

function throwCategoryError(error: { code?: string; message: string }): never {
  if (error.code === '23505') {
    throw new Error('A category with that name already exists.');
  }
  throw new Error(error.message);
}

export async function ensureDefaultCategories(): Promise<Category[]> {
  const { data, error } = await getSupabaseClient().rpc('ensure_default_categories');
  if (error) throw new Error(error.message);
  return data.map(mapCategory);
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await getSupabaseClient()
    .from('categories')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data.map(mapCategory);
}

export async function createCategory(name: string, isPinned = false): Promise<Category> {
  const normalizedName = normalizeName(name);
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!userData.user) throw new Error('Sign in before creating a category.');

  const { data, error } = await client
    .from('categories')
    .insert({ owner_id: userData.user.id, name: normalizedName, purpose: null })
    .select('*')
    .single();

  if (error) throwCategoryError(error);
  const created = mapCategory(data);
  return isPinned ? setCategoryPinned(created.id, true) : created;
}

export async function renameCategory(id: string, name: string): Promise<Category> {
  const { data, error } = await getSupabaseClient()
    .from('categories')
    .update({ name: normalizeName(name) })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throwCategoryError(error);
  return mapCategory(data);
}

export async function setCategoryPinned(id: string, isPinned: boolean): Promise<Category> {
  const { data, error } = await getSupabaseClient()
    .from('categories')
    .update({ is_pinned: isPinned })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return mapCategory(data);
}

export async function deleteCategory(id: string): Promise<void> {
  const client = getSupabaseClient();
  const { data: current, error: readError } = await client
    .from('categories')
    .select('id, purpose')
    .eq('id', id)
    .maybeSingle();

  if (readError) throw new Error(readError.message);
  if (!current) throw new Error('Category not found.');
  if (current.purpose === 'watch_later' || current.purpose === 'read_later') {
    throw new Error('A queue category cannot be deleted.');
  }

  const { data, error } = await client
    .from('categories')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('Category could not be deleted.');
}
