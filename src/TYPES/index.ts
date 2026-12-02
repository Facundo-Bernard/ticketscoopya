export type PeriodoFrecuencia = 'Días' | 'Semanas' | 'Meses' | 'Años' | 'No recurrente';

export interface Frecuencia {
  numero: number | '';
  periodo: PeriodoFrecuencia;
}

export interface Ticket {
  id: string | number;
  identificador?: string;
  titulo: string;
  descripcion: string;
  estado: string;
  prioridad: string;
  colaborador: string;
  colaboradores?: string[];
  creadoPor: string;
  correo?: string;
  coopyaUsername?: string | null;
  imagenes: string[];
  fechaCreacion: string;
  fechaModificacion: string;
  fechaCierre: string | null;
  leido?: boolean;
  frecuencia?: Frecuencia | null;
  columnId?: number | string;
  columna?: number | string;
}

export interface CreateTicketInput {
  titulo: string;
  descripcion: string;
  correo?: string;
  prioridad?: string;
  asignar?: string | string[];
  files?: File[];
  frecuencia?: Frecuencia;
  columnId?: number | string;
  columna?: number | string;
  hp_company_field?: string;
  registrarSeguimiento?: boolean;
}

export interface RequesterTicket {
  id: string;
  identificador: string;
  titulo: string;
  descripcion: string;
  estado: string;
  imagenes: string[];
  fechaCreacion: string;
  fechaModificacion?: string;
}

export interface RequesterTicketsSession {
  linkedEmail: string | null;
  linkedCoopyaUsername?: string | null;
  localTicketsCount: number;
  items: RequesterTicket[];
}

export interface AccessCodeItem {
  id: string;
  correo: string;
  codigo: string;
  estado: 'pendiente' | 'usado' | 'revocado' | 'expirado';
  solicitadoPor: 'usuario' | 'operador';
  generadoPor?: string | null;
  creadoEn: string;
  expiraEn: string;
  usadoEn?: string | null;
}

export interface ColumnOption {
  id: number;
  title: string;
  label: string;
  color: string;
  orden: number;
  visible: boolean;
  permiteFrecuencia: boolean;
  ticketCount?: number;
}

export const TICKET_COLUMNS: ColumnOption[] = [
  { id: 1, title: 'TICKET', label: 'Ticket', color: '#ef4444', orden: 0, visible: true, permiteFrecuencia: false },
  { id: 2, title: 'HITOS', label: 'Hitos', color: '#f59e0b', orden: 1, visible: true, permiteFrecuencia: false },
  { id: 3, title: 'TAREAS', label: 'Tareas', color: '#3b82f6', orden: 2, visible: true, permiteFrecuencia: false },
  { id: 4, title: 'TAREAS PERIÓDICAS', label: 'Tareas periódicas', color: '#10b981', orden: 3, visible: true, permiteFrecuencia: true },
];

export interface OptionItem {
  value: string;
  label: string;
}

export interface TicketLock {
  ticketId: string;
  identificador?: string;
  usuario: string;
  expiraEnSegundos?: number;
}

export type ReminderType =
  | 'unico'
  | 'semanal'
  | 'mensual_dia'
  | 'mensual_ultimo_habil'
  | 'fechas_puntuales'
  | 'anual';

export type BusinessDayAdjustment = 'ninguno' | 'habil_anterior' | 'habil_siguiente';
export type ReminderStatus = 'pendiente' | 'pausado' | 'completado';

export interface ReminderRule {
  tipo: ReminderType;
  fechaUnica?: string | null;
  diasSemana: number[];
  diaMes?: number | null;
  mes?: number | null;
  fechasPuntuales: string[];
  ajusteHabil: BusinessDayAdjustment;
  diasAvisoPrevio: number[];
}

export interface ReminderCategoryItem {
  id: string;
  nombre: string;
  color: string;
  orden: number;
  visible: boolean;
  creadoEn: string;
  reminderCount: number;
}

export interface ReminderItem {
  id: string;
  titulo: string;
  descripcion: string;
  categoriaId?: string | null;
  asignados: string[];
  estado: ReminderStatus;
  horarioInicio: string;
  horarioFin?: string | null;
  repetirCadaMinutos?: number | null;
  regla: ReminderRule;
  fechaObjetivoActual?: string | null;
  alertaActiva: boolean;
  cicloCompletadoPara?: string | null;
  proximoDisparo?: string | null;
  ultimoDisparoEn?: string | null;
  pospuestoHasta?: string | null;
  ultimoCompletadoEn?: string | null;
  creadoPor: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface HolidayItem {
  id: string;
  fecha: string;
  nombre: string;
  anio: number;
  creadoEn: string;
}

export type ImportDateColumn = 'tope' | 'impacto' | 'cobro';

export interface ReminderTemplateItem {
  id: string;
  nombre: string;
  categoriaId?: string | null;
  color: string;
  horarioInicio: string;
  horarioFin?: string | null;
  repetirCadaMinutos?: number | null;
  ajusteHabil: BusinessDayAdjustment;
  diasAvisoPrevio: number[];
  asignados: string[];
  palabrasClave: string[];
  orden: number;
  creadoEn: string;
}

export interface CalendarImportPreviewRow {
  rowIndex: number;
  producto: string;
  ente: string;
  titulo: string;
  descripcion: string;
  fechaOriginal?: string | null;
  fechaFinal?: string | null;
  fechaAjustada: boolean;
  fechaCobro?: string | null;
  fechaImpacto?: string | null;
  fechaTope?: string | null;
  templateId?: string | null;
  templateNombre?: string | null;
  categoriaId?: string | null;
  horarioInicio: string;
  horarioFin?: string | null;
  repetirCadaMinutos?: number | null;
  ajusteHabil: BusinessDayAdjustment;
  diasAvisoPrevio: number[];
  asignados: string[];
  isDuplicate: boolean;
  error?: string | null;
}

export interface CalendarImportPreviewResponse {
  rows: CalendarImportPreviewRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
}

export interface CalendarImportCommitItem {
  titulo: string;
  descripcion: string;
  fecha: string;
  categoriaId?: string | null;
  asignados: string[];
  horarioInicio: string;
  horarioFin?: string | null;
  repetirCadaMinutos?: number | null;
  ajusteHabil: BusinessDayAdjustment;
  diasAvisoPrevio: number[];
}

export interface CalendarImportCommitResponse {
  createdCount: number;
  skippedDuplicates: number;
  created: ReminderItem[];
}

export function normalizeColaboradores(raw?: string | string[] | null): string[] {
  if (!raw) return [];
  const items: string[] = [];
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      items.push(...normalizeColaboradores(entry));
    }
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (typeof p === 'string') items.push(...normalizeColaboradores(p));
          }
        } else {
          items.push(...trimmed.split(','));
        }
      } catch {
        items.push(...trimmed.split(','));
      }
    } else {
      items.push(...trimmed.split(','));
    }
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export * from './comment';
