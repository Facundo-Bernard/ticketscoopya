import { api } from './api';
import { mapBackendReminder, type BackendReminder } from './reminderService';
import type {
  BusinessDayAdjustment,
  CalendarImportCommitItem,
  CalendarImportCommitResponse,
  CalendarImportPreviewResponse,
  CalendarImportPreviewRow,
  ImportDateColumn,
  ReminderItem,
  ReminderTemplateItem,
} from '../TYPES';

interface BackendReminderTemplate {
  id: string;
  nombre: string;
  categoria_id?: string | null;
  color: string;
  horario_inicio: string;
  horario_fin?: string | null;
  repetir_cada_minutos?: number | null;
  ajuste_habil: BusinessDayAdjustment;
  dias_aviso_previo: number[];
  asignados: string[];
  palabras_clave: string[];
  orden: number;
  creado_en: string;
}

interface BackendPreviewRow {
  row_index: number;
  producto: string;
  ente: string;
  titulo: string;
  descripcion: string;
  fecha_original?: string | null;
  fecha_final?: string | null;
  fecha_ajustada: boolean;
  fecha_cobro?: string | null;
  fecha_impacto?: string | null;
  fecha_tope?: string | null;
  template_id?: string | null;
  template_nombre?: string | null;
  categoria_id?: string | null;
  horario_inicio: string;
  horario_fin?: string | null;
  repetir_cada_minutos?: number | null;
  ajuste_habil: BusinessDayAdjustment;
  dias_aviso_previo: number[];
  asignados: string[];
  is_duplicate: boolean;
  error?: string | null;
}

interface BackendPreviewResponse {
  rows: BackendPreviewRow[];
  valid_count: number;
  duplicate_count: number;
  error_count: number;
}

interface BackendCommitResponse {
  created_count: number;
  skipped_duplicates: number;
  created: BackendReminder[];
}

export interface ReminderTemplatePayload {
  nombre: string;
  categoriaId?: string | null;
  color: string;
  horarioInicio: string;
  horarioFin: string | null;
  repetirCadaMinutos: number | null;
  ajusteHabil: BusinessDayAdjustment;
  diasAvisoPrevio: number[];
  asignados: string[];
  palabrasClave: string[];
}

function mapTemplate(raw: BackendReminderTemplate): ReminderTemplateItem {
  return {
    id: String(raw.id),
    nombre: raw.nombre,
    categoriaId: raw.categoria_id ?? null,
    color: raw.color,
    horarioInicio: raw.horario_inicio,
    horarioFin: raw.horario_fin ?? null,
    repetirCadaMinutos: raw.repetir_cada_minutos ?? null,
    ajusteHabil: raw.ajuste_habil || 'habil_anterior',
    diasAvisoPrevio: raw.dias_aviso_previo || [0],
    asignados: raw.asignados || [],
    palabrasClave: raw.palabras_clave || [],
    orden: raw.orden ?? 0,
    creadoEn: raw.creado_en,
  };
}

function mapPreviewRow(raw: BackendPreviewRow): CalendarImportPreviewRow {
  return {
    rowIndex: raw.row_index,
    producto: raw.producto,
    ente: raw.ente,
    titulo: raw.titulo,
    descripcion: raw.descripcion || '',
    fechaOriginal: raw.fecha_original ?? null,
    fechaFinal: raw.fecha_final ?? null,
    fechaAjustada: Boolean(raw.fecha_ajustada),
    fechaCobro: raw.fecha_cobro ?? null,
    fechaImpacto: raw.fecha_impacto ?? null,
    fechaTope: raw.fecha_tope ?? null,
    templateId: raw.template_id ?? null,
    templateNombre: raw.template_nombre ?? null,
    categoriaId: raw.categoria_id ?? null,
    horarioInicio: raw.horario_inicio,
    horarioFin: raw.horario_fin ?? null,
    repetirCadaMinutos: raw.repetir_cada_minutos ?? null,
    ajusteHabil: raw.ajuste_habil || 'habil_anterior',
    diasAvisoPrevio: raw.dias_aviso_previo || [0],
    asignados: raw.asignados || [],
    isDuplicate: Boolean(raw.is_duplicate),
    error: raw.error ?? null,
  };
}

