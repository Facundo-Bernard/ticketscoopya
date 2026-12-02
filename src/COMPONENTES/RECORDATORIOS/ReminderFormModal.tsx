import React, { useEffect, useRef, useState } from 'react';
import { useCatalogs } from '../../COMPOSABLES/useCatalogs';
import AsignarMultiSelect from '../COMPONENTESFORM/AsignarMultiSelect';
import type { ReminderPayload } from '../../SERVICES/reminderService';
import type {
  BusinessDayAdjustment,
  ReminderCategoryItem,
  ReminderItem,
  ReminderType,
} from '../../TYPES';

const WEEKDAYS = [
  { id: 0, label: 'Lun' },
  { id: 1, label: 'Mar' },
  { id: 2, label: 'Mié' },
  { id: 3, label: 'Jue' },
  { id: 4, label: 'Vie' },
  { id: 5, label: 'Sáb' },
  { id: 6, label: 'Dom' },
];

const MONTHS = [
  { id: 1, label: 'Enero' },
  { id: 2, label: 'Febrero' },
  { id: 3, label: 'Marzo' },
  { id: 4, label: 'Abril' },
  { id: 5, label: 'Mayo' },
  { id: 6, label: 'Junio' },
  { id: 7, label: 'Julio' },
  { id: 8, label: 'Agosto' },
  { id: 9, label: 'Septiembre' },
  { id: 10, label: 'Octubre' },
  { id: 11, label: 'Noviembre' },
  { id: 12, label: 'Diciembre' },
];

const PRE_NOTICE_OPTIONS = [
  { days: 0, label: 'El mismo día' },
  { days: 1, label: '1 día antes' },
  { days: 2, label: '2 días antes' },
  { days: 3, label: '3 días antes' },
  { days: 7, label: '7 días antes' },
];

