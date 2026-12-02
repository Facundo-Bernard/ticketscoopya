import React, { useEffect, useRef, useState } from 'react';
import ReminderCard from '../RECORDATORIOS/ReminderCard';
import type { ReminderPayload } from '../../SERVICES/reminderService';
import type {
  HolidayItem,
  ReminderCategoryItem,
  ReminderItem,
  ReminderTemplateItem,
} from '../../TYPES';
import { formatDisplayDate } from './calendarUtils';

export interface CalendarDayModalProps {
  isoDate: string | null;
  reminders: ReminderItem[];
  holiday: HolidayItem | null;
  categories: ReminderCategoryItem[];
  categoryById: Map<string, ReminderCategoryItem>;
  templates: ReminderTemplateItem[];
  isBusy: boolean;
  onClose: () => void;
  onCreateReminder: (payload: ReminderPayload) => Promise<void>;
  onComplete: (id: string) => void;
  onSnooze: (id: string, minutes: number) => void;
  onTogglePause: (reminder: ReminderItem) => void;
  onEdit: (reminder: ReminderItem) => void;
  onDelete: (id: string) => void;
  onAddHoliday: (fecha: string, nombre: string) => Promise<void>;
  onDeleteHoliday: (id: string) => Promise<void>;
}

export const CalendarDayModal: React.FC<CalendarDayModalProps> = ({
  isoDate,
  reminders,
  holiday,
  categories,
  categoryById,
  templates,
  isBusy,
  onClose,
  onCreateReminder,
  onComplete,
  onSnooze,
  onTogglePause,
  onEdit,
  onDelete,
  onAddHoliday,
  onDeleteHoliday,
}) => {
  const backdropMouseDownRef = useRef(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [holidayName, setHolidayName] = useState('');
  const [showHolidayForm, setShowHolidayForm] = useState(false);

  useEffect(() => {
    if (!isoDate) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isoDate, isBusy, onClose]);

  if (!isoDate) return null;

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) || null;

  const handleTemplateChange = (nextId: string) => {
    setSelectedTemplateId(nextId);
    const tpl = templates.find((t) => t.id === nextId);
    if (tpl) {
      if (!titulo.trim()) setTitulo(tpl.nombre);
      setCategoriaId(tpl.categoriaId || '');
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (titulo.trim().length < 2) return;

    const payload: ReminderPayload = {
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      categoriaId: categoriaId || selectedTemplate?.categoriaId || null,
      asignados: selectedTemplate?.asignados || [],
      horarioInicio: selectedTemplate?.horarioInicio || '09:00',
      horarioFin: selectedTemplate?.horarioFin ?? '18:00',
      repetirCadaMinutos: selectedTemplate?.repetirCadaMinutos ?? 30,
      regla: {
        tipo: 'unico',
        fechaUnica: isoDate,
        diasSemana: [],
        diaMes: null,
        mes: null,
        fechasPuntuales: [],
        ajusteHabil: selectedTemplate?.ajusteHabil || 'habil_anterior',
        diasAvisoPrevio: selectedTemplate?.diasAvisoPrevio || [0],
      },
    };

    await onCreateReminder(payload);
    setTitulo('');
    setDescripcion('');
    setSelectedTemplateId('');
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (holidayName.trim().length < 2) return;
    await onAddHoliday(isoDate, holidayName.trim());
    setHolidayName('');
    setShowHolidayForm(false);
  };

  return (
    <div
      className="modal fade show d-block modal-wrapper-custom"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const started = backdropMouseDownRef.current;
        backdropMouseDownRef.current = false;
        if (started && e.target === e.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div className="modal-content rounded-4 shadow-lg overflow-hidden modal-top-accent">
          <div className="modal-header d-flex justify-content-between align-items-center py-3 bg-white">
            <div>
              <h5 className="modal-title fw-bold mb-0 text-dark">
                Día {formatDisplayDate(isoDate)}
              </h5>
              <small className="text-muted">
                {reminders.length === 0
                  ? 'Sin recordatorios registrados en esta fecha'
                  : `${reminders.length} ${reminders.length === 1 ? 'recordatorio registrado' : 'recordatorios registrados'}`}
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Cerrar"
            />
          </div>

          <div className="modal-body p-4 d-flex flex-column gap-4">
            {/* Estado de feriado del día */}
            <div className="border rounded-3 px-3 py-2 bg-light d-flex flex-wrap align-items-center justify-content-between gap-2">
              {holiday ? (
                <>
                  <div className="small">
                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle me-2">
                      Feriado
                    </span>
                    <strong className="text-dark">{holiday.nombre}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    disabled={isBusy}
                    onClick={() => void onDeleteHoliday(holiday.id)}
                  >
                    Quitar feriado
                  </button>
                </>
              ) : showHolidayForm ? (
                <form
                  onSubmit={(e) => void handleSaveHoliday(e)}
                  className="d-flex flex-wrap align-items-center gap-2 w-100"
                >
                  <input
                    type="text"
                    className="form-control form-control-sm flex-grow-1"
                    placeholder="Nombre del feriado (ej. Día de la Independencia)"
                    value={holidayName}
                    onChange={(e) => setHolidayName(e.target.value)}
                    disabled={isBusy}
                    minLength={2}
                    required
                  />
                  <button type="submit" className="btn btn-sm btn-warning" disabled={isBusy}>
                    Guardar
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setShowHolidayForm(false)}
                    disabled={isBusy}
                  >
                    Cancelar
                  </button>
                </form>
              ) : (
                <>
                  <span className="small text-secondary">Día laborable normal</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setShowHolidayForm(true)}
                    disabled={isBusy}
                  >
                    + Marcar como feriado
                  </button>
                </>
              )}
            </div>

            {/* TODOS los recordatorios registrados este día */}
            <div>
              <h6 className="fw-bold text-dark text-uppercase small mb-2">
                Recordatorios de este día ({reminders.length})
              </h6>
              {reminders.length === 0 ? (
                <div className="border rounded-3 p-3 text-center text-muted small bg-white">
                  Todavía no hay recordatorios en esta fecha. Podés agregar uno abajo.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {reminders.map((rem) => (
                    <ReminderCard
                      key={rem.id}
                      reminder={rem}
                      category={rem.categoriaId ? categoryById.get(rem.categoriaId) ?? null : null}
                      isBusy={isBusy}
                      onComplete={onComplete}
                      onSnooze={onSnooze}
                      onTogglePause={onTogglePause}
                      onEdit={(item) => {
                        onClose();
                        onEdit(item);
                      }}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Formulario rápido para sumar otro recordatorio en el mismo día */}
            <form onSubmit={(e) => void handleQuickCreate(e)} className="border rounded-3 bg-light p-3">
              <div className="fw-bold small text-dark mb-2">
                + Agregar recordatorio para el {formatDisplayDate(isoDate)}
              </div>

              <div className="row g-2">
                <div className="col-md-5">
                  <label className="form-label small fw-semibold mb-1">Plantilla / Regla rápida</label>
                  <select
                    className="form-select form-select-sm"
                    value={selectedTemplateId}
                    onChange={(e) => handleTemplateChange(e.target.value)}
                    disabled={isBusy}
                  >
                    <option value="">Sin plantilla (regla estándar)</option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-7">
                  <label className="form-label small fw-semibold mb-1">Título</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. CRONOGRAMA · ips 0 -3"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    disabled={isBusy}
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label small fw-semibold mb-1">Categoría</label>
                  <select
                    className="form-select form-select-sm"
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    disabled={isBusy}
                  >
                    <option value="">Sin categoría</option>
                    {categories
                      .filter((c) => c.visible || c.id === categoriaId)
                      .map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nombre}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="col-md-7">
                  <label className="form-label small fw-semibold mb-1">Notas (opcional)</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. Cobro: 27/11/2026 · Impacto: 26/11/2026"
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    disabled={isBusy}
                    maxLength={2000}
                  />
                </div>
              </div>

              {selectedTemplate && (
                <div className="small text-secondary mt-2">
                  Regla de plantilla: {selectedTemplate.horarioInicio}
                  {selectedTemplate.horarioFin ? `–${selectedTemplate.horarioFin}` : ''}
                  {selectedTemplate.repetirCadaMinutos
                    ? ` · Repite c/${selectedTemplate.repetirCadaMinutos} min`
                    : ' · 1 aviso'}
                  {' · '}Avisos previos: {selectedTemplate.diasAvisoPrevio.join(', ')} día(s)
                </div>
              )}

              <div className="d-flex justify-content-end mt-3">
                <button
                  type="submit"
                  className="btn btn-sm btn-coopya-red px-3"
                  disabled={isBusy || titulo.trim().length < 2}
                >
                  {isBusy ? 'Guardando…' : '+ Agregar a este día'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarDayModal;
