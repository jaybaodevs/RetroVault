import type { CategoryPurpose } from '../../lib/database.types';
import type { Category } from '../categories/categoryService';
import type { SavedItemWithCategories } from '../items/itemService';
import { normalizeUrl } from '../items/url';
import type { Tag } from '../tags/tagService';

export const BACKUP_FORMAT_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_RESOURCES = 10_000;
const MAX_COLLECTIONS = 500;
const MAX_TAGS = 500;
const MAX_RELATIONSHIPS = 100_000;

export type BackupCollection = {
  ref: string;
  name: string;
  purpose: CategoryPurpose | null;
  isPinned: boolean;
};

export type BackupTag = { ref: string; name: string; isPinned: boolean };

export type BackupQueueMembership = { completedAt: string | null };

export type BackupResource = {
  ref: string;
  title: string;
  url: string;
  notes: string | null;
  isFavorite: boolean;
  isQuickAccess: boolean;
  archivedAt: string | null;
  mainCollectionRef: string | null;
  tagRefs: string[];
  queues: Partial<Record<'watch_later' | 'read_later', BackupQueueMembership>>;
};

export type VaultBackup = {
  format: 'retrovault-backup';
  version: 1;
  exportedAt: string;
  collections: BackupCollection[];
  tags: BackupTag[];
  resources: BackupResource[];
};

export type BackupPreview = {
  resourceCount: number;
  collectionCount: number;
  tagCount: number;
  relationshipCount: number;
};

export function buildVaultBackup(
  data: { categories: Category[]; tags: Tag[]; items: SavedItemWithCategories[] },
  exportedAt = new Date().toISOString(),
): VaultBackup {
  const collectionRefs = new Map(data.categories.map((category, index) => [category.id, `collection-${index + 1}`]));
  const tagRefs = new Map(data.tags.map((tag, index) => [tag.id, `tag-${index + 1}`]));

  const backup: VaultBackup = {
    format: 'retrovault-backup',
    version: BACKUP_FORMAT_VERSION,
    exportedAt,
    collections: data.categories.map((category) => ({
      ref: collectionRefs.get(category.id)!,
      name: category.name,
      purpose: category.purpose,
      isPinned: category.isPinned,
    })),
    tags: data.tags.map((tag) => ({ ref: tagRefs.get(tag.id)!, name: tag.name, isPinned: tag.isPinned })),
    resources: data.items.map((item, index) => {
      const main = item.categories.find(({ categoryPurpose }) => categoryPurpose !== 'watch_later' && categoryPurpose !== 'read_later');
      const watchLater = item.categories.find(({ categoryPurpose }) => categoryPurpose === 'watch_later');
      const readLater = item.categories.find(({ categoryPurpose }) => categoryPurpose === 'read_later');
      return {
        ref: `resource-${index + 1}`,
        title: item.title,
        url: item.url,
        notes: item.notes,
        isFavorite: Boolean(item.isFavorite),
        isQuickAccess: Boolean(item.isQuickAccess),
        archivedAt: item.archivedAt ?? null,
        mainCollectionRef: main ? collectionRefs.get(main.categoryId) ?? null : null,
        tagRefs: (item.tags ?? []).flatMap((tag) => {
          const ref = tagRefs.get(tag.id);
          return ref ? [ref] : [];
        }),
        queues: {
          ...(watchLater ? { watch_later: { completedAt: watchLater.completedAt } } : {}),
          ...(readLater ? { read_later: { completedAt: readLater.completedAt } } : {}),
        },
      };
    }),
  };
  parseVaultBackup(backup);
  if (new TextEncoder().encode(JSON.stringify(backup, null, 2)).byteLength > MAX_BACKUP_BYTES) throw new Error('Your library is larger than the 5 MB backup limit.');
  return backup;
}

export function parseVaultBackup(value: unknown): VaultBackup {
  if (!isRecord(value) || value.format !== 'retrovault-backup' || value.version !== BACKUP_FORMAT_VERSION) {
    throw new Error('This is not a supported RetroVault backup file.');
  }
  if (!isValidDate(value.exportedAt)) throw new Error('The backup export date is invalid.');
  if (!Array.isArray(value.collections) || value.collections.length > MAX_COLLECTIONS) throw new Error('The backup has too many or invalid collections.');
  if (!Array.isArray(value.tags) || value.tags.length > MAX_TAGS) throw new Error('The backup has too many or invalid tags.');
  if (!Array.isArray(value.resources) || value.resources.length > MAX_RESOURCES) throw new Error('The backup has too many or invalid resources.');

  const collections = value.collections.map(parseCollection);
  const tags = value.tags.map(parseTag);
  const resources = value.resources.map(parseResource);
  assertUniqueRefs(collections.map(({ ref }) => ref), 'collection');
  assertUniqueRefs(tags.map(({ ref }) => ref), 'tag');
  assertUniqueRefs(resources.map(({ ref }) => ref), 'resource');
  assertUniqueNames(collections.filter(({ purpose }) => purpose === null).map(({ name }) => name), 'collection');
  assertUniqueNames(tags.map(({ name }) => name), 'tag');
  assertUniqueRefs(collections.flatMap(({ purpose }) => purpose ? [purpose] : []), 'built-in collection purpose');
  const collectionRefs = new Set(collections.map(({ ref }) => ref));
  const collectionsByRef = new Map(collections.map((collection) => [collection.ref, collection]));
  const tagRefs = new Set(tags.map(({ ref }) => ref));
  let relationshipCount = 0;
  const urls = new Set<string>();
  for (const resource of resources) {
    const url = normalizeUrl(resource.url);
    if (urls.has(url)) throw new Error('The backup contains duplicate resource URLs.');
    urls.add(url);
    if (resource.mainCollectionRef && !collectionRefs.has(resource.mainCollectionRef)) throw new Error('A resource refers to a collection that is missing from the backup.');
    const mainCollection = resource.mainCollectionRef ? collectionsByRef.get(resource.mainCollectionRef) : null;
    if (mainCollection?.purpose === 'watch_later' || mainCollection?.purpose === 'read_later') throw new Error('Watch Later and Read Later memberships must be stored separately from the main collection.');
    if (resource.tagRefs.some((ref) => !tagRefs.has(ref))) throw new Error('A resource refers to a tag that is missing from the backup.');
    if (new Set(resource.tagRefs).size !== resource.tagRefs.length) throw new Error('A resource has duplicate tag references.');
    relationshipCount += (resource.mainCollectionRef ? 1 : 0) + resource.tagRefs.length + Object.keys(resource.queues).length;
  }
  if (relationshipCount > MAX_RELATIONSHIPS) throw new Error('The backup has too many resource relationships.');

  return { format: 'retrovault-backup', version: BACKUP_FORMAT_VERSION, exportedAt: value.exportedAt, collections, tags, resources };
}

