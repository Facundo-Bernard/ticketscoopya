import React, { useEffect, useRef, useState } from 'react';
import { useCatalogs } from '../../COMPOSABLES/useCatalogs';
import AsignarMultiSelect from '../COMPONENTESFORM/AsignarMultiSelect';
import type { ReminderTemplatePayload } from '../../SERVICES/calendarService';
import type {
  BusinessDayAdjustment,
  ReminderCategoryItem,
  ReminderTemplateItem,
} from '../../TYPES';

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

const PRE_NOTICE_OPTIONS = [
  { days: 0, label: 'Mismo día' },
  { days: 1, label: '1d antes' },
  { days: 2, label: '2d antes' },
  { days: 3, label: '3d antes' },
  { days: 7, label: '7d antes' },
];

export interface ReminderTemplatesModalProps {
  isOpen: boolean;
  templates: ReminderTemplateItem[];
  categories: ReminderCategoryItem[];
  isBusy: boolean;
  onClose: () => void;
  onCreateTemplate: (payload: ReminderTemplatePayload) => Promise<void>;
  onUpdateTemplate: (id: string, payload: Partial<ReminderTemplatePayload>) => Promise<void>;
  onDeleteTemplate: (id: string) => Promise<void>;
}

export const ReminderTemplatesModal: React.FC<ReminderTemplatesModalProps> = ({
  isOpen,
  templates,
  categories,
  isBusy,
  onClose,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
}) => {
  const { asignablesRecordatorios, isLoading: isCatalogLoading } = useCatalogs();
  const backdropMouseDownRef = useRef(false);

  const [editing, setEditing] = useState<ReminderTemplateItem | null>(null);
  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [color, setColor] = useState('#ef4444');
  const [horarioInicio, setHorarioInicio] = useState('09:00');
  const [horarioFin, setHorarioFin] = useState('18:00');
  const [repetirMin, setRepetirMin] = useState('30');
  const [ajusteHabil, setAjusteHabil] = useState<BusinessDayAdjustment>('habil_anterior');
  const [diasAvisoPrevio, setDiasAvisoPrevio] = useState<number[]>([0]);
  const [asignados, setAsignados] = useState<string[]>([]);
  const [palabrasClaveText, setPalabrasClaveText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const resetForm = () => {
    setEditing(null);
    setNombre('');
    setCategoriaId('');
    setColor('#ef4444');
    setHorarioInicio('09:00');
    setHorarioFin('18:00');
    setRepetirMin('30');
    setAjusteHabil('habil_anterior');
    setDiasAvisoPrevio([0]);
    setAsignados([]);
    setPalabrasClaveText('');
  };

  const handleStartEdit = (tpl: ReminderTemplateItem) => {
    setEditing(tpl);
    setNombre(tpl.nombre);
    setCategoriaId(tpl.categoriaId || '');
    setColor(tpl.color || '#3b82f6');
    setHorarioInicio(tpl.horarioInicio || '09:00');
    setHorarioFin(tpl.horarioFin || '');
    setRepetirMin(tpl.repetirCadaMinutos ? String(tpl.repetirCadaMinutos) : '');
    setAjusteHabil(tpl.ajusteHabil);
    setDiasAvisoPrevio(tpl.diasAvisoPrevio.length > 0 ? tpl.diasAvisoPrevio : [0]);
    setAsignados(tpl.asignados || []);
    setPalabrasClaveText((tpl.palabrasClave || []).join(', '));
    setConfirmDeleteId(null);
  };

  const togglePreNotice = (day: number) => {
    setDiasAvisoPrevio((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day].sort((a, b) => b - a),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nombre.trim().length < 2) return;
    const parsedRepeat =
      repetirMin.trim() === '' || Number(repetirMin) <= 0 ? null : Number(repetirMin);
    const keywords = palabrasClaveText
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const payload: ReminderTemplatePayload = {
      nombre: nombre.trim(),
      categoriaId: categoriaId || null,
      color,
      horarioInicio,
      horarioFin: horarioFin.trim() || null,
      repetirCadaMinutos: parsedRepeat,
      ajusteHabil,
      diasAvisoPrevio,
      asignados,
      palabrasClave: keywords,
    };

    if (editing) {
      await onUpdateTemplate(editing.id, payload);
    } else {
      await onCreateTemplate(payload);
    }
    resetForm();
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
        if (started && e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div className="modal-content rounded-4 shadow-lg overflow-hidden modal-top-accent">
          <div className="modal-header d-flex justify-content-between align-items-center py-3 bg-white">
            <div>
              <h5 className="modal-title fw-bold mb-0 text-dark">
                Plantillas / Reglas Rápidas
              </h5>
              <small className="text-muted">
                Solo administradores • Precargan categoría, horarios, avisos y matchean filas al importar Excel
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
            <form onSubmit={(e) => void handleSubmit(e)} className="border rounded-3 bg-light p-3 d-flex flex-column gap-3">
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-semibold small text-dark">
                  {editing ? `Editando: ${editing.nombre}` : 'Nueva plantilla / regla'}
                </span>
                {editing && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-secondary text-decoration-none p-0"
                    onClick={resetForm}
                    disabled={isBusy}
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div className="row g-2">
                <div className="col-md-5">
                  <label className="form-label small fw-semibold mb-1">Nombre del Tag / Plantilla</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. Cronograma IPS"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    disabled={isBusy}
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold mb-1">Categoría asociada</label>
                  <select
                    className="form-select form-select-sm"
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    disabled={isBusy}
                  >
                    <option value="">Sin categoría</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                        {!c.visible ? ' (Oculta)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold mb-1">Color</label>
                  <div className="d-flex align-items-center gap-1 flex-wrap">
                    <input
                      type="color"
                      className="form-control form-control-color form-control-sm p-1"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      disabled={isBusy}
                    />
                    {PRESET_COLORS.slice(0, 5).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setColor(hex)}
                        disabled={isBusy}
                        style={{
                          width: '18px',
                          height: '18px',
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
              </div>

              <div className="row g-2">
                <div className="col-md-3">
                  <label className="form-label small fw-semibold mb-1">Hora inicio</label>
                  <input
                    type="time"
                    className="form-control form-control-sm"
                    value={horarioInicio}
                    onChange={(e) => setHorarioInicio(e.target.value)}
                    disabled={isBusy}
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold mb-1">Hora fin</label>
                  <input
                    type="time"
                    className="form-control form-control-sm"
                    value={horarioFin}
                    onChange={(e) => setHorarioFin(e.target.value)}
                    disabled={isBusy}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold mb-1">Repetir (min)</label>
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    min={0}
                    max={1440}
                    placeholder="30 (vacío = 1 vez)"
                    value={repetirMin}
                    onChange={(e) => setRepetirMin(e.target.value)}
                    disabled={isBusy}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold mb-1">Ajuste día hábil</label>
                  <select
                    className="form-select form-select-sm"
                    value={ajusteHabil}
                    onChange={(e) => setAjusteHabil(e.target.value as BusinessDayAdjustment)}
                    disabled={isBusy}
                  >
                    <option value="habil_anterior">Hábil anterior</option>
                    <option value="habil_siguiente">Hábil siguiente</option>
                    <option value="ninguno">Sin ajuste</option>
                  </select>
                </div>
              </div>

              <div className="row g-2">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold mb-1">
                    Palabras clave auto-match Excel (separadas por coma)
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. ips, cronograma"
                    value={palabrasClaveText}
                    onChange={(e) => setPalabrasClaveText(e.target.value)}
                    disabled={isBusy}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold mb-1">Asignados por defecto</label>
                  <AsignarMultiSelect
                    selected={asignados}
                    options={asignablesRecordatorios}
                    isLoading={isCatalogLoading}
                    disabled={isBusy}
                    onChange={setAsignados}
                  />
                </div>
              </div>

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex flex-wrap align-items-center gap-1">
                  <span className="small fw-semibold me-1">Avisar:</span>
                  {PRE_NOTICE_OPTIONS.map((opt) => {
                    const active = diasAvisoPrevio.includes(opt.days);
                    return (
                      <button
                        key={opt.days}
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-coopya-red' : 'btn-outline-secondary bg-white'}`}
                        onClick={() => togglePreNotice(opt.days)}
                        disabled={isBusy}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="submit"
                  className="btn btn-sm btn-coopya-red px-4"
                  disabled={isBusy || nombre.trim().length < 2}
                >
                  {isBusy ? 'Guardando…' : editing ? 'Guardar plantilla' : 'Agregar plantilla'}
                </button>
              </div>
            </form>

            {templates.length === 0 ? (
              <div className="text-center text-muted py-4 small border rounded-3 bg-white">
                Todavía no hay plantillas creadas. Creá una arriba para agilizar la carga en el calendario y el matcheo de Excel.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {templates.map((tpl) => {
                  const cat = tpl.categoriaId ? categoryById.get(tpl.categoriaId) : null;
                  const isConfirming = confirmDeleteId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className="border rounded-3 p-3 bg-white d-flex flex-wrap align-items-center justify-content-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span
                            className="rounded-circle flex-shrink-0"
                            style={{ width: '10px', height: '10px', backgroundColor: tpl.color }}
                          />
                          <strong className="small text-dark">{tpl.nombre}</strong>
                          {cat && (
                            <span className="badge bg-light text-dark border" style={{ fontSize: '10.5px' }}>
                              {cat.nombre}
                            </span>
                          )}
                        </div>
                        <div className="text-secondary mt-1" style={{ fontSize: '12px' }}>
                          {tpl.horarioInicio}
                          {tpl.horarioFin ? `–${tpl.horarioFin}` : ''}
                          {tpl.repetirCadaMinutos ? ` · c/${tpl.repetirCadaMinutos}m` : ' · 1 aviso'}
                          {tpl.palabrasClave.length > 0 && (
                            <>
                              {' '}
                              · Auto-match: <code>{tpl.palabrasClave.join(', ')}</code>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => handleStartEdit(tpl)}
                          disabled={isBusy}
                        >
                          Editar
                        </button>
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => {
                                void onDeleteTemplate(tpl.id).then(() => {
                                  if (editing?.id === tpl.id) resetForm();
                                  setConfirmDeleteId(null);
                                });
                              }}
                              disabled={isBusy}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isBusy}
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setConfirmDeleteId(tpl.id)}
                            disabled={isBusy}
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

export default ReminderTemplatesModal;
