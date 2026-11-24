import { api } from './api';
import type { ColumnOption } from '../TYPES';

export interface BackendColumnResponse {
  id: string;
  column_id: number;
  titulo: string;
  color: string;
  orden: number;
  visible: boolean;
  permite_frecuencia: boolean;
  ticket_count?: number;
}

export interface CreateColumnInput {
  titulo: string;
  color: string;
  visible: boolean;
  permiteFrecuencia: boolean;
}

export interface UpdateColumnInput {
  titulo?: string;
  color?: string;
  visible?: boolean;
  permiteFrecuencia?: boolean;
  orden?: number;
}

function toDisplayLabel(titulo: string): string {
  const clean = (titulo || '').trim();
  if (!clean) return '';
  if (clean === clean.toUpperCase()) {
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }
  return clean;
}

export function mapBackendToColumnOption(raw: BackendColumnResponse): ColumnOption {
  return {
    id: Number(raw.column_id),
    title: raw.titulo,
    label: toDisplayLabel(raw.titulo),
    color: raw.color || '#002B5E',
    orden: Number(raw.orden ?? 0),
    visible: Boolean(raw.visible),
    permiteFrecuencia: Boolean(raw.permite_frecuencia),
    ticketCount: Number(raw.ticket_count ?? 0),
  };
}

export const columnService = {
  async listColumns(): Promise<ColumnOption[]> {
    const response = await api.get<BackendColumnResponse[]>('/columns/');
    return response.data.map(mapBackendToColumnOption);
  },

  async createColumn(input: CreateColumnInput): Promise<ColumnOption> {
    const response = await api.post<BackendColumnResponse>('/columns/', {
      titulo: input.titulo.trim(),
      color: input.color,
      visible: input.visible,
      permite_frecuencia: input.permiteFrecuencia,
    });
    return mapBackendToColumnOption(response.data);
  },

  async updateColumn(columnId: number, input: UpdateColumnInput): Promise<ColumnOption> {
    const payload: Record<string, unknown> = {};
    if (input.titulo !== undefined) payload.titulo = input.titulo.trim();
    if (input.color !== undefined) payload.color = input.color;
    if (input.visible !== undefined) payload.visible = input.visible;
    if (input.permiteFrecuencia !== undefined) payload.permite_frecuencia = input.permiteFrecuencia;
    if (input.orden !== undefined) payload.orden = input.orden;

    const response = await api.patch<BackendColumnResponse>(`/columns/${columnId}`, payload);
    return mapBackendToColumnOption(response.data);
  },

  async reorderColumns(columnIds: number[]): Promise<ColumnOption[]> {
    const response = await api.patch<BackendColumnResponse[]>('/columns/reorder', {
      column_ids: columnIds,
    });
    return response.data.map(mapBackendToColumnOption);
  },

  async deleteColumn(columnId: number): Promise<void> {
    await api.delete(`/columns/${columnId}`);
  },
};

export default columnService;
