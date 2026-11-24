import { api } from './api';
import type {
  BusinessDayAdjustment,
  HolidayItem,
  ReminderItem,
  ReminderRule,
  ReminderStatus,
  ReminderType,
} from '../TYPES';

interface BackendHoliday {
  id: string;
  fecha: string;
  nombre: string;
  anio: number;
  creado_en: string;
}

interface BackendReminderRule {
  tipo: ReminderType;
  fecha_unica?: string | null;
  dias_semana?: number[];
  dia_mes?: number | null;
  mes?: number | null;
  fechas_puntuales?: string[];
  ajuste_habil?: BusinessDayAdjustment;
  dias_aviso_previo?: number[];
}

export interface BackendReminder {
  id: string;
  titulo: string;
  descripcion: string;
  asignados: string[];
  estado: ReminderStatus;
  horario_inicio: string;
  horario_fin?: string | null;
  repetir_cada_minutos?: number | null;
  regla: BackendReminderRule;
  fecha_objetivo_actual?: string | null;
  alerta_activa: boolean;
  ciclo_completado_para?: string | null;
  proximo_disparo?: string | null;
  ultimo_disparo_en?: string | null;
  pospuesto_hasta?: string | null;
  ultimo_completado_en?: string | null;
  creado_por: string;
  creado_en: string;
  actualizado_en: string;
}

export interface ReminderPayload {
  titulo: string;
  descripcion: string;
  asignados: string[];
  horarioInicio: string;
  horarioFin: string | null;
  repetirCadaMinutos: number | null;
  regla: ReminderRule;
  estado?: ReminderStatus;
}

function mapHoliday(raw: BackendHoliday): HolidayItem {
  return {
    id: String(raw.id),
    fecha: raw.fecha,
    nombre: raw.nombre,
    anio: raw.anio,
    creadoEn: raw.creado_en,
  };
}

export function mapBackendReminder(raw: BackendReminder): ReminderItem {
  return {
    id: String(raw.id),
    titulo: raw.titulo,
    descripcion: raw.descripcion || '',
    asignados: raw.asignados || [],
    estado: raw.estado,
    horarioInicio: raw.horario_inicio,
    horarioFin: raw.horario_fin ?? null,
    repetirCadaMinutos: raw.repetir_cada_minutos ?? null,
    regla: {
      tipo: raw.regla.tipo,
      fechaUnica: raw.regla.fecha_unica ?? null,
      diasSemana: raw.regla.dias_semana || [],
      diaMes: raw.regla.dia_mes ?? null,
      mes: raw.regla.mes ?? null,
      fechasPuntuales: raw.regla.fechas_puntuales || [],
      ajusteHabil: raw.regla.ajuste_habil || 'habil_anterior',
      diasAvisoPrevio: raw.regla.dias_aviso_previo || [0],
    },
    fechaObjetivoActual: raw.fecha_objetivo_actual ?? null,
    alertaActiva: Boolean(raw.alerta_activa),
    cicloCompletadoPara: raw.ciclo_completado_para ?? null,
    proximoDisparo: raw.proximo_disparo ?? null,
    ultimoDisparoEn: raw.ultimo_disparo_en ?? null,
    pospuestoHasta: raw.pospuesto_hasta ?? null,
    ultimoCompletadoEn: raw.ultimo_completado_en ?? null,
    creadoPor: raw.creado_por,
    creadoEn: raw.creado_en,
    actualizadoEn: raw.actualizado_en,
  };
}

function toBackendRule(rule: ReminderRule): BackendReminderRule {
  return {
    tipo: rule.tipo,
    fecha_unica: rule.fechaUnica || null,
    dias_semana: rule.diasSemana,
    dia_mes: rule.diaMes ?? null,
    mes: rule.mes ?? null,
    fechas_puntuales: rule.fechasPuntuales,
    ajuste_habil: rule.ajusteHabil,
    dias_aviso_previo: rule.diasAvisoPrevio,
  };
}

export const reminderService = {
  async listReminders(): Promise<ReminderItem[]> {
    const response = await api.get<BackendReminder[]>('/reminders/');
    return response.data.map(mapBackendReminder);
  },

  async createReminder(input: ReminderPayload): Promise<ReminderItem> {
    const response = await api.post<BackendReminder>('/reminders/', {
      titulo: input.titulo.trim(),
      descripcion: input.descripcion.trim(),
      asignados: input.asignados,
      horario_inicio: input.horarioInicio,
      horario_fin: input.horarioFin || null,
      repetir_cada_minutos: input.repetirCadaMinutos,
      regla: toBackendRule(input.regla),
    });
    return mapBackendReminder(response.data);
  },

  async updateReminder(id: string, input: Partial<ReminderPayload>): Promise<ReminderItem> {
    const body: Record<string, unknown> = {};
    if (input.titulo !== undefined) body.titulo = input.titulo.trim();
    if (input.descripcion !== undefined) body.descripcion = input.descripcion.trim();
    if (input.asignados !== undefined) body.asignados = input.asignados;
    if (input.estado !== undefined) body.estado = input.estado;
    if (input.horarioInicio !== undefined) body.horario_inicio = input.horarioInicio;
    if (input.horarioFin !== undefined) body.horario_fin = input.horarioFin || null;
    if (input.repetirCadaMinutos !== undefined) body.repetir_cada_minutos = input.repetirCadaMinutos;
    if (input.regla !== undefined) body.regla = toBackendRule(input.regla);

    const response = await api.patch<BackendReminder>(`/reminders/${id}`, body);
    return mapBackendReminder(response.data);
  },

  async completeReminder(id: string): Promise<ReminderItem> {
    const response = await api.post<BackendReminder>(`/reminders/${id}/complete`);
    return mapBackendReminder(response.data);
  },

  async snoozeReminder(id: string, minutes: number): Promise<ReminderItem> {
    const response = await api.post<BackendReminder>(`/reminders/${id}/snooze`, { minutes });
    return mapBackendReminder(response.data);
  },

  async deleteReminder(id: string): Promise<void> {
    await api.delete(`/reminders/${id}`);
  },

  async listHolidays(): Promise<HolidayItem[]> {
    const response = await api.get<BackendHoliday[]>('/holidays/');
    return response.data.map(mapHoliday);
  },

  async addHoliday(fecha: string, nombre: string): Promise<HolidayItem> {
    const response = await api.post<BackendHoliday>('/holidays/', {
      fecha,
      nombre: nombre.trim(),
    });
    return mapHoliday(response.data);
  },

  async deleteHoliday(id: string): Promise<void> {
    await api.delete(`/holidays/${id}`);
  },
};

export default reminderService;
