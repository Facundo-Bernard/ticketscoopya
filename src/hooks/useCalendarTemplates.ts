import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import calendarService, { type ReminderTemplatePayload } from '../SERVICES/calendarService';
import type {
  CalendarImportCommitItem,
  CalendarImportCommitResponse,
  CalendarImportPreviewResponse,
  ImportDateColumn,
  ReminderTemplateItem,
} from '../TYPES';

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

export function useCalendarTemplates(onRemindersChanged: () => Promise<void>) {
  const [templates, setTemplates] = useState<ReminderTemplateItem[]>([]);
  const [isBusy, setIsBusy] = useState(false);

  const loadTemplates = useCallback(async () => {
    try {
      const list = await calendarService.listTemplates();
      setTemplates(list);
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudieron cargar las plantillas.'));
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      if (active) {
        await loadTemplates();
      }
    });

    const handleSync = () => {
      void loadTemplates();
    };
    window.addEventListener('tickets:reminder_templates_updated', handleSync);
    return () => {
      active = false;
      window.removeEventListener('tickets:reminder_templates_updated', handleSync);
    };
  }, [loadTemplates]);

  const createTemplate = async (payload: ReminderTemplatePayload) => {
    setIsBusy(true);
    try {
      await calendarService.createTemplate(payload);
      toast.success('Plantilla creada.');
      await loadTemplates();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo crear la plantilla.'));
      throw err;
    } finally {
      setIsBusy(false);
    }
  };

  const updateTemplate = async (id: string, payload: Partial<ReminderTemplatePayload>) => {
    setIsBusy(true);
    try {
      await calendarService.updateTemplate(id, payload);
      toast.success('Plantilla actualizada.');
      await loadTemplates();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo actualizar la plantilla.'));
      throw err;
    } finally {
      setIsBusy(false);
    }
  };

  const deleteTemplate = async (id: string) => {
    setIsBusy(true);
    try {
      await calendarService.deleteTemplate(id);
      toast.success('Plantilla eliminada.');
      await loadTemplates();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo eliminar la plantilla.'));
      throw err;
    } finally {
      setIsBusy(false);
    }
  };

  const moveReminderDate = async (reminderId: string, targetDate: string) => {
    setIsBusy(true);
    try {
      await calendarService.moveReminderDate(reminderId, targetDate);
      toast.success(`Fecha actualizada al ${targetDate.split('-').reverse().join('/')}.`);
      await onRemindersChanged();
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo mover el recordatorio.'));
    } finally {
      setIsBusy(false);
    }
  };

  const previewImport = async (params: {
    file?: File | null;
    pastedText?: string;
    dateColumn: ImportDateColumn;
    defaultTemplateId?: string | null;
  }): Promise<CalendarImportPreviewResponse> => {
    setIsBusy(true);
    try {
      return await calendarService.previewImport(params);
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo procesar la tabla o archivo.'));
      throw err;
    } finally {
      setIsBusy(false);
    }
  };

  const commitImport = async (
    items: CalendarImportCommitItem[],
    skipDuplicates: boolean,
  ): Promise<CalendarImportCommitResponse> => {
    setIsBusy(true);
    try {
      const result = await calendarService.commitImport(items, skipDuplicates);
      if (result.createdCount > 0) {
        toast.success(
          `Se importaron ${result.createdCount} recordatorio(s)` +
            (result.skippedDuplicates > 0
              ? ` (${result.skippedDuplicates} duplicado(s) omitido(s))`
              : '.'),
        );
      } else {
        toast.info('No se crearon recordatorios nuevos (todos ya existían).');
      }
      await onRemindersChanged();
      return result;
    } catch (err) {
      toast.error(getErrorMsg(err, 'No se pudo completar la importación.'));
      throw err;
    } finally {
      setIsBusy(false);
    }
  };

  return {
    templates,
    isCalendarBusy: isBusy,
    loadTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    moveReminderDate,
    previewImport,
    commitImport,
  };
}

export default useCalendarTemplates;
