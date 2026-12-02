import React from 'react';
import ReminderCard from './ReminderCard';
import CategoryAccordionSection from './CategoryAccordionSection';
import type { ReminderCategoryItem, ReminderItem } from '../../TYPES';

export interface RecordatoriosListViewProps {
  remindersCount: number;
  dueTodayAlerts: ReminderItem[];
  upcoming: ReminderItem[];
  uncategorizedUpcoming: ReminderItem[];
  archived: ReminderItem[];
  visibleCategories: ReminderCategoryItem[];
  categoryById: Map<string, ReminderCategoryItem>;
  openAccordions: Record<string, boolean>;
  isBusy: boolean;
  onToggleAccordion: (key: string) => void;
  onOpenCreate: () => void;
  onComplete: (id: string) => void;
  onSnooze: (id: string, minutes: number) => void;
  onTogglePause: (item: ReminderItem) => void;
  onEdit: (item: ReminderItem) => void;
  onDelete: (id: string) => void;
}

export const RecordatoriosListView: React.FC<RecordatoriosListViewProps> = ({
  remindersCount,
  dueTodayAlerts,
  upcoming,
  uncategorizedUpcoming,
  archived,
  visibleCategories,
  categoryById,
  openAccordions,
  isBusy,
  onToggleAccordion,
  onOpenCreate,
  onComplete,
  onSnooze,
  onTogglePause,
  onEdit,
  onDelete,
}) => {
  if (remindersCount === 0) {
    return (
      <div className="text-center py-5 px-4 bg-white border rounded-4 shadow-sm">
        <h5 className="fw-bold text-dark mb-2">Sin recordatorios configurados</h5>
        <p className="text-secondary small mb-3">
          Creá recordatorios para cobranzas, envíos mensuales ajustados por feriados o importá un calendario desde Excel.
        </p>
        <button type="button" className="btn btn-sm btn-coopya-red px-4" onClick={onOpenCreate}>
          + Crear primer recordatorio
        </button>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4">
      {dueTodayAlerts.length > 0 && (
        <section>
          <div className="d-flex align-items-center gap-2 mb-2">
            <h6 className="mb-0 fw-bold text-danger text-uppercase">
              Para resolver hoy ({dueTodayAlerts.length})
            </h6>
          </div>
          <div className="d-flex flex-column gap-2">
            {dueTodayAlerts.map((item) => (
              <ReminderCard
                key={item.id}
                reminder={item}
                category={item.categoriaId ? categoryById.get(item.categoriaId) ?? null : null}
                isBusy={isBusy}
                onComplete={onComplete}
                onSnooze={onSnooze}
                onTogglePause={onTogglePause}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h6 className="mb-2 fw-bold text-dark text-uppercase">
          Próximos programados ({upcoming.length})
        </h6>
        {visibleCategories.length === 0 && uncategorizedUpcoming.length === 0 ? (
          <div className="text-muted small border rounded-3 bg-white p-3">
            No hay otros recordatorios pendientes programados.
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {visibleCategories.map((cat) => {
              const catReminders = upcoming.filter((r) => r.categoriaId === cat.id);
              return (
                <CategoryAccordionSection
                  key={cat.id}
                  title={cat.nombre}
                  color={cat.color}
                  count={catReminders.length}
                  isOpen={Boolean(openAccordions[cat.id])}
                  onToggle={() => onToggleAccordion(cat.id)}
                >
                  {catReminders.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      category={cat}
                      isBusy={isBusy}
                      onComplete={onComplete}
                      onSnooze={onSnooze}
                      onTogglePause={onTogglePause}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </CategoryAccordionSection>
              );
            })}

            {(uncategorizedUpcoming.length > 0 || visibleCategories.length === 0) && (
              <CategoryAccordionSection
                title="Sin categoría"
                color="#94a3b8"
                count={uncategorizedUpcoming.length}
                isOpen={Boolean(openAccordions.uncategorized)}
                emptyText="No hay recordatorios sin categoría asignada."
                onToggle={() => onToggleAccordion('uncategorized')}
              >
                {uncategorizedUpcoming.map((item) => (
                  <ReminderCard
                    key={item.id}
                    reminder={item}
                    isBusy={isBusy}
                    onComplete={onComplete}
                    onSnooze={onSnooze}
                    onTogglePause={onTogglePause}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </CategoryAccordionSection>
            )}
          </div>
        )}
      </section>

      {archived.length > 0 && (
        <section>
          <CategoryAccordionSection
            title="Pausados / Completados"
            color="#64748b"
            count={archived.length}
            isOpen={Boolean(openAccordions.__archived__)}
            onToggle={() => onToggleAccordion('__archived__')}
          >
            {archived.map((item) => (
              <ReminderCard
                key={item.id}
                reminder={item}
                category={item.categoriaId ? categoryById.get(item.categoriaId) ?? null : null}
                isBusy={isBusy}
                onComplete={onComplete}
                onSnooze={onSnooze}
                onTogglePause={onTogglePause}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </CategoryAccordionSection>
        </section>
      )}
    </div>
  );
};

export default RecordatoriosListView;
