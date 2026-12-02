import type { ReminderItem } from '../../TYPES';

export interface CalendarCell {
  iso: string;
  dayNum: number;
  inMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
}

export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function getLocalTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatDisplayDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function isReminderMovable(reminder: ReminderItem): boolean {
  return reminder.regla.tipo === 'unico' || reminder.regla.tipo === 'fechas_puntuales';
}

export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Lunes = 0 .. Domingo = 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const todayIso = getLocalTodayIso();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startOffset + 1;
    const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
    const dow = i % 7;
    const iso = inMonth ? toIsoDate(year, monthIndex, dayNum) : `empty-${i}`;
    cells.push({
      iso,
      dayNum,
      inMonth,
      isWeekend: dow === 5 || dow === 6,
      isToday: inMonth && iso === todayIso,
    });
  }
  return cells;
}

function getLastBusinessDayOfMonth(year: number, monthIndex: number, holidaySet: Set<string>): string {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  for (let d = daysInMonth; d >= 1; d--) {
    const dt = new Date(year, monthIndex, d);
    const dow = dt.getDay();
    const iso = toIsoDate(year, monthIndex, d);
    if (dow !== 0 && dow !== 6 && !holidaySet.has(iso)) {
      return iso;
    }
  }
  return toIsoDate(year, monthIndex, daysInMonth);
}

function adjustIsoForBusinessDay(
  iso: string,
  ajuste: ReminderItem['regla']['ajusteHabil'],
  holidaySet: Set<string>,
): string {
  if (ajuste === 'ninguno') return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const step = ajuste === 'habil_anterior' ? -1 : 1;
  for (let i = 0; i < 15; i++) {
    const dow = dt.getDay();
    const curIso = toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
    if (dow !== 0 && dow !== 6 && !holidaySet.has(curIso)) {
      return curIso;
    }
    dt.setDate(dt.getDate() + step);
  }
  return iso;
}

/**
 * Calcula en qué fechas del mes (YYYY-MM-DD) debe aparecer un recordatorio en el calendario.
 */
export function getReminderDatesInMonth(
  reminder: ReminderItem,
  year: number,
  monthIndex: number,
  holidaySet: Set<string>,
): string[] {
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
  const dates = new Set<string>();

  if (reminder.fechaObjetivoActual && reminder.fechaObjetivoActual.startsWith(monthPrefix)) {
    dates.add(reminder.fechaObjetivoActual);
  }

  const { regla } = reminder;
  if (regla.tipo === 'unico') {
    if (regla.fechaUnica) {
      const adj = adjustIsoForBusinessDay(regla.fechaUnica, regla.ajusteHabil, holidaySet);
      if (adj.startsWith(monthPrefix)) {
        dates.add(adj);
      } else if (regla.fechaUnica.startsWith(monthPrefix) && dates.size === 0) {
        dates.add(regla.fechaUnica);
      }
    }
  } else if (regla.tipo === 'fechas_puntuales') {
    for (const rawDate of regla.fechasPuntuales) {
      const adj = adjustIsoForBusinessDay(rawDate, regla.ajusteHabil, holidaySet);
      if (adj.startsWith(monthPrefix)) {
        dates.add(adj);
      }
    }
  } else if (reminder.estado === 'pendiente') {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    if (regla.tipo === 'mensual_dia' && regla.diaMes) {
      const clampedDay = Math.min(regla.diaMes, daysInMonth);
      const rawIso = toIsoDate(year, monthIndex, clampedDay);
      const adj = adjustIsoForBusinessDay(rawIso, regla.ajusteHabil, holidaySet);
      if (adj.startsWith(monthPrefix)) {
        dates.add(adj);
      }
    } else if (regla.tipo === 'mensual_ultimo_habil') {
      dates.add(getLastBusinessDayOfMonth(year, monthIndex, holidaySet));
    } else if (regla.tipo === 'anual' && regla.mes === monthIndex + 1 && regla.diaMes) {
      const clampedDay = Math.min(regla.diaMes, daysInMonth);
      const rawIso = toIsoDate(year, monthIndex, clampedDay);
      const adj = adjustIsoForBusinessDay(rawIso, regla.ajusteHabil, holidaySet);
      if (adj.startsWith(monthPrefix)) {
        dates.add(adj);
      }
    } else if (regla.tipo === 'semanal' && regla.diasSemana.length > 0) {
      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(year, monthIndex, d);
        const pyWeekday = (dt.getDay() + 6) % 7; // Lun=0..Dom=6
        if (regla.diasSemana.includes(pyWeekday)) {
          const rawIso = toIsoDate(year, monthIndex, d);
          const adj = adjustIsoForBusinessDay(rawIso, regla.ajusteHabil, holidaySet);
          if (adj.startsWith(monthPrefix)) {
            dates.add(adj);
          }
        }
      }
    }
  }

  return Array.from(dates).sort();
}
