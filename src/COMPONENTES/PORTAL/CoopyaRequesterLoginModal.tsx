import React, { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-bootstrap';

export interface CoopyaRequesterLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (usuario: string, password: string) => Promise<unknown>;
}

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

export const CoopyaRequesterLoginModal: React.FC<CoopyaRequesterLoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
}) => {
  const backdropMouseDownRef = useRef(false);
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario.trim() || !password) {
      setErrorMsg('Completá tu usuario y contraseña de CoopYa.');
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await onLogin(usuario.trim(), password);
      setUsuario('');
      setPassword('');
      onClose();
    } catch (err) {
      setErrorMsg(getApiError(err, 'Usuario o contraseña de CoopYa incorrectos.'));
    } finally {
      setIsSubmitting(false);
    }
  };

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
        if (started && e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '420px' }}>
        <div className="modal-content rounded-4 shadow-lg overflow-hidden modal-top-accent">
          <div className="modal-header d-flex justify-content-between align-items-center py-3 bg-white">
            <div>
              <h6 className="modal-title fw-bold mb-0 text-dark">
                Iniciar sesión con CoopYa Central
              </h6>
              <small className="text-muted">
                Vinculá tu usuario para cargar y ver todas tus solicitudes
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Cerrar"
            />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)}>
            <div className="modal-body p-4 d-flex flex-column gap-3">
              {errorMsg && (
                <Alert variant="danger" dismissible onClose={() => setErrorMsg(null)} className="py-2 small mb-0">
                  {errorMsg}
                </Alert>
              )}

              <div>
                <label className="form-label small fw-semibold mb-1" htmlFor="portal-coopya-user">
                  Usuario de CoopYa
                </label>
                <input
                  id="portal-coopya-user"
                  type="text"
                  className="form-control"
                  placeholder="Tu usuario del sistema central"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  disabled={isSubmitting}
                  autoFocus
                  required
                />
              </div>

              <div>
                <label className="form-label small fw-semibold mb-1" htmlFor="portal-coopya-pass">
                  Contraseña
                </label>
                <input
                  id="portal-coopya-pass"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <div className="modal-footer bg-white py-2 d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-coopya-red px-4"
                disabled={isSubmitting || !usuario.trim() || !password}
              >
                {isSubmitting ? 'Verificando…' : 'Iniciar sesión'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CoopyaRequesterLoginModal;
