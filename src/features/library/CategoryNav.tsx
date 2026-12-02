import type { Category } from '../categories/categoryService';

type CategoryNavProps = {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelect(categoryId: string | null): void;
  onManage(): void;
};

export function CategoryNav({ categories, selectedCategoryId, onSelect, onManage }: CategoryNavProps) {
  return (
    <nav className="category-nav" aria-label="Your categories">
      <button
        className={`category-link${selectedCategoryId === null ? ' is-selected' : ''}`}
        aria-current={selectedCategoryId === null ? 'page' : undefined}
        onClick={() => onSelect(null)}
        type="button"
      >
        <span>All items</span>
      </button>
      <div className="category-nav-label">Categories</div>
      {categories.map((category) => (
        <button
          className={`category-link${selectedCategoryId === category.id ? ' is-selected' : ''}`}
          aria-current={selectedCategoryId === category.id ? 'page' : undefined}
          key={category.id}
          onClick={() => onSelect(category.id)}
          type="button"
        >
          <span>{category.name}</span>
          {category.purpose === 'watch_later' || category.purpose === 'read_later' ? <span aria-hidden="true">↗</span> : null}
        </button>
      ))}
      <button className="category-manage-link" onClick={onManage} type="button">Manage categories</button>
    </nav>
  );
}
