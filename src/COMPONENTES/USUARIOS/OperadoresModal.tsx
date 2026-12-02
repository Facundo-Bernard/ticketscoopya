import React, { useMemo, useState } from 'react';
import { EditIcon, TrashIcon, UserIcon } from '../COMUN/Icons';
import type { CentralDirectoryUser } from '../../SERVICES/userService';
import type { OperatorFormState } from './useOperadoresManager';

export interface OperadoresModalProps {
  isOpen: boolean;
  users: CentralDirectoryUser[];
  currentUsername: string;
  isLoading: boolean;
  loadError: string | null;
  isSaving: boolean;
  editingUser: CentralDirectoryUser | null;
  confirmDeleteId: string | null;
  form: OperatorFormState;
  onClose: () => void;
  onChangeForm: React.Dispatch<React.SetStateAction<OperatorFormState>>;
  onSubmit: (e: React.FormEvent) => void;
  onStartEdit: (user: CentralDirectoryUser) => void;
  onCancelEdit: () => void;
  onToggleActive: (user: CentralDirectoryUser) => void;
  onRequestDelete: (localId: string | null) => void;
  onConfirmDelete: (user: CentralDirectoryUser) => void;
}

export const OperadoresModal: React.FC<OperadoresModalProps> = ({
  isOpen,
  users,
  currentUsername,
  isLoading,
  loadError,
  isSaving,
  editingUser,
  confirmDeleteId,
  form,
  onClose,
  onChangeForm,
  onSubmit,
  onStartEdit,
  onCancelEdit,
  onToggleActive,
  onRequestDelete,
  onConfirmDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'habilitados' | 'sin_acceso'>('todos');

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'habilitados' && !u.activo) return false;
      if (statusFilter === 'sin_acceso' && u.activo) return false;
      if (!q) return true;
      return (
        u.coopya_username.toLowerCase().includes(q) ||
        u.nombre.toLowerCase().includes(q) ||
        (u.mail || '').toLowerCase().includes(q) ||
        (u.central_roles || '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, statusFilter]);

  if (!isOpen) return null;

  const enabledCount = users.filter((u) => u.activo).length;

  return (
    <div
      className="modal fade show d-block modal-wrapper-custom"
      tabIndex={-1}
      onClick={(e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div className="modal-content rounded-4 shadow-lg overflow-hidden modal-top-accent">
          <div className="modal-header d-flex justify-content-between align-items-center py-3 bg-white">
            <div>
              <div className="d-flex align-items-center gap-2">
                <UserIcon size={18} style={{ color: 'var(--coopya-red)' }} />
                <h5 className="modal-title fw-bold mb-0 text-dark">
                  Usuarios de CoopYa Central y Permisos
                </h5>
                <span className="badge bg-light text-secondary border">
                  {enabledCount} / {users.length} habilitados
                </span>
              </div>
              <small className="text-muted">
                Los usuarios y contraseñas se gestionan en CoopYa Central. Acá asignás roles y módulos en Ticketera.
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
            {/* Formulario de asignación de permisos (aparece al elegir un usuario de CoopYa) */}
            {editingUser && (
              <form onSubmit={onSubmit} className="p-3 mb-4 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0 text-dark">
                    Configurar permisos para <span className="text-primary">@{editingUser.coopya_username}</span>
                  </h6>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-secondary p-0"
                    onClick={onCancelEdit}
                    disabled={isSaving}
                  >
                    Cancelar
                  </button>
                </div>

                <div className="row g-2">
                  <div className="col-md-5">
                    <label className="form-label small fw-semibold mb-1" htmlFor="op-nombre">
                      Nombre visible
                    </label>
                    <input
                      id="op-nombre"
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Nombre en tablero"
                      value={form.nombre}
                      onChange={(e) => onChangeForm((p) => ({ ...p, nombre: e.target.value }))}
                      required
                      minLength={2}
                      disabled={isSaving}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold mb-1" htmlFor="op-email">
                      Email opcional (avisos)
                    </label>
                    <input
                      id="op-email"
                      type="email"
                      className="form-control form-control-sm"
                      placeholder="Opcional"
                      value={form.email}
                      onChange={(e) => onChangeForm((p) => ({ ...p, email: e.target.value }))}
                      disabled={isSaving}
                    />
                  </div>

                  <div className="col-md-3">
                    <label className="form-label small fw-semibold mb-1" htmlFor="op-rol">
                      Rol en Ticketera
                    </label>
                    <select
                      id="op-rol"
                      className="form-select form-select-sm"
                      value={form.rol}
                      onChange={(e) =>
                        onChangeForm((p) => ({
                          ...p,
                          rol: e.target.value === 'admin' ? 'admin' : 'operador',
                        }))
                      }
                      disabled={isSaving}
                    >
                      <option value="operador">Operador</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>

                  <div className="col-12 pt-2">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 border-top pt-2">
                      <div className="d-flex flex-wrap align-items-center gap-4">
                        <div className="form-check mb-0">
                          <input
                            id="op-activo-check"
                            type="checkbox"
                            className="form-check-input"
                            checked={form.activo}
                            onChange={(e) =>
                              onChangeForm((p) => ({ ...p, activo: e.target.checked }))
                            }
                            disabled={isSaving}
                          />
                          <label className="form-check-label small fw-semibold text-dark" htmlFor="op-activo-check">
                            Acceso habilitado al panel
                          </label>
                        </div>

                        {form.rol === 'operador' && form.activo && (
                          <>
                            <div className="form-check mb-0">
                              <input
                                id="op-access-tickets"
                                type="checkbox"
                                className="form-check-input"
                                checked={form.accesoTickets}
                                onChange={(e) =>
                                  onChangeForm((p) => ({ ...p, accesoTickets: e.target.checked }))
                                }
                                disabled={isSaving}
                              />
                              <label className="form-check-label small text-dark" htmlFor="op-access-tickets">
                                Tickets
                              </label>
                            </div>
                            <div className="form-check mb-0">
                              <input
                                id="op-access-reminders"
                                type="checkbox"
                                className="form-check-input"
                                checked={form.accesoRecordatorios}
                                onChange={(e) =>
                                  onChangeForm((p) => ({
                                    ...p,
                                    accesoRecordatorios: e.target.checked,
                                  }))
                                }
                                disabled={isSaving}
                              />
                              <label className="form-check-label small text-dark" htmlFor="op-access-reminders">
                                Recordatorios y Calendario
                              </label>
                            </div>
                          </>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="btn btn-coopya-red btn-sm px-4 fw-semibold"
                        disabled={isSaving}
                      >
                        {isSaving ? 'Guardando…' : 'Guardar permisos'}
                      </button>
                    </div>

                    {form.activo && (
                      <div className="d-flex flex-wrap align-items-center gap-4 border-top pt-2 mt-2">
                        <span className="small fw-semibold text-secondary">Asignable a:</span>
                        <div className="form-check mb-0">
                          <input
                            id="op-assign-tickets"
                            type="checkbox"
                            className="form-check-input"
                            checked={form.asignableTickets}
                            onChange={(e) =>
                              onChangeForm((p) => ({ ...p, asignableTickets: e.target.checked }))
                            }
                            disabled={isSaving}
                          />
                          <label className="form-check-label small text-dark" htmlFor="op-assign-tickets">
                            Asignable a Tickets
                          </label>
                        </div>
                        <div className="form-check mb-0">
                          <input
                            id="op-assign-reminders"
                            type="checkbox"
                            className="form-check-input"
                            checked={form.asignableRecordatorios}
                            onChange={(e) =>
                              onChangeForm((p) => ({
                                ...p,
                                asignableRecordatorios: e.target.checked,
                              }))
                            }
                            disabled={isSaving}
                          />
                          <label className="form-check-label small text-dark" htmlFor="op-assign-reminders">
                            Asignable a Recordatorios
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </form>
            )}

            {/* Buscador y filtros */}
            <div className="row g-2 align-items-center mb-3">
              <div className="col-md-7">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Buscar usuario de CoopYa, nombre, correo o rol…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="col-md-5 d-flex justify-content-md-end">
                <div className="btn-group btn-group-sm" role="group">
                  <button
                    type="button"
                    className={`btn ${statusFilter === 'todos' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
                    onClick={() => setStatusFilter('todos')}
                  >
                    Todos ({users.length})
                  </button>
                  <button
                    type="button"
                    className={`btn ${statusFilter === 'habilitados' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
                    onClick={() => setStatusFilter('habilitados')}
                  >
                    Habilitados ({enabledCount})
                  </button>
                  <button
                    type="button"
                    className={`btn ${statusFilter === 'sin_acceso' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
                    onClick={() => setStatusFilter('sin_acceso')}
                  >
                    Sin acceso ({users.length - enabledCount})
                  </button>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center text-secondary py-4 small">
                Consultando padrón de usuarios en CoopYa Central…
              </div>
            ) : loadError ? (
              <div className="alert alert-warning small mb-0">{loadError}</div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center text-secondary py-4 small">
                No se encontraron usuarios que coincidan con el filtro.
              </div>
            ) : (
              <div className="list-group">
                {filteredUsers.map((u) => {
                  const isSelf = u.coopya_username.toLowerCase() === currentUsername;
                  const isConfirming = Boolean(u.local_id) && confirmDeleteId === u.local_id;
                  return (
                    <div
                      key={u.coopya_username}
                      className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-2"
                    >
                      <div className="min-w-0">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="fw-semibold text-dark">@{u.coopya_username}</span>
                          {u.nombre && u.nombre.toLowerCase() !== u.coopya_username.toLowerCase() && (
                            <span className="small text-secondary">({u.nombre})</span>
                          )}
                          {u.registrado_en_ticketera && (
                            <span
                              className={`badge ${
                                u.rol === 'admin' ? 'bg-primary-subtle text-primary' : 'bg-light text-secondary border'
                              }`}
                            >
                              {u.rol === 'admin' ? 'Admin' : 'Operador'}
                            </span>
                          )}
                          {u.activo && u.rol !== 'admin' && (
                            <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
                              {!u.acceso_tickets
                                ? 'Solo Recordatorios'
                                : !u.acceso_recordatorios
                                  ? 'Solo Tickets'
                                  : 'Tickets + Recordatorios'}
                            </span>
                          )}
                          {u.activo && (
                            <span className="badge bg-light text-secondary border">
                              {u.asignable_tickets && u.asignable_recordatorios
                                ? 'Asignable: Ambos'
                                : u.asignable_tickets
                                  ? 'Asignable: Tickets'
                                  : u.asignable_recordatorios
                                    ? 'Asignable: Recordatorios'
                                    : 'No asignable'}
                            </span>
                          )}
                          <span
                            className={`badge ${
                              u.activo
                                ? 'bg-success-subtle text-success'
                                : 'bg-secondary-subtle text-secondary'
                            }`}
                          >
                            {u.activo ? 'Habilitado' : 'Sin acceso panel'}
                          </span>
                          {!u.central_activo && (
                            <span className="badge bg-danger-subtle text-danger">
                              Inactivo en CoopYa
                            </span>
                          )}
                          {isSelf && <span className="badge bg-warning-subtle text-warning-emphasis">Vos</span>}
                        </div>
                        <small className="text-muted">
                          {u.mail || 'Sin correo'}
                          {u.central_roles ? ` · Central: ${u.central_roles}` : ''}
                        </small>
                      </div>

                      <div className="d-flex align-items-center gap-1">
                        {isConfirming && u.local_id ? (
                          <>
                            <span className="small text-danger me-1">¿Revocar?</span>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm py-0 px-2"
                              onClick={() => void onConfirmDelete(u)}
                              disabled={isSaving}
                            >
                              Sí
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm py-0 px-2"
                              onClick={() => onRequestDelete(null)}
                              disabled={isSaving}
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm py-1 px-2"
                              onClick={() => onStartEdit(u)}
                              disabled={isSaving}
                              title="Configurar rol y permisos"
                            >
                              <EditIcon size={13} />
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm py-1 px-2 ${
                                u.activo ? 'btn-outline-warning' : 'btn-outline-success'
                              }`}
                              onClick={() => void onToggleActive(u)}
                              disabled={isSaving || isSelf}
                              title={u.activo ? 'Bloquear acceso al panel' : 'Habilitar acceso al panel'}
                            >
                              {u.activo ? 'Bloquear' : 'Habilitar'}
                            </button>
                            {u.local_id && (
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm py-1 px-2"
                                onClick={() => onRequestDelete(u.local_id || null)}
                                disabled={isSaving || isSelf}
                                title="Revocar configuración local"
                              >
                                <TrashIcon size={13} />
                              </button>
                            )}
                          </>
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

export default OperadoresModal;