export interface ReminderFormModalProps {
  isOpen: boolean;
  editingReminder: ReminderItem | null;
  categories: ReminderCategoryItem[];
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: ReminderPayload) => Promise<void>;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ReminderFormModal: React.FC<ReminderFormModalProps> = ({
  isOpen,
  editingReminder,
  categories,
  isSaving,
  onClose,
  onSubmit,
}) => {
  const { asignablesRecordatorios, isLoading: isCatalogLoading } = useCatalogs();
  const backdropMouseDownRef = useRef(false);

  const [titulo, setTitulo] = useState(editingReminder?.titulo || '');
  const [descripcion, setDescripcion] = useState(editingReminder?.descripcion || '');
  const [categoriaId, setCategoriaId] = useState<string>(editingReminder?.categoriaId || '');
  const [asignados, setAsignados] = useState<string[]>(editingReminder?.asignados || []);
  const [horarioInicio, setHorarioInicio] = useState(editingReminder?.horarioInicio || '09:00');
  const [horarioFin, setHorarioFin] = useState(editingReminder?.horarioFin ?? '18:00');
  const [repetirMin, setRepetirMin] = useState<string>(
    editingReminder?.repetirCadaMinutos ? String(editingReminder.repetirCadaMinutos) : '30',
  );
  const [tipo, setTipo] = useState<ReminderType>(editingReminder?.regla.tipo || 'mensual_dia');
  const [fechaUnica, setFechaUnica] = useState(editingReminder?.regla.fechaUnica || getTodayIso());
  const [diasSemana, setDiasSemana] = useState<number[]>(editingReminder?.regla.diasSemana || [0]);
  const [diaMes, setDiaMes] = useState<number>(editingReminder?.regla.diaMes || 28);
  const [mes, setMes] = useState<number>(editingReminder?.regla.mes || 1);
  const [fechasPuntuales, setFechasPuntuales] = useState<string[]>(
    editingReminder?.regla.fechasPuntuales || [],
  );
  const [nuevaFechaPuntual, setNuevaFechaPuntual] = useState('');
  const [ajusteHabil, setAjusteHabil] = useState<BusinessDayAdjustment>(
    editingReminder?.regla.ajusteHabil || 'habil_anterior',
  );
  const [diasAvisoPrevio, setDiasAvisoPrevio] = useState<number[]>(
    editingReminder?.regla.diasAvisoPrevio || [0],
  );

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

  const toggleWeekday = (dayId: number) => {
    setDiasSemana((prev) =>
      prev.includes(dayId)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayId)
          : prev
        : [...prev, dayId].sort(),
    );
  };

  const togglePreNotice = (days: number) => {
    setDiasAvisoPrevio((prev) =>
      prev.includes(days)
        ? prev.length > 1
          ? prev.filter((d) => d !== days)
          : prev
        : [...prev, days].sort((a, b) => b - a),
    );
  };

  const handleAddFechaPuntual = () => {
    if (!nuevaFechaPuntual) return;
    setFechasPuntuales((prev) =>
      prev.includes(nuevaFechaPuntual) ? prev : [...prev, nuevaFechaPuntual].sort(),
    );
    setNuevaFechaPuntual('');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRepeat = repetirMin.trim() === '' || Number(repetirMin) <= 0 ? null : Number(repetirMin);

    await onSubmit({
      titulo,
      descripcion,
      categoriaId: categoriaId || null,
      asignados,
      horarioInicio,
      horarioFin: horarioFin.trim() || null,
      repetirCadaMinutos: parsedRepeat,
      regla: {
        tipo,
        fechaUnica: tipo === 'unico' ? fechaUnica : null,
        diasSemana: tipo === 'semanal' ? diasSemana : [],
        diaMes: tipo === 'mensual_dia' || tipo === 'anual' ? diaMes : null,
        mes: tipo === 'anual' ? mes : null,
        fechasPuntuales: tipo === 'fechas_puntuales' ? fechasPuntuales : [],
        ajusteHabil,
        diasAvisoPrevio,
      },
    });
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
            <h5 className="modal-title fw-bold mb-0 text-dark">
              {editingReminder ? 'Editar Recordatorio' : 'Nuevo Recordatorio'}
            </h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isSaving}
              aria-label="Cerrar"
            />
          </div>

          <div className="modal-body p-4">
            <form onSubmit={handleFormSubmit} className="d-flex flex-column gap-3">
              <div className="row g-3">
                <div className="col-md-5">
                  <label className="form-label-coopya">Título</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej. Mandar lista a cobrar"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    disabled={isSaving}
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label-coopya">Categoría</label>
                  <select
                    className="form-select"
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    disabled={isSaving}
                  >
                    <option value="">Sin categoría</option>
                    {categories
                      .filter((c) => c.visible || c.id === categoriaId)
                      .map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nombre}
                          {!cat.visible ? ' (Oculta)' : ''}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label-coopya">Avisar a (vacío = todos)</label>
                  <AsignarMultiSelect
                    selected={asignados}
                    options={asignablesRecordatorios}
                    isLoading={isCatalogLoading}
                    disabled={isSaving}
                    onChange={setAsignados}
                  />
                </div>
              </div>

              <div>
                <label className="form-label-coopya">Notas / Detalle (opcional)</label>
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="Detalle o recordatorio adicional..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  disabled={isSaving}
                  maxLength={2000}
                />
              </div>

              <div className="border rounded-3 bg-light p-3 d-flex flex-column gap-3">
                <div className="row g-2">
                  <div className="col-md-5">
                    <label className="form-label small fw-semibold mb-1">Frecuencia</label>
                    <select
                      className="form-select form-select-sm"
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as ReminderType)}
                      disabled={isSaving}
                    >
                      <option value="mensual_dia">Día fijo del mes (ej. 28)</option>
                      <option value="mensual_ultimo_habil">Último día hábil del mes</option>
                      <option value="fechas_puntuales">Fechas específicas del calendario</option>
                      <option value="semanal">Días de la semana</option>
                      <option value="anual">Anual (ej. revisar feriados)</option>
                      <option value="unico">Una sola fecha</option>
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold mb-1">Si cae feriado o finde</label>
                    <select
                      className="form-select form-select-sm"
                      value={ajusteHabil}
                      onChange={(e) => setAjusteHabil(e.target.value as BusinessDayAdjustment)}
                      disabled={isSaving || tipo === 'mensual_ultimo_habil'}
                    >
                      <option value="habil_anterior">Correr al día hábil anterior</option>
                      <option value="habil_siguiente">Correr al día hábil siguiente</option>
                      <option value="ninguno">No ajustar (fecha exacta)</option>
                    </select>
                  </div>

                  <div className="col-md-3">
                    {tipo === 'unico' && (
                      <>
                        <label className="form-label small fw-semibold mb-1">Fecha</label>
                        <input
                          type="date"
                          className="form-control form-control-sm"
                          value={fechaUnica}
                          onChange={(e) => setFechaUnica(e.target.value)}
                          disabled={isSaving}
                          required
                        />
                      </>
                    )}
                    {tipo === 'mensual_dia' && (
                      <>
                        <label className="form-label small fw-semibold mb-1">Día del mes</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          min={1}
                          max={31}
                          value={diaMes}
                          onChange={(e) => setDiaMes(Number(e.target.value) || 1)}
                          disabled={isSaving}
                        />
                      </>
                    )}
                    {tipo === 'anual' && (
                      <>
                        <label className="form-label small fw-semibold mb-1">Día</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          min={1}
                          max={31}
                          value={diaMes}
                          onChange={(e) => setDiaMes(Number(e.target.value) || 1)}
                          disabled={isSaving}
                        />
                      </>
                    )}
                  </div>
                </div>

                {tipo === 'anual' && (
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold mb-1">Mes</label>
                    <select
                      className="form-select form-select-sm"
                      value={mes}
                      onChange={(e) => setMes(Number(e.target.value))}
                      disabled={isSaving}
                    >
                      {MONTHS.map((m) => (
                        <option key={m.id} value={m.id}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                {tipo === 'semanal' && (
                  <div>
                    <label className="form-label small fw-semibold mb-1">Días de la semana</label>
                    <div className="d-flex flex-wrap gap-1">
                      {WEEKDAYS.map((day) => {
                        const active = diasSemana.includes(day.id);
                        return (
                          <button
                            key={day.id}
                            type="button"
                            className={`btn btn-sm ${active ? 'btn-coopya-red' : 'btn-outline-secondary bg-white'}`}
                            onClick={() => toggleWeekday(day.id)}
                            disabled={isSaving}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tipo === 'fechas_puntuales' && (
                  <div>
                    <label className="form-label small fw-semibold mb-1">Fechas cargadas</label>
                    <div className="d-flex gap-2 mb-2">
                      <input
                        type="date"
                        className="form-control form-control-sm"
                        style={{ maxWidth: '180px' }}
                        value={nuevaFechaPuntual}
                        onChange={(e) => setNuevaFechaPuntual(e.target.value)}
                        disabled={isSaving}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={handleAddFechaPuntual}
                        disabled={isSaving || !nuevaFechaPuntual}
                      >
                        + Agregar fecha
                      </button>
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {fechasPuntuales.map((f) => (
                        <span key={f} className="badge bg-white text-dark border d-inline-flex align-items-center gap-1 py-1 px-2">
                          {f}
                          <button
                            type="button"
                            className="btn-close"
                            style={{ fontSize: '8px' }}
                            onClick={() => setFechasPuntuales((prev) => prev.filter((x) => x !== f))}
                            aria-label={`Quitar ${f}`}
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="row g-2 pt-2 border-top">
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold mb-1">Hora inicio</label>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={horarioInicio}
                      onChange={(e) => setHorarioInicio(e.target.value)}
                      disabled={isSaving}
                      required
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold mb-1">Hora fin (opcional)</label>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={horarioFin}
                      onChange={(e) => setHorarioFin(e.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold mb-1">
                      Si no se completó en el día, insistir cada (minutos):
                    </label>
                    <div className="d-flex gap-2">
                      <select
                        className="form-select form-select-sm"
                        value={['', '15', '30', '60', '120', '240'].includes(repetirMin) ? repetirMin : 'custom'}
                        onChange={(e) => {
                          if (e.target.value !== 'custom') setRepetirMin(e.target.value);
                        }}
                        disabled={isSaving}
                      >
                        <option value="">No insistir (solo 1 vez)</option>
                        <option value="15">Cada 15 minutos</option>
                        <option value="30">Cada 30 minutos</option>
                        <option value="60">Cada 1 hora</option>
                        <option value="120">Cada 2 horas</option>
                        <option value="240">Cada 4 horas</option>
                        <option value="custom">Personalizado…</option>
                      </select>
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        style={{ maxWidth: '90px' }}
                        min={0}
                        max={1440}
                        placeholder="min"
                        value={repetirMin}
                        onChange={(e) => setRepetirMin(e.target.value)}
                        disabled={isSaving}
                        title="Minutos entre re-avisos (0 o vacío desactiva)"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-semibold mb-1">Cuándo avisar</label>
                  <div className="d-flex flex-wrap gap-1">
                    {PRE_NOTICE_OPTIONS.map((opt) => {
                      const active = diasAvisoPrevio.includes(opt.days);
                      return (
                        <button
                          key={opt.days}
                          type="button"
                          className={`btn btn-sm ${active ? 'btn-coopya-red' : 'btn-outline-secondary bg-white'}`}
                          onClick={() => togglePreNotice(opt.days)}
                          disabled={isSaving}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 pt-2 border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary px-4"
                  onClick={onClose}
                  disabled={isSaving}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-coopya-red px-4"
                  disabled={isSaving || titulo.trim().length < 2}
                >
                  {isSaving ? 'Guardando…' : editingReminder ? 'Guardar cambios' : 'Crear recordatorio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReminderFormModal;