export const calendarService = {
  async listTemplates(): Promise<ReminderTemplateItem[]> {
    const response = await api.get<BackendReminderTemplate[]>('/reminder-templates/');
    return response.data.map(mapTemplate);
  },

  async createTemplate(input: ReminderTemplatePayload): Promise<ReminderTemplateItem> {
    const response = await api.post<BackendReminderTemplate>('/reminder-templates/', {
      nombre: input.nombre.trim(),
      categoria_id: input.categoriaId || null,
      color: input.color,
      horario_inicio: input.horarioInicio,
      horario_fin: input.horarioFin || null,
      repetir_cada_minutos: input.repetirCadaMinutos,
      ajuste_habil: input.ajusteHabil,
      dias_aviso_previo: input.diasAvisoPrevio,
      asignados: input.asignados,
      palabras_clave: input.palabrasClave,
    });
    return mapTemplate(response.data);
  },

  async updateTemplate(
    id: string,
    input: Partial<ReminderTemplatePayload>,
  ): Promise<ReminderTemplateItem> {
    const body: Record<string, unknown> = {};
    if (input.nombre !== undefined) body.nombre = input.nombre.trim();
    if (input.categoriaId !== undefined) body.categoria_id = input.categoriaId || null;
    if (input.color !== undefined) body.color = input.color;
    if (input.horarioInicio !== undefined) body.horario_inicio = input.horarioInicio;
    if (input.horarioFin !== undefined) body.horario_fin = input.horarioFin || null;
    if (input.repetirCadaMinutos !== undefined) body.repetir_cada_minutos = input.repetirCadaMinutos;
    if (input.ajusteHabil !== undefined) body.ajuste_habil = input.ajusteHabil;
    if (input.diasAvisoPrevio !== undefined) body.dias_aviso_previo = input.diasAvisoPrevio;
    if (input.asignados !== undefined) body.asignados = input.asignados;
    if (input.palabrasClave !== undefined) body.palabras_clave = input.palabrasClave;

    const response = await api.patch<BackendReminderTemplate>(`/reminder-templates/${id}`, body);
    return mapTemplate(response.data);
  },

  async deleteTemplate(id: string): Promise<void> {
    await api.delete(`/reminder-templates/${id}`);
  },

  async previewImport(params: {
    file?: File | null;
    pastedText?: string;
    dateColumn: ImportDateColumn;
    defaultTemplateId?: string | null;
  }): Promise<CalendarImportPreviewResponse> {
    const formData = new FormData();
    if (params.file) {
      formData.append('file', params.file);
    } else if (params.pastedText) {
      formData.append('pasted_text', params.pastedText);
    }
    formData.append('date_column', params.dateColumn);
    if (params.defaultTemplateId) {
      formData.append('default_template_id', params.defaultTemplateId);
    }

    const response = await api.post<BackendPreviewResponse>('/calendar/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      rows: response.data.rows.map(mapPreviewRow),
      validCount: response.data.valid_count,
      duplicateCount: response.data.duplicate_count,
      errorCount: response.data.error_count,
    };
  },

  async commitImport(
    items: CalendarImportCommitItem[],
    skipDuplicates: boolean,
  ): Promise<CalendarImportCommitResponse> {
    const response = await api.post<BackendCommitResponse>('/calendar/import/commit', {
      skip_duplicates: skipDuplicates,
      items: items.map((item) => ({
        titulo: item.titulo.trim(),
        descripcion: item.descripcion.trim(),
        fecha: item.fecha,
        categoria_id: item.categoriaId || null,
        asignados: item.asignados,
        horario_inicio: item.horarioInicio,
        horario_fin: item.horarioFin || null,
        repetir_cada_minutos: item.repetirCadaMinutos ?? null,
        ajuste_habil: item.ajusteHabil,
        dias_aviso_previo: item.diasAvisoPrevio,
      })),
    });
    return {
      createdCount: response.data.created_count,
      skippedDuplicates: response.data.skipped_duplicates,
      created: response.data.created.map(mapBackendReminder),
    };
  },

  async moveReminderDate(reminderId: string, targetDate: string): Promise<ReminderItem> {
    const response = await api.patch<BackendReminder>(
      `/calendar/reminders/${reminderId}/move-date`,
      { target_date: targetDate },
    );
    return mapBackendReminder(response.data);
  },
};

export default calendarService;
