import React, { useEffect, useRef, useState } from 'react';
import type { HolidayItem } from '../../TYPES';

export interface HolidaysModalProps {
  isOpen: boolean;
  holidays: HolidayItem[];
  isSaving: boolean;
  onClose: () => void;
  onAddHoliday: (fecha: string, nombre: string) => Promise<void>;
  onDeleteHoliday: (id: string) => Promise<void>;
}

export const HolidaysModal: React.FC<HolidaysModalProps> = ({
  isOpen,
  holidays,
  isSaving,
  onClose,
  onAddHoliday,
  onDeleteHoliday,
}) => {
  const [fecha, setFecha] = useState('');
  const [nombre, setNombre] = useState('');
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fecha || nombre.trim().length < 2) return;
    await onAddHoliday(fecha, nombre.trim());
    setFecha('');
    setNombre('');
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
        if (started && e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div className="modal-content rounded-4 shadow-lg overflow-hidden modal-top-accent">
          <div className="modal-header d-flex justify-content-between align-items-center py-3 bg-white">
            <div>
              <h5 className="modal-title fw-bold mb-0 text-dark">
                Calendario de Feriados
              </h5>
              <small className="text-muted">
                Los recordatorios con ajuste de día hábil evitan automáticamente estas fechas
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isSaving}
              aria-label="Cerrar"
            />
          </div>

          <div className="modal-body p-4">
            <form onSubmit={handleSubmit} className="border rounded-3 bg-light p-3 mb-4">
              <div className="row g-2 align-items-end">
                <div className="col-md-4">
                  <label className="form-label small fw-semibold mb-1">Fecha</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    disabled={isSaving}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold mb-1">Descripción / Motivo</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. Día de la Soberanía Nacional"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    disabled={isSaving}
                    minLength={2}
                    maxLength={120}
                    required
                  />
                </div>
                <div className="col-md-2">
                  <button
                    type="submit"
                    className="btn btn-sm btn-coopya-red w-100"
                    disabled={isSaving || !fecha || nombre.trim().length < 2}
                  >
                    {isSaving ? 'Guardando…' : 'Agregar'}
                  </button>
                </div>
              </div>
            </form>

            {holidays.length === 0 ? (
              <div className="text-center text-muted py-4 border rounded-3 bg-light small">
                Todavía no hay feriados cargados. Agregá los feriados del año arriba.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {holidays.map((item) => (
                  <div
                    key={item.id}
                    className="border rounded-3 p-2 px-3 bg-white d-flex align-items-center justify-content-between gap-2"
                  >
                    <div className="d-flex align-items-center gap-3 min-w-0">
                      <span className="badge bg-dark font-monospace flex-shrink-0">
                        {item.fecha}
                      </span>
                      <span className="small fw-medium text-dark text-truncate">
                        {item.nombre}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger py-0 px-2"
                      onClick={() => void onDeleteHoliday(item.id)}
                      disabled={isSaving}
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HolidaysModal;
