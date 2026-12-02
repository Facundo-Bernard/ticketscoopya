import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../HEADER/Header';
import { authService } from '../../SERVICES/authService';
import requesterService from '../../SERVICES/requesterService';
import reminderService from '../../SERVICES/reminderService';
import { AccessCodesModal, OperadoresModal, useOperadoresManager } from '../USUARIOS';
import { ColumnasModal, useColumnasManager } from '../COLUMNAS';

export interface MenuHeaderProps {
  showFinished: boolean;
  isLoading: boolean;
  onToggleHistory: () => void;
}

export const MenuHeader: React.FC<MenuHeaderProps> = ({
  showFinished,
  isLoading,
  onToggleHistory,
}) => {
  const user = authService.getUser();
  const isAdmin = authService.isAdmin();
  const canAccessReminders = authService.hasRemindersAccess();
  const [isOperatorsOpen, setIsOperatorsOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [isAccessCodesOpen, setIsAccessCodesOpen] = useState(false);
  const [pendingCodesCount, setPendingCodesCount] = useState(0);
  const [activeRemindersCount, setActiveRemindersCount] = useState(0);
  const operators = useOperadoresManager();
  const columnsManager = useColumnasManager();

  const refreshPendingCodesCount = useCallback(async () => {
    if (!user) return;
    try {
      const list = await requesterService.listAccessCodes();
      setPendingCodesCount(list.filter((c) => c.estado === 'pendiente').length);
    } catch {
      // Ignorar si no está autenticado o fallo temporal
    }
  }, [user]);

  const refreshActiveRemindersCount = useCallback(async () => {
    if (!user || !canAccessReminders) return;
    try {
      const list = await reminderService.listReminders();
      setActiveRemindersCount(
        list.filter((r) => r.estado === 'pendiente' && r.alertaActiva).length,
      );
    } catch {
      // Ignorar fallos temporales
    }
  }, [user, canAccessReminders]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.resolve().then(async () => {
      if (active) {
        await Promise.all([refreshPendingCodesCount(), refreshActiveRemindersCount()]);
      }
    });

    const handleCodeEvent = () => {
      void refreshPendingCodesCount();
    };
    const handleReminderEvent = () => {
      void refreshActiveRemindersCount();
    };
    window.addEventListener('tickets:requester_code_updated', handleCodeEvent);
    window.addEventListener('tickets:reminders_updated', handleReminderEvent);
    window.addEventListener('tickets:reminder_fired', handleReminderEvent);
    return () => {
      active = false;
      window.removeEventListener('tickets:requester_code_updated', handleCodeEvent);
      window.removeEventListener('tickets:reminders_updated', handleReminderEvent);
      window.removeEventListener('tickets:reminder_fired', handleReminderEvent);
    };
  }, [user, refreshPendingCodesCount, refreshActiveRemindersCount]);

  const handleOpenOperators = () => {
    operators.resetForm();
    setIsOperatorsOpen(true);
    void operators.loadUsers();
  };

  const handleCloseOperators = () => {
    setIsOperatorsOpen(false);
    operators.resetForm();
  };

  const handleOpenColumns = () => {
    columnsManager.resetForm();
    setIsColumnsOpen(true);
    void columnsManager.loadColumns();
  };

  const handleCloseColumns = () => {
    setIsColumnsOpen(false);
    columnsManager.resetForm();
  };

  return (
    <>
      <Header subtitle="Mesa de Ayuda y Gestión de Tickets" className="mb-0">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className={`btn btn-sm px-3 fw-medium ${showFinished ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
            onClick={onToggleHistory}
            disabled={isLoading}
          >
            {isLoading
              ? 'Cargando…'
              : showFinished
                ? '← Ver Tablero Activo'
                : 'Ver Historial'}
          </button>

          {user && (
            <>
              {canAccessReminders && (
                <Link
                  to="/recordatorios"
                  className="btn btn-sm btn-outline-secondary px-3 fw-medium d-inline-flex align-items-center gap-1"
                  title="Apartado de recordatorios programados y feriados"
                >
                  <span>Recordatorios</span>
                  {activeRemindersCount > 0 && (
                    <span
                      className="badge rounded-pill"
                      style={{
                        fontSize: '10px',
                        backgroundColor: 'var(--coopya-red)',
                        color: '#ffffff',
                      }}
                    >
                      {activeRemindersCount}
                    </span>
                  )}
                </Link>
              )}

              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3 fw-medium d-inline-flex align-items-center gap-1"
                onClick={() => setIsAccessCodesOpen(true)}
                title="Códigos temporales de historial para solicitantes"
              >
                <span>Códigos</span>
                {pendingCodesCount > 0 && (
                  <span
                    className="badge rounded-pill"
                    style={{
                      fontSize: '10px',
                      backgroundColor: 'var(--coopya-red)',
                      color: '#ffffff',
                    }}
                  >
                    {pendingCodesCount}
                  </span>
                )}
              </button>
            </>
          )}

          {isAdmin && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3 fw-medium"
                onClick={handleOpenColumns}
              >
                Columnas
              </button>
              <button
                type="button"
                className="btn btn-sm btn-coopya-red px-3"
                onClick={handleOpenOperators}
              >
                Operadores
              </button>
            </>
          )}

          {user && (
            <div className="d-flex align-items-center gap-2 border-start ps-2 ms-1">
              <span
                className="badge bg-light text-dark border px-2 py-1 text-truncate d-none d-md-inline"
                style={{ maxWidth: '160px', fontSize: '11.5px' }}
                title={user.email || (user.coopya_username ? `@${user.coopya_username}` : '')}
              >
                👤 {user.nombre || user.coopya_username || user.email}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger px-2 py-1 fw-medium"
                style={{ fontSize: '12px' }}
                onClick={() => authService.logout()}
                title="Cerrar sesión"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </Header>

      {user && (
        <AccessCodesModal
          isOpen={isAccessCodesOpen}
          onClose={() => setIsAccessCodesOpen(false)}
          onCodesChanged={setPendingCodesCount}
        />
      )}

      {isAdmin && (
        <>
          <ColumnasModal
            isOpen={isColumnsOpen}
            columns={columnsManager.columns}
            isLoading={columnsManager.isLoading}
            isSaving={columnsManager.isSaving}
            editingColumn={columnsManager.editingColumn}
            confirmDeleteId={columnsManager.confirmDeleteId}
            form={columnsManager.form}
            onClose={handleCloseColumns}
            onChangeForm={columnsManager.setForm}
            onSubmit={columnsManager.handleSubmit}
            onStartEdit={columnsManager.startEdit}
            onCancelEdit={columnsManager.resetForm}
            onToggleVisible={columnsManager.handleToggleVisible}
            onMove={columnsManager.handleMove}
            onRequestDelete={columnsManager.setConfirmDeleteId}
            onConfirmDelete={columnsManager.handleDelete}
          />

          <OperadoresModal
            isOpen={isOperatorsOpen}
            users={operators.users}
            currentUsername={operators.currentUsername}
            isLoading={operators.isLoading}
            loadError={operators.loadError}
            isSaving={operators.isSaving}
            editingUser={operators.editingUser}
            confirmDeleteId={operators.confirmDeleteId}
            form={operators.form}
            onClose={handleCloseOperators}
            onChangeForm={operators.setForm}
            onSubmit={operators.handleSubmit}
            onStartEdit={operators.startEdit}
            onCancelEdit={operators.resetForm}
            onToggleActive={operators.handleToggleActive}
            onRequestDelete={operators.setConfirmDeleteId}
            onConfirmDelete={operators.handleDelete}
          />
        </>
      )}
    </>
  );
};

export default MenuHeader;
