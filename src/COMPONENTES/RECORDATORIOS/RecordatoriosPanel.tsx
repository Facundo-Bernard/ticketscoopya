import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../HEADER/Header';
import { authService } from '../../SERVICES/authService';
import { useReminders } from '../../hooks/useReminders';
import { useCalendarTemplates } from '../../hooks/useCalendarTemplates';
import { useTicketStream } from '../../hooks/useTicketStream';
import { NotificationBell } from '../NOTIFICACIONES';
import ReminderCard from './ReminderCard';
import ReminderFormModal from './ReminderFormModal';
import HolidaysModal from './HolidaysModal';
import ReminderCategoriesModal from './ReminderCategoriesModal';
import CategoryAccordionSection from './CategoryAccordionSection';
import {
  CalendarioRecordatoriosView,
  CalendarImportModal,
  ReminderTemplatesModal,
} from '../CALENDARIO';
import type { ReminderItem } from '../../TYPES';
import type { ReminderPayload } from '../../SERVICES/reminderService';

const OPEN_ACCORDIONS_STORAGE_KEY = 'coopya_reminder_open_categories_v1';
const VIEW_MODE_STORAGE_KEY = 'coopya_reminders_view_v1';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadInitialOpenAccordions(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(OPEN_ACCORDIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, boolean>;
    }
    return {};
  } catch {
    return {};
  }
}

function loadInitialViewMode(): 'list' | 'calendar' {
  try {
    return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'calendar' ? 'calendar' : 'list';
  } catch {
    return 'list';
  }
}

