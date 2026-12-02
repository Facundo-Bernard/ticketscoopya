import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import type { AppDispatch } from '../../REDUX/store';
import { fetchCatalogs } from '../../REDUX/catalogThunks';
import { messageFromError } from '../../REDUX/errorUtils';
import { authService } from '../../SERVICES/authService';
import { userService, type CentralDirectoryUser } from '../../SERVICES/userService';

export interface OperatorFormState {
  coopyaUserId: number | null;
  coopyaUsername: string;
  nombre: string;
  email: string;
  rol: 'operador' | 'admin';
  activo: boolean;
  accesoTickets: boolean;
  accesoRecordatorios: boolean;
  asignableTickets: boolean;
  asignableRecordatorios: boolean;
}

const EMPTY_FORM: OperatorFormState = {
  coopyaUserId: null,
  coopyaUsername: '',
  nombre: '',
  email: '',
  rol: 'operador',
  activo: true,
  accesoTickets: true,
  accesoRecordatorios: true,
  asignableTickets: true,
  asignableRecordatorios: true,
};

export function useOperadoresManager() {
  const dispatch = useDispatch<AppDispatch>();
  const currentUser = authService.getUser();

  const [users, setUsers] = useState<CentralDirectoryUser[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<CentralDirectoryUser | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<OperatorFormState>(EMPTY_FORM);

  const loadUsers = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await userService.listUsers();
      setUsers(list);
    } catch (error: unknown) {
      const msg = messageFromError(error);
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setEditingUser(null);
    setConfirmDeleteId(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (user: CentralDirectoryUser) => {
    setEditingUser(user);
    setConfirmDeleteId(null);
    const isAdmin = user.rol === 'admin';
    setForm({
      coopyaUserId: user.coopya_user_id ?? null,
      coopyaUsername: user.coopya_username,
      nombre: user.nombre || user.coopya_username,
      email: user.mail || '',
      rol: isAdmin ? 'admin' : 'operador',
      activo: user.registrado_en_ticketera ? user.activo : true,
      accesoTickets: isAdmin ? true : user.registrado_en_ticketera ? user.acceso_tickets : true,
      accesoRecordatorios: isAdmin
        ? true
        : user.registrado_en_ticketera
          ? user.acceso_recordatorios
          : true,
      asignableTickets: user.registrado_en_ticketera ? user.asignable_tickets : true,
      asignableRecordatorios: user.registrado_en_ticketera ? user.asignable_recordatorios : true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (
      form.activo &&
      form.rol === 'operador' &&
      !form.accesoTickets &&
      !form.accesoRecordatorios
    ) {
      toast.error('El operador habilitado debe tener acceso al menos a Tickets o a Recordatorios.');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await userService.upsertPermissions(editingUser.coopya_username, {
        coopya_user_id: form.coopyaUserId,
        nombre: form.nombre.trim() || editingUser.coopya_username,
        email: form.email.trim() || null,
        rol: form.rol,
        activo: form.activo,
        acceso_tickets: form.rol === 'admin' ? true : form.accesoTickets,
        acceso_recordatorios: form.rol === 'admin' ? true : form.accesoRecordatorios,
        asignable_tickets: form.asignableTickets,
        asignable_recordatorios: form.asignableRecordatorios,
      });

      setUsers((prev) =>
        prev.map((u) =>
          u.coopya_username === editingUser.coopya_username
            ? {
                ...u,
                local_id: saved.id,
                nombre: saved.nombre,
                mail: saved.email || u.mail || null,
                rol: saved.rol,
                activo: saved.activo,
                acceso_tickets: saved.acceso_tickets ?? true,
                acceso_recordatorios: saved.acceso_recordatorios ?? true,
                asignable_tickets: saved.asignable_tickets ?? true,
                asignable_recordatorios: saved.asignable_recordatorios ?? true,
                registrado_en_ticketera: true,
              }
            : u,
        ),
      );
      toast.success(`Permisos de "@${editingUser.coopya_username}" guardados.`);
      resetForm();
      dispatch(fetchCatalogs({ force: true }));
    } catch (error: unknown) {
      toast.error(messageFromError(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (user: CentralDirectoryUser) => {
    setIsSaving(true);
    try {
      const nextActivo = !user.activo;
      const saved = await userService.upsertPermissions(user.coopya_username, {
        coopya_user_id: user.coopya_user_id ?? null,
        nombre: user.nombre || user.coopya_username,
        email: user.mail || null,
        rol: user.rol === 'admin' ? 'admin' : 'operador',
        activo: nextActivo,
        acceso_tickets: user.rol === 'admin' ? true : user.registrado_en_ticketera ? user.acceso_tickets : true,
        acceso_recordatorios:
          user.rol === 'admin'
            ? true
            : user.registrado_en_ticketera
              ? user.acceso_recordatorios
              : true,
        asignable_tickets: user.registrado_en_ticketera ? user.asignable_tickets : true,
        asignable_recordatorios: user.registrado_en_ticketera ? user.asignable_recordatorios : true,
      });

      setUsers((prev) =>
        prev.map((u) =>
          u.coopya_username === user.coopya_username
            ? {
                ...u,
                local_id: saved.id,
                nombre: saved.nombre,
                rol: saved.rol,
                activo: saved.activo,
                acceso_tickets: saved.acceso_tickets ?? true,
                acceso_recordatorios: saved.acceso_recordatorios ?? true,
                asignable_tickets: saved.asignable_tickets ?? true,
                asignable_recordatorios: saved.asignable_recordatorios ?? true,
                registrado_en_ticketera: true,
              }
            : u,
        ),
      );
      toast.success(
        saved.activo
          ? `Usuario "@${user.coopya_username}" habilitado en Ticketera.`
          : `Acceso de "@${user.coopya_username}" bloqueado en Ticketera.`,
      );
      dispatch(fetchCatalogs({ force: true }));
    } catch (error: unknown) {
      toast.error(messageFromError(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (user: CentralDirectoryUser) => {
    if (!user.local_id) return;
    setIsSaving(true);
    try {
      await userService.deleteUser(user.local_id);
      setUsers((prev) =>
        prev.map((u) =>
          u.coopya_username === user.coopya_username
            ? {
                ...u,
                local_id: null,
                rol: 'operador',
                activo: false,
                acceso_tickets: false,
                acceso_recordatorios: false,
                registrado_en_ticketera: false,
              }
            : u,
        ),
      );
      setConfirmDeleteId(null);
      if (editingUser?.coopya_username === user.coopya_username) {
        resetForm();
      }
      toast.success(`Permisos locales de "@${user.coopya_username}" revocados.`);
      dispatch(fetchCatalogs({ force: true }));
    } catch (error: unknown) {
      toast.error(messageFromError(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    users,
    currentUsername: (currentUser?.coopya_username || currentUser?.email || '').toLowerCase(),
    isLoading,
    loadError,
    isSaving,
    editingUser,
    confirmDeleteId,
    form,
    setForm,
    setConfirmDeleteId,
    loadUsers,
    resetForm,
    startEdit,
    handleSubmit,
    handleToggleActive,
    handleDelete,
  };
}

export default useOperadoresManager;
