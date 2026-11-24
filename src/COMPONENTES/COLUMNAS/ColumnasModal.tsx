import React, { useEffect, useRef } from 'react';
import type { ColumnOption } from '../../TYPES';
import type { ColumnFormState } from './useColumnasManager';

const PRESET_COLORS = [
  '#ef4444',
  '#f59e0b',
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
  '#002B5E',
  '#64748b',
];

export interface ColumnasModalProps {
  isOpen: boolean;
  columns: ColumnOption[];
  isLoading: boolean;
  isSaving: boolean;
  editingColumn: ColumnOption | null;
  confirmDeleteId: number | null;
  form: ColumnFormState;
  onClose: () => void;
  onChangeForm: React.Dispatch<React.SetStateAction<ColumnFormState>>;
  onSubmit: (e: React.FormEvent) => void;
  onStartEdit: (col: ColumnOption) => void;
  onCancelEdit: () => void;
  onToggleVisible: (col: ColumnOption) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRequestDelete: (columnId: number | null) => void;
  onConfirmDelete: (columnId: number) => void;
}

export const ColumnasModal: React.FC<ColumnasModalProps> = ({
  isOpen,
  columns,
  isLoading,
  isSaving,
  editingColumn,
  confirmDeleteId,
  form,
  onClose,
  onChangeForm,
  onSubmit,
  onStartEdit,
  onCancelEdit,
  onToggleVisible,
  onMove,
  onRequestDelete,
  onConfirmDelete,
}) => {
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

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
                Columnas del Tablero
              </h5>
              <small className="text-muted">
                Solo administradores • Creá, ocultá, reordená o eliminá columnas vacías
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
            {/* Formulario crear / editar columna */}
            <form onSubmit={onSubmit} className="border rounded-3 bg-light p-3 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold small text-dark">
                  {editingColumn ? `Editando: ${editingColumn.title}` : 'Nueva columna'}
                </span>
                {editingColumn && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-secondary text-decoration-none p-0"
                    onClick={onCancelEdit}
                    disabled={isSaving}
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div className="row g-2 align-items-end">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold mb-1">Nombre</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. GUARDIAS / URGENCIAS"
                    value={form.titulo}
                    onChange={(e) => onChangeForm((prev) => ({ ...prev, titulo: e.target.value }))}
                    disabled={isSaving}
                    minLength={2}
                    maxLength={60}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-semibold mb-1">Color</label>
                  <div className="d-flex align-items-center gap-1 flex-wrap">
                    <input
                      type="color"
                      className="form-control form-control-color form-control-sm p-1"
                      value={form.color}
                      onChange={(e) => onChangeForm((prev) => ({ ...prev, color: e.target.value }))}
                      disabled={isSaving}
                      title="Elegir color personalizado"
                    />
                    {PRESET_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onChangeForm((prev) => ({ ...prev, color: hex }))}
                        disabled={isSaving}
                        title={hex}
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border: form.color.toLowerCase() === hex.toLowerCase() ? '2px solid #0f172a' : '1px solid #cbd5e1',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="col-md-2">
                  <button
                    type="submit"
                    className="btn btn-sm btn-coopya-red w-100"
                    disabled={isSaving || form.titulo.trim().length < 2}
                  >
                    {isSaving ? 'Guardando…' : editingColumn ? 'Guardar' : 'Agregar'}
                  </button>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-4 mt-3">
                <div className="form-check">
                  <input
                    id="col-visible-check"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.visible}
                    onChange={(e) => onChangeForm((prev) => ({ ...prev, visible: e.target.checked }))}
                    disabled={isSaving}
                  />
                  <label className="form-check-label small text-dark" htmlFor="col-visible-check">
                    Visible en la vista del tablero
                  </label>
                </div>

                <div className="form-check">
                  <input
                    id="col-freq-check"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.permiteFrecuencia}
                    onChange={(e) =>
                      onChangeForm((prev) => ({ ...prev, permiteFrecuencia: e.target.checked }))
                    }
                    disabled={isSaving}
                  />
                  <label className="form-check-label small text-dark" htmlFor="col-freq-check">
                    Permite frecuencia periódica
                  </label>
                </div>
              </div>
            </form>

            {/* Listado de columnas */}
            {isLoading ? (
              <div className="text-center text-muted py-4 small">Cargando columnas…</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {columns.map((col, idx) => {
                  const ticketCount = col.ticketCount ?? 0;
                  const canDelete = ticketCount === 0 && columns.length > 1;
                  const isConfirmingDelete = confirmDeleteId === col.id;

                  return (
                    <div
                      key={col.id}
                      className="border rounded-3 p-3 bg-white d-flex flex-wrap align-items-center justify-content-between gap-2"
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <span
                          className="column-dot flex-shrink-0"
                          style={{ backgroundColor: col.color, width: '10px', height: '10px' }}
                        />
                        <div className="min-w-0">
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <strong className="text-dark small text-uppercase">{col.title}</strong>
                            <span className="badge bg-light text-secondary border" style={{ fontSize: '10.5px' }}>
                              {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'}
                            </span>
                            {col.permiteFrecuencia && (
                              <span
                                className="badge bg-success-subtle text-success border border-success-subtle"
                                style={{ fontSize: '10.5px' }}
                              >
                                Periódica
                              </span>
                            )}
                            {!col.visible && (
                              <span
                                className="badge bg-secondary-subtle text-secondary border"
                                style={{ fontSize: '10.5px' }}
                              >
                                Oculta
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary px-2"
                          onClick={() => onMove(idx, -1)}
                          disabled={isSaving || idx === 0}
                          title="Mover izquierda / arriba"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary px-2"
                          onClick={() => onMove(idx, 1)}
                          disabled={isSaving || idx === columns.length - 1}
                          title="Mover derecha / abajo"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => onToggleVisible(col)}
                          disabled={isSaving}
                        >
                          {col.visible ? 'Ocultar' : 'Mostrar'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => onStartEdit(col)}
                          disabled={isSaving}
                        >
                          Editar
                        </button>

                        {isConfirmingDelete ? (
                          <div className="d-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => onConfirmDelete(col.id)}
                              disabled={isSaving}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => onRequestDelete(null)}
                              disabled={isSaving}
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => onRequestDelete(col.id)}
                            disabled={isSaving || !canDelete}
                            title={
                              ticketCount > 0
                                ? `No se puede eliminar: tiene ${ticketCount} ticket(s) asociado(s)`
                                : columns.length <= 1
                                  ? 'Debe quedar al menos una columna'
                                  : 'Eliminar columna vacía'
                            }
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ColumnasModal;
