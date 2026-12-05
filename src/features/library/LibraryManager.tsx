import { useState } from 'react';
import type { Category } from '../categories/categoryService';
import type { Tag } from '../tags/tagService';
import { CategoryManager } from './CategoryManager';
import { TagManager } from './TagManager';

type LibraryManagerProps = {
  categories: Category[];
  tags: Tag[];
  onRenameCategory(id: string, name: string): Promise<void>;
  onDeleteCategory(id: string): Promise<void>;
  onRenameTag(id: string, name: string): Promise<void>;
  onDeleteTag(id: string): Promise<void>;
  onClose(): void;
};

export function LibraryManager({ categories, tags, onRenameCategory, onDeleteCategory, onRenameTag, onDeleteTag, onClose }: LibraryManagerProps) {
  const [activeTab, setActiveTab] = useState<'collections' | 'tags'>('collections');

  return (
    <div className="library-manager">
      <div className="library-manager-tabs" role="tablist" aria-label="Library items to manage">
        <button id="manage-collections-tab" aria-controls="manage-collections-panel" aria-selected={activeTab === 'collections'} role="tab" onClick={() => setActiveTab('collections')} type="button">Collections</button>
        <button id="manage-tags-tab" aria-controls="manage-tags-panel" aria-selected={activeTab === 'tags'} role="tab" onClick={() => setActiveTab('tags')} type="button">Tags</button>
      </div>
      <div id="manage-collections-panel" aria-labelledby="manage-collections-tab" role="tabpanel" hidden={activeTab !== 'collections'}>
        <CategoryManager categories={categories} onRename={onRenameCategory} onDelete={onDeleteCategory} onClose={onClose} />
      </div>
      <div id="manage-tags-panel" aria-labelledby="manage-tags-tab" role="tabpanel" hidden={activeTab !== 'tags'}>
        <TagManager tags={tags} onRename={onRenameTag} onDelete={onDeleteTag} onClose={onClose} />
      </div>
    </div>
  );
}
