import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../HEADER/Header';
import { authService } from '../../SERVICES/authService';
import { useReminders } from '../../hooks/useReminders';
import { useTicketStream } from '../../hooks/useTicketStream';
import { NotificationBell } from '../NOTIFICACIONES';
import ReminderCard from './ReminderCard';
import ReminderFormModal from './ReminderFormModal';
import HolidaysModal from './HolidaysModal';
import type { ReminderItem } from '../../TYPES';
import type { ReminderPayload } from '../../SERVICES/reminderService';

export const RecordatoriosPanel: React.FC = () => {
  const user = authService.getUser();
  useTicketStream();

  const {
    reminders,
    holidays,
    isLoading,
    isMutating,
    createReminder,
    updateReminder,
    completeReminder,
    snoozeReminder,
    deleteReminder,
    addHoliday,
    deleteHoliday,
  } = useReminders();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<ReminderItem | null>(null);
  const [isHolidaysOpen, setIsHolidaysOpen] = useState(false);

  const activeAlerts = reminders.filter((r) => r.estado === 'pendiente' && r.alertaActiva);
  const upcoming = reminders.filter((r) => r.estado === 'pendiente' && !r.alertaActiva);
  const archived = reminders.filter((r) => r.estado !== 'pendiente');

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
      <Header subtitle="Recordatorios Programados y Feriados" className="mb-0">
        <div className="d-flex align-items-center flex-wrap gap-2">
          <Link to="/" className="btn btn-sm btn-outline-secondary px-3 fw-medium">
            ← Tablero Tickets
          </Link>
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
                title={user.email}
              >
                👤 {user.nombre || user.email}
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

      <div className="container py-4 flex-grow-1" style={{ maxWidth: '960px' }}>
        {isLoading ? (
          <div className="text-center text-muted py-5">Cargando recordatorios…</div>
        ) : reminders.length === 0 ? (
          <div className="text-center py-5 px-4 bg-white border rounded-4 shadow-sm">
            <h5 className="fw-bold text-dark mb-2">Sin recordatorios configurados</h5>
            <p className="text-secondary small mb-3">
              Creá recordatorios para cobranzas, envíos mensuales ajustados por feriados o revisión anual de calendario.
            </p>
            <button type="button" className="btn btn-sm btn-coopya-red px-4" onClick={handleOpenCreate}>
              + Crear primer recordatorio
            </button>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {activeAlerts.length > 0 && (
              <section>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <h6 className="mb-0 fw-bold text-danger text-uppercase">
                    Para atender ahora ({activeAlerts.length})
                  </h6>
                </div>
                <div className="d-flex flex-column gap-2">
                  {activeAlerts.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      isBusy={isMutating}
                      onComplete={(id) => void completeReminder(id)}
                      onSnooze={(id, min) => void snoozeReminder(id, min)}
                      onTogglePause={handleTogglePause}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => void deleteReminder(id)}
                    />
                  ))}
                </div>
              </section>
            )}

            <section>
              <h6 className="mb-2 fw-bold text-dark text-uppercase">
                Próximos programados ({upcoming.length})
              </h6>
              {upcoming.length === 0 ? (
                <div className="text-muted small border rounded-3 bg-white p-3">
                  No hay otros recordatorios pendientes programados.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {upcoming.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      isBusy={isMutating}
                      onComplete={(id) => void completeReminder(id)}
                      onSnooze={(id, min) => void snoozeReminder(id, min)}
                      onTogglePause={handleTogglePause}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => void deleteReminder(id)}
                    />
                  ))}
                </div>
              )}
            </section>

            {archived.length > 0 && (
              <section>
                <h6 className="mb-2 fw-bold text-secondary text-uppercase">
                  Pausados / Completados ({archived.length})
                </h6>
                <div className="d-flex flex-column gap-2">
                  {archived.map((item) => (
                    <ReminderCard
                      key={item.id}
                      reminder={item}
                      isBusy={isMutating}
                      onComplete={(id) => void completeReminder(id)}
                      onSnooze={(id, min) => void snoozeReminder(id, min)}
                      onTogglePause={handleTogglePause}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => void deleteReminder(id)}
                    />
                  ))}
                </div>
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
          isSaving={isMutating}
          onClose={() => {
            setIsFormOpen(false);
            setEditingReminder(null);
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      <HolidaysModal
        isOpen={isHolidaysOpen}
        holidays={holidays}
        isSaving={isMutating}
        onClose={() => setIsHolidaysOpen(false)}
        onAddHoliday={addHoliday}
        onDeleteHoliday={deleteHoliday}
      />
    </main>
  );
};

export default RecordatoriosPanel;
