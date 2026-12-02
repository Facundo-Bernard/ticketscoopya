import React, { useEffect, useRef, useState } from 'react';
import type { ReminderCategoryPayload } from '../../SERVICES/reminderService';
import type { ReminderCategoryItem } from '../../TYPES';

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

export interface ReminderCategoriesModalProps {
  isOpen: boolean;
  categories: ReminderCategoryItem[];
  isSaving: boolean;
  onClose: () => void;
  onCreateCategory: (payload: ReminderCategoryPayload) => Promise<void>;
  onUpdateCategory: (id: string, payload: Partial<ReminderCategoryPayload>) => Promise<void>;
  onReorderCategories: (orderedIds: string[]) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export const ReminderCategoriesModal: React.FC<ReminderCategoriesModalProps> = ({
  isOpen,
  categories,
  isSaving,
  onClose,
  onCreateCategory,
  onUpdateCategory,
  onReorderCategories,
  onDeleteCategory,
}) => {
  const backdropMouseDownRef = useRef(false);
  const [editingCategory, setEditingCategory] = useState<ReminderCategoryItem | null>(null);
  const [nombre, setNombre] = useState('');
  const [color, setColor] = useState('#3b82f6');
  const [visible, setVisible] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const resetForm = () => {
    setEditingCategory(null);
    setNombre('');
    setColor('#3b82f6');
    setVisible(true);
  };

  const handleStartEdit = (cat: ReminderCategoryItem) => {
    setEditingCategory(cat);
    setNombre(cat.nombre);
    setColor(cat.color || '#3b82f6');
    setVisible(cat.visible);
    setConfirmDeleteId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nombre.trim().length < 2) return;
    if (editingCategory) {
      await onUpdateCategory(editingCategory.id, {
        nombre: nombre.trim(),
        color,
        visible,
      });
    } else {
      await onCreateCategory({
        nombre: nombre.trim(),
        color,
        visible,
      });
    }
    resetForm();
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const ids = categories.map((c) => c.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIndex, 0, moved);
    void onReorderCategories(ids);
  };

  const handleConfirmDelete = async (id: string) => {
    try {
      await onDeleteCategory(id);
      if (editingCategory?.id === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
    } catch {
      setConfirmDeleteId(null);
    }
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
                Categorías de Recordatorios
              </h5>
              <small className="text-muted">
                Solo administradores • Organizá en acordeones, ocultá o eliminá categorías vacías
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
            <form onSubmit={(e) => void handleSubmit(e)} className="border rounded-3 bg-light p-3 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold small text-dark">
                  {editingCategory ? `Editando: ${editingCategory.nombre}` : 'Nueva categoría'}
                </span>
                {editingCategory && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-secondary text-decoration-none p-0"
                    onClick={resetForm}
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
                    placeholder="Ej. Impuestos / Servidores"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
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
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      disabled={isSaving}
                      title="Elegir color personalizado"
                    />
                    {PRESET_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setColor(hex)}
                        disabled={isSaving}
                        title={hex}
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border:
                            color.toLowerCase() === hex.toLowerCase()
                              ? '2px solid #0f172a'
                              : '1px solid #cbd5e1',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="col-md-2">
                  <button
                    type="submit"
                    className="btn btn-sm btn-coopya-red w-100"
                    disabled={isSaving || nombre.trim().length < 2}
                  >
                    {isSaving ? 'Guardando…' : editingCategory ? 'Guardar' : 'Agregar'}
                  </button>
                </div>
              </div>

              <div className="form-check mt-3">
                <input
                  id="rem-cat-visible-check"
                  type="checkbox"
                  className="form-check-input"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  disabled={isSaving}
                />
                <label className="form-check-label small text-dark" htmlFor="rem-cat-visible-check">
                  Visible en los acordeones de recordatorios
                </label>
              </div>
            </form>

            {categories.length === 0 ? (
              <div className="text-center text-muted py-4 small border rounded-3 bg-white">
                Todavía no hay categorías configuradas. Creá una arriba para agrupar tus recordatorios.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {categories.map((cat, idx) => {
                  const canDelete = cat.reminderCount === 0;
                  const isConfirmingDelete = confirmDeleteId === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="border rounded-3 p-3 bg-white d-flex flex-wrap align-items-center justify-content-between gap-2"
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <span
                          className="flex-shrink-0 rounded-circle"
                          style={{ backgroundColor: cat.color, width: '10px', height: '10px' }}
                        />
                        <div className="min-w-0">
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <strong className="text-dark small">{cat.nombre}</strong>
                            <span
                              className="badge bg-light text-secondary border"
                              style={{ fontSize: '10.5px' }}
                            >
                              {cat.reminderCount}{' '}
                              {cat.reminderCount === 1 ? 'recordatorio' : 'recordatorios'}
                            </span>
                            {!cat.visible && (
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
                          onClick={() => handleMove(idx, -1)}
                          disabled={isSaving || idx === 0}
                          title="Subir"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary px-2"
                          onClick={() => handleMove(idx, 1)}
                          disabled={isSaving || idx === categories.length - 1}
                          title="Bajar"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => void onUpdateCategory(cat.id, { visible: !cat.visible })}
                          disabled={isSaving}
                        >
                          {cat.visible ? 'Ocultar' : 'Mostrar'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => handleStartEdit(cat)}
                          disabled={isSaving}
                        >
                          Editar
                        </button>

                        {isConfirmingDelete ? (
                          <div className="d-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => void handleConfirmDelete(cat.id)}
                              disabled={isSaving}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isSaving}
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            disabled={isSaving || !canDelete}
                            title={
                              canDelete
                                ? 'Eliminar categoría vacía'
                                : `No se puede eliminar: tiene ${cat.reminderCount} recordatorio(s) asociado(s). Podés ocultarla.`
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

export default ReminderCategoriesModal;
