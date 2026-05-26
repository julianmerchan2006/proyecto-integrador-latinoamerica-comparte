import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function ForgotPasswordPage() {
  const { getSecurityQuestion, forgotPassword } = useAuth();

  const [step, setStep] = useState(1);
  const [username, setUsername] = useState('');
  const [pregunta, setPregunta] = useState('');

  const [form, setForm] = useState({
    respuesta: '',
    newPassword: ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Estado para las coordenadas del fondo dinámico interactivo
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  const handleMouseMove = (e) => {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    
    const x = (clientX - innerWidth / 2) * 0.02;
    const y = (clientY - innerHeight / 2) * 0.02;
    const rY = ((clientX - innerWidth / 2) / innerWidth) * 10;
    const rX = -((clientY - innerHeight / 2) / innerHeight) * 10;
    
    setMousePos({ x, y, rX, rY });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0, rX: 0, rY: 0 });
  };

  async function handleGetQuestion(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await getSecurityQuestion(username);
      setPregunta(response.pregunta_seguridad);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo consultar la pregunta');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  }

  async function handleRecoverPassword(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await forgotPassword(username, form.respuesta, form.newPassword);
      setMessage('Contraseña restaurada correctamente. Ya puedes iniciar sesión.');
      setForm({
        respuesta: '',
        newPassword: ''
      });
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo restaurar la contraseña');
    } finally {
      setLoading(false);
    }
  }

  // Define dinámicamente el estado para inyectar las variantes de color reactivas del CSS
  const getPageStatus = () => {
    if (message) return 'success';
    if (error) return 'error';
    return 'normal';
  };

  return (
    <div 
      className="login-container"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      data-login-status={getPageStatus()}
    >
      {/* MAPA DE RED REELÉCTRICO INTERACTIVO */}
      <div className="login-bg-wrapper" style={{ perspective: '1000px' }}>
        <div 
          className="login-map-interactive"
          style={{
            transform: `translate(calc(-50% + ${mousePos.x}px), calc(-50% + ${mousePos.y}px)) 
                        rotateX(${mousePos.rX}deg) rotateY(${mousePos.rY}deg)`
          }}
        >
          <div className="login-map-glow-backdrop" />
          <div className="login-map-overlay" />
          <div className="login-map-radar" />
          
          <div className="login-node node-1" />
          <div className="login-node node-2" />
          <div className="login-node node-3" />

          <svg className="login-map-connections" viewBox="0 0 800 800">
            <path d="M 350,280 L 420,450" className="login-stream stream-1" />
            <path d="M 420,450 L 390,600" className="login-stream stream-2" />
          </svg>
        </div>
      </div>

      <div className="login-card">
        <Link to="/admin/login" className="login-back-link">
          ← Volver al login
        </Link>

        <h2 className="login-title mt-2">Recuperar contraseña</h2>
        <p className="login-subtitle">
          Consulta tu pregunta de seguridad para restaurar el acceso.
        </p>

        {message && <div className="alert alert-success py-2 text-center shadow-sm">{message}</div>}
        {error && <div className="alert alert-danger py-2 text-center shadow-sm">{error}</div>}

        {step === 1 && (
          <form onSubmit={handleGetQuestion}>
            <div className="mb-3">
              <label className="form-label">Usuario</label>
              <input
                className="form-control"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Ingresa tu usuario"
                required
                autoComplete="off"
              />
            </div>

            <button className="btn btn-primary w-100 py-2.5 fw-bold" disabled={loading}>
              {loading ? 'Consultando...' : 'Consultar pregunta'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleRecoverPassword}>
            <div className="alert alert-info py-2.5 border-0 shadow-sm mb-3">
              <strong className="d-block text-uppercase small opacity-75">Pregunta de seguridad:</strong>
              <span className="fs-6">{pregunta}</span>
            </div>

            <div className="mb-3">
              <label className="form-label">Respuesta</label>
              <input
                className="form-control"
                name="respuesta"
                value={form.respuesta}
                onChange={handleChange}
                placeholder="Escribe tu respuesta"
                required
                autoComplete="off"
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
                placeholder="••••••••"
                required
              />
            </div>

            <button className="btn btn-primary w-100 py-2.5 fw-bold" disabled={loading}>
              {loading ? 'Restaurando...' : 'Restaurar contraseña'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}