export function summarizeVaultBackup(backup: VaultBackup): BackupPreview {
  return {
    resourceCount: backup.resources.length,
    collectionCount: backup.collections.length,
    tagCount: backup.tags.length,
    relationshipCount: backup.resources.reduce((count, resource) => count + (resource.mainCollectionRef ? 1 : 0) + resource.tagRefs.length + Object.keys(resource.queues).length, 0),
  };
}

function parseCollection(value: unknown): BackupCollection {
  if (!isRecord(value) || !isNonEmptyString(value.ref, 80) || !isNonEmptyString(value.name, 60) || typeof value.isPinned !== 'boolean') throw new Error('A collection entry in the backup is invalid.');
  const purposes: Array<CategoryPurpose | null> = ['watch_later', 'read_later', 'github_repos', 'ai_skills', null];
  if (!purposes.includes(value.purpose as CategoryPurpose | null)) throw new Error('A collection purpose in the backup is invalid.');
  return { ref: value.ref, name: value.name.trim(), purpose: value.purpose as CategoryPurpose | null, isPinned: value.isPinned };
}

function parseTag(value: unknown): BackupTag {
  if (!isRecord(value) || !isNonEmptyString(value.ref, 80) || !isNonEmptyString(value.name, 60) || typeof value.isPinned !== 'boolean') throw new Error('A tag entry in the backup is invalid.');
  return { ref: value.ref, name: value.name.trim(), isPinned: value.isPinned };
}

function parseResource(value: unknown): BackupResource {
  if (!isRecord(value) || !isNonEmptyString(value.ref, 80) || !isNonEmptyString(value.title, 240) || typeof value.url !== 'string' || value.url.length > 4096) throw new Error('A resource entry in the backup is invalid.');
  let url: string;
  try { url = normalizeUrl(value.url); } catch { throw new Error('A resource in the backup has an invalid HTTP or HTTPS URL.'); }
  if (value.notes !== null && (typeof value.notes !== 'string' || value.notes.length > 20_000)) throw new Error('A resource note in the backup is invalid or too long.');
  if (typeof value.isFavorite !== 'boolean' || typeof value.isQuickAccess !== 'boolean' || !isNullableDate(value.archivedAt)) throw new Error('A resource state in the backup is invalid.');
  if (value.mainCollectionRef !== null && !isNonEmptyString(value.mainCollectionRef, 80)) throw new Error('A resource collection reference is invalid.');
  if (!Array.isArray(value.tagRefs) || value.tagRefs.length > MAX_TAGS || value.tagRefs.some((ref) => !isNonEmptyString(ref, 80))) throw new Error('A resource tag list in the backup is invalid.');
  if (!isRecord(value.queues)) throw new Error('A resource queue state in the backup is invalid.');
  const queues: BackupResource['queues'] = {};
  for (const purpose of ['watch_later', 'read_later'] as const) {
    if (purpose in value.queues) {
      const membership = value.queues[purpose];
      if (!isRecord(membership) || !isNullableDate(membership.completedAt)) throw new Error('A resource queue completion date is invalid.');
      queues[purpose] = { completedAt: membership.completedAt };
    }
  }
  if (Object.keys(value.queues).some((key) => key !== 'watch_later' && key !== 'read_later')) throw new Error('A resource contains an unsupported queue.');
  return {
    ref: value.ref,
    title: value.title.trim(),
    url,
    notes: value.notes,
    isFavorite: value.isFavorite,
    isQuickAccess: value.isQuickAccess,
    archivedAt: value.archivedAt,
    mainCollectionRef: value.mainCollectionRef as string | null,
    tagRefs: value.tagRefs as string[],
    queues,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isNullableDate(value: unknown): value is string | null {
  return value === null || isValidDate(value);
}

function assertUniqueRefs(refs: string[], kind: string) {
  if (new Set(refs).size !== refs.length) throw new Error(`The backup contains duplicate ${kind} references.`);
}

function assertUniqueNames(names: string[], kind: string) {
  const normalized = names.map((name) => name.trim().toLocaleLowerCase());
  if (new Set(normalized).size !== normalized.length) throw new Error(`The backup contains duplicate ${kind} names.`);
}
