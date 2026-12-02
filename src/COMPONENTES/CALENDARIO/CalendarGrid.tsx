import React, { useState } from 'react';
import type { HolidayItem, ReminderCategoryItem, ReminderItem } from '../../TYPES';
import {
  WEEKDAY_HEADERS,
  isReminderMovable,
  type CalendarCell,
} from './calendarUtils';

const MAX_VISIBLE_PILLS = 3;

export interface CalendarGridProps {
  cells: CalendarCell[];
  remindersByDate: Map<string, ReminderItem[]>;
  holidayByDate: Map<string, HolidayItem>;
  categoryById: Map<string, ReminderCategoryItem>;
  isBusy: boolean;
  onClickDay: (isoDate: string) => void;
  onMoveReminderDate: (reminderId: string, targetIso: string) => void;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  cells,
  remindersByDate,
  holidayByDate,
  categoryById,
  isBusy,
  onClickDay,
  onMoveReminderDate,
}) => {
  const [draggedReminderId, setDraggedReminderId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  return (
    <div className="bg-white border rounded-4 shadow-sm overflow-hidden">
      {/* Cabecera días de la semana */}
      <div
        className="border-bottom bg-light text-secondary fw-semibold small text-center"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        }}
      >
        {WEEKDAY_HEADERS.map((label) => (
          <div key={label} className="py-2 border-end last-border-0">
            {label}
          </div>
        ))}
      </div>

      {/* Grilla mensual */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        }}
      >
        {cells.map((cell) => {
          if (!cell.inMonth) {
            return (
              <div
                key={cell.iso}
                className="border-end border-bottom bg-light-subtle"
                style={{ minHeight: '112px', opacity: 0.45 }}
              />
            );
          }

          const holiday = holidayByDate.get(cell.iso);
          const dayItems = remindersByDate.get(cell.iso) || [];
          const visibleItems = dayItems.slice(0, MAX_VISIBLE_PILLS);
          const hiddenCount = dayItems.length - visibleItems.length;
          const isDropTarget = dragOverDate === cell.iso;

          let cellBg = '#ffffff';
          if (isDropTarget) {
            cellBg = '#fef2f2';
          } else if (holiday) {
            cellBg = '#fffbeb';
          } else if (cell.isWeekend) {
            cellBg = '#f8fafc';
          }

          return (
            <div
              key={cell.iso}
              role="button"
              tabIndex={0}
              className="border-end border-bottom p-2 d-flex flex-column gap-1"
              style={{
                minHeight: '118px',
                backgroundColor: cellBg,
                cursor: isBusy ? 'wait' : 'pointer',
                outline: isDropTarget ? '2px dashed var(--coopya-red)' : undefined,
                outlineOffset: isDropTarget ? '-2px' : undefined,
              }}
              onClick={() => {
                if (!isBusy) onClickDay(cell.iso);
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isBusy) {
                  e.preventDefault();
                  onClickDay(cell.iso);
                }
              }}
              onDragOver={(e) => {
                if (!draggedReminderId) return;
                e.preventDefault();
                if (dragOverDate !== cell.iso) {
                  setDragOverDate(cell.iso);
                }
              }}
              onDragLeave={() => {
                if (dragOverDate === cell.iso) {
                  setDragOverDate(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverDate(null);
                if (!draggedReminderId || isBusy) return;
                const movedId = draggedReminderId;
                setDraggedReminderId(null);
                onMoveReminderDate(movedId, cell.iso);
              }}
            >
              {/* Número del día y badge de feriado */}
              <div className="d-flex align-items-center justify-content-between gap-1">
                <span
                  className={`small fw-semibold ${
                    cell.isToday
                      ? 'badge rounded-pill'
                      : cell.isWeekend
                        ? 'text-muted'
                        : 'text-dark'
                  }`}
                  style={
                    cell.isToday
                      ? { backgroundColor: 'var(--coopya-red)', color: '#ffffff' }
                      : undefined
                  }
                >
                  {cell.dayNum}
                </span>

                {holiday && (
                  <span
                    className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle text-truncate"
                    style={{ fontSize: '10px', maxWidth: '95px' }}
                    title={`Feriado: ${holiday.nombre}`}
                  >
                    {holiday.nombre}
                  </span>
                )}
              </div>

              {/* Tarjetas de recordatorios del día */}
              <div className="d-flex flex-column gap-1 flex-grow-1">
                {visibleItems.map((rem) => {
                  const cat = rem.categoriaId ? categoryById.get(rem.categoriaId) : null;
                  const catColor = cat?.color || null;
                  const accentColor =
                    rem.estado === 'pendiente' && rem.alertaActiva
                      ? 'var(--coopya-red)'
                      : catColor || '#94a3b8';
                  const movable = isReminderMovable(rem);
                  const isRecurring = !movable;
                  const isArchived = rem.estado !== 'pendiente';

                  return (
                    <div
                      key={rem.id}
                      draggable={movable && !isBusy}
                      onDragStart={(e) => {
                        if (!movable) return;
                        e.stopPropagation();
                        setDraggedReminderId(rem.id);
                      }}
                      onDragEnd={() => {
                        setDraggedReminderId(null);
                        setDragOverDate(null);
                      }}
                      className="rounded py-1 text-truncate small text-dark d-flex align-items-center gap-1"
                      style={{
                        fontSize: '11px',
                        lineHeight: 1.25,
                        backgroundColor: catColor ? `${catColor}18` : '#ffffff',
                        border: `1px solid ${catColor ? `${catColor}55` : '#dee2e6'}`,
                        borderLeft: `3px solid ${accentColor}`,
                        opacity: isArchived ? 0.6 : 1,
                        cursor: movable ? 'grab' : 'pointer',
                        paddingLeft: '6px',
                        paddingRight: '6px',
                      }}
                      title={`${rem.titulo}${cat ? ` [${cat.nombre}]` : ''}${rem.descripcion ? ` — ${rem.descripcion}` : ''}`}
                    >
                      {catColor && (
                        <span
                          className="rounded-circle flex-shrink-0"
                          style={{
                            width: '6px',
                            height: '6px',
                            backgroundColor: catColor,
                          }}
                        />
                      )}
                      <span
                        className={`text-truncate ${rem.estado === 'completado' ? 'text-decoration-line-through' : ''}`}
                      >
                        {isRecurring ? '↻ ' : ''}
                        {rem.titulo}
                      </span>
                    </div>
                  );
                })}

                {hiddenCount > 0 && (
                  <div
                    className="badge bg-light text-secondary border text-start fw-semibold"
                    style={{ fontSize: '10.5px' }}
                  >
                    +{hiddenCount} más (ver todos)
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CalendarGrid;
