import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import reminderService, {
  type ReminderCategoryPayload,
  type ReminderPayload,
} from '../SERVICES/reminderService';
import type { HolidayItem, ReminderCategoryItem, ReminderItem } from '../TYPES';

function getErrorMsg(err: unknown, fallback: string): string {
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

export function useReminders() {
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [categories, setCategories] = useState<ReminderCategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [remList, holList, catList] = await Promise.all([
        reminderService.listReminders(),
        reminderService.listHolidays(),
        reminderService.listCategories(),
      ]);
      setReminders(remList);
      setHolidays(holList);
      setCategories(catList);
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudieron cargar los recordatorios.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      if (active) {
        await loadAll();
      }
    });

    const handleLiveSync = () => {
      void loadAll();
    };
    window.addEventListener('tickets:reminders_updated', handleLiveSync);
    window.addEventListener('tickets:reminder_fired', handleLiveSync);
    window.addEventListener('tickets:reminder_categories_updated', handleLiveSync);
    return () => {
      active = false;
      window.removeEventListener('tickets:reminders_updated', handleLiveSync);
      window.removeEventListener('tickets:reminder_fired', handleLiveSync);
      window.removeEventListener('tickets:reminder_categories_updated', handleLiveSync);
    };
  }, [loadAll]);

  const createReminder = async (input: ReminderPayload) => {
    setIsMutating(true);
    try {
      await reminderService.createReminder(input);
      toast.success('Recordatorio programado.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo crear el recordatorio.'));
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  const updateReminder = async (id: string, input: Partial<ReminderPayload>) => {
    setIsMutating(true);
    try {
      await reminderService.updateReminder(id, input);
      toast.success('Recordatorio actualizado.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo actualizar el recordatorio.'));
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  const completeReminder = async (id: string) => {
    setIsMutating(true);
    try {
      await reminderService.completeReminder(id);
      toast.success('Marcado como completado.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo completar el recordatorio.'));
    } finally {
      setIsMutating(false);
    }
  };

  const snoozeReminder = async (id: string, minutes: number) => {
    setIsMutating(true);
    try {
      await reminderService.snoozeReminder(id, minutes);
      toast.info(`Pospuesto por ${minutes >= 60 ? `${minutes / 60} h` : `${minutes} min`}.`);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo posponer el recordatorio.'));
    } finally {
      setIsMutating(false);
    }
  };

  const deleteReminder = async (id: string) => {
    setIsMutating(true);
    try {
      await reminderService.deleteReminder(id);
      toast.success('Recordatorio eliminado.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo eliminar el recordatorio.'));
    } finally {
      setIsMutating(false);
    }
  };

  const addHoliday = async (fecha: string, nombre: string) => {
    setIsMutating(true);
    try {
      await reminderService.addHoliday(fecha, nombre);
      toast.success('Feriado guardado y recordatorios recalculados.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo guardar el feriado.'));
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  const deleteHoliday = async (id: string) => {
    setIsMutating(true);
    try {
      await reminderService.deleteHoliday(id);
      toast.success('Feriado eliminado.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo eliminar el feriado.'));
    } finally {
      setIsMutating(false);
    }
  };

  const createCategory = async (input: ReminderCategoryPayload) => {
    setIsMutating(true);
    try {
      await reminderService.createCategory(input);
      toast.success('Categoría creada.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo crear la categoría.'));
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  const updateCategory = async (id: string, input: Partial<ReminderCategoryPayload>) => {
    setIsMutating(true);
    try {
      await reminderService.updateCategory(id, input);
      toast.success('Categoría actualizada.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo actualizar la categoría.'));
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  const reorderCategories = async (orderedIds: string[]) => {
    setIsMutating(true);
    try {
      const updated = await reminderService.reorderCategories(orderedIds);
      setCategories(updated);
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo reordenar las categorías.'));
    } finally {
      setIsMutating(false);
    }
  };

  const deleteCategory = async (id: string) => {
    setIsMutating(true);
    try {
      await reminderService.deleteCategory(id);
      toast.success('Categoría eliminada.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo eliminar la categoría.'));
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  return {
    reminders,
    holidays,
    categories,
    isLoading,
    isMutating,
    loadAll,
    createReminder,
    updateReminder,
    completeReminder,
    snoozeReminder,
    deleteReminder,
    addHoliday,
    deleteHoliday,
    createCategory,
    updateCategory,
    reorderCategories,
    deleteCategory,
  };
}

export default useReminders;
