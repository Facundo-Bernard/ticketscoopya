import React from 'react';

export interface CategoryAccordionSectionProps {
  title: string;
  color?: string;
  count: number;
  isOpen: boolean;
  emptyText?: string;
  onToggle: () => void;
  children: React.ReactNode;
}

export const CategoryAccordionSection: React.FC<CategoryAccordionSectionProps> = ({
  title,
  color,
  count,
  isOpen,
  emptyText = 'No hay recordatorios programados en esta categoría.',
  onToggle,
  children,
}) => {
  return (
    <div className="border rounded-3 bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-100 btn btn-link text-decoration-none text-start px-3 py-2 d-flex align-items-center justify-content-between gap-2 bg-light-subtle"
        style={{
          borderBottom: isOpen ? '1px solid var(--bs-border-color)' : undefined,
        }}
      >
        <div className="d-flex align-items-center gap-2 min-w-0">
          {color && (
            <span
              className="rounded-circle flex-shrink-0"
              style={{
                width: '10px',
                height: '10px',
                backgroundColor: color,
              }}
            />
          )}
          <span className="fw-semibold text-dark small text-truncate">{title}</span>
          <span className="badge bg-light text-secondary border rounded-pill" style={{ fontSize: '11px' }}>
            {count}
          </span>
        </div>
        <span className="text-secondary small flex-shrink-0" aria-hidden="true">
          {isOpen ? '▾' : '▸'}
        </span>
      </button>

      {isOpen && (
        <div className="p-3 bg-white">
          {count === 0 ? (
            <div className="text-muted small py-1">{emptyText}</div>
          ) : (
            <div className="d-flex flex-column gap-2">{children}</div>
          )}
        </div>
      )}
    </div>
  );
};

export default CategoryAccordionSection;
