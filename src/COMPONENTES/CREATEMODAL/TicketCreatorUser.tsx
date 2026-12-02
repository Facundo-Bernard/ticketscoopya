import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from 'react-bootstrap';
import { toast } from 'sonner';
import Header from '../HEADER/Header';
import { useTicketForm } from './useTicketForm';
import { TicketFormCampos, TicketFormImagenes, TicketFormFooter } from '../COMPONENTESFORM';
import { CoopyaRequesterLoginModal, MisSolicitudesPanel } from '../PORTAL';
import { useRequesterTickets } from '../../hooks/useRequesterTickets';
import { SparklesIcon } from '../COMUN/Icons';

type PortalTab = 'crear' | 'mis-solicitudes';
const HISTORY_ANNOUNCEMENT_KEY = 'coopya_history_announcement_v1_seen';

function readAnnouncementSeen(): boolean {
  try {
    return localStorage.getItem(HISTORY_ANNOUNCEMENT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function TicketCreatorUser() {
  const [activeTab, setActiveTab] = useState<PortalTab>('crear');
  const [hasSeenAnnouncement, setHasSeenAnnouncement] = useState<boolean>(readAnnouncementSeen);
  const [isCoopyaLoginOpen, setIsCoopyaLoginOpen] = useState<boolean>(false);
  const requester = useRequesterTickets();

  const markAnnouncementSeen = useCallback(() => {
    try {
      localStorage.setItem(HISTORY_ANNOUNCEMENT_KEY, 'true');
    } catch {
      // Ignorar si Storage no está disponible
    }
    setHasSeenAnnouncement(true);
    toast.dismiss('portal-history-announcement');
  }, []);

  const openMisSolicitudes = useCallback(() => {
    markAnnouncementSeen();
    setActiveTab('mis-solicitudes');
  }, [markAnnouncementSeen]);

  const handleTicketCreated = useCallback(() => {
    void requester.refresh();
    requester.reconnectStream();
  }, [requester]);

  const {
    ticketData,
    isSubmitting,
    errorMessage,
    successMessage,
    hasStoredEmail,
    handleInputChange,
    handleImageUpload,
    handleRemoveImage,
    resetForm,
    handleSubmit
  } = useTicketForm({
    isUser: true,
    lockedEmail: requester.linkedEmail,
    linkedCoopyaUsername: requester.linkedCoopyaUsername,
    onSuccess: handleTicketCreated,
  });

  const trackingId = successMessage ? successMessage.split(':').pop()?.trim() : null;

  // Anunciar la nueva sección de seguimiento (una única vez hasta que el usuario la descarte o la visite)
  useEffect(() => {
    if (hasSeenAnnouncement || successMessage || activeTab === 'mis-solicitudes') return;

    localStorage.removeItem('coopya_attachment_announcement_v1');

    const timer = setTimeout(() => {
      toast(
        <div className="d-flex align-items-start gap-3 w-100">
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: '#dbeafe',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              color: 'var(--coopya-navy)',
              marginTop: '2px',
            }}
          >
            <SparklesIcon size={17} />
          </div>

          <div className="flex-grow-1 min-w-0">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <span
                className="badge rounded-pill px-2 py-1"
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.4px',
                  backgroundColor: 'var(--coopya-navy)',
                  color: '#ffffff',
                }}
              >
                NUEVA FUNCIÓN
              </span>
              <span className="fw-bold" style={{ color: 'var(--coopya-navy)' }}>
                Seguí tus solicitudes
              </span>
            </div>

            <div className="mb-2 lh-sm" style={{ fontSize: '12.5px', color: '#1e3a8a' }}>
              Ahora podés ver el historial de los tickets que enviaste y consultar en qué estado se encuentran.
            </div>

            <div className="d-flex align-items-center gap-2 mt-2">
              <button
                type="button"
                className="btn btn-sm px-3 py-1 fw-semibold"
                style={{
                  fontSize: '12px',
                  backgroundColor: 'var(--coopya-navy)',
                  color: '#ffffff',
                  borderColor: 'var(--coopya-navy)',
                  borderRadius: '6px',
                }}
                onClick={openMisSolicitudes}
              >
                Ir a Mis Solicitudes
              </button>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none px-2 py-1 fw-medium"
                style={{ fontSize: '12px', color: '#475569' }}
                onClick={markAnnouncementSeen}
              >
                Entendido
              </button>
            </div>
          </div>
        </div>,
        {
          id: 'portal-history-announcement',
          style: {
            backgroundColor: '#eff6ff',
            borderColor: '#bfdbfe',
            color: 'var(--coopya-navy)',
            boxShadow: '0 10px 26px -4px rgba(0, 43, 94, 0.16)',
            padding: '14px 16px',
          },
          duration: 18000,
        },
      );
    }, 500);

    return () => clearTimeout(timer);
  }, [hasSeenAnnouncement, successMessage, activeTab, openMisSolicitudes, markAnnouncementSeen]);

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Header subtitle="Portal de Solicitudes y Mesa de Ayuda" className="mb-0">
        <div className="d-flex align-items-center flex-wrap gap-2">
          <button
            type="button"
            className={`btn btn-sm px-3 py-1 fw-semibold ${activeTab === 'crear' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
            style={{ fontSize: '12px' }}
            onClick={() => setActiveTab('crear')}
          >
            + Nuevo Problema
          </button>
          <button
            type="button"
            className={`btn btn-sm px-3 py-1 fw-semibold d-inline-flex align-items-center gap-2 ${activeTab === 'mis-solicitudes' ? 'btn-coopya-red' : 'btn-outline-secondary'}`}
            style={{ fontSize: '12px' }}
            onClick={openMisSolicitudes}
          >
            <span>Mis Solicitudes</span>
            {!hasSeenAnnouncement && (
              <span
                className="badge rounded-pill"
                style={{
                  fontSize: '10px',
                  backgroundColor: 'var(--coopya-navy)',
                  color: '#ffffff',
                }}
              >
                Nuevo
              </span>
            )}
            {requester.tickets.length > 0 && (
              <span
                className={`badge rounded-pill ${activeTab === 'mis-solicitudes' ? 'bg-white text-danger' : 'bg-secondary text-white'}`}
                style={{ fontSize: '10.5px' }}
              >
                {requester.tickets.length}
              </span>
            )}
          </button>
          <Link
            to="/login"
            className="btn btn-sm btn-outline-secondary px-3 py-1 fw-medium"
            style={{ fontSize: '12px' }}
          >
            🔒 Acceso Operadores
          </Link>
        </div>
      </Header>

      {/* Contenido Principal */}
      <main className="flex-grow-1 py-4 py-md-5">
        <div className="container portal-container px-3">
          {activeTab === 'mis-solicitudes' ? (
            <MisSolicitudesPanel
              tickets={requester.tickets}
              linkedEmail={requester.linkedEmail}
              linkedCoopyaUsername={requester.linkedCoopyaUsername}
              isLoading={requester.isLoading}
              error={requester.error}
              onRefresh={requester.refresh}
              onRequestCode={requester.requestCode}
              onVerifyCode={requester.verifyCode}
              onOpenCoopyaLogin={() => setIsCoopyaLoginOpen(true)}
              onUnlinkHistory={async () => {
                await requester.unlinkHistory();
                resetForm();
              }}
            />
          ) : successMessage ? (
            /* Pantalla de Éxito aislada sin redirección */
            <div className="portal-success-card">
              <div className="portal-success-icon-box">✓</div>
              <h3 className="fw-bold mb-2 text-dark">¡Solicitud Enviada con Éxito!</h3>
              <p className="text-secondary mb-4">
                Hemos registrado el problema en nuestro sistema. El equipo técnico lo revisará y te contactará a la brevedad.
              </p>

              {trackingId && (
                <div className="mb-4">
                  <span className="d-block text-muted small mb-1">Identificador de seguimiento:</span>
                  <span className="portal-tracking-badge">{trackingId}</span>
                </div>
              )}

              <p className="small text-muted mb-4">
                Podrás seguir el avance de tu solicitud en tiempo real desde la pestaña <strong>Mis Solicitudes</strong>.
              </p>

              <div className="d-flex flex-wrap justify-content-center gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary px-4 py-2 fw-semibold"
                  onClick={() => {
                    resetForm();
                    setActiveTab('mis-solicitudes');
                  }}
                >
                  Ver mis solicitudes
                </button>
                <button
                  type="button"
                  className="btn btn-coopya-red px-4 py-2 fw-semibold"
                  onClick={() => resetForm()}
                >
                  + Enviar otra solicitud
                </button>
              </div>
            </div>
          ) : (
            /* Formulario de Creación */
            <div className="portal-card">
              <div className="p-4 border-bottom bg-white">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <div>
                    <h4 className="mb-1 fw-bold text-dark">Nuevo Problema</h4>
                    <p className="text-secondary small mb-0">
                      Completa los siguientes campos para que el equipo técnico pueda atender tu solicitud.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4">
                {errorMessage && (
                  <Alert variant="danger" dismissible>
                    {errorMessage}
                  </Alert>
                )}

                <form onSubmit={handleSubmit}>
                  {/* Campo trampa invisible anti-bot (Honeypot) */}
                  <div style={{ opacity: 0, position: 'absolute', top: 0, left: 0, height: 0, width: 0, zIndex: -1, pointerEvents: 'none' }}>
                    <input
                      type="text"
                      name="hp_company_field"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      value={ticketData.hp_company_field || ''}
                      onChange={handleInputChange}
                    />
                  </div>

                  <TicketFormCampos
                    formData={ticketData}
                    onChange={handleInputChange}
                    isSaving={isSubmitting}
                    showAsignar={false}
                    showColumna={false}
                    showEstado={false}
                    showEmail={true}
                    hasStoredEmail={hasStoredEmail}
                    linkedCoopyaUsername={requester.linkedCoopyaUsername}
                    onOpenCoopyaLogin={() => setIsCoopyaLoginOpen(true)}
                    showPrioridad={false}
                  />

                  <TicketFormImagenes
                    imagenes={ticketData.imagenes}
                    onAdd={handleImageUpload}
                    onRemove={handleRemoveImage}
                    isSaving={isSubmitting}
                  />

                  <TicketFormFooter
                    onCancel={resetForm}
                    isSaving={isSubmitting}
                    submitLabel="Enviar Ticket"
                    cancelLabel="Limpiar campos"
                  />
                </form>
              </div>
            </div>
          )}
        </div>
      </main>

      <CoopyaRequesterLoginModal
        isOpen={isCoopyaLoginOpen}
        onClose={() => setIsCoopyaLoginOpen(false)}
        onLogin={async (u, p) => {
          const session = await requester.loginCoopya(u, p);
          toast.success(`Sesión vinculada con CoopYa (@${session.linkedCoopyaUsername || u}).`);
          return session;
        }}
      />
    </div>
  );
}

export default TicketCreatorUser;
