import React, { useEffect, useRef, useState } from 'react';
import type {
  BusinessDayAdjustment,
  CalendarImportCommitItem,
  CalendarImportCommitResponse,
  CalendarImportPreviewResponse,
  ImportDateColumn,
  ReminderCategoryItem,
  ReminderTemplateItem,
} from '../../TYPES';
import { formatDisplayDate } from './calendarUtils';

const PLACEHOLDER_PASTE = `producto\tente - digito\tfecha de cobro\tfecha impacto\tfecha present TOPE
CRONOGRAMA\tips 0 -3\t27/11/2026\t26/11/2026\t24/11/2026
\tips 4- 9\t30/11/2026\t27/11/2026\t25/11/2026
\tpolicia\t2/12/2026\t1/12/2026\t27/11/2026`;

interface EditableImportRow {
  rowIndex: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  fechaOriginal: string | null;
  fechaAjustada: boolean;
  categoriaId: string | null;
  templateNombre: string | null;
  asignados: string[];
  horarioInicio: string;
  horarioFin: string | null;
  repetirCadaMinutos: number | null;
  ajusteHabil: BusinessDayAdjustment;
  diasAvisoPrevio: number[];
  isDuplicate: boolean;
  selected: boolean;
}

export interface CalendarImportModalProps {
  isOpen: boolean;
  templates: ReminderTemplateItem[];
  categories: ReminderCategoryItem[];
  isBusy: boolean;
  onClose: () => void;
  onPreview: (params: {
    file?: File | null;
    pastedText?: string;
    dateColumn: ImportDateColumn;
    defaultTemplateId?: string | null;
  }) => Promise<CalendarImportPreviewResponse>;
  onCommit: (
    items: CalendarImportCommitItem[],
    skipDuplicates: boolean,
  ) => Promise<CalendarImportCommitResponse>;
  onImportedFirstDate?: (isoDate: string) => void;
}

