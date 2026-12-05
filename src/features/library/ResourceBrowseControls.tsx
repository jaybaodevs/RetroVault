import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { Category } from '../categories/categoryService';
import type { Tag } from '../tags/tagService';
import type { ResourceSort } from './librarySelectors';

type ResourceBrowseControlsProps = {
  categories: Category[];
  tags: Tag[];
  sort: ResourceSort;
  collectionId: string;
  tagId: string;
  favoritesOnly: boolean;
  onSortChange(sort: ResourceSort): void;
  onCollectionChange(id: string): void;
  onTagChange(id: string): void;
  onFavoritesChange(onlyFavorites: boolean): void;
  onClearFilters(): void;
};

type FilterOption = { value: string; label: string };
type FilterName = 'sort' | 'collection' | 'tag';

function FilterDropdown({ label, value, options, isOpen, onOpenChange, onChange }: {
  label: string;
  value: string;
  options: FilterOption[];
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  onChange(value: string): void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(-1);
    listboxRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) onOpenChange(false);
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [isOpen, onOpenChange]);

  function select(option: FilterOption) {
    onChange(option.value);
    onOpenChange(false);
    triggerRef.current?.focus();
  }

  function onListboxKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onOpenChange(false);
      triggerRef.current?.focus();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index < 0 ? 0 : index + 1, options.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index < 0 ? options.length - 1 : index - 1, 0));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) select(option);
    } else if (event.key === 'Tab') {
      onOpenChange(false);
    }
  }

  const selected = options.find((option) => option.value === value) ?? options[0];

  return <div className="resource-browse-field" ref={rootRef}>
    <span>{label}</span>
    <button
      ref={triggerRef}
      aria-controls={listboxId}
      aria-expanded={isOpen}
      aria-haspopup="listbox"
      className="resource-filter-trigger"
      onClick={() => onOpenChange(!isOpen)}
      type="button"
    >
      <span className="resource-filter-value">{selected?.label}</span>
      <svg aria-hidden="true" className="resource-filter-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {isOpen ? <div
      ref={listboxRef}
      id={listboxId}
      aria-activedescendant={options[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
      aria-label={label}
      className="resource-filter-menu"
      onKeyDown={onListboxKeyDown}
      role="listbox"
      tabIndex={0}
    >
      {options.map((option, index) => <button
        id={`${listboxId}-option-${index}`}
        key={option.value}
        aria-selected={option.value === value}
        className={'resource-filter-option' + (index === activeIndex ? ' is-active' : '')}
        onClick={() => select(option)}
        onMouseEnter={() => setActiveIndex(index)}
        role="option"
        tabIndex={-1}
        type="button"
      >
        <span>{option.label}</span>
        {option.value === value ? <svg aria-hidden="true" className="resource-filter-check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg> : null}
      </button>)}
    </div> : null}
  </div>;
}

export function ResourceBrowseControls({ categories, tags, sort, collectionId, tagId, favoritesOnly, onSortChange, onCollectionChange, onTagChange, onFavoritesChange, onClearFilters }: ResourceBrowseControlsProps) {
  const [openFilter, setOpenFilter] = useState<FilterName | null>(null);
  const hasFilters = collectionId !== 'all' || tagId !== 'all' || favoritesOnly;
  const sortOptions: FilterOption[] = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'title-asc', label: 'Title A–Z' },
    { value: 'title-desc', label: 'Title Z–A' },
  ];
  const collectionOptions: FilterOption[] = [
    { value: 'all', label: 'All collections' },
    { value: 'none', label: 'No collection' },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];
  const tagOptions: FilterOption[] = [
    { value: 'all', label: 'All tags' },
    ...tags.map((tag) => ({ value: tag.id, label: tag.name })),
  ];

  function setDropdownOpen(name: FilterName, open: boolean) {
    setOpenFilter(open ? name : null);
  }

  return <section className="resource-browse-controls" aria-label="Filter and sort resources">
    <FilterDropdown label="Sort by" value={sort} options={sortOptions} isOpen={openFilter === 'sort'} onOpenChange={(open) => setDropdownOpen('sort', open)} onChange={(value) => onSortChange(value as ResourceSort)} />
    <FilterDropdown label="Collection" value={collectionId} options={collectionOptions} isOpen={openFilter === 'collection'} onOpenChange={(open) => setDropdownOpen('collection', open)} onChange={onCollectionChange} />
    <FilterDropdown label="Tag" value={tagId} options={tagOptions} isOpen={openFilter === 'tag'} onOpenChange={(open) => setDropdownOpen('tag', open)} onChange={onTagChange} />
    <label className="resource-browse-favorites">
      <input checked={favoritesOnly} onChange={(event) => onFavoritesChange(event.target.checked)} type="checkbox" />
      <span>Favorites only</span>
    </label>
    <button className="small-button quiet-button resource-browse-clear" disabled={!hasFilters} onClick={onClearFilters} type="button">Clear filters</button>
  </section>;
}
