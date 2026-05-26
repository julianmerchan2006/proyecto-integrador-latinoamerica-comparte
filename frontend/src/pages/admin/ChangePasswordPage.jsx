import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';

export default function ChangePasswordPage() {
  const { changeMyPassword } = useAuth();

  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Estado para capturar el movimiento interactivo 3D sobre la tarjeta
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  const handleMouseMove = (e) => {
    const card = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - card.left;
    const clientY = e.clientY - card.top;
    
    const x = (clientX - card.width / 2) * 0.03;
    const y = (clientY - card.height / 2) * 0.03;
    const rY = ((clientX - card.width / 2) / card.width) * 12;
    const rX = -((clientY - card.height / 2) / card.height) * 12;
    
    setMousePos({ x, y, rX, rY });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0, rX: 0, rY: 0 });
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      await changeMyPassword(form.currentPassword, form.newPassword);
      setMessage('Contraseña actualizada correctamente');
      setForm({
        currentPassword: '',
        newPassword: ''
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cambiar contraseña');
    } finally {
      setLoading(false);
    }
  }

  // Determina el estado visual para inyectar al CSS
  const getSecurityStatus = () => {
    if (message) return 'success';
    if (error) return 'error';
    return 'normal';
  };

  return (
    <div className="dashboard-wrapper">
      {/* Mensajes flash */}
      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {message}
          <button type="button" className="btn-close" onClick={() => setMessage('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      {/* Hero / Header */}
      <div className="dashboard-hero mb-4">
        <div>
          <span className="dashboard-label">🔐 Seguridad</span>
          <h1>Cambiar contraseña</h1>
          <p>Actualiza tu contraseña de acceso al sistema.</p>
        </div>
        <div className="dashboard-hero-icon">
          <i className="bi bi-shield-lock" />
        </div>
      </div>

      {/* CONTENEDOR DE LA TARJETA CON PERSPECTIVA 3D */}
      <div style={{ perspective: '1000px' }} className="security-card-container">
        <div 
          className="card border-0 security-interactive-card"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          data-security-status={getSecurityStatus()}
          style={{
            transform: `rotateX(${mousePos.rX}deg) rotateY(${mousePos.rY}deg)`
          }}
        >
          {/* Fondo tecnológico integrado en la tarjeta */}
          <div className="card-crypto-bg" aria-hidden="true">
            <div className="crypto-glow-backdrop" />
            <div className="crypto-map-overlay" />
            <div className="crypto-radar" />
            
            <svg className="crypto-connections" viewBox="0 0 400 400">
              <path d="M 50,100 L 180,250" className="crypto-stream stream-1" />
              <path d="M 350,80 L 220,280" className="crypto-stream stream-2" />
            </svg>
          </div>

          <div className="card-body position-relative" style={{ zIndex: 2 }}>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Contraseña actual</label>
                <input
                  className="form-control"
                  type="password"
                  name="currentPassword"
                  value={form.currentPassword}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Nueva contraseña</label>
                <input
                  className="form-control"
                  type="password"
                  name="newPassword"
                  value={form.newPassword}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                />
                <small className="form-hint d-block mt-1">
                  La contraseña debe tener al menos 6 caracteres.
                </small>
              </div>

              <div className="mt-4">
                <button type="submit" className="btn btn-primary px-4 py-2" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                      Actualizando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-key me-2" />
                      Cambiar contraseña
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}