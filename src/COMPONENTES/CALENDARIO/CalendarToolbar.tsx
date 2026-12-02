import React from 'react';
import type { OptionItem, ReminderCategoryItem, ReminderTemplateItem } from '../../TYPES';
import { MONTH_NAMES } from './calendarUtils';

export type CalendarBrush =
  | { kind: 'none' }
  | { kind: 'holiday' }
  | { kind: 'template'; template: ReminderTemplateItem };

export interface CalendarToolbarProps {
  year: number;
  monthIndex: number;
  templates: ReminderTemplateItem[];
  categories: ReminderCategoryItem[];
  assignableOptions: OptionItem[];
  hasCurrentUser: boolean;
  searchQuery: string;
  categoryFilter: string;
  assigneeFilter: string;
  activeBrush: CalendarBrush;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToday: () => void;
  onChangeSearch: (value: string) => void;
  onChangeCategoryFilter: (value: string) => void;
  onChangeAssigneeFilter: (value: string) => void;
  onClearFilters: () => void;
  onChangeBrush: (brush: CalendarBrush) => void;
}

export const CalendarToolbar: React.FC<CalendarToolbarProps> = ({
  year,
  monthIndex,
  templates,
  categories,
  assignableOptions,
  hasCurrentUser,
  searchQuery,
  categoryFilter,
  assigneeFilter,
  activeBrush,
  onPrevMonth,
  onNextMonth,
  onGoToday,
  onChangeSearch,
  onChangeCategoryFilter,
  onChangeAssigneeFilter,
  onClearFilters,
  onChangeBrush,
}) => {
  const isNormal = activeBrush.kind === 'none';
  const isHolidayBrush = activeBrush.kind === 'holiday';
  const hasActiveFilters =
    searchQuery.trim().length > 0 || categoryFilter !== 'all' || assigneeFilter !== 'all';

  return (
    <div className="d-flex flex-column gap-2 mb-3">
      {/* Navegación de mes + filtros alineados a la derecha */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 bg-white border rounded-3 px-3 py-2 shadow-sm">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary px-2"
            onClick={onPrevMonth}
            title="Mes anterior"
          >
            ◀
          </button>
          <h6 className="mb-0 fw-bold text-dark text-center" style={{ minWidth: '155px' }}>
            {MONTH_NAMES[monthIndex]} {year}
          </h6>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary px-2"
            onClick={onNextMonth}
            title="Mes siguiente"
          >
            ▶
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={onGoToday}
          >
            Hoy
          </button>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
          <input
            type="search"
            className="form-control form-control-sm"
            placeholder="Buscar en calendario…"
            aria-label="Buscar recordatorios en calendario"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            style={{ width: '185px' }}
          />

          <select
            className="form-select form-select-sm"
            aria-label="Filtrar por banco o categoría"
            value={categoryFilter}
            onChange={(e) => onChangeCategoryFilter(e.target.value)}
            style={{ width: 'auto', maxWidth: '180px' }}
          >
            <option value="all">Todas las categorías</option>
            <option value="uncategorized">Sin categoría</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombre}
              </option>
            ))}
          </select>

          <select
            className="form-select form-select-sm"
            aria-label="Filtrar por asignación"
            value={assigneeFilter}
            onChange={(e) => onChangeAssigneeFilter(e.target.value)}
            style={{ width: 'auto', maxWidth: '180px' }}
          >
            <option value="all">Todas las asignaciones</option>
            <option value="team">Todo el equipo</option>
            {hasCurrentUser && <option value="mine">Mis recordatorios</option>}
            {assignableOptions.map((opt) => (
              <option key={opt.value} value={opt.label || opt.value}>
                {opt.label || opt.value}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary px-2"
              onClick={onClearFilters}
              title="Limpiar filtros"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Barra de carga rápida (Plantillas / Modo pincel) */}
      <div className="bg-white border rounded-3 px-3 py-2 shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="d-flex flex-wrap align-items-center gap-1">
          <span className="small fw-semibold text-secondary me-1">Carga rápida:</span>
          <button
            type="button"
            className={`btn btn-sm rounded-pill ${isNormal ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
            style={{ fontSize: '12px' }}
            onClick={() => onChangeBrush({ kind: 'none' })}
          >
            Ver / Editar día
          </button>

          {templates.map((tpl) => {
            const active = activeBrush.kind === 'template' && activeBrush.template.id === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 ${
                  active ? 'btn-coopya-red' : 'btn-outline-secondary'
                }`}
                style={{ fontSize: '12px' }}
                onClick={() =>
                  onChangeBrush(
                    active ? { kind: 'none' } : { kind: 'template', template: tpl },
                  )
                }
                title={`Al hacer clic en un día crea "${tpl.nombre}" (${tpl.horarioInicio}${tpl.horarioFin ? `–${tpl.horarioFin}` : ''})`}
              >
                <span
                  className="rounded-circle d-inline-block"
                  style={{
                    width: '8px',
                    height: '8px',
                    backgroundColor: active ? '#ffffff' : tpl.color,
                  }}
                />
                {tpl.nombre}
              </button>
            );
          })}

          <button
            type="button"
            className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 ${
              isHolidayBrush ? 'btn-warning text-dark fw-semibold' : 'btn-outline-secondary'
            }`}
            style={{ fontSize: '12px' }}
            onClick={() =>
              onChangeBrush(isHolidayBrush ? { kind: 'none' } : { kind: 'holiday' })
            }
          >
            <span
              className="rounded-circle d-inline-block"
              style={{ width: '8px', height: '8px', backgroundColor: '#f59e0b' }}
            />
            Feriado
          </button>
        </div>

        {activeBrush.kind !== 'none' && (
          <small className="text-muted">
            {activeBrush.kind === 'holiday'
              ? 'Clic en un día marca o quita feriado.'
              : `Modo rápido "${activeBrush.template.nombre}": clic en un día lo agrega al instante.`}
          </small>
        )}
      </div>
    </div>
  );
};

export default CalendarToolbar;
