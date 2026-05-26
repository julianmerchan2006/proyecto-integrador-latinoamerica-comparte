import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import axiosClient from "../../api/axiosClient";
import {
  createTestimonio,
  getTestimonioById,
  updateTestimonio,
  uploadTestimonioFoto,
} from "../../services/testimonioService";

// Configuración global de timeout para todas las peticiones axios
axiosClient.defaults.timeout = 15000; // 15 segundos

export default function TestimonioFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === "superadmin";
  const isAdmin = user?.rol === "admin" || user?.rol === "admin_pais";

  const [paises, setPaises] = useState([]);
  const [form, setForm] = useState({
    pais_id: "",
    nombre: "",
    cargo: "",
    empresa: "",
    contenido: "",
    foto_url: "",
    instagram_url: "",
    facebook_url: "",
    estado: "borrador",
    destacado: false,
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const isMounted = useRef(true);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleMouseMoveHero = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const x = (clientX - rect.width / 2) * 0.03;
    const y = (clientY - rect.height / 2) * 0.03;
    const rY = ((clientX - rect.width / 2) / rect.width) * 6;
    const rX = -((clientY - rect.height / 2) / rect.height) * 6;
    setMousePos({ x, y, rX, rY });
  };

  const handleMouseLeaveHero = () => {
    setMousePos({ x: 0, y: 0, rX: 0, rY: 0 });
  };

  // Carga inicial de países y testimonio (si edición)
  useEffect(() => {
    let isActive = true;

    const fetchData = async () => {
      setLoadingData(true);
      try {
        const paisesRes = await axiosClient.get("/paises");
        let paisesData = paisesRes.data;
        if (!isSuperAdmin && user?.pais_id) {
          paisesData = paisesData.filter((p) => p.id === user.pais_id);
        }
        if (isActive) setPaises(paisesData);

        if (isEdit) {
          const testimonio = await getTestimonioById(id);
          if (isActive) {
            setForm({
              pais_id: testimonio.pais?.id ? String(testimonio.pais.id) : "",
              nombre: testimonio.nombre || "",
              cargo: testimonio.cargo || "",
              empresa: testimonio.empresa || "",
              contenido: testimonio.contenido || "",
              foto_url: testimonio.foto_url || "",
              instagram_url: testimonio.instagram_url || "",
              facebook_url: testimonio.facebook_url || "",
              estado: testimonio.estado || "borrador",
              destacado: Boolean(testimonio.destacado),
            });
            setPreview(testimonio.foto_url || "");
          }
        } else if (!isSuperAdmin && user?.pais_id && paisesData.length === 1) {
          setForm((prev) => ({ ...prev, pais_id: String(user.pais_id) }));
        }
      } catch (err) {
        if (isActive) {
          console.error("Error loading data:", err);
          setError(
            err.message || "Error al cargar los datos. Verifica tu conexión.",
          );
        }
      } finally {
        if (isActive) setLoadingData(false);
      }
    };

    fetchData();
    return () => {
      isActive = false;
    };
  }, [isEdit, id, isSuperAdmin, user?.pais_id]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (name === "foto_url") setPreview(value);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) {
      setFile(null);
      setPreview(form.foto_url || "");
      return;
    }
    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setForm((prev) => ({ ...prev, foto_url: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setMessage("");
    setError("");
    setSuccess(false);
    setLoading(true);

    // Validaciones
    if (!form.pais_id) {
      setError("Debes seleccionar un país.");
      setLoading(false);
      return;
    }
    if (!form.nombre || !form.contenido) {
      setError("Nombre y contenido son obligatorios.");
      setLoading(false);
      return;
    }
    if (!isEdit && !form.foto_url && !file) {
      setError("Debes proporcionar una URL de foto o subir una imagen.");
      setLoading(false);
      return;
    }

    try {
      const payload = {
        pais_id: Number(form.pais_id),
        nombre: form.nombre,
        cargo: form.cargo || "",
        empresa: form.empresa || "",
        contenido: form.contenido,
        estado: form.estado,
        destacado: form.destacado,
        instagram_url: form.instagram_url || "",
        facebook_url: form.facebook_url || "",
        foto_url: form.foto_url || "",
      };

      let testimonioId = id;
      if (isEdit) {
        await updateTestimonio(id, payload);
      } else {
        const result = await createTestimonio(payload);
        testimonioId = result.testimonio?.id || result.id;
      }

      if (file) {
        await uploadTestimonioFoto(testimonioId, file);
      }

      // Primero apagamos el loading, luego mostramos mensaje
      setLoading(false);
      setSuccess(true);
      setMessage(
        isEdit
          ? "Testimonio actualizado correctamente."
          : "Testimonio creado correctamente.",
      );

      // Esperamos que React renderice el mensaje antes de redirigir
      await new Promise((resolve) => setTimeout(resolve, 2000));

      window.location.href = "/admin/testimonios";
    } catch (err) {
      setLoading(false);
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Error al guardar. Inténtalo de nuevo.";
      setError(msg);
    }
  };

  const handleCancelLoad = () => {
    setLoadingData(false);
    window.location.href = "/admin/testimonios";
  };

  if (loadingData) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando testimonio...</span>
          <button
            onClick={handleCancelLoad}
            className="btn btn-outline-secondary mt-3"
          >
            Cancelar y volver
          </button>
        </div>
      </div>
    );
  }

  const canEditEstado = isSuperAdmin || isAdmin;
  const canEditDestacado = isSuperAdmin || isAdmin;

  return (
    <div className="dashboard-wrapper">
      <style>{`
        [data-theme="light"] .dashboard-hero {
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%) !important;
        }
        [data-theme="light"] .dashboard-hero h1 { color: #0f172a !important; }
        [data-theme="light"] .dashboard-label {
          background: rgba(15, 23, 42, 0.08) !important;
          color: #0f172a !important;
        }
        @keyframes radarSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>

      {message && (
        <div
          className="alert alert-success alert-dismissible fade show mb-4"
          role="alert"
        >
          <i className="bi bi-check-circle-fill me-2" />
          {message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setMessage("")}
          />
          {success && (
            <div className="mt-2">
              <Link
                to="/admin/testimonios"
                className="btn btn-sm btn-outline-success"
              >
                Volver al listado
              </Link>
            </div>
          )}
        </div>
      )}
      {error && (
        <div
          className="alert alert-danger alert-dismissible fade show mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
          <div className="mt-2">
            <button
              onClick={() => window.location.reload()}
              className="btn btn-sm btn-outline-danger"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}

      <div
        className="dashboard-hero mb-4 interactive-hero"
        onMouseMove={handleMouseMoveHero}
        onMouseLeave={handleMouseLeaveHero}
        style={{
          perspective: "1000px",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          className="hero-cyber-mesh"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          <div
            className="hero-glow-backdrop"
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 30% 40%, rgba(139,92,246,0.15), transparent)",
            }}
          />
          <div
            className="hero-map-overlay"
            style={{
              position: "absolute",
              inset: 0,
              transform: `translate(calc(${mousePos.x}px), calc(${mousePos.y}px)) rotateX(${mousePos.rX}deg) rotateY(${mousePos.rY}deg)`,
              background:
                "repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 2px, transparent 2px, transparent 8px)",
              transition: "transform 0.05s linear",
            }}
          />
          <div
            className="hero-radar-pulse"
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: "300px",
              height: "300px",
              transform: "translate(-50%, -50%)",
              borderRadius: "50%",
              background:
                "conic-gradient(from 0deg, rgba(139,92,246,0) 0%, rgba(139,92,246,0.15) 50%, rgba(139,92,246,0) 100%)",
              animation: "radarSpin 8s linear infinite",
            }}
          />
        </div>
        <div
          className="position-relative d-flex justify-content-between align-items-end w-100 flex-wrap gap-3"
          style={{ zIndex: 3 }}
        >
          <div>
            <span className="dashboard-label">
              {isEdit ? "✏️ Modo Edición" : "➕ Modo Creación"}
            </span>
            <h1 className="mb-1">
              {isEdit ? "Editar testimonio" : "Nuevo testimonio"}
            </h1>
            <p className="mb-0 text-muted">
              Gestiona testimonios, cargas multimedia y estados de publicación.
            </p>
          </div>
          <div className="dashboard-hero-icon">
            <i className="bi bi-chat-quote" />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 mb-4">
              <div className="card-body">
                <div className="form-section-header">
                  <div className="form-section-icon purple">
                    <i className="bi bi-person-badge" />
                  </div>
                  <div>
                    <h5 className="form-section-title">Datos personales</h5>
                    <p className="form-section-subtitle">
                      Información del testimonio y su autor.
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
                    >
                      <option value="">Seleccione un país</option>
                      {paises.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                    {!isSuperAdmin && paises.length === 1 && (
                      <small className="form-hint">
                        País asignado según tu perfil.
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
                    <label className="form-label">Cargo</label>
                    <input
                      className="form-control"
                      name="cargo"
                      value={form.cargo}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Empresa</label>
                    <input
                      className="form-control"
                      name="empresa"
                      value={form.empresa}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Contenido *</label>
                    <textarea
                      className="form-control"
                      name="contenido"
                      rows="6"
                      value={form.contenido}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="card border-0 mb-4">
              <div className="card-body">
                <div className="form-section-header">
                  <div className="form-section-icon blue">
                    <i className="bi bi-image" />
                  </div>
                  <div>
                    <h5 className="form-section-title">
                      Imagen y redes sociales
                    </h5>
                    <p className="form-section-subtitle">
                      Foto del autor y enlaces a perfiles sociales.
                    </p>
                  </div>
                </div>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">URL de foto</label>
                    <input
                      className="form-control"
                      name="foto_url"
                      value={form.foto_url}
                      onChange={handleChange}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Subir foto</label>
                    <input
                      className="form-control"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">
                      <i className="bi bi-instagram me-1" /> Instagram
                    </label>
                    <input
                      className="form-control"
                      name="instagram_url"
                      value={form.instagram_url}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">
                      <i className="bi bi-facebook me-1" /> Facebook
                    </label>
                    <input
                      className="form-control"
                      name="facebook_url"
                      value={form.facebook_url}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                {preview && (
                  <div className="mt-3">
                    <label className="form-label">Vista previa</label>
                    <div>
                      <img
                        src={preview}
                        alt="Preview"
                        style={{
                          width: "120px",
                          height: "120px",
                          objectFit: "cover",
                          borderRadius: "12px",
                          border: "1px solid var(--card-border)",
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div
              className="sticky-sidebar"
              style={{
                position: "sticky",
                top: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "1.5rem",
              }}
            >
              <div className="card border-0">
                <div className="card-body">
                  <h5 className="form-section-title mb-3">Publicación</h5>
                  <div className="mb-3">
                    <label className="form-label">Estado</label>
                    <select
                      className="form-select"
                      name="estado"
                      value={form.estado}
                      onChange={handleChange}
                      disabled={!canEditEstado}
                    >
                      <option value="borrador">Borrador</option>
                      <option value="publicado">Publicado</option>
                      <option value="despublicado">Despublicado</option>
                    </select>
                  </div>
                  <div className="mb-4">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        role="switch"
                        name="destacado"
                        checked={form.destacado}
                        onChange={handleChange}
                        id="destacado"
                        disabled={!canEditDestacado}
                      />
                      <label className="form-check-label" htmlFor="destacado">
                        Destacar testimonio
                      </label>
                    </div>
                  </div>
                  <div className="estado-indicator">
                    <span className="estado-indicator-label">
                      Estado actual:
                    </span>
                    <span
                      className={`status-badge ${form.estado === "publicado" ? "status-published" : form.estado === "despublicado" ? "status-unpublished" : "status-draft"}`}
                    >
                      {form.estado === "publicado"
                        ? "Publicado"
                        : form.estado === "despublicado"
                          ? "Despublicado"
                          : "Borrador"}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary w-100 mt-4"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Guardando...
                      </>
                    ) : (
                      <>
                        <i
                          className={`bi ${isEdit ? "bi-check-circle" : "bi-plus-circle"} me-2`}
                        />
                        {isEdit ? "Actualizar testimonio" : "Crear testimonio"}
                      </>
                    )}
                  </button>
                  <Link
                    to="/admin/testimonios"
                    className="btn btn-outline-secondary w-100 mt-2"
                  >
                    Cancelar
                  </Link>
                </div>
              </div>
              <div className="form-tips-card">
                <div className="form-tips-icon">
                  <i className="bi bi-lightbulb" />
                </div>
                <h6 className="form-tips-title">Consejos</h6>
                <ul className="form-tips-list">
                  <li>El nombre y contenido son obligatorios.</li>
                  <li>La foto mejora la credibilidad del testimonio.</li>
                  <li>Puedes destacar los testimonios más relevantes.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