export const CalendarImportModal: React.FC<CalendarImportModalProps> = ({
  isOpen,
  templates,
  categories,
  isBusy,
  onClose,
  onPreview,
  onCommit,
  onImportedFirstDate,
}) => {
  const backdropMouseDownRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [inputMode, setInputMode] = useState<'paste' | 'file'>('paste');
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dateColumn, setDateColumn] = useState<ImportDateColumn>('tope');
  const [defaultTemplateId, setDefaultTemplateId] = useState('');
  const [defaultCategoryId, setDefaultCategoryId] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [rows, setRows] = useState<EditableImportRow[]>([]);
  const [hasPreviewed, setHasPreviewed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const handleRunPreview = async () => {
    const result = await onPreview({
      file: inputMode === 'file' ? selectedFile : null,
      pastedText: inputMode === 'paste' ? pastedText : undefined,
      dateColumn,
      defaultTemplateId: defaultTemplateId || null,
    });
    setRows(
      result.rows.map((r) => {
        const fecha = r.fechaOriginal || '';
        const isValid = Boolean(fecha) && r.titulo.trim().length >= 2;
        return {
          rowIndex: r.rowIndex,
          titulo: r.titulo,
          descripcion: r.descripcion,
          fecha,
          fechaOriginal: r.fechaOriginal ?? null,
          fechaAjustada: r.fechaAjustada,
          categoriaId: r.categoriaId ?? (defaultCategoryId || null),
          templateNombre: r.templateNombre ?? null,
          asignados: r.asignados,
          horarioInicio: r.horarioInicio,
          horarioFin: r.horarioFin ?? null,
          repetirCadaMinutos: r.repetirCadaMinutos ?? null,
          ajusteHabil: r.ajusteHabil,
          diasAvisoPrevio: r.diasAvisoPrevio,
          isDuplicate: r.isDuplicate,
          selected: isValid && !(skipDuplicates && r.isDuplicate),
        };
      }),
    );
    setHasPreviewed(true);
  };

  const updateRow = (rowIndex: number, patch: Partial<EditableImportRow>) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.rowIndex !== rowIndex) return row;
        const next = { ...row, ...patch };
        // Si estaba sin fecha y el operador acaba de completar una fecha válida, tildar automáticamente
        if (!row.fecha && next.fecha && next.titulo.trim().length >= 2) {
          next.selected = true;
        }
        return next;
      }),
    );
  };

  const handleDefaultCategoryChange = (nextCategoryId: string) => {
    setDefaultCategoryId(nextCategoryId);
    if (rows.length > 0) {
      setRows((prev) =>
        prev.map((row) => ({
          ...row,
          categoriaId: nextCategoryId || null,
        })),
      );
    }
  };

  const handleToggleSkipDuplicates = (checked: boolean) => {
    setSkipDuplicates(checked);
    setRows((prev) =>
      prev.map((r) => {
        if (!r.isDuplicate) return r;
        const isValid = Boolean(r.fecha) && r.titulo.trim().length >= 2;
        return { ...r, selected: isValid && !checked };
      }),
    );
  };

  const selectedItems: CalendarImportCommitItem[] = rows
    .filter((r) => r.selected && Boolean(r.fecha) && r.titulo.trim().length >= 2)
    .map((r) => ({
      titulo: r.titulo.trim(),
      descripcion: r.descripcion.trim(),
      fecha: r.fecha,
      categoriaId: r.categoriaId ?? null,
      asignados: r.asignados,
      horarioInicio: r.horarioInicio,
      horarioFin: r.horarioFin ?? null,
      repetirCadaMinutos: r.repetirCadaMinutos ?? null,
      ajusteHabil: r.ajusteHabil,
      diasAvisoPrevio: r.diasAvisoPrevio,
    }));

  const validCount = rows.filter((r) => Boolean(r.fecha) && r.titulo.trim().length >= 2).length;
  const duplicateCount = rows.filter((r) => r.isDuplicate).length;
  const missingCount = rows.length - validCount;

  const handleConfirmImport = async () => {
    if (selectedItems.length === 0) return;
    const res = await onCommit(selectedItems, skipDuplicates);
    const firstDate = res.created[0]?.fechaObjetivoActual || selectedItems[0]?.fecha;
    if (firstDate && onImportedFirstDate) {
      onImportedFirstDate(firstDate);
    }
    setRows([]);
    setHasPreviewed(false);
    setPastedText('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  const canPreview =
    inputMode === 'file' ? Boolean(selectedFile) : pastedText.trim().length > 0;

  return (
    <div
      className="modal fade show d-block modal-wrapper-custom"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const started = backdropMouseDownRef.current;
        backdropMouseDownRef.current = false;
        if (started && e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-xl modal-dialog-scrollable">
        <div className="modal-content rounded-4 shadow-lg overflow-hidden modal-top-accent">
          <div className="modal-header d-flex justify-content-between align-items-center py-3 bg-white">
            <div>
              <h5 className="modal-title fw-bold mb-0 text-dark">
                Importar Calendario desde Excel
              </h5>
              <small className="text-muted">
                Pegá directo desde Excel (Ctrl+C / Ctrl+V) o subí un archivo .xlsx / .csv. Podés completar o editar cualquier fila en la vista previa.
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Cerrar"
            />
          </div>

          <div className="modal-body p-4">
            <div className="d-flex flex-column gap-3">
              {/* Selector de fuente */}
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="btn-group btn-group-sm" role="group">
                  <button
                    type="button"
                    className={`btn ${inputMode === 'paste' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
                    onClick={() => setInputMode('paste')}
                    disabled={isBusy}
                  >
                    Pegar desde Excel (Ctrl+V)
                  </button>
                  <button
                    type="button"
                    className={`btn ${inputMode === 'file' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
                    onClick={() => setInputMode('file')}
                    disabled={isBusy}
                  >
                    Subir archivo (.xlsx / .csv)
                  </button>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-lg-8">
                  {inputMode === 'paste' ? (
                    <div>
                      <label className="form-label small fw-semibold mb-1">
                        Pegá las filas copiadas de Excel (con o sin encabezado)
                      </label>
                      <textarea
                        rows={5}
                        className="form-control form-control-sm font-monospace"
                        placeholder={PLACEHOLDER_PASTE}
                        value={pastedText}
                        onChange={(e) => setPastedText(e.target.value)}
                        disabled={isBusy}
                      />
                    </div>
                  ) : (
                    <div className="border rounded-3 bg-light p-3 h-100 d-flex flex-column justify-content-center gap-2">
                      <label className="form-label small fw-semibold mb-0">
                        Archivo de calendario (.xlsx, .csv, .tsv)
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="form-control form-control-sm"
                        accept=".xlsx,.xlsm,.csv,.tsv,.txt"
                        disabled={isBusy}
                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      />
                      <small className="text-muted">
                        Detecta encabezados como <code>producto</code>, <code>ente - digito</code>,{' '}
                        <code>fecha de cobro</code>, <code>fecha impacto</code> y{' '}
                        <code>fecha present TOPE</code>.
                      </small>
                    </div>
                  )}
                </div>

                <div className="col-lg-4">
                  <div className="border rounded-3 bg-light p-3 d-flex flex-column gap-2 h-100">
                    <div>
                      <label className="form-label small fw-semibold mb-1">
                        Fecha objetivo del recordatorio
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={dateColumn}
                        onChange={(e) => setDateColumn(e.target.value as ImportDateColumn)}
                        disabled={isBusy}
                      >
                        <option value="tope">Fecha present. TOPE (recomendada)</option>
                        <option value="impacto">Fecha impacto</option>
                        <option value="cobro">Fecha de cobro</option>
                      </select>
                    </div>

                    <div>
                      <label className="form-label small fw-semibold mb-1">
                        Categoría para el lote (aplica a todas)
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={defaultCategoryId}
                        onChange={(e) => handleDefaultCategoryChange(e.target.value)}
                        disabled={isBusy}
                      >
                        <option value="">Sin categoría</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.nombre}
                            {!cat.visible ? ' (Oculta)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label small fw-semibold mb-1">
                        Plantilla por defecto (si no coincide palabra clave)
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={defaultTemplateId}
                        onChange={(e) => setDefaultTemplateId(e.target.value)}
                        disabled={isBusy}
                      >
                        <option value="">Sin plantilla (regla estándar)</option>
                        {templates.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-check mt-1">
                      <input
                        id="cal-import-skip-dupes"
                        type="checkbox"
                        className="form-check-input"
                        checked={skipDuplicates}
                        onChange={(e) => handleToggleSkipDuplicates(e.target.checked)}
                        disabled={isBusy}
                      />
                      <label className="form-check-label small" htmlFor="cal-import-skip-dupes">
                        Omitir duplicados existentes
                      </label>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary fw-semibold mt-auto"
                      onClick={() => void handleRunPreview()}
                      disabled={isBusy || !canPreview}
                    >
                      {isBusy ? 'Analizando…' : 'Previsualizar filas'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Tabla de preview editable (usa el scroll principal del modal para llegar siempre hasta el final) */}
              {hasPreviewed && (
                <div className="border rounded-3">
                  <div className="px-3 py-2 bg-light border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2 small">
                    <span className="fw-semibold text-dark">Vista previa de recordatorios (editable)</span>
                    <span className="text-secondary">
                      {validCount} listas · {duplicateCount} duplicadas ·{' '}
                      {missingCount} por completar ·{' '}
                      <strong>{selectedItems.length} seleccionadas</strong>
                    </span>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-sm table-hover align-middle mb-0 small">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: '36px' }}>✓</th>
                          <th style={{ minWidth: '210px' }}>Título</th>
                          <th style={{ minWidth: '150px' }}>Fecha</th>
                          <th style={{ minWidth: '165px' }}>Categoría / Regla</th>
                          <th style={{ minWidth: '210px' }}>Notas (Cobro / Impacto)</th>
                          <th style={{ width: '95px' }}>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => {
                          const hasValidTitle = row.titulo.trim().length >= 2;
                          const hasValidDate = Boolean(row.fecha);
                          const isIncomplete = !hasValidTitle || !hasValidDate;
                          return (
                            <tr key={row.rowIndex} className={isIncomplete ? 'table-warning' : ''}>
                              <td>
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  checked={row.selected}
                                  disabled={isBusy || isIncomplete}
                                  onChange={(e) =>
                                    updateRow(row.rowIndex, { selected: e.target.checked })
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={row.titulo}
                                  disabled={isBusy}
                                  minLength={2}
                                  maxLength={150}
                                  placeholder="Título del recordatorio"
                                  onChange={(e) =>
                                    updateRow(row.rowIndex, { titulo: e.target.value })
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  type="date"
                                  className={`form-control form-control-sm ${!hasValidDate ? 'border-warning' : ''}`}
                                  value={row.fecha}
                                  disabled={isBusy}
                                  onChange={(e) =>
                                    updateRow(row.rowIndex, {
                                      fecha: e.target.value,
                                      fechaAjustada: false,
                                    })
                                  }
                                />
                                {row.fechaAjustada && row.fechaOriginal && (
                                  <div className="text-warning-emphasis mt-1" style={{ fontSize: '11px' }}>
                                    Original: {formatDisplayDate(row.fechaOriginal)}
                                  </div>
                                )}
                              </td>
                              <td>
                                <select
                                  className="form-select form-select-sm"
                                  value={row.categoriaId || ''}
                                  disabled={isBusy}
                                  onChange={(e) =>
                                    updateRow(row.rowIndex, {
                                      categoriaId: e.target.value || null,
                                    })
                                  }
                                >
                                  <option value="">Sin categoría</option>
                                  {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                      {cat.nombre}
                                    </option>
                                  ))}
                                </select>
                                {row.templateNombre && (
                                  <div className="text-muted mt-1" style={{ fontSize: '11px' }}>
                                    Plantilla: {row.templateNombre}
                                  </div>
                                )}
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={row.descripcion}
                                  disabled={isBusy}
                                  maxLength={2000}
                                  placeholder="Cobro / Impacto / Notas…"
                                  onChange={(e) =>
                                    updateRow(row.rowIndex, { descripcion: e.target.value })
                                  }
                                />
                              </td>
                              <td>
                                {isIncomplete ? (
                                  <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                                    Completar
                                  </span>
                                ) : row.isDuplicate ? (
                                  <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                                    Duplicado
                                  </span>
                                ) : (
                                  <span className="badge bg-success-subtle text-success border border-success-subtle">
                                    Listo
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer bg-white py-2 d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary px-3"
              onClick={onClose}
              disabled={isBusy}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-coopya-red px-4"
              onClick={() => void handleConfirmImport()}
              disabled={isBusy || selectedItems.length === 0}
            >
              {isBusy
                ? 'Importando…'
                : `Importar ${selectedItems.length} recordatorio${selectedItems.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarImportModal;
