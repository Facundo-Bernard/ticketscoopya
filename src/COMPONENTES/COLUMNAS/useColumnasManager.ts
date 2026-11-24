import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import type { AppDispatch, RootState } from '../../REDUX/store';
import { fetchColumns, setColumnsList } from '../../REDUX/columnsSlice';
import columnService from '../../SERVICES/columnService';
import type { ColumnOption } from '../../TYPES';

export interface ColumnFormState {
  titulo: string;
  color: string;
  visible: boolean;
  permiteFrecuencia: boolean;
}

const DEFAULT_FORM: ColumnFormState = {
  titulo: '',
  color: '#002B5E',
  visible: true,
  permiteFrecuencia: false,
};

function getApiError(err: unknown, fallback: string): string {
  const axiosErr = err as {
    response?: { data?: { message?: string; detail?: string } };
    message?: string;
  };
  return (
    axiosErr?.response?.data?.message ||
    axiosErr?.response?.data?.detail ||
    axiosErr?.message ||
    fallback
  );
}

export function useColumnasManager() {
  const dispatch = useDispatch<AppDispatch>();
  const columns = useSelector((state: RootState) => state.columns.items);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingColumn, setEditingColumn] = useState<ColumnOption | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState<ColumnFormState>(DEFAULT_FORM);

  const resetForm = useCallback(() => {
    setEditingColumn(null);
    setConfirmDeleteId(null);
    setForm(DEFAULT_FORM);
  }, []);

  const loadColumns = useCallback(async () => {
    setIsLoading(true);
    try {
      await dispatch(fetchColumns()).unwrap();
    } catch {
      toast.error('No se pudieron cargar las columnas.');
    } finally {
      setIsLoading(false);
    }
  }, [dispatch]);

  const startEdit = useCallback((col: ColumnOption) => {
    setEditingColumn(col);
    setConfirmDeleteId(null);
    setForm({
      titulo: col.title,
      color: col.color || '#002B5E',
      visible: col.visible,
      permiteFrecuencia: col.permiteFrecuencia,
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = form.titulo.trim();
    if (cleanTitle.length < 2) {
      toast.error('El nombre de la columna debe tener al menos 2 caracteres.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingColumn) {
        await columnService.updateColumn(editingColumn.id, {
          titulo: cleanTitle,
          color: form.color,
          visible: form.visible,
          permiteFrecuencia: form.permiteFrecuencia,
        });
        toast.success(`Columna "${cleanTitle}" actualizada.`);
      } else {
        await columnService.createColumn({
          titulo: cleanTitle,
          color: form.color,
          visible: form.visible,
          permiteFrecuencia: form.permiteFrecuencia,
        });
        toast.success(`Columna "${cleanTitle}" creada.`);
      }
      resetForm();
      await dispatch(fetchColumns()).unwrap();
    } catch (err) {
      toast.error(getApiError(err, 'No se pudo guardar la columna.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisible = async (col: ColumnOption) => {
    setIsSaving(true);
    try {
      await columnService.updateColumn(col.id, { visible: !col.visible });
      await dispatch(fetchColumns()).unwrap();
    } catch (err) {
      toast.error(getApiError(err, 'No se pudo cambiar la visibilidad.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= columns.length) return;

    const reordered = [...columns];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setIsSaving(true);
    try {
      const updated = await columnService.reorderColumns(reordered.map((c) => c.id));
      dispatch(setColumnsList(updated));
    } catch (err) {
      toast.error(getApiError(err, 'No se pudo reordenar las columnas.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (columnId: number) => {
    setIsSaving(true);
    try {
      await columnService.deleteColumn(columnId);
      setConfirmDeleteId(null);
      if (editingColumn?.id === columnId) {
        resetForm();
      }
      toast.success('Columna eliminada.');
      await dispatch(fetchColumns()).unwrap();
    } catch (err) {
      toast.error(getApiError(err, 'No se pudo eliminar la columna.'));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    columns,
    isLoading,
    isSaving,
    editingColumn,
    confirmDeleteId,
    form,
    setForm,
    setConfirmDeleteId,
    resetForm,
    loadColumns,
    startEdit,
    handleSubmit,
    handleToggleVisible,
    handleMove,
    handleDelete,
  };
}

export default useColumnasManager;
