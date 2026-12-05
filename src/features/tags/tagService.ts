import type { Database } from '../../lib/database.types';
import { getSupabaseClient } from '../../lib/supabase';

type TagRow = Database['public']['Tables']['tags']['Row'];

export type Tag = {
  id: string;
  ownerId: string;
  name: string;
  isPinned: boolean;
  createdAt: string;
};

function mapTag(row: TagRow): Tag {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    isPinned: row.is_pinned,
    createdAt: row.created_at,
  };
}

function normalizeName(name: string): string {
  const normalized = name.trim();
  if (!normalized) throw new Error('Enter a tag name.');
  if (normalized.length > 60) throw new Error('Tag names must be 60 characters or fewer.');
  return normalized;
}

function throwTagError(error: { code?: string; message: string }): never {
  if (error.code === '23505') throw new Error('A tag with that name already exists.');
  throw new Error(error.message);
}

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await getSupabaseClient()
    .from('tags')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data.map(mapTag);
}

export async function createTag(name: string): Promise<Tag> {
  const normalizedName = normalizeName(name);
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!userData.user) throw new Error('Sign in before creating a tag.');

  const { data, error } = await client
    .from('tags')
    .insert({ owner_id: userData.user.id, name: normalizedName })
    .select('*')
    .single();

  if (error) throwTagError(error);
  return mapTag(data);
}

export async function renameTag(id: string, name: string): Promise<Tag> {
  const { data, error } = await getSupabaseClient()
    .from('tags')
    .update({ name: normalizeName(name) })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throwTagError(error);
  return mapTag(data);
}

export async function setTagPinned(id: string, isPinned: boolean): Promise<Tag> {
  const { data, error } = await getSupabaseClient()
    .from('tags')
    .update({ is_pinned: isPinned })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return mapTag(data);
}

export async function deleteTag(id: string): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('tags')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('Tag could not be deleted.');
}
