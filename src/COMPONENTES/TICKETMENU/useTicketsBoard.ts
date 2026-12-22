import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'sonner'
import {
  checkTicketLock,
  deleteTicket,
  fetchColumnTickets,
  fetchAllColumns,
  lockTicket,
  markTicketAsDeleting,
  markTicketAsRead,
  markTicketAsUpdated,
  removeTicketFromStream,
  saveTicket,
  saveTicketWithImages,
  unlockTicket,
  unmarkTicketAsDeleting,
} from '../../REDUX/ticketsSlice'
import type { AppDispatch, RootState } from '../../REDUX/store'
import { fetchColumns } from '../../REDUX/columnsSlice'
import { TICKET_COLUMNS, type Ticket } from '../../TYPES'
import type { TicketImageChanges } from '../../SERVICES/ticketService'
import { getOperatorIdentity } from '../../UTILS/storageUtils'
import { useModal } from '../../hooks/useModal'
import { useTicketStream } from '../../hooks/useTicketStream'
import { useTicketFilters, TICKETS_PER_COLUMN } from './FILTROS'

export interface TicketModalData {
  ticket: Ticket
  isEditing?: boolean
}

export function useTicketsBoard() {
  const [showFinished, setShowFinished] = useState(false)

  const {
    filters,
    filtersOpen,
    activeCount: filterCount,
    isPending: isFilterPending,
    handleChange: handleFilterChange,
    handleApply: handleFilterApply,
    clearFilters,
    toggleFiltersOpen,
  } = useTicketFilters(showFinished)

  const { items: tickets, byColumn, status, error, locks } = useSelector((state: RootState) => state.tickets)
  const { items: rawColumns, status: columnsStatus } = useSelector((state: RootState) => state.columns)
  const allColumns = rawColumns.length > 0 ? rawColumns : TICKET_COLUMNS
  const visibleColumns = allColumns.filter((col) => col.visible)
  const dispatch = useDispatch<AppDispatch>()
  const [isDeleting, setIsDeleting] = useState(false)
  const myEmail = (getOperatorIdentity() || '').toLowerCase()
  const resyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const triggerSilentResync = useCallback(() => {
    dispatch(
      fetchAllColumns({
        filters,
        incluirResueltos: showFinished,
        pageSize: TICKETS_PER_COLUMN,
        silent: true,
      }),
    )
  }, [dispatch, filters, showFinished])

  const scheduleSilentResync = useCallback(() => {
    if (resyncTimerRef.current) {
      clearTimeout(resyncTimerRef.current)
    }
    resyncTimerRef.current = setTimeout(() => {
      resyncTimerRef.current = null
      triggerSilentResync()
    }, 250)
  }, [triggerSilentResync])

  useEffect(() => {
    return () => {
      if (resyncTimerRef.current) {
        clearTimeout(resyncTimerRef.current)
      }
    }
  }, [])

  const handleStreamTicketEvent = useCallback(
    (_kind: 'created' | 'updated', ticket: Ticket) => {
      const estado = (ticket.estado || 'abierto').toLowerCase()
      const isFinishedTicket = estado === 'resuelto' || estado === 'cerrado'
      const matchesView = showFinished ? isFinishedTicket : !isFinishedTicket

      if (!matchesView) {
        dispatch(removeTicketFromStream({ id: ticket.id }))
        scheduleSilentResync()
        return
      }

      const anyColNotOnFirstPage = Object.values(byColumn).some((c) => c.page > 1)
      if (filterCount > 0 || anyColNotOnFirstPage) {
        scheduleSilentResync()
      }
    },
    [showFinished, filterCount, byColumn, dispatch, scheduleSilentResync],
  )

  useTicketStream({
    onResync: triggerSilentResync,
    onTicketEvent: handleStreamTicketEvent,
  })

  const handleColumnPageChange = (columna: number, newPage: number) => {
    dispatch(
      fetchColumnTickets({
        columna,
        page: newPage,
        pageSize: TICKETS_PER_COLUMN,
        filters,
        incluirResueltos: showFinished,
      }),
    )
  }

  const detailModal = useModal<TicketModalData>()
  const createModal = useModal<number>()
  const deleteModal = useModal<Ticket>()

  const handleOpenTicket = async (ticket: Ticket, isEditing: boolean = false) => {
    if (ticket.leido === false) {
      dispatch(markTicketAsRead(ticket.id))
    }

    const lockStatus = await dispatch(checkTicketLock(ticket.id)).unwrap()
    const isLocked = Boolean(
      lockStatus.bloqueado &&
      lockStatus.usuario &&
      lockStatus.usuario.toLowerCase() !== myEmail,
    )

    detailModal.openModal({
      ticket: { ...ticket, leido: true },
      isEditing: isEditing && !isLocked,
    })
  }

  const handleRequestDelete = (ticket: Ticket) => {
    const lock = locks[String(ticket.id)]
    if (lock?.usuario && lock.usuario.toLowerCase() !== myEmail) {
      toast.error(`No se puede eliminar el ticket porque está siendo editado por ${lock.usuario}.`)
      return
    }
    deleteModal.openModal(ticket)
  }

  const handleLockTicket = async (ticket: Ticket): Promise<boolean> => {
    try {
      await dispatch(lockTicket({ ticketId: ticket.id, usuario: myEmail || 'Operador' })).unwrap()
      return true
    } catch (error) {
      console.error('No se pudo bloquear el ticket:', error)
      return false
    }
  }

  const handleUnlockTicket = async (ticket: Ticket): Promise<void> => {
    try {
      await dispatch(unlockTicket({ ticketId: ticket.id, usuario: myEmail || 'Operador' })).unwrap()
    } catch (error) {
      console.error('No se pudo desbloquear el ticket:', error)
    }
  }

  useEffect(() => {
    if (columnsStatus === 'idle') {
      dispatch(fetchColumns())
    }
  }, [dispatch, columnsStatus])

  useEffect(() => {
    if (
      status === 'idle' &&
      (columnsStatus === 'succeeded' || columnsStatus === 'failed')
    ) {
      // Tablero activo: consulta cada columna visible una vez cargada la configuración
      dispatch(fetchAllColumns({ filters, incluirResueltos: false, pageSize: TICKETS_PER_COLUMN }))
    }
  }, [dispatch, status, columnsStatus, filters])

  useEffect(() => {
    if (status === 'idle' || columnsStatus !== 'succeeded') return
    for (const col of visibleColumns) {
      if (!byColumn[col.id]) {
        dispatch(
          fetchColumnTickets({
            columna: col.id,
            page: 1,
            pageSize: TICKETS_PER_COLUMN,
            filters,
            incluirResueltos: showFinished,
            silent: true,
          }),
        )
      }
    }
  }, [dispatch, status, columnsStatus, visibleColumns, byColumn, filters, showFinished])

  const handleTicketCreated = () => {
    createModal.closeModal()
    dispatch(fetchAllColumns({ filters, incluirResueltos: showFinished, pageSize: TICKETS_PER_COLUMN }))
  }

  const handleTicketUpdated = async (updatedTicket: Ticket, imageChanges?: TicketImageChanges) => {
    dispatch(markTicketAsUpdated(updatedTicket.id))
    if (imageChanges) {
      await dispatch(saveTicketWithImages({ ticket: updatedTicket, imageChanges })).unwrap()
    } else {
      await dispatch(saveTicket(updatedTicket)).unwrap()
    }
    dispatch(fetchAllColumns({ filters, incluirResueltos: showFinished, pageSize: TICKETS_PER_COLUMN }))
  }

  const ensureTicketUnlockedForAction = async (ticket: Ticket, actionLabel: string): Promise<boolean> => {
    const localLock = locks[String(ticket.id)]
    if (localLock?.usuario && localLock.usuario.toLowerCase() !== myEmail) {
      toast.error(`No se puede ${actionLabel}: está siendo editado por ${localLock.usuario}.`)
      return false
    }

    try {
      const lockStatus = await dispatch(checkTicketLock(ticket.id)).unwrap()
      if (
        lockStatus.bloqueado &&
        lockStatus.usuario &&
        lockStatus.usuario.toLowerCase() !== myEmail
      ) {
        toast.error(`No se puede ${actionLabel}: está siendo editado por ${lockStatus.usuario}.`)
        return false
      }
    } catch {
      // Si falla la consulta de bloqueo puntual, el backend igual validará al guardar
    }

    return true
  }

  const handleMoveTicketToColumn = async (ticketId: string, targetColumnId: number) => {
    const draggedTicket =
      Object.values(byColumn)
        .flatMap((col) => col.items)
        .find((t) => String(t.id) === String(ticketId)) ??
      tickets.find((t) => String(t.id) === String(ticketId))

    if (!draggedTicket) return
    const currentCol = Number(draggedTicket.columnId ?? draggedTicket.columna ?? 1)
    if (currentCol === targetColumnId) return

    const canProceed = await ensureTicketUnlockedForAction(draggedTicket, 'mover el ticket')
    if (!canProceed) return

    try {
      dispatch(markTicketAsUpdated(draggedTicket.id))
      await dispatch(
        saveTicket({
          ...draggedTicket,
          columna: targetColumnId,
          columnId: targetColumnId,
        }),
      ).unwrap()
      dispatch(
        fetchAllColumns({
          filters,
          incluirResueltos: showFinished,
          pageSize: TICKETS_PER_COLUMN,
          silent: true,
        }),
      )
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'No se pudo mover el ticket de columna.')
    }
  }

  const handleResolveTicket = async (ticket: Ticket) => {
    const currentEstado = (ticket.estado || 'abierto').toLowerCase()
    if (currentEstado === 'resuelto' || currentEstado === 'cerrado') return

    const canProceed = await ensureTicketUnlockedForAction(ticket, 'resolver el ticket')
    if (!canProceed) return

    try {
      dispatch(markTicketAsUpdated(ticket.id))
      await dispatch(
        saveTicket({
          ...ticket,
          estado: 'resuelto',
        }),
      ).unwrap()
      toast.success(`Ticket ${ticket.identificador || `#${ticket.id}`} marcado como resuelto.`)
      dispatch(
        fetchAllColumns({
          filters,
          incluirResueltos: showFinished,
          pageSize: TICKETS_PER_COLUMN,
          silent: true,
        }),
      )
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'No se pudo marcar el ticket como resuelto.')
    }
  }

  useEffect(() => {
    const handleStreamDeleted = (e: Event) => {
      const customEvent = e as CustomEvent<{ ticketId: string }>
      const deletedId = customEvent.detail?.ticketId
      if (deletedId && String(deletedId) !== String(deleteModal.selectedData?.id)) {
        dispatch(
          fetchAllColumns({
            filters,
            incluirResueltos: showFinished,
            pageSize: TICKETS_PER_COLUMN,
            silent: true,
          }),
        )
      }
    }
    window.addEventListener('tickets:deleted_from_stream', handleStreamDeleted)
    return () => window.removeEventListener('tickets:deleted_from_stream', handleStreamDeleted)
  }, [dispatch, filters, showFinished, deleteModal.selectedData])

  const handleConfirmDelete = async () => {
    const ticketToDelete = deleteModal.selectedData
    if (!ticketToDelete) return

    const ticketId = ticketToDelete.id
    const targetCol = Number(ticketToDelete.columnId ?? ticketToDelete.columna ?? 1)
    const lock = locks[String(ticketId)]
    if (lock?.usuario && lock.usuario.toLowerCase() !== myEmail) {
      toast.error(`No se puede eliminar el ticket porque está siendo editado por ${lock.usuario}.`)
      deleteModal.closeModal()
      return
    }

    dispatch(markTicketAsDeleting(ticketId))
    deleteModal.closeModal()

    try {
      setIsDeleting(true)
      await dispatch(deleteTicket(ticketId)).unwrap()

      // Calcular la página adecuada para la columna afectada
      const colState = byColumn[targetCol]
      const currentPage = colState?.page || 1
      const remainingTotal = Math.max(0, (colState?.total || 1) - 1)
      const maxPage = Math.max(1, Math.ceil(remainingTotal / TICKETS_PER_COLUMN))
      const targetPage = Math.min(currentPage, maxPage)

      // Rellenar de forma silenciosa la columna afectada para ocupar el 4to espacio
      await dispatch(
        fetchColumnTickets({
          columna: targetCol,
          page: targetPage,
          pageSize: TICKETS_PER_COLUMN,
          filters,
          incluirResueltos: showFinished,
          silent: true,
        }),
      )
    } catch (error: unknown) {
      console.error('Error al eliminar ticket:', error)
      dispatch(unmarkTicketAsDeleting(ticketId))
      toast.error(typeof error === 'string'
        ? error
        : 'Error al eliminar el ticket. Es posible que esté siendo editado por otro usuario.')
    } finally {
      setIsDeleting(false)
    }
  }

  const visibleTickets = showFinished
    ? tickets.filter((ticket) => ['resuelto', 'cerrado'].includes((ticket.estado || 'abierto').toLowerCase()))
    : tickets.filter((ticket) => !['resuelto', 'cerrado'].includes((ticket.estado || 'abierto').toLowerCase()))

  const ticketToDelete = deleteModal.selectedData
  const deleteLock = ticketToDelete ? locks[String(ticketToDelete.id)] : null
  const isDeleteLocked = Boolean(
    deleteLock?.usuario && deleteLock.usuario.toLowerCase() !== myEmail,
  )
  const detailModalData = detailModal.selectedData
  const selectedTicket = detailModalData?.ticket
    ? tickets.find((ticket) => String(ticket.id) === String(detailModalData.ticket.id)) ?? detailModalData.ticket
    : null

  return {
    visibleTickets,
    status,
    error,
    showFinished,
    // filtros
    filters,
    filtersOpen,
    filterCount,
    isFilterPending,
    handleFilterChange,
    handleFilterApply,
    clearFilters,
    toggleFiltersOpen,
    byColumn,
    columns: visibleColumns,
    onColumnPageChange: handleColumnPageChange,
    toggleHistory: () => {
        const nextShowFinished = !showFinished
        setShowFinished(nextShowFinished)
        dispatch(fetchAllColumns({ filters, incluirResueltos: nextShowFinished, pageSize: TICKETS_PER_COLUMN, resetPage: true }))
      },
    detailModal,
    createModal,
    deleteModal,
    selectedTicket,
    ticketToDelete,
    isDeleting,
    isDeleteLocked,
    deleteLock,
    handleOpenTicket,
    handleRequestDelete,
    handleLockTicket,
    handleUnlockTicket,
    handleTicketCreated,
    handleTicketUpdated,
    handleMoveTicketToColumn,
    handleResolveTicket,
    handleConfirmDelete,
  }
}

export default useTicketsBoard
