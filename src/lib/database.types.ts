export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type CategoryPurpose = 'watch_later' | 'read_later' | 'github_repos' | 'ai_skills';

type CategoryRow = {
  id: string;
  owner_id: string;
  name: string;
  purpose: CategoryPurpose | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
};

type SavedItemRow = {
  id: string;
  owner_id: string;
  title: string;
  url: string;
  url_normalized: string;
  notes: string | null;
  is_favorite: boolean;
  is_quick_access: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

type ItemCategoryRow = {
  owner_id: string;
  saved_item_id: string;
  category_id: string;
  completed_at: string | null;
  created_at: string;
};

type TagRow = {
  id: string;
  owner_id: string;
  name: string;
  is_pinned: boolean;
  created_at: string;
};

type ItemTagRow = {
  owner_id: string;
  saved_item_id: string;
  tag_id: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: CategoryRow;
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          purpose?: CategoryPurpose | null;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          is_pinned?: boolean;
        };
        Relationships: [];
      };
      saved_items: {
        Row: SavedItemRow;
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          url: string;
          url_normalized: string;
          notes?: string | null;
          is_favorite?: boolean;
          is_quick_access?: boolean;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          url?: string;
          url_normalized?: string;
          notes?: string | null;
          is_favorite?: boolean;
          is_quick_access?: boolean;
          archived_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      item_categories: {
        Row: ItemCategoryRow;
        Insert: {
          owner_id: string;
          saved_item_id: string;
          category_id: string;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          completed_at?: string | null;
        };
        Relationships: [];
      };
      tags: {
        Row: TagRow;
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          is_pinned?: boolean;
          created_at?: string;
        };
        Update: {
          name?: string;
          is_pinned?: boolean;
        };
        Relationships: [];
      };
      item_tags: {
        Row: ItemTagRow;
        Insert: {
          owner_id: string;
          saved_item_id: string;
          tag_id: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      ensure_default_categories: {
        Args: Record<string, never>;
        Returns: CategoryRow[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
