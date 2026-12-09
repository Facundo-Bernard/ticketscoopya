import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../REDUX/store';
import { getOperatorIdentity } from '../../UTILS/storageUtils';
import Card, { type TicketCard } from './CARDPROP/CARD';
import { normalizeColaboradores, type Ticket, type ColumnOption } from '../../TYPES';

export interface BoardColumnProps {
  column: ColumnOption;
  isFirstColumn?: boolean;
  tickets: Ticket[];
  totalTickets: number;
  currentPage: number;
  pageSize?: number;
  isLoading?: boolean;
  errorMessage?: string | null;
  showFinished: boolean;
  onCreateTicket: (columnId: number) => void;
  onEditTicket: (ticket: Ticket) => void;
  onViewTicket: (ticket: Ticket) => void;
  onResolveTicket?: (ticket: Ticket) => void;
  onMoveTicketToColumn?: (ticketId: string, targetColumnId: number) => void;
  onDeleteTicket: (ticket: Ticket) => void;
  onPageChange: (newPage: number) => void;
}

export const BoardColumn: React.FC<BoardColumnProps> = ({
  column,
  isFirstColumn = false,
  tickets,
  totalTickets,
  currentPage,
  pageSize = 4,
  isLoading = false,
  errorMessage,
  showFinished,
  onCreateTicket,
  onEditTicket,
  onViewTicket,
  onResolveTicket,
  onMoveTicketToColumn,
  onDeleteTicket,
  onPageChange,
}) => {
  const {
    locks = {},
    deletingIds = [],
    updatedIds = [],
  } = useSelector((state: RootState) => state.tickets);
  const myEmail = (getOperatorIdentity() || '').toLowerCase();
  const [isDragOver, setIsDragOver] = useState(false);

  // Paginación real con backend (tickets ya viene limitado a pageSize por la API)
  const totalPages = Math.max(1, Math.ceil(totalTickets / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const from = totalTickets === 0 ? 0 : startIndex + 1;
  const to = Math.min(startIndex + pageSize, totalTickets);

  const handleDragOverColumn = (e: React.DragEvent<HTMLElement>) => {
    if (!onMoveTicketToColumn) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeaveColumn = (e: React.DragEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragOver(false);
  };

  const handleDropOnColumn = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!onMoveTicketToColumn) return;

    const rawJson = e.dataTransfer.getData('application/x-coopya-ticket');
    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson) as { id?: string; fromColumn?: number };
        if (parsed.id && Number(parsed.fromColumn) !== column.id) {
          onMoveTicketToColumn(String(parsed.id), column.id);
        }
        return;
      } catch {
        // Fallback a text/plain
      }
    }

    const draggedId = e.dataTransfer.getData('text/plain').trim();
    if (draggedId) {
      onMoveTicketToColumn(draggedId, column.id);
    }
  };

  return (
    <div className="board-column-item">
      <section
        className={`h-100 d-flex flex-column bg-white rounded-3 shadow-sm border border-light-subtle p-3 board-column-card ${
          isDragOver ? 'board-column-drag-over' : ''
        }`}
        onDragOver={handleDragOverColumn}
        onDragLeave={handleDragLeaveColumn}
        onDrop={handleDropOnColumn}
      >
        {/* Encabezado de Columna */}
        <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-light">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <span
              className="column-dot flex-shrink-0"
              style={{ backgroundColor: column.color || 'var(--coopya-navy)' }}
            />
            <h6 className="mb-0 fw-bold text-dark text-uppercase text-truncate">{column.title}</h6>
            <span className="badge rounded-pill bg-light text-secondary border flex-shrink-0">
              {totalTickets}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-coopya-red btn-sm d-flex align-items-center gap-1 fw-semibold"
            onClick={() => onCreateTicket(column.id)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nuevo
          </button>
        </div>

        {/* Lista de Tarjetas */}
        <div className="d-flex flex-column gap-3 flex-grow-1">
          {isLoading && isFirstColumn && (
            <span className="small text-secondary">Cargando tickets…</span>
          )}

          {errorMessage && isFirstColumn && (
            <span className="small text-danger">{errorMessage}</span>
          )}

          {tickets.map((ticket) => {
            const ticketIdStr = String(ticket.id);
            const lock = locks[ticketIdStr];
            const isLockedByOther = Boolean(
              lock && lock.usuario && lock.usuario.toLowerCase() !== myEmail
            );
            const isDeleting = deletingIds.includes(ticketIdStr);
            const isRecentlyUpdated = updatedIds.includes(ticketIdStr);
            const users = normalizeColaboradores(ticket.colaboradores ?? ticket.colaborador);

            const card: TicketCard = {
              id: String(ticket.identificador || `TK-${ticket.id}`),
              title: ticket.titulo,
              user: users.length > 0 ? users.join(', ') : 'Sin Asignar',
              users,
              date: ticket.fechaCreacion
                ? (() => {
                    const d = new Date(ticket.fechaCreacion);
                    return isNaN(d.getTime())
                      ? ''
                      : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                  })()
                : '',
              description: ticket.descripcion,
              priority: ticket.prioridad,
              frequency: ticket.frecuencia && ticket.frecuencia.periodo && ticket.frecuencia.periodo !== 'No recurrente'
                ? `Cada ${ticket.frecuencia.numero} ${ticket.frecuencia.periodo.toLowerCase()}`
                : undefined,
              isNew: ticket.leido === false,
              lockedBy: lock?.usuario,
              isLockedByOther,
              hasImages: Boolean(ticket.imagenes && ticket.imagenes.length > 0),
              imagesCount: ticket.imagenes ? ticket.imagenes.length : 0,
            };

            const isResolved = ['resuelto', 'cerrado'].includes(
              (ticket.estado || 'abierto').toLowerCase(),
            );

            return (
              <Card
                key={card.id}
                ticketId={ticket.id}
                card={card}
                isDeleting={isDeleting}
                isRecentlyUpdated={isRecentlyUpdated}
                isDraggable={!isLockedByOther && !isDeleting && Boolean(onMoveTicketToColumn)}
                onDragStartCard={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', ticketIdStr);
                  e.dataTransfer.setData(
                    'application/x-coopya-ticket',
                    JSON.stringify({ id: ticketIdStr, fromColumn: column.id }),
                  );
                }}
                onClick={() => onEditTicket(ticket)}
                onViewMore={() => onViewTicket(ticket)}
                onResolve={
                  onResolveTicket && !isResolved
                    ? () => onResolveTicket(ticket)
                    : undefined
                }
                onDelete={() => onDeleteTicket(ticket)}
              />
            );
          })}

          {!isLoading && tickets.length === 0 && (
            <span className="small text-secondary">
              {showFinished ? 'No hay tickets terminados.' : 'No hay tickets para mostrar.'}
            </span>
          )}
        </div>

        {/* Paginación al pie de la columna (cuando hay más de 1 página) */}
        {totalPages > 1 && (
          <div className="column-pagination-footer mt-auto pt-2 border-top d-flex align-items-center justify-content-between">
            <span className="column-pagination-info">
              {from}&ndash;{to} de {totalTickets}
            </span>

            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="column-pagination-btn"
                disabled={currentPage <= 1 || isLoading}
                onClick={() => onPageChange(currentPage - 1)}
                aria-label="Página anterior"
                title="Página anterior"
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/>
                </svg>
              </button>

              <span className="column-pagination-page-indicator">
                {isLoading ? '…' : `${currentPage} / ${totalPages}`}
              </span>

              <button
                type="button"
                className="column-pagination-btn"
                disabled={currentPage >= totalPages || isLoading}
                onClick={() => onPageChange(currentPage + 1)}
                aria-label="Página siguiente"
                title="Página siguiente"
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
                </svg>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default BoardColumn;
