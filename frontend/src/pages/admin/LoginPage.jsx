import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { logoPrincipal } from "../../assets/logos/index.js";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [blockedSeconds, setBlockedSeconds] = useState(0);

  // Estado para las coordenadas de movimiento interactivo en el fondo
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  const [toast, setToast] = useState({
    show: false,
    type: "danger",
    message: "",
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!toast.show) return;
    const timer = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast.show]);

  useEffect(() => {
    if (blockedSeconds <= 0) return;
    const timer = setInterval(() => {
      setBlockedSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFailedAttempts(0);
          setForm({ username: "", password: "" });
          closeToast();
          window.location.reload();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [blockedSeconds]);

  // Manejador del movimiento del mouse para el fondo interactivo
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

  function showToast(message, type = "danger") {
    setToast({ show: true, type, message });
  }

  function closeToast() {
    setToast((prev) => ({ ...prev, show: false }));
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === "username") {
      setFailedAttempts(0);
      setBlockedSeconds(0);
      closeToast();
    }
  }

  function getBlockedSecondsFromMessage(message) {
    const match = message.match(/(\d+)\s*segundos/i);
    return match ? Number(match[1]) : 10;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (blockedSeconds > 0) {
      showToast(`Cuenta bloqueada temporalmente. Intenta en ${blockedSeconds} segundo(s).`, "warning");
      return;
    }
    setLoading(true);
    try {
      await login(form.username, form.password);
      setFailedAttempts(0);
      setBlockedSeconds(0);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      const backendMessage = err.response?.data?.error || "Error al iniciar sesión";
      if (backendMessage.includes("bloqueada temporalmente")) {
        const seconds = getBlockedSecondsFromMessage(backendMessage);
        setBlockedSeconds(seconds);
        setFailedAttempts(3);
        showToast(`Cuenta bloqueada temporalmente. Intenta nuevamente en ${seconds} segundo(s).`, "warning");
        return;
      }
      if (backendMessage.includes("Usuario o contraseña incorrectos")) {
        setFailedAttempts((prev) => {
          const next = Math.min(prev + 1, 3);
          const remaining = Math.max(3 - next, 0);
          if (next >= 3) {
            setBlockedSeconds(10);
            showToast("Has alcanzado el máximo de 3 intentos. Intenta nuevamente en 10 segundos.", "warning");
          } else {
            showToast(`Usuario o contraseña incorrectos. Te quedan ${remaining} intento(s).`, "danger");
          }
          return next;
        });
        return;
      }
      showToast(backendMessage, "danger");
    } finally {
      setLoading(false);
    }
  }

  const isBlocked = blockedSeconds > 0;

  return (
    <div 
      className="login-container" 
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      data-login-status={isBlocked ? "blocked" : "normal"}
    >
      {/* FONDO INTERACTIVO DE RED MULTIPAÍS */}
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
          
          {/* Nodos de red distribuidos en el login */}
          <div className="login-node node-1" />
          <div className="login-node node-2" />
          <div className="login-node node-3" />

          {/* Enlaces de flujos de datos de red */}
          <svg className="login-map-connections" viewBox="0 0 800 800">
            <path d="M 350,280 L 420,450" className="login-stream stream-1" />
            <path d="M 420,450 L 390,600" className="login-stream stream-2" />
          </svg>
        </div>
      </div>

      {toast.show && (
        <div className="toast-notification">
          <div className={`alert alert-${toast.type} alert-dismissible shadow`} role="alert">
            <strong>{toast.type === "warning" ? "Atención" : "Error"}</strong>
            <div>{toast.message}</div>
            <button type="button" className="btn-close" onClick={closeToast} aria-label="Cerrar" />
          </div>
        </div>
      )}

      <div className="login-card">
        <Link to="/" className="login-back-link">← Volver al portal</Link>

        <div className="login-logo">
          <img src={logoPrincipal} alt="CMS Multipaís" />
        </div>

        <h2 className="login-title">Ingreso CMS</h2>
        <p className="login-subtitle">Accede con tu usuario asignado.</p>

        {failedAttempts > 0 && !isBlocked && (
          <div className="alert alert-info py-2 text-center">Intentos fallidos: {failedAttempts} de 3</div>
        )}

        {isBlocked && (
          <div className="alert alert-warning py-2 text-center">
            Cuenta bloqueada temporalmente. Intenta nuevamente en <strong>{blockedSeconds}</strong> segundo(s).
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Usuario</label>
            <input
              type="text"
              name="username"
              className="form-control"
              value={form.username}
              onChange={handleChange}
              placeholder="usuario"
              disabled={isBlocked}
              required
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck="false"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Contraseña</label>
            <input
              type="password"
              name="password"
              className="form-control"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              disabled={isBlocked}
              required
              autoComplete="new-password"
            />
          </div>

          <button className="btn btn-primary w-100 py-2.5 fw-bold" disabled={loading || isBlocked}>
            {isBlocked ? `Bloqueado ${blockedSeconds}s` : loading ? "Ingresando..." : "Ingresar"}
          </button>

          <div className="text-center mt-3">
            <Link to="/admin/forgot-password" className="forgot-link">¿Olvidaste tu contraseña?</Link>
          </div>
        </form>
      </div>
    </div>
  );
}