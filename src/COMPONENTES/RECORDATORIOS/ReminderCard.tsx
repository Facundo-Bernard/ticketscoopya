import React from 'react';
import type { ReminderCategoryItem, ReminderItem } from '../../TYPES';

const WEEKDAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function formatRuleSummary(item: ReminderItem): string {
  const { regla } = item;
  let base = '';
  switch (regla.tipo) {
    case 'unico':
      base = `Fecha única (${regla.fechaUnica || '—'})`;
      break;
    case 'semanal': {
      const days = regla.diasSemana.map((d) => WEEKDAY_NAMES[d] ?? String(d)).join(', ');
      base = `Semanal (${days || '—'})`;
      break;
    }
    case 'mensual_dia':
      base = `Día ${regla.diaMes ?? 1} de cada mes`;
      break;
    case 'mensual_ultimo_habil':
      base = 'Último día hábil del mes';
      break;
    case 'fechas_puntuales':
      base = `${regla.fechasPuntuales.length} fecha(s) puntuales`;
      break;
    case 'anual': {
      const mName = MONTH_NAMES[(regla.mes ?? 1) - 1] || '';
      base = `Anual (${regla.diaMes ?? 1} de ${mName})`;
      break;
    }
  }

  const adj =
    regla.ajusteHabil === 'habil_anterior'
      ? ' • Hábil anterior'
      : regla.ajusteHabil === 'habil_siguiente'
        ? ' • Hábil siguiente'
        : '';

  const windowTxt = item.horarioFin
    ? ` • ${item.horarioInicio}–${item.horarioFin}`
    : ` • Desde ${item.horarioInicio}`;

  const repeatTxt = item.repetirCadaMinutos
    ? ` • Repite c/ ${item.repetirCadaMinutos >= 60 && item.repetirCadaMinutos % 60 === 0 ? `${item.repetirCadaMinutos / 60} h` : `${item.repetirCadaMinutos} min`}`
    : ' • 1 aviso';

  return `${base}${adj}${windowTxt}${repeatTxt}`;
}

export interface ReminderCardProps {
  reminder: ReminderItem;
  category?: ReminderCategoryItem | null;
  isBusy: boolean;
  onComplete: (id: string) => void;
  onSnooze: (id: string, minutes: number) => void;
  onTogglePause: (reminder: ReminderItem) => void;
  onEdit: (reminder: ReminderItem) => void;
  onDelete: (id: string) => void;
}

export const ReminderCard: React.FC<ReminderCardProps> = ({
  reminder,
  category,
  isBusy,
  onComplete,
  onSnooze,
  onTogglePause,
  onEdit,
  onDelete,
}) => {
  const isActiveAlert = reminder.estado === 'pendiente' && reminder.alertaActiva;

  return (
    <div
      className="border rounded-3 p-3 bg-white shadow-sm d-flex flex-column gap-2"
      style={{
        borderLeftWidth: isActiveAlert ? '4px' : undefined,
        borderLeftColor: isActiveAlert ? 'var(--coopya-red)' : undefined,
      }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div className="min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            {isActiveAlert && (
              <span
                className="badge rounded-pill"
                style={{ backgroundColor: 'var(--coopya-red)', color: '#ffffff', fontSize: '11px' }}
              >
                Pendiente hoy
              </span>
            )}
            {reminder.estado === 'pendiente' && !reminder.alertaActiva && (
              <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle rounded-pill" style={{ fontSize: '11px' }}>
                Programado
              </span>
            )}
            {reminder.estado === 'pausado' && (
              <span className="badge bg-secondary-subtle text-secondary border rounded-pill" style={{ fontSize: '11px' }}>
                Pausado
              </span>
            )}
            {category && (
              <span
                className="badge rounded-pill border d-inline-flex align-items-center gap-1 bg-light text-dark"
                style={{ fontSize: '11px', borderColor: category.color }}
              >
                <span
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    backgroundColor: category.color,
                    display: 'inline-block',
                  }}
                />
                {category.nombre}
                {!category.visible && ' (Oculta)'}
              </span>
            )}
            {reminder.estado === 'completado' && (
              <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill" style={{ fontSize: '11px' }}>
                Completado
              </span>
            )}
            <h6 className="mb-0 fw-bold text-dark">{reminder.titulo}</h6>
          </div>

          {reminder.descripcion && (
            <p className="text-secondary small mb-1" style={{ whiteSpace: 'pre-wrap' }}>
              {reminder.descripcion}
            </p>
          )}

          <div className="text-muted" style={{ fontSize: '12px' }}>
            {formatRuleSummary(reminder)}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-3 mt-2 text-muted" style={{ fontSize: '11.5px' }}>
            {reminder.fechaObjetivoActual && (
              <span>
                <strong>Fecha objetivo:</strong> {reminder.fechaObjetivoActual}
              </span>
            )}
            {reminder.proximoDisparo && (
              <span>
                <strong>Próx. aviso:</strong> {new Date(reminder.proximoDisparo).toLocaleString()}
              </span>
            )}
            <span>
              <strong>Para:</strong>{' '}
              {reminder.asignados.length > 0 ? reminder.asignados.join(', ') : 'Todo el equipo'}
            </span>
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-1">
          {reminder.estado === 'pendiente' && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-success fw-semibold px-2"
                onClick={() => onComplete(reminder.id)}
                disabled={isBusy}
                title="Marcar este ciclo como completado"
              >
                ✓ Completado
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => onSnooze(reminder.id, 30)}
                disabled={isBusy}
                title="Posponer 30 minutos"
              >
                +30m
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => onSnooze(reminder.id, 60)}
                disabled={isBusy}
                title="Posponer 1 hora"
              >
                +1h
              </button>
            </>
          )}

          {reminder.estado !== 'completado' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => onTogglePause(reminder)}
              disabled={isBusy}
            >
              {reminder.estado === 'pausado' ? 'Reanudar' : 'Pausar'}
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => onEdit(reminder)}
            disabled={isBusy}
          >
            Editar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            onClick={() => onDelete(reminder.id)}
            disabled={isBusy}
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReminderCard;