export const RecordatoriosPanel: React.FC = () => {
  const user = authService.getUser();
  const isAdmin = authService.isAdmin();
  const canAccessTickets = authService.hasTicketsAccess();
  useTicketStream();

  const {
    reminders,
    holidays,
    categories,
    isLoading,
    isMutating,
    loadAll,
    createReminder,
    updateReminder,
    completeReminder,
    snoozeReminder,
    deleteReminder,
    addHoliday,
    deleteHoliday,
    createCategory,
    updateCategory,
    reorderCategories,
    deleteCategory,
  } = useReminders();

  const {
    templates,
    isCalendarBusy,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    moveReminderDate,
    previewImport,
    commitImport,
  } = useCalendarTemplates(loadAll);

  const isAnyBusy = isMutating || isCalendarBusy;
  const [activeView, setActiveView] = useState<'list' | 'calendar'>(loadInitialViewMode);
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<ReminderItem | null>(null);
  const [isHolidaysOpen, setIsHolidaysOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>(
    loadInitialOpenAccordions,
  );

  const handleChangeView = (nextView: 'list' | 'calendar') => {
    setActiveView(nextView);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, nextView);
    } catch {
      // Ignorar errores de cuota de almacenamiento local
    }
  };

  const handleJumpToDate = (isoDate: string) => {
    const [y, m] = isoDate.split('-').map(Number);
    if (y && m) {
      setCalendarYear(y);
      setCalendarMonth(m - 1);
      handleChangeView('calendar');
    }
  };

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(OPEN_ACCORDIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorar errores de cuota de almacenamiento local
      }
      return next;
    });
  };

  const todayIso = getTodayIso();

  const categoryById = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories],
  );

  const visibleCategories = useMemo(
    () => categories.filter((cat) => cat.visible),
    [categories],
  );

  const dueTodayAlerts = useMemo(
    () =>
      reminders.filter(
        (r) =>
          r.estado === 'pendiente' &&
          (r.alertaActiva ||
            (Boolean(r.fechaObjetivoActual) && (r.fechaObjetivoActual ?? '') <= todayIso)),
      ),
    [reminders, todayIso],
  );

  const upcoming = useMemo(() => {
    const dueIds = new Set(dueTodayAlerts.map((r) => r.id));
    return reminders.filter((r) => r.estado === 'pendiente' && !dueIds.has(r.id));
  }, [reminders, dueTodayAlerts]);

  const uncategorizedUpcoming = useMemo(
    () => upcoming.filter((r) => !r.categoriaId || !categoryById.has(r.categoriaId)),
    [upcoming, categoryById],
  );

  const archived = useMemo(
    () => reminders.filter((r) => r.estado !== 'pendiente'),
    [reminders],
  );

  const handleOpenCreate = () => {
    setEditingReminder(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: ReminderItem) => {
    setEditingReminder(item);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: ReminderPayload) => {
    if (editingReminder) {
      await updateReminder(editingReminder.id, payload);
    } else {
      await createReminder(payload);
    }
    setIsFormOpen(false);
    setEditingReminder(null);
  };

  const handleTogglePause = (item: ReminderItem) => {
    const nextEstado = item.estado === 'pausado' ? 'pendiente' : 'pausado';
    void updateReminder(item.id, { estado: nextEstado });
  };

  return (
    <main className="min-vh-100 d-flex flex-column">
      <Header subtitle="Recordatorios Programados, Calendario y Feriados" className="mb-0">
        <div className="d-flex align-items-center flex-wrap gap-2">
          {canAccessTickets && (
            <Link to="/" className="btn btn-sm btn-outline-secondary px-3 fw-medium">
              ← Tablero Tickets
            </Link>
          )}
          <div className="btn-group btn-group-sm" role="group" aria-label="Modo de vista">
            <button
              type="button"
              className={`btn fw-medium ${activeView === 'list' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
              onClick={() => handleChangeView('list')}
            >
              Lista
            </button>
            <button
              type="button"
              className={`btn fw-medium ${activeView === 'calendar' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
              onClick={() => handleChangeView('calendar')}
            >
              Calendario
            </button>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary px-3 fw-medium"
            onClick={() => setIsImportOpen(true)}
          >
            Importar Excel
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3 fw-medium"
                onClick={() => setIsTemplatesOpen(true)}
              >
                Plantillas ({templates.length})
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3 fw-medium"
                onClick={() => setIsCategoriesOpen(true)}
              >
                Categorías ({categories.length})
              </button>
            </>
          )}
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary px-3 fw-medium"
            onClick={() => setIsHolidaysOpen(true)}
          >
            Feriados ({holidays.length})
          </button>
          <button
            type="button"
            className="btn btn-sm btn-coopya-red px-3"
            onClick={handleOpenCreate}
          >
            + Nuevo Recordatorio
          </button>
          <NotificationBell />
          {user && (
            <div className="d-flex align-items-center gap-2 border-start ps-2 ms-1">
              <span
                className="badge bg-light text-dark border px-2 py-1 text-truncate d-none d-md-inline"
                style={{ maxWidth: '160px', fontSize: '11.5px' }}
                title={user.email || (user.coopya_username ? `@${user.coopya_username}` : '')}
              >
                👤 {user.nombre || user.coopya_username || user.email}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger px-2 py-1 fw-medium"
                style={{ fontSize: '12px' }}
                onClick={() => authService.logout()}
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </Header>

      <div
        className="container py-4 flex-grow-1"
        style={{ maxWidth: activeView === 'calendar' ? '1220px' : '960px' }}
      >
        {isLoading ? (
          <div className="text-center text-muted py-5">Cargando recordatorios…</div>
        ) : activeView === 'calendar' ? (
          <div className="d-flex flex-column gap-4">
            {dueTodayAlerts.length > 0 && (
              <section>
                <CategoryAccordionSection
                  title="Para resolver hoy"
                  color="#dc2626"
                  count={dueTodayAlerts.length}
                  isOpen={openAccordions.__due_today__ ?? true}
                  onToggle={() => toggleAccordion('__due_today__')}
                >
                  {dueTodayAlerts.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      category={item.categoriaId ? categoryById.get(item.categoriaId) ?? null : null}
                      isBusy={isAnyBusy}
                      onComplete={(id) => void completeReminder(id)}
                      onSnooze={(id, min) => void snoozeReminder(id, min)}
                      onTogglePause={handleTogglePause}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => void deleteReminder(id)}
                    />
                  ))}
                </CategoryAccordionSection>
              </section>
            )}

            <CalendarioRecordatoriosView
              reminders={reminders}
              holidays={holidays}
              categories={categories}
              categoryById={categoryById}
              templates={templates}
              isBusy={isAnyBusy}
              year={calendarYear}
              monthIndex={calendarMonth}
              onChangeMonth={(y, m) => {
                setCalendarYear(y);
                setCalendarMonth(m);
              }}
              onCreateReminder={createReminder}
              onMoveReminderDate={moveReminderDate}
              onComplete={(id) => void completeReminder(id)}
              onSnooze={(id, min) => void snoozeReminder(id, min)}
              onTogglePause={handleTogglePause}
              onEdit={handleOpenEdit}
              onDelete={(id) => void deleteReminder(id)}
              onAddHoliday={addHoliday}
              onDeleteHoliday={deleteHoliday}
            />
          </div>
        ) : reminders.length === 0 ? (
          <div className="text-center py-5 px-4 bg-white border rounded-4 shadow-sm">
            <h5 className="fw-bold text-dark mb-2">Sin recordatorios configurados</h5>
            <p className="text-secondary small mb-3">
              Creá recordatorios manualmente, usá la vista Calendario o importá tu planilla de Excel.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="btn btn-sm btn-outline-secondary px-3" onClick={() => setIsImportOpen(true)}>
                Importar Excel
              </button>
              <button type="button" className="btn btn-sm btn-coopya-red px-4" onClick={handleOpenCreate}>
                + Crear primer recordatorio
              </button>
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {dueTodayAlerts.length > 0 && (
              <section>
                <CategoryAccordionSection
                  title="Para resolver hoy"
                  color="#dc2626"
                  count={dueTodayAlerts.length}
                  isOpen={openAccordions.__due_today__ ?? true}
                  onToggle={() => toggleAccordion('__due_today__')}
                >
                  {dueTodayAlerts.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      category={item.categoriaId ? categoryById.get(item.categoriaId) ?? null : null}
                      isBusy={isAnyBusy}
                      onComplete={(id) => void completeReminder(id)}
                      onSnooze={(id, min) => void snoozeReminder(id, min)}
                      onTogglePause={handleTogglePause}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => void deleteReminder(id)}
                    />
                  ))}
                </CategoryAccordionSection>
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
                        onToggle={() => toggleAccordion(cat.id)}
                      >
                        {catReminders.map((item) => (
                          <ReminderCard
                            key={item.id}
                            reminder={item}
                            category={cat}
                            isBusy={isAnyBusy}
                            onComplete={(id) => void completeReminder(id)}
                            onSnooze={(id, min) => void snoozeReminder(id, min)}
                            onTogglePause={handleTogglePause}
                            onEdit={handleOpenEdit}
                            onDelete={(id) => void deleteReminder(id)}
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
                      onToggle={() => toggleAccordion('uncategorized')}
                    >
                      {uncategorizedUpcoming.map((item) => (
                        <ReminderCard
                          key={item.id}
                          reminder={item}
                          isBusy={isAnyBusy}
                          onComplete={(id) => void completeReminder(id)}
                          onSnooze={(id, min) => void snoozeReminder(id, min)}
                          onTogglePause={handleTogglePause}
                          onEdit={handleOpenEdit}
                          onDelete={(id) => void deleteReminder(id)}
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
                  onToggle={() => toggleAccordion('__archived__')}
                >
                  {archived.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      category={item.categoriaId ? categoryById.get(item.categoriaId) ?? null : null}
                      isBusy={isAnyBusy}
                      onComplete={(id) => void completeReminder(id)}
                      onSnooze={(id, min) => void snoozeReminder(id, min)}
                      onTogglePause={handleTogglePause}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => void deleteReminder(id)}
                    />
                  ))}
                </CategoryAccordionSection>
              </section>
            )}
          </div>
        )}
      </div>

      {isFormOpen && (
        <ReminderFormModal
          key={editingReminder ? editingReminder.id : 'new-reminder'}
          isOpen={isFormOpen}
          editingReminder={editingReminder}
          categories={categories}
          isSaving={isAnyBusy}
          onClose={() => {
            setIsFormOpen(false);
            setEditingReminder(null);
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {isAdmin && (
        <>
          <ReminderCategoriesModal
            isOpen={isCategoriesOpen}
            categories={categories}
            isSaving={isAnyBusy}
            onClose={() => setIsCategoriesOpen(false)}
            onCreateCategory={createCategory}
            onUpdateCategory={updateCategory}
            onReorderCategories={reorderCategories}
            onDeleteCategory={deleteCategory}
          />
          <ReminderTemplatesModal
            isOpen={isTemplatesOpen}
            templates={templates}
            categories={categories}
            isBusy={isAnyBusy}
            onClose={() => setIsTemplatesOpen(false)}
            onCreateTemplate={createTemplate}
            onUpdateTemplate={updateTemplate}
            onDeleteTemplate={deleteTemplate}
          />
        </>
      )}

      <CalendarImportModal
        isOpen={isImportOpen}
        templates={templates}
        categories={categories}
        isBusy={isAnyBusy}
        onClose={() => setIsImportOpen(false)}
        onPreview={previewImport}
        onCommit={commitImport}
        onImportedFirstDate={handleJumpToDate}
      />

      <HolidaysModal
        isOpen={isHolidaysOpen}
        holidays={holidays}
        isSaving={isAnyBusy}
        onClose={() => setIsHolidaysOpen(false)}
        onAddHoliday={addHoliday}
        onDeleteHoliday={deleteHoliday}
      />
    </main>
  );
};

export default RecordatoriosPanel;
