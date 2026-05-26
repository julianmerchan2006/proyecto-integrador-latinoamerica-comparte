import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import {
  getSolicitudById,
  updateSolicitud,
} from "../../services/solicitudService";
import axiosClient from "../../api/axiosClient";

export default function SolicitudFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === "superadmin";
  const isAdmin = user?.rol === "admin" || user?.rol === "admin_pais";

  const [paises, setPaises] = useState([]);
  const [form, setForm] = useState({
    pais_id: "",
    nombre: "",
    correo: "",
    telefono: "",
    finalidad: "",
    mensaje: "",
    estado: "pendiente",
    observaciones_admin: "",
  });
  const [metadata, setMetadata] = useState({
    created_at: "",
    updated_at: "",
    fecha_gestion: "",
    gestionado_por: null,
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  const isMounted = useRef(true);
  const timeoutRef = useRef(null);

useEffect(() => {
  const timer = timeoutRef.current;
  return () => {
    if (timer) clearTimeout(timer);
  };
}, []);

  const canEditPais = isSuperAdmin;
  const canEditEstado = isSuperAdmin || isAdmin;
  const canEditObservaciones = isSuperAdmin || isAdmin;

  // ── UN SOLO useEffect que carga países + solicitud ──
  useEffect(() => {
    let isActive = true;

    async function fetchAll() {
      try {
        setLoadingData(true);
        setError("");

        // 1. Cargar países
        const paisesRes = await axiosClient.get("/paises");
        let paisesData = paisesRes.data;
        if (!isSuperAdmin && user?.pais_id) {
          paisesData = paisesData.filter((p) => p.id === user.pais_id);
        }
        if (isActive) setPaises(paisesData);

        // 2. Cargar solicitud
        const data = await getSolicitudById(id);
        if (isActive) {
          setForm({
            pais_id: data.pais?.id || "",
            nombre: data.nombre || "",
            correo: data.correo || "",
            telefono: data.telefono || "",
            finalidad: data.finalidad || "",
            mensaje: data.mensaje || "",
            estado: data.estado || "pendiente",
            observaciones_admin: data.observaciones_admin || "",
          });
          setMetadata({
            created_at: data.created_at || "",
            updated_at: data.updated_at || "",
            fecha_gestion: data.fecha_gestion || "",
            gestionado_por: data.gestionado_por || null,
          });
        }
      } catch (err) {
        console.error("Error cargando solicitud:", err);
        if (isActive) {
          setError(
            err.response?.data?.error ||
              `Error ${err.response?.status || ""}: no se pudo cargar la solicitud`,
          );
        }
      } finally {
        if (isActive) setLoadingData(false);
      }
    }

    fetchAll();
    return () => {
      isActive = false;
    };
  }, [id, isSuperAdmin, user?.pais_id]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function formatDate(value) {
    if (!value) return "Sin información";
    return new Date(value).toLocaleString();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const payload = { ...form, pais_id: Number(form.pais_id) };
      await updateSolicitud(id, payload);

      setLoading(false);
      setMessage("Solicitud actualizada correctamente");

      await new Promise((resolve) => setTimeout(resolve, 2000));
      if (isMounted.current) navigate("/admin/solicitudes");
    } catch (err) {
      setLoading(false);
      if (isMounted.current) {
        setError(err.response?.data?.error || "Error al actualizar solicitud");
      }
    }
  }

  function handleMouseMoveHero(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    setMousePos({
      x: (clientX - rect.width / 2) * 0.03,
      y: (clientY - rect.height / 2) * 0.03,
      rY: ((clientX - rect.width / 2) / rect.width) * 6,
      rX: -((clientY - rect.height / 2) / rect.height) * 6,
    });
  }

  function handleMouseLeaveHero() {
    setMousePos({ x: 0, y: 0, rX: 0, rY: 0 });
  }

  const estadoConfig = {
    pendiente: { cls: "status-warning", label: "Pendiente" },
    en_proceso: { cls: "status-draft", label: "En proceso" },
    gestionada: { cls: "status-published", label: "Gestionada" },
    cerrada: { cls: "status-unpublished", label: "Cerrada" },
  };

  if (loadingData) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando solicitud...</span>
        </div>
      </div>
    );
  }

  if (error && !form.nombre) {
    return (
      <div className="dashboard-wrapper">
        <div className="alert alert-danger mt-4">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
        </div>
        <Link
          to="/admin/solicitudes"
          className="btn btn-outline-secondary mt-3"
        >
          <i className="bi bi-arrow-left me-2" />
          Volver a solicitudes
        </Link>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      <style>{`
        [data-theme="light"] .dashboard-hero h1,
        [data-theme="light"] .dashboard-hero p { color: #1a0533 !important; }
        [data-theme="light"] .dashboard-label {
          color: #1a0533 !important;
          background: rgba(26,5,51,0.08) !important;
        }
        @keyframes radarSpin {
          from { transform: translate(-50%,-50%) rotate(0deg); }
          to   { transform: translate(-50%,-50%) rotate(360deg); }
        }
      `}</style>

      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4">
          <i className="bi bi-check-circle-fill me-2" />
          {message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setMessage("")}
          />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {/* HERO */}
      <div
        className="dashboard-hero mb-4"
        onMouseMove={handleMouseMoveHero}
        onMouseLeave={handleMouseLeaveHero}
        style={{
          perspective: "1000px",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 30% 40%, rgba(139,92,246,0.15), transparent)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `translate(${mousePos.x}px,${mousePos.y}px) rotateX(${mousePos.rX}deg) rotateY(${mousePos.rY}deg)`,
              background:
                "repeating-linear-gradient(45deg,rgba(255,255,255,0.02) 0px,rgba(255,255,255,0.02) 2px,transparent 2px,transparent 8px)",
              transition: "transform 0.05s linear",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: "300px",
              height: "300px",
              transform: "translate(-50%,-50%)",
              borderRadius: "50%",
              background:
                "conic-gradient(from 0deg,rgba(139,92,246,0) 0%,rgba(139,92,246,0.15) 50%,rgba(139,92,246,0) 100%)",
              animation: "radarSpin 8s linear infinite",
            }}
          />
        </div>
        <div
          className="position-relative d-flex justify-content-between align-items-end w-100 flex-wrap gap-3"
          style={{ zIndex: 3 }}
        >
          <div>
            <span className="dashboard-label">✏️ Edición</span>
            <h1 className="mb-1">Editar solicitud</h1>
            <p className="mb-0" style={{ color: "rgba(255,255,255,0.75)" }}>
              Revisa y actualiza la información de la solicitud de contacto.
            </p>
          </div>
          <div className="dashboard-hero-icon">
            <i className="bi bi-envelope-paper" />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          {/* COLUMNA PRINCIPAL */}
          <div className="col-lg-8">
            <div className="card border-0 mb-4">
              <div className="card-body">
                <div className="form-section-header">
                  <div className="form-section-icon purple">
                    <i className="bi bi-person-badge" />
                  </div>
                  <div>
                    <h5 className="form-section-title">
                      Datos del solicitante
                    </h5>
                    <p className="form-section-subtitle">
                      Información personal y de contacto.
                    </p>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">País *</label>
                    <select
                      className="form-select"
                      name="pais_id"
                      value={form.pais_id}
                      onChange={handleChange}
                      required
                      disabled={!canEditPais}
                    >
                      <option value="">Seleccione un país</option>
                      {paises.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                    {!canEditPais && (
                      <small className="form-hint">
                        No puedes cambiar el país asignado.
                      </small>
                    )}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Nombre completo *</label>
                    <input
                      className="form-control"
                      name="nombre"
                      value={form.nombre}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Correo electrónico *</label>
                    <input
                      className="form-control"
                      type="email"
                      name="correo"
                      value={form.correo}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Teléfono *</label>
                    <input
                      className="form-control"
                      name="telefono"
                      value={form.telefono}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label">Finalidad *</label>
                    <select
                      className="form-select"
                      name="finalidad"
                      value={form.finalidad}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Seleccione una finalidad</option>
                      <option value="Servicio">Servicio</option>
                      <option value="Programa EDIFICA">Programa EDIFICA</option>
                      <option value="Shows y conferencias">
                        Shows y conferencias
                      </option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label">Mensaje</label>
                    <textarea
                      className="form-control"
                      name="mensaje"
                      rows="5"
                      value={form.mensaje}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            </div>

            {(canEditEstado || canEditObservaciones) && (
              <div className="card border-0 mb-4">
                <div className="card-body">
                  <div className="form-section-header">
                    <div className="form-section-icon orange">
                      <i className="bi bi-clipboard-check" />
                    </div>
                    <div>
                      <h5 className="form-section-title">
                        Gestión administrativa
                      </h5>
                      <p className="form-section-subtitle">
                        Estado y observaciones internas.
                      </p>
                    </div>
                  </div>

                  <div className="row g-3">
                    {canEditEstado && (
                      <div className="col-md-6">
                        <label className="form-label">Estado</label>
                        <select
                          className="form-select"
                          name="estado"
                          value={form.estado}
                          onChange={handleChange}
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="en_proceso">En proceso</option>
                          <option value="gestionada">Gestionada</option>
                          <option value="cerrada">Cerrada</option>
                        </select>
                      </div>
                    )}
                    {canEditObservaciones && (
                      <div className="col-12">
                        <label className="form-label">
                          Observaciones administrativas
                        </label>
                        <textarea
                          className="form-control"
                          name="observaciones_admin"
                          rows="4"
                          value={form.observaciones_admin}
                          onChange={handleChange}
                          placeholder="Notas internas, seguimiento, etc."
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COLUMNA LATERAL */}
          <div className="col-lg-4">
            <div className="card border-0 mb-4">
              <div className="card-body">
                <h5 className="form-section-title mb-3">Resumen</h5>
                <div className="mb-3">
                  <small className="form-hint d-block mb-1">
                    Estado actual
                  </small>
                  <span
                    className={`status-badge ${estadoConfig[form.estado]?.cls}`}
                  >
                    {estadoConfig[form.estado]?.label}
                  </span>
                </div>
                <div className="mb-3">
                  <small className="form-hint d-block mb-1">Finalidad</small>
                  <strong style={{ color: "var(--text-primary)" }}>
                    {form.finalidad || "Sin finalidad"}
                  </strong>
                </div>
                <div className="mb-3">
                  <small className="form-hint d-block mb-1">Correo</small>
                  <strong style={{ color: "var(--text-primary)" }}>
                    {form.correo}
                  </strong>
                </div>
                <div>
                  <small className="form-hint d-block mb-1">Teléfono</small>
                  <strong style={{ color: "var(--text-primary)" }}>
                    {form.telefono}
                  </strong>
                </div>
              </div>
            </div>

            <div className="card border-0 mb-4">
              <div className="card-body">
                <h5 className="form-section-title mb-3">Trazabilidad</h5>
                {[
                  { label: "Creada", value: formatDate(metadata.created_at) },
                  {
                    label: "Actualizada",
                    value: formatDate(metadata.updated_at),
                  },
                  {
                    label: "Fecha de gestión",
                    value: formatDate(metadata.fecha_gestion),
                  },
                  {
                    label: "Gestionado por",
                    value: metadata.gestionado_por
                      ? `${metadata.gestionado_por.nombre || ""} ${metadata.gestionado_por.apellido || ""}`.trim()
                      : "Sin gestor",
                  },
                ].map((item, i) => (
                  <div key={i} className={i < 3 ? "mb-3" : ""}>
                    <small className="form-hint d-block mb-1">
                      {item.label}
                    </small>
                    <strong
                      style={{
                        color: "var(--text-primary)",
                        fontSize: "0.88rem",
                      }}
                    >
                      {item.value}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-tips-card mb-4">
              <div className="form-tips-icon">
                <i className="bi bi-info-circle" />
              </div>
              <h6 className="form-tips-title">Información</h6>
              <ul className="form-tips-list">
                <li>Los campos marcados con * son obligatorios.</li>
                <li>Cambia el estado según avance la gestión.</li>
                <li>Las observaciones son solo para administradores.</li>
              </ul>
            </div>

            <div className="card border-0">
              <div className="card-body">
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-circle me-2" />
                      Guardar cambios
                    </>
                  )}
                </button>
                <Link
                  to="/admin/solicitudes"
                  className="btn btn-outline-secondary w-100 mt-2"
                >
                  Cancelar
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
