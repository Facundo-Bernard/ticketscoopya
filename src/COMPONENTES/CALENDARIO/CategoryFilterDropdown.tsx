import React, { useEffect, useRef, useState } from 'react';
import type { ReminderCategoryItem } from '../../TYPES';

export interface CategoryFilterDropdownProps {
  categories: ReminderCategoryItem[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
}

export const CategoryFilterDropdown: React.FC<CategoryFilterDropdownProps> = ({
  categories,
  selectedIds,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const toggleId = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const getSummaryLabel = (): string => {
    if (selectedIds.length === 0) return 'Todas las categorías';
    if (selectedIds.length === 1) {
      if (selectedIds[0] === 'uncategorized') return 'Sin categoría';
      const found = categories.find((c) => c.id === selectedIds[0]);
      return found?.nombre || '1 categoría';
    }
    return `${selectedIds.length} categorías`;
  };

  return (
    <div className="position-relative" ref={containerRef}>
      <button
        type="button"
        className="form-select form-select-sm text-start text-truncate"
        aria-label="Filtrar por banco o categoría"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        style={{ minWidth: '165px', maxWidth: '195px' }}
      >
        {getSummaryLabel()}
      </button>

      {isOpen && (
        <div
          className="position-absolute end-0 mt-1 bg-white border rounded-3 shadow-sm p-2"
          style={{ minWidth: '220px', maxHeight: '260px', overflowY: 'auto', zIndex: 1030 }}
        >
          <div className="d-flex align-items-center justify-content-between px-1 pb-1 mb-1 border-bottom">
            <span className="small fw-semibold text-secondary" style={{ fontSize: '11.5px' }}>
              Categorías / Bancos
            </span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none"
                style={{ fontSize: '11.5px' }}
                onClick={() => onChange([])}
              >
                Todas
              </button>
            )}
          </div>

          <div className="d-flex flex-column gap-1">
            {categories.map((cat) => {
              const checked = selectedIds.includes(cat.id);
              return (
                <label
                  key={cat.id}
                  className="d-flex align-items-center gap-2 px-2 py-1 rounded-2 small mb-0"
                  style={{ cursor: 'pointer', backgroundColor: checked ? '#f8fafc' : 'transparent' }}
                >
                  <input
                    type="checkbox"
                    className="form-check-input mt-0 flex-shrink-0"
                    checked={checked}
                    onChange={() => toggleId(cat.id)}
                  />
                  <span
                    className="rounded-circle flex-shrink-0"
                    style={{ width: '8px', height: '8px', backgroundColor: cat.color }}
                  />
                  <span className="text-dark text-truncate">{cat.nombre}</span>
                </label>
              );
            })}

            <label
              className="d-flex align-items-center gap-2 px-2 py-1 rounded-2 small mb-0"
              style={{
                cursor: 'pointer',
                backgroundColor: selectedIds.includes('uncategorized') ? '#f8fafc' : 'transparent',
              }}
            >
              <input
                type="checkbox"
                className="form-check-input mt-0 flex-shrink-0"
                checked={selectedIds.includes('uncategorized')}
                onChange={() => toggleId('uncategorized')}
              />
              <span
                className="rounded-circle flex-shrink-0 border"
                style={{ width: '8px', height: '8px', backgroundColor: '#e2e8f0' }}
              />
              <span className="text-secondary text-truncate">Sin categoría</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryFilterDropdown;
