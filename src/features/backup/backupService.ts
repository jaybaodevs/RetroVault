import { createCategory, deleteCategory, ensureDefaultCategories, listCategories, setCategoryPinned, type Category } from '../categories/categoryService';
import { listItems, restoreItemIfMissing, type SavedItemWithCategories } from '../items/itemService';
import { normalizeUrl } from '../items/url';
import { createTag, deleteTag, listTags, setTagPinned, type Tag } from '../tags/tagService';
import { buildVaultBackup, type BackupCollection, type BackupResource, type BackupTag, type VaultBackup } from './backupFormat';

export type RestoreSummary = {
  createdResources: number;
  existingResources: number;
  createdCollections: number;
  existingCollections: number;
  createdTags: number;
  existingTags: number;
  createdRelationships: number;
  failures: string[];
};

export async function createVaultBackup(): Promise<VaultBackup> {
  const [categories, tags, items] = await Promise.all([listCategories(), listTags(), listItems()]);
  return buildVaultBackup({ categories, tags, items });
}

export async function restoreVaultBackup(backup: VaultBackup, onProgress?: (completed: number, total: number) => void): Promise<RestoreSummary> {
  const summary: RestoreSummary = {
    createdResources: 0,
    existingResources: 0,
    createdCollections: 0,
    existingCollections: 0,
    createdTags: 0,
    existingTags: 0,
    createdRelationships: 0,
    failures: [],
  };

  const beforeDefaultSetup = await listCategories();
  const priorPurposes = new Set(beforeDefaultSetup.flatMap((category) => category.purpose ? [category.purpose] : []));
  await ensureDefaultCategories();
  const currentCategories = await listCategories();
  const categoryByRef = new Map<string, Category>();
  const categoryErrors = new Map<string, string>();
  for (const backupCategory of backup.collections) {
    const existing = backupCategory.purpose
      ? currentCategories.find((category) => category.purpose === backupCategory.purpose)
      : currentCategories.find((category) => category.purpose === null && sameName(category.name, backupCategory.name));
    if (existing) {
      const existedBeforeImport = backupCategory.purpose
        ? priorPurposes.has(backupCategory.purpose)
        : beforeDefaultSetup.some((category) => category.purpose === null && sameName(category.name, backupCategory.name));
      if (existedBeforeImport) summary.existingCollections += 1;
      else summary.createdCollections += 1;
      categoryByRef.set(backupCategory.ref, existing);
      if (!existedBeforeImport && backupCategory.isPinned && !existing.isPinned) {
        try {
          const pinned = await setCategoryPinned(existing.id, true);
          categoryByRef.set(backupCategory.ref, pinned);
        } catch (error) {
          const message = getErrorMessage(error);
          categoryErrors.set(backupCategory.ref, message);
          summary.failures.push(`Collection “${backupCategory.name}” pin: ${message}`);
        }
      }
      continue;
    }
    try {
      let created = await createCategory(backupCategory.name, false);
      currentCategories.push(created);
      categoryByRef.set(backupCategory.ref, created);
      summary.createdCollections += 1;
      if (backupCategory.isPinned) {
        try {
          created = await setCategoryPinned(created.id, true);
          categoryByRef.set(backupCategory.ref, created);
          currentCategories[currentCategories.findIndex((category) => category.id === created.id)] = created;
        } catch (error) {
          let message = getErrorMessage(error);
          try {
            await deleteCategory(created.id);
            categoryByRef.delete(backupCategory.ref);
            currentCategories.splice(currentCategories.findIndex((category) => category.id === created.id), 1);
            summary.createdCollections -= 1;
          } catch (rollbackError) {
            message += ` Could not roll back the new collection: ${getErrorMessage(rollbackError)}`;
          }
          categoryErrors.set(backupCategory.ref, message);
          summary.failures.push(`Collection “${backupCategory.name}” pin: ${message}`);
        }
      }
    } catch (error) {
      categoryErrors.set(backupCategory.ref, getErrorMessage(error));
      summary.failures.push(`Collection “${backupCategory.name}”: ${getErrorMessage(error)}`);
    }
  }

  const currentTags = await listTags();
  const tagByRef = new Map<string, Tag>();
  const tagErrors = new Map<string, string>();
  for (const backupTag of backup.tags) {
    const existing = currentTags.find((tag) => sameName(tag.name, backupTag.name));
    if (existing) {
      summary.existingTags += 1;
      tagByRef.set(backupTag.ref, existing);
      continue;
    }
    try {
      let created = await createTag(backupTag.name);
      currentTags.push(created);
      tagByRef.set(backupTag.ref, created);
      summary.createdTags += 1;
      if (backupTag.isPinned) {
        try {
          created = await setTagPinned(created.id, true);
          tagByRef.set(backupTag.ref, created);
          currentTags[currentTags.findIndex((tag) => tag.id === created.id)] = created;
        } catch (error) {
          let message = getErrorMessage(error);
          try {
            await deleteTag(created.id);
            tagByRef.delete(backupTag.ref);
            currentTags.splice(currentTags.findIndex((tag) => tag.id === created.id), 1);
            summary.createdTags -= 1;
          } catch (rollbackError) {
            message += ` Could not roll back the new tag: ${getErrorMessage(rollbackError)}`;
          }
          tagErrors.set(backupTag.ref, message);
          summary.failures.push(`Tag “${backupTag.name}” pin: ${message}`);
        }
      }
    } catch (error) {
      tagErrors.set(backupTag.ref, getErrorMessage(error));
      summary.failures.push(`Tag “${backupTag.name}”: ${getErrorMessage(error)}`);
    }
  }

  const allItems = await listItems();
  const existingUrls = new Set(allItems.map((item) => normalized(item.url)));
  const collectionForPurpose = new Map(currentCategories.flatMap((category) => category.purpose ? [[category.purpose, category] as const] : []));
  for (let index = 0; index < backup.resources.length; index += 1) {
    const resource = backup.resources[index];
    try {
      const url = normalized(resource.url);
      if (existingUrls.has(url)) {
        summary.existingResources += 1;
        continue;
      }
      const collectionId = resource.mainCollectionRef ? categoryByRef.get(resource.mainCollectionRef)?.id : undefined;
      if (resource.mainCollectionRef && !collectionId) {
        const detail = categoryErrors.get(resource.mainCollectionRef) ?? 'The collection could not be restored.';
        throw new Error(detail);
      }
      const tagIds = resource.tagRefs.map((ref) => {
        const tag = tagByRef.get(ref);
        if (!tag) throw new Error(tagErrors.get(ref) ?? 'A tag could not be restored.');
        return tag.id;
      });
      const queues = Object.entries(resource.queues).flatMap(([purpose, membership]) => {
        if (!membership) return [];
        const category = collectionForPurpose.get(purpose as 'watch_later' | 'read_later');
        if (!category) throw new Error(`The ${purpose === 'watch_later' ? 'Watch Later' : 'Read Later'} collection is unavailable.`);
        return [{ categoryId: category.id, completedAt: membership.completedAt }];
      });
      const restored = await restoreItemIfMissing({
        url: resource.url,
        title: resource.title,
        notes: resource.notes,
        categoryIds: collectionId ? [collectionId] : [],
        tagIds,
        isFavorite: resource.isFavorite,
        isQuickAccess: resource.isQuickAccess,
        archivedAt: resource.archivedAt,
        queues,
      });
      if (!restored.created) {
        existingUrls.add(url);
        summary.existingResources += 1;
        continue;
      }
      existingUrls.add(url);
      summary.createdResources += 1;
      summary.createdRelationships += (collectionId ? 1 : 0) + tagIds.length + queues.length;
    } catch (error) {
      summary.failures.push(`Resource “${resource.title}”: ${getErrorMessage(error)}`);
    } finally {
      onProgress?.(index + 1, backup.resources.length);
    }
  }
  return summary;
}

function sameName(left: string, right: string) {
  return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();
}

function normalized(url: string) {
  return normalizeUrl(url);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected error.';
}

export type { BackupCollection, BackupResource, BackupTag, SavedItemWithCategories };
