import { api } from './api';
import type { AuthUser } from './authService';

export interface OperatorUser extends AuthUser {
  fechaCreacion?: string;
  ultimoLogin?: string | null;
}

export interface CentralDirectoryUser {
  coopya_user_id?: number | null;
  coopya_username: string;
  mail?: string | null;
  central_activo: boolean;
  central_roles: string;
  ultimo_acceso_central?: string | null;
  local_id?: string | null;
  nombre: string;
  rol: 'operador' | 'admin' | string;
  activo: boolean;
  acceso_tickets: boolean;
  acceso_recordatorios: boolean;
  asignable_tickets: boolean;
  asignable_recordatorios: boolean;
  registrado_en_ticketera: boolean;
}

export interface UserPermissionsUpsertInput {
  coopya_user_id?: number | null;
  nombre?: string;
  email?: string | null;
  rol: 'operador' | 'admin';
  activo: boolean;
  acceso_tickets: boolean;
  acceso_recordatorios: boolean;
  asignable_tickets: boolean;
  asignable_recordatorios: boolean;
}

export interface UpdateOperatorInput {
  nombre?: string;
  email?: string | null;
  rol?: 'operador' | 'admin';
  activo?: boolean;
  acceso_tickets?: boolean;
  acceso_recordatorios?: boolean;
  asignable_tickets?: boolean;
  asignable_recordatorios?: boolean;
}

export const userService = {
  async listUsers(): Promise<CentralDirectoryUser[]> {
    const response = await api.get<CentralDirectoryUser[]>('/auth/users');
    return response.data;
  },

  async upsertPermissions(
    coopyaUsername: string,
    input: UserPermissionsUpsertInput,
  ): Promise<OperatorUser> {
    const cleanUsername = coopyaUsername.trim().toLowerCase();
    const isAdmin = input.rol === 'admin';
    const response = await api.put<OperatorUser>(
      `/auth/users/${encodeURIComponent(cleanUsername)}/permissions`,
      {
        coopya_user_id: input.coopya_user_id ?? null,
        nombre: input.nombre?.trim() || cleanUsername,
        email: input.email?.trim().toLowerCase() || null,
        rol: input.rol,
        activo: input.activo,
        acceso_tickets: isAdmin ? true : input.acceso_tickets,
        acceso_recordatorios: isAdmin ? true : input.acceso_recordatorios,
        asignable_tickets: input.asignable_tickets,
        asignable_recordatorios: input.asignable_recordatorios,
      },
    );
    return response.data;
  },

  async updateUser(userId: string, input: UpdateOperatorInput): Promise<OperatorUser> {
    const payload: UpdateOperatorInput = {};
    if (input.nombre !== undefined) payload.nombre = input.nombre.trim();
    if (input.email !== undefined) payload.email = input.email?.trim().toLowerCase() || null;
    if (input.rol !== undefined) payload.rol = input.rol;
    if (input.activo !== undefined) payload.activo = input.activo;
    if (input.acceso_tickets !== undefined) payload.acceso_tickets = input.acceso_tickets;
    if (input.acceso_recordatorios !== undefined) {
      payload.acceso_recordatorios = input.acceso_recordatorios;
    }
    if (input.asignable_tickets !== undefined) {
      payload.asignable_tickets = input.asignable_tickets;
    }
    if (input.asignable_recordatorios !== undefined) {
      payload.asignable_recordatorios = input.asignable_recordatorios;
    }
    const response = await api.patch<OperatorUser>(`/auth/users/${userId}`, payload);
    return response.data;
  },

  async deleteUser(userId: string): Promise<void> {
    await api.delete(`/auth/users/${userId}`);
  },
};

export default userService;
