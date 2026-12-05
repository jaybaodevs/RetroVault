import type { ReactNode } from 'react';

type SidebarNavItemProps = {
  icon: ReactNode;
  label: string;
  count?: ReactNode;
  selected?: boolean;
  current?: boolean;
  ariaLabel?: string;
  description?: string;
  className?: string;
  colorIndex?: number;
  purpose?: string | null;
  destination?: string;
  onClick(): void;
};

export function SidebarNavItem({ icon, label, count, selected = false, current = false, ariaLabel, description, className = '', colorIndex, purpose, destination, onClick }: SidebarNavItemProps) {
  return (
    <button
      className={`sidebar-nav-item${selected ? ' is-selected' : ''}${className ? ` ${className}` : ''}`}
      aria-label={ariaLabel ?? label}
      aria-description={description}
      aria-current={current ? 'page' : undefined}
      data-color-index={colorIndex}
      data-purpose={purpose}
      data-destination={destination}
      title={label}
      onClick={onClick}
      type="button"
    >
      <span className="sidebar-nav-icon-container" aria-hidden="true">{icon}</span>
      <span className="sidebar-nav-label">{label}</span>
      <span className={`sidebar-nav-trailing${count === undefined ? ' is-empty' : ''}`} aria-hidden={count === undefined || undefined}>
        {count === undefined ? null : <span className="category-count">{count}</span>}
      </span>
    </button>
  );
}
