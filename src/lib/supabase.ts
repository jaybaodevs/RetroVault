import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const projectUrl = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(projectUrl && anonKey);

export const supabase: SupabaseClient<Database> | null = supabaseConfigured
  ? createClient<Database>(projectUrl, anonKey)
  : null;

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error('Connect RetroVault to Supabase before using your vault.');
  }

  return supabase;
}
