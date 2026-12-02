import React, { useMemo, useState } from 'react';
import type { ReminderPayload } from '../../SERVICES/reminderService';
import type {
  HolidayItem,
  ReminderCategoryItem,
  ReminderItem,
  ReminderTemplateItem,
} from '../../TYPES';
import CalendarToolbar, { type CalendarBrush } from './CalendarToolbar';
import CalendarGrid from './CalendarGrid';
import CalendarDayModal from './CalendarDayModal';
import { buildMonthGrid, getReminderDatesInMonth } from './calendarUtils';

export interface CalendarioRecordatoriosViewProps {
  reminders: ReminderItem[];
  holidays: HolidayItem[];
  categories: ReminderCategoryItem[];
  categoryById: Map<string, ReminderCategoryItem>;
  templates: ReminderTemplateItem[];
  isBusy: boolean;
  year: number;
  monthIndex: number;
  onChangeMonth: (year: number, monthIndex: number) => void;
  onCreateReminder: (payload: ReminderPayload) => Promise<void>;
  onMoveReminderDate: (reminderId: string, targetDate: string) => Promise<void>;
  onComplete: (id: string) => void;
  onSnooze: (id: string, minutes: number) => void;
  onTogglePause: (reminder: ReminderItem) => void;
  onEdit: (reminder: ReminderItem) => void;
  onDelete: (id: string) => void;
  onAddHoliday: (fecha: string, nombre: string) => Promise<void>;
  onDeleteHoliday: (id: string) => Promise<void>;
}

export const CalendarioRecordatoriosView: React.FC<CalendarioRecordatoriosViewProps> = ({
  reminders,
  holidays,
  categories,
  categoryById,
  templates,
  isBusy,
  year,
  monthIndex,
  onChangeMonth,
  onCreateReminder,
  onMoveReminderDate,
  onComplete,
  onSnooze,
  onTogglePause,
  onEdit,
  onDelete,
  onAddHoliday,
  onDeleteHoliday,
}) => {
  const [activeBrush, setActiveBrush] = useState<CalendarBrush>({ kind: 'none' });
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  const cells = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);

  const holidayByDate = useMemo(
    () => new Map(holidays.map((h) => [h.fecha, h])),
    [holidays],
  );

  const holidaySet = useMemo(() => new Set(holidays.map((h) => h.fecha)), [holidays]);

  const remindersByDate = useMemo(() => {
    const map = new Map<string, ReminderItem[]>();
    for (const rem of reminders) {
      if (rem.estado === 'pausado') continue;
      const dates = getReminderDatesInMonth(rem, year, monthIndex, holidaySet);
      for (const iso of dates) {
        const list = map.get(iso);
        if (list) {
          list.push(rem);
        } else {
          map.set(iso, [rem]);
        }
      }
    }
    return map;
  }, [reminders, year, monthIndex, holidaySet]);

  const handlePrevMonth = () => {
    if (monthIndex === 0) {
      onChangeMonth(year - 1, 11);
    } else {
      onChangeMonth(year, monthIndex - 1);
    }
  };

  const handleNextMonth = () => {
    if (monthIndex === 11) {
      onChangeMonth(year + 1, 0);
    } else {
      onChangeMonth(year, monthIndex + 1);
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    onChangeMonth(now.getFullYear(), now.getMonth());
  };

  const handleClickDay = (isoDate: string) => {
    if (isBusy) return;

    if (activeBrush.kind === 'holiday') {
      const existing = holidayByDate.get(isoDate);
      if (existing) {
        void onDeleteHoliday(existing.id);
      } else {
        void onAddHoliday(isoDate, 'Feriado');
      }
      return;
    }

    if (activeBrush.kind === 'template') {
      const tpl = activeBrush.template;
      void onCreateReminder({
        titulo: tpl.nombre,
        descripcion: '',
        categoriaId: tpl.categoriaId ?? null,
        asignados: tpl.asignados,
        horarioInicio: tpl.horarioInicio,
        horarioFin: tpl.horarioFin ?? null,
        repetirCadaMinutos: tpl.repetirCadaMinutos ?? null,
        regla: {
          tipo: 'unico',
          fechaUnica: isoDate,
          diasSemana: [],
          diaMes: null,
          mes: null,
          fechasPuntuales: [],
          ajusteHabil: tpl.ajusteHabil,
          diasAvisoPrevio: tpl.diasAvisoPrevio.length > 0 ? tpl.diasAvisoPrevio : [0],
        },
      });
      return;
    }

    setSelectedDayIso(isoDate);
  };

  return (
    <div>
      <CalendarToolbar
        year={year}
        monthIndex={monthIndex}
        templates={templates}
        activeBrush={activeBrush}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onGoToday={handleGoToday}
        onChangeBrush={setActiveBrush}
      />

      <CalendarGrid
        cells={cells}
        remindersByDate={remindersByDate}
        holidayByDate={holidayByDate}
        categoryById={categoryById}
        isBusy={isBusy}
        onClickDay={handleClickDay}
        onMoveReminderDate={(id, targetIso) => void onMoveReminderDate(id, targetIso)}
      />

      <CalendarDayModal
        key={selectedDayIso || 'day-closed'}
        isoDate={selectedDayIso}
        reminders={selectedDayIso ? remindersByDate.get(selectedDayIso) || [] : []}
        holiday={selectedDayIso ? holidayByDate.get(selectedDayIso) ?? null : null}
        categories={categories}
        categoryById={categoryById}
        templates={templates}
        isBusy={isBusy}
        onClose={() => setSelectedDayIso(null)}
        onCreateReminder={onCreateReminder}
        onComplete={onComplete}
        onSnooze={onSnooze}
        onTogglePause={onTogglePause}
        onEdit={(rem) => {
          setSelectedDayIso(null);
          onEdit(rem);
        }}
        onDelete={onDelete}
        onAddHoliday={onAddHoliday}
        onDeleteHoliday={onDeleteHoliday}
      />
    </div>
  );
};

export default CalendarioRecordatoriosView;
