import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteNoticia,
  getNoticias,
  updateNoticiaEstado,
} from "../../services/noticiaService";
import { useAuth } from "../../hooks/useAuth";

const ITEMS_PER_PAGE = 5;

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (value === 0) return;
    let start = 0;
    const step = Math.ceil(value / (800 / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{display}</span>;
}

export default function NoticiasPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === "superadmin";
  const isAdmin = user?.rol === "admin" || user?.rol === "admin_pais";
  const paisId = user?.pais_id;

  const [noticias, setNoticias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("");
  const [paisFilter, setPaisFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState({ show: false, noticia: null });
  const [imagePreview, setImagePreview] = useState({ show: false, url: "", title: "" });

  // Estado para el hero interactivo
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  // Función única de carga de datos
  const loadNoticias = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getNoticias();
      let filtered = data;
      if (!isSuperAdmin && paisId) {
        filtered = data.filter(n => n.pais?.id === paisId);
      }
      setNoticias(filtered);
    } catch (err) {
      setError(err.response?.data?.error || "Error al cargar noticias");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, paisId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadNoticias();
  }, [loadNoticias]);

  // Países disponibles para el filtro (solo superadmin)
  const paisesDisponibles = useMemo(() => {
    if (!isSuperAdmin) return [];
    const map = new Map();
    noticias.forEach((n) => {
      if (n.pais?.id) map.set(n.pais.id, n.pais);
    });
    return Array.from(map.values());
  }, [noticias, isSuperAdmin]);

  const filteredNoticias = useMemo(() => {
    return noticias.filter((n) => {
      const q = search.toLowerCase().trim();
      return (
        (!q ||
          n.titulo?.toLowerCase().includes(q) ||
          n.slug?.toLowerCase().includes(q)) &&
        (!estadoFilter || n.estado === estadoFilter) &&
        (!isSuperAdmin || !paisFilter || Number(n.pais?.id) === Number(paisFilter))
      );
    });
  }, [noticias, search, estadoFilter, paisFilter, isSuperAdmin]);

  const totalPages = Math.ceil(filteredNoticias.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const s = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredNoticias.slice(s, s + ITEMS_PER_PAGE);
  }, [filteredNoticias, currentPage]);

  const counts = useMemo(() => ({
    total: noticias.length,
    publicadas: noticias.filter((n) => n.estado === "publicado").length,
    borradores: noticias.filter((n) => n.estado === "borrador").length,
    despublicadas: noticias.filter((n) => n.estado === "despublicado").length,
  }), [noticias]);

  function clearFilters() {
    setSearch("");
    setEstadoFilter("");
    setPaisFilter("");
    setCurrentPage(1);
  }

  function getEstadoBadge(estado) {
    if (estado === "publicado") return "status-badge status-published";
    if (estado === "despublicado") return "status-badge status-unpublished";
    return "status-badge status-draft";
  }

  function getEstadoLabel(estado) {
    if (estado === "publicado") return "Publicado";
    if (estado === "despublicado") return "Despublicado";
    return "Borrador";
  }

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const x = (clientX - rect.width / 2) * 0.04;
    const y = (clientY - rect.height / 2) * 0.04;
    const rY = ((clientX - rect.width / 2) / rect.width) * 8;
    const rX = -((clientY - rect.height / 2) / rect.height) * 8;
    setMousePos({ x, y, rX, rY });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0, rX: 0, rY: 0 });
  };

  async function handleCambiarEstado(id, estado) {
    setMessage("");
    setError("");
    try {
      await updateNoticiaEstado(id, estado);
      setMessage("Estado actualizado correctamente");
      await loadNoticias();
    } catch (err) {
      setError(err.response?.data?.error || "Error al cambiar estado");
    }
  }

  async function confirmDelete() {
    if (!deleteModal.noticia) return;
    setMessage("");
    setError("");
    try {
      await deleteNoticia(deleteModal.noticia.id);
      setMessage("Noticia eliminada correctamente");
      setDeleteModal({ show: false, noticia: null });
      await loadNoticias();
    } catch (err) {
      setError(err.response?.data?.error || "Error al eliminar");
    }
  }

  const canDelete = isSuperAdmin || isAdmin;
  const canCreate = true; // Todos los autenticados pueden crear
  const canChangeState = true; // Todos pueden cambiar estado (ajústalo si quieres restringir)

  const metricCards = [
    { label: "Total noticias", value: counts.total, icon: "bi-newspaper", color: "purple" },
    { label: "Publicadas", value: counts.publicadas, icon: "bi-check-circle-fill", color: "green" },
    { label: "Borradores", value: counts.borradores, icon: "bi-pencil-square", color: "orange" },
    { label: "Despublicadas", value: counts.despublicadas, icon: "bi-eye-slash-fill", color: "blue" },
  ];

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando noticias...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {/* Estilos para modo claro (mejora contraste) */}
      <style>{`
        [data-theme="light"] .dashboard-hero {
          background: linear-gradient(135deg, #eef2f7 0%, #dfe7f2 100%) !important;
          border: 1px solid rgba(0, 0, 0, 0.08) !important;
        }
        [data-theme="light"] .dashboard-hero h1 {
          color: #1e293b !important;
        }
        [data-theme="light"] .dashboard-hero p {
          color: #475569 !important;
        }
        [data-theme="light"] .dashboard-label {
          background: rgba(30, 41, 59, 0.08) !important;
          color: #0f172a !important;
        }
        @keyframes radarSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>

      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {message}
          <button type="button" className="btn-close" onClick={() => setMessage("")} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button type="button" className="btn-close" onClick={() => setError("")} />
        </div>
      )}

      {/* HERO INTERACTIVO */}
      <div
        className="dashboard-hero mb-4 interactive-hero"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ perspective: "1000px", overflow: "hidden", position: "relative" }}
      >
        <div className="hero-cyber-mesh" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div className="hero-glow-backdrop" style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 30% 40%, rgba(139,92,246,0.15), transparent)" }} />
          <div
            className="hero-map-overlay"
            style={{
              position: "absolute",
              inset: 0,
              transform: `translate(calc(${mousePos.x}px), calc(${mousePos.y}px)) rotateX(${mousePos.rX}deg) rotateY(${mousePos.rY}deg)`,
              background: "repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 2px, transparent 2px, transparent 8px)",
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
              background: "conic-gradient(from 0deg, rgba(139,92,246,0) 0%, rgba(139,92,246,0.15) 50%, rgba(139,92,246,0) 100%)",
              animation: "radarSpin 8s linear infinite",
            }}
          />
        </div>
        <div className="position-relative d-flex justify-content-between align-items-end w-100 flex-wrap gap-3" style={{ zIndex: 3 }}>
          <div>
            <span className="dashboard-label">📰 Módulo Global</span>
            <h1 className="mb-1">Gestión de Noticias</h1>
            <p className="mb-0 text-muted">Administra las publicaciones, estados y segmentación territorial del CMS multipaís.</p>
          </div>
          {canCreate && (
            <Link to="/admin/noticias/create" className="btn btn-primary px-4 py-2 fw-bold">
              <i className="bi bi-plus-circle me-2" /> Nueva noticia
            </Link>
          )}
        </div>
      </div>

      {/* Tarjetas métricas */}
      <div className="row g-3 mb-4">
        {metricCards.map((card, i) => (
          <div key={i} className="col-sm-6 col-md-3">
            <div className="dashboard-card">
              <div className={`dashboard-card-icon ${card.color}`}>
                <i className={`bi ${card.icon}`} />
              </div>
              <small className="text-uppercase">{card.label}</small>
              <h3 className="my-1"><AnimatedNumber value={card.value} /></h3>
              <span>publicaciones</span>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="card border-0 mb-4 shadow-sm">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label className="form-label small fw-bold text-muted">Buscar por título</label>
              <div className="input-group">
                <span className="input-group-text bg-transparent border-end-0">
                  <i className="bi bi-search" />
                </span>
                <input
                  className="form-control border-start-0"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                  placeholder="Escribe palabras clave..."
                />
              </div>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold text-muted">Estado</label>
              <select
                className="form-select"
                value={estadoFilter}
                onChange={(e) => { setEstadoFilter(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Todos los estados</option>
                <option value="borrador">Borrador</option>
                <option value="publicado">Publicado</option>
                <option value="despublicado">Despublicado</option>
              </select>
            </div>
            {isSuperAdmin && (
              <div className="col-md-3">
                <label className="form-label small fw-bold text-muted">País</label>
                <select
                  className="form-select"
                  value={paisFilter}
                  onChange={(e) => { setPaisFilter(e.target.value); setCurrentPage(1); }}
                >
                  <option value="">Todos</option>
                  {paisesDisponibles.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={isSuperAdmin ? "col-md-2" : "col-md-5"}>
              <button className="btn btn-outline-secondary w-100" onClick={clearFilters}>
                <i className="bi bi-arrow-counterclockwise me-1" /> Limpiar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de noticias */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
            <span className="table-info-text text-muted">
              Mostrando <strong>{paginated.length}</strong> de <strong>{filteredNoticias.length}</strong> registros
            </span>
            <span className="badge bg-secondary-subtle text-secondary px-3 py-2 rounded-pill">
              Página {currentPage} de {totalPages}
            </span>
          </div>

          {filteredNoticias.length === 0 ? (
            <div className="empty-state text-center py-5">
              <i className="bi bi-folder-x fs-1 text-muted mb-3" />
              <h5>Sin resultados</h5>
              <p>No hay noticias que coincidan con los filtros.</p>
              <button className="btn btn-sm btn-outline-primary" onClick={clearFilters}>Limpiar filtros</button>
            </div>
          ) : (
            <>
              <div className="modern-table-wrapper">
                <table className="modern-table align-middle">
                  <thead>
                    <tr>
                      <th style={{ width: "80px" }}>Imagen</th>
                      <th>Noticia</th>
                      <th>País</th>
                      <th>Estado</th>
                      <th>Autor</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((noticia) => (
                      <tr key={noticia.id}>
                        <td>
                          {noticia.imagen_principal_url ? (
                            <button
                              className="image-preview-button border-0 p-0 rounded overflow-hidden"
                              style={{ width: "56px", height: "42px" }}
                              onClick={() => setImagePreview({ show: true, url: noticia.imagen_principal_url, title: noticia.titulo })}
                            >
                              <img src={noticia.imagen_principal_url} alt={noticia.titulo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            </button>
                          ) : (
                            <div className="image-placeholder rounded bg-secondary-subtle d-flex align-items-center justify-content-center" style={{ width: "56px", height: "42px" }}>
                              <i className="bi bi-image" />
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="news-title fw-bold">#{noticia.id} {noticia.titulo}</div>
                          <div className="news-slug text-muted small">{noticia.slug}</div>
                        </td>
                        <td>
                          <span className="country-pill badge bg-light text-dark border px-2 py-1">{noticia.pais?.nombre || "Sin país"}</span>
                        </td>
                        <td>
                          <span className={getEstadoBadge(noticia.estado)}>{getEstadoLabel(noticia.estado)}</span>
                        </td>
                        <td>
                          <div className="author-text fw-medium small">
                            {noticia.autor ? `${noticia.autor.nombre} ${noticia.autor.apellido}` : "Sin autor"}
                          </div>
                        </td>
                        <td className="text-end">
                          <div className="table-actions d-flex gap-1 justify-content-end">
                            <Link to={`/admin/noticias/${noticia.id}/edit`} className="btn btn-sm btn-outline-primary table-action-btn" title="Editar">
                              <i className="bi bi-pencil-square" />
                            </Link>
                            {canChangeState && noticia.estado !== "publicado" && (
                              <button className="btn btn-sm btn-outline-success table-action-btn" onClick={() => handleCambiarEstado(noticia.id, "publicado")} title="Publicar">
                                <i className="bi bi-check-circle" />
                              </button>
                            )}
                            {canChangeState && noticia.estado === "publicado" && (
                              <button className="btn btn-sm btn-outline-warning table-action-btn" onClick={() => handleCambiarEstado(noticia.id, "despublicado")} title="Despublicar">
                                <i className="bi bi-eye-slash" />
                              </button>
                            )}
                            {canDelete && (
                              <button className="btn btn-sm btn-outline-danger table-action-btn" onClick={() => setDeleteModal({ show: true, noticia })} title="Eliminar">
                                <i className="bi bi-trash" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              <div className="d-flex justify-content-center mt-4">
                <nav>
                  <ul className="pagination gap-1">
                    <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                      <button className="page-link rounded" onClick={() => setCurrentPage(p => p - 1)}>
                        <i className="bi bi-chevron-left" /> Anterior
                      </button>
                    </li>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <li key={i+1} className={`page-item ${currentPage === i+1 ? "active" : ""}`}>
                        <button className="page-link rounded" onClick={() => setCurrentPage(i+1)}>{i+1}</button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                      <button className="page-link rounded" onClick={() => setCurrentPage(p => p + 1)}>
                        Siguiente <i className="bi bi-chevron-right" />
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal eliminar */}
      {canDelete && deleteModal.show && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal">
            <div className="custom-modal-icon danger"><i className="bi bi-exclamation-triangle" /></div>
            <h5>Eliminar noticia</h5>
            <p>¿Seguro que deseas eliminar <strong>{deleteModal.noticia?.titulo}</strong>? Esta acción no se puede deshacer.</p>
            <div className="d-flex justify-content-end gap-2">
              <button className="btn btn-outline-secondary" onClick={() => setDeleteModal({ show: false, noticia: null })}>Cancelar</button>
              <button className="btn btn-danger" onClick={confirmDelete}>Sí, eliminar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal vista previa imagen */}
      {imagePreview.show && (
        <div className="custom-modal-backdrop" onClick={() => setImagePreview({ show: false, url: "", title: "" })}>
          <div className="custom-modal image-modal" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">{imagePreview.title}</h5>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setImagePreview({ show: false, url: "", title: "" })}>
                <i className="bi bi-x-lg" />
              </button>
            </div>
            <img src={imagePreview.url} alt={imagePreview.title} style={{ maxWidth: "100%" }} />
          </div>
        </div>
      )}
    </div>
  );
}