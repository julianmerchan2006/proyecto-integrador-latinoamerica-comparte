import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';

export default function ProfilePage() {
  const { user, updateMyProfile } = useAuth();

  const [form, setForm] = useState({
    nombre: user?.nombre || '',
    apellido: user?.apellido || '',
    email: user?.email || ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const hasChanges =
    form.nombre !== (user?.nombre || '') ||
    form.apellido !== (user?.apellido || '') ||
    form.email !== (user?.email || '');

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!hasChanges) {
      setMessage('No hay cambios para guardar');
      return;
    }

    setLoading(true);
    try {
      await updateMyProfile(form);
      setMessage('Perfil actualizado correctamente');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al actualizar perfil');
    } finally {
      setLoading(false);
    }
  }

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
          <span className="dashboard-label">👤 Mi cuenta</span>
          <h1>Mi perfil</h1>
          <p>Actualiza tus datos personales y de contacto.</p>
        </div>
        <div className="dashboard-hero-icon">
          <i className="bi bi-person-circle" />
        </div>
      </div>

      {/* Formulario */}
      <div className="card border-0">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Nombre</label>
                <input
                  className="form-control"
                  name="nombre"
                  value={form.nombre}
                  onChange={handleChange}
                  placeholder="Tu nombre"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Apellido</label>
                <input
                  className="form-control"
                  name="apellido"
                  value={form.apellido}
                  onChange={handleChange}
                  placeholder="Tu apellido"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Correo electrónico</label>
                <input
                  className="form-control"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="correo@ejemplo.com"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Usuario</label>
                <input
                  className="form-control"
                  value={user?.username || ''}
                  disabled
                  style={{ backgroundColor: 'var(--card-border)', cursor: 'not-allowed' }}
                />
                <small className="form-hint">
                  El nombre de usuario no puede modificarse. Contacta al administrador si necesitas cambiarlo.
                </small>
              </div>
            </div>

            <div className="mt-4 d-flex gap-2">
              <button type="submit" className="btn btn-primary" disabled={loading || !hasChanges}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <i className="bi bi-save me-2" />
                    Guardar cambios
                  </>
                )}
              </button>
              {!hasChanges && !loading && (
                <span className="text-muted align-self-center small">
                  No hay cambios pendientes
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}