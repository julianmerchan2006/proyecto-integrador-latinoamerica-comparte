import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteSolicitud,
  getSolicitudes,
  updateSolicitudEstado,
} from "../../services/solicitudService";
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

export default function SolicitudesPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === "superadmin";
  const paisId = user?.pais_id;

  // Estados del fondo interactivo (igual que en formularios)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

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

  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("");
  const [paisFilter, setPaisFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [estadoModal, setEstadoModal] = useState({
    show: false,
    solicitud: null,
    estado: "",
    observaciones_admin: "",
  });
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    solicitud: null,
  });

  const loadSolicitudes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getSolicitudes();
      let filtered = data;
      if (!isSuperAdmin && paisId) {
        filtered = data.filter((s) => s.pais?.id === paisId);
      }
      setSolicitudes(filtered);
    } catch (err) {
      setError(err.response?.data?.error || "Error al cargar solicitudes");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, paisId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSolicitudes();
  }, [loadSolicitudes]);

  const paisesDisponibles = useMemo(() => {
    if (!isSuperAdmin) return [];
    const paisesMap = new Map();
    solicitudes.forEach((solicitud) => {
      if (solicitud.pais?.id) {
        paisesMap.set(solicitud.pais.id, solicitud.pais);
      }
    });
    return Array.from(paisesMap.values());
  }, [solicitudes, isSuperAdmin]);

  const filteredSolicitudes = useMemo(() => {
    return solicitudes.filter((solicitud) => {
      const searchValue = search.toLowerCase().trim();
      const matchesSearch =
        !searchValue ||
        solicitud.nombre?.toLowerCase().includes(searchValue) ||
        solicitud.correo?.toLowerCase().includes(searchValue) ||
        solicitud.telefono?.toLowerCase().includes(searchValue) ||
        solicitud.finalidad?.toLowerCase().includes(searchValue);
      const matchesEstado = !estadoFilter || solicitud.estado === estadoFilter;
      const matchesPais =
        !isSuperAdmin ||
        !paisFilter ||
        Number(solicitud.pais?.id) === Number(paisFilter);
      return matchesSearch && matchesEstado && matchesPais;
    });
  }, [solicitudes, search, estadoFilter, paisFilter, isSuperAdmin]);

  const totalPages = Math.ceil(filteredSolicitudes.length / ITEMS_PER_PAGE) || 1;
  const paginatedSolicitudes = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredSolicitudes.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredSolicitudes, currentPage]);

  const totalPendientes = solicitudes.filter((s) => s.estado === "pendiente").length;
  const totalProceso = solicitudes.filter((s) => s.estado === "en_proceso").length;
  const totalGestionadas = solicitudes.filter((s) => s.estado === "gestionada").length;

  function clearFilters() {
    setSearch("");
    setEstadoFilter("");
    setPaisFilter("");
    setCurrentPage(1);
  }

  function getEstadoBadge(estado) {
    if (estado === "gestionada") return "status-badge status-published";
    if (estado === "cerrada") return "status-badge status-unpublished";
    if (estado === "en_proceso") return "status-badge status-draft";
    return "status-badge status-warning";
  }

  function getEstadoLabel(estado) {
    const labels = {
      pendiente: "Pendiente",
      en_proceso: "En proceso",
      gestionada: "Gestionada",
      cerrada: "Cerrada",
    };
    return labels[estado] || estado;
  }

  function openEstadoModal(solicitud) {
    setEstadoModal({
      show: true,
      solicitud,
      estado: solicitud.estado || "pendiente",
      observaciones_admin: solicitud.observaciones_admin || "",
    });
  }

  async function confirmEstadoUpdate() {
    if (!estadoModal.solicitud) return;
    setMessage("");
    setError("");
    try {
      await updateSolicitudEstado(
        estadoModal.solicitud.id,
        estadoModal.estado,
        estadoModal.observaciones_admin
      );
      setMessage("Estado de solicitud actualizado correctamente");
      setEstadoModal((prev) => ({ ...prev, show: false }));
      await loadSolicitudes();
    } catch (err) {
      setError(err.response?.data?.error || "Error al actualizar estado");
    }
  }

  async function confirmDelete() {
    if (!deleteModal.solicitud) return;
    setMessage("");
    setError("");
    try {
      await deleteSolicitud(deleteModal.solicitud.id);
      setMessage("Solicitud eliminada correctamente");
      setDeleteModal({ show: false, solicitud: null });
      await loadSolicitudes();
    } catch (err) {
      setError(err.response?.data?.error || "Error al eliminar solicitud");
    }
  }

  const metricCards = [
    {
      icon: "bi-envelope-paper-fill",
      color: "purple",
      label: "Total solicitudes",
      value: solicitudes.length,
      sub: "Registradas",
    },
    {
      icon: "bi-hourglass-split",
      color: "orange",
      label: "Pendientes",
      value: totalPendientes,
      sub: "Requieren acción",
      alert: totalPendientes > 0,
    },
    {
      icon: "bi-arrow-repeat",
      color: "blue",
      label: "En proceso",
      value: totalProceso,
      sub: "En seguimiento",
    },
    {
      icon: "bi-check2-circle",
      color: "green",
      label: "Gestionadas",
      value: totalGestionadas,
      sub: "Finalizadas",
    },
  ];

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando solicitudes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {/* Estilos de contraste para modo claro */}
      <style>{`
        /* Modo claro: textos oscuros */
        [data-theme="light"] .dashboard-hero h1,
        [data-theme="light"] .dashboard-hero p {
          color: #1a0533 !important;
        }
        [data-theme="light"] .dashboard-label {
          color: #1a0533 !important;
          background: rgba(26, 5, 51, 0.08) !important;
        }
        @keyframes radarSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>

      {/* Mensajes flash */}
      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
          {message}
          <button type="button" className="btn-close" onClick={() => setMessage("")} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError("")} />
        </div>
      )}

      {/* HERO INTERACTIVO (mismo estilo que los formularios) */}
      <div
        className="dashboard-hero mb-4 interactive-hero"
        onMouseMove={handleMouseMoveHero}
        onMouseLeave={handleMouseLeaveHero}
        style={{ perspective: "1000px", overflow: "hidden", position: "relative" }}
      >
        <div className="hero-cyber-mesh" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div
            className="hero-glow-backdrop"
            style={{
              position: "absolute",
              inset: 0,
              background: "radial-gradient(circle at 30% 40%, rgba(139,92,246,0.15), transparent)",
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
        <div className="position-relative d-flex justify-content-between align-items-end w-100 flex-wrap gap-3" style={{ zIndex: 3 }}>
          <div>
            <span className="dashboard-label">📬 Gestión</span>
            <h1 className="mb-1">Solicitudes de contacto</h1>
            <p className="mb-0 text-muted">
              Administra, filtra y da seguimiento a los mensajes recibidos desde el portal público.
            </p>
          </div>
          <div className="dashboard-hero-icon">
            <i className="bi bi-envelope-paper" />
          </div>
        </div>
      </div>

      {/* Tarjetas métricas */}
      <div className="row g-3 mb-4">
        {metricCards.map((card, i) => (
          <div key={i} className="col-md-3">
            <div className="dashboard-metric-link">
              <div className="dashboard-card">
                {card.alert && <span className="dashboard-alert-dot" />}
                <div className={`dashboard-card-icon ${card.color}`}>
                  <i className={`bi ${card.icon}`} />
                </div>
                <small>{card.label}</small>
                <h3>
                  <AnimatedNumber value={card.value} />
                </h3>
                <span>{card.sub}</span>
                <div className="dashboard-card-arrow">
                  <i className="bi bi-arrow-right" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label className="form-label">Buscar</label>
              <input
                className="form-control"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Nombre, correo, teléfono o finalidad..."
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Estado</label>
              <select
                className="form-select"
                value={estadoFilter}
                onChange={(e) => {
                  setEstadoFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="">Todos</option>
                <option value="pendiente">Pendiente</option>
                <option value="en_proceso">En proceso</option>
                <option value="gestionada">Gestionada</option>
                <option value="cerrada">Cerrada</option>
              </select>
            </div>
            {isSuperAdmin && (
              <div className="col-md-3">
                <label className="form-label">País</label>
                <select
                  className="form-select"
                  value={paisFilter}
                  onChange={(e) => {
                    setPaisFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">Todos</option>
                  {paisesDisponibles.map((pais) => (
                    <option key={pais.id} value={pais.id}>
                      {pais.nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={isSuperAdmin ? "col-md-2" : "col-md-5"}>
              <button
                className="btn btn-outline-secondary w-100"
                onClick={clearFilters}
              >
                <i className="bi bi-x-circle me-1" /> Limpiar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="card border-0">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <span className="table-info-text">
              Mostrando <strong>{paginatedSolicitudes.length}</strong> de{" "}
              <strong>{filteredSolicitudes.length}</strong> resultado(s)
            </span>
            <span className="table-info-text">
              Página {currentPage} de {totalPages}
            </span>
          </div>

          {filteredSolicitudes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <i className="bi bi-envelope-paper" />
              </div>
              <h5 className="empty-state-title">Sin resultados</h5>
              <p className="empty-state-text">
                No hay solicitudes que coincidan con los filtros.
              </p>
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="modern-table-wrapper">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Solicitante</th>
                      <th>Contacto</th>
                      <th>País</th>
                      <th>Finalidad</th>
                      <th>Estado</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedSolicitudes.map((solicitud) => (
                      <tr key={solicitud.id}>
                        <td>
                          <div className="news-title">
                            #{solicitud.id} {solicitud.nombre}
                          </div>
                          <div className="news-slug">
                            {solicitud.created_at
                              ? new Date(solicitud.created_at).toLocaleDateString()
                              : "Sin fecha"}
                          </div>
                        </td>
                        <td>
                          <div>{solicitud.correo}</div>
                          <div className="text-muted small">{solicitud.telefono}</div>
                        </td>
                        <td>
                          <span className="country-pill">
                            {solicitud.pais?.nombre || "Sin país"}
                          </span>
                        </td>
                        <td>
                          <span className="text-muted small">{solicitud.finalidad}</span>
                        </td>
                        <td>
                          <span className={getEstadoBadge(solicitud.estado)}>
                            {getEstadoLabel(solicitud.estado)}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="table-actions">
                            <Link
                              to={`/admin/solicitudes/${solicitud.id}/edit`}
                              className="btn btn-sm btn-outline-primary table-action-btn"
                              title="Editar"
                            >
                              <i className="bi bi-pencil-square" />
                            </Link>
                            <button
                              className="btn btn-sm btn-outline-success table-action-btn"
                              onClick={() => openEstadoModal(solicitud)}
                              title="Cambiar estado"
                            >
                              <i className="bi bi-arrow-repeat" />
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger table-action-btn"
                              onClick={() => setDeleteModal({ show: true, solicitud })}
                              title="Eliminar"
                            >
                              <i className="bi bi-trash" />
                            </button>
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
                  <ul className="pagination">
                    <li
                      className={`page-item ${currentPage === 1 ? "disabled" : ""}`}
                    >
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage((p) => p - 1)}
                      >
                        <i className="bi bi-chevron-left" /> Anterior
                      </button>
                    </li>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <li
                        key={i + 1}
                        className={`page-item ${currentPage === i + 1 ? "active" : ""}`}
                      >
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(i + 1)}
                        >
                          {i + 1}
                        </button>
                      </li>
                    ))}
                    <li
                      className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}
                    >
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage((p) => p + 1)}
                      >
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

      {/* Modal Cambiar Estado */}
      {estadoModal.show && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal">
            <div className="custom-modal-icon">
              <i className="bi bi-arrow-repeat" />
            </div>
            <h5>Gestionar solicitud</h5>
            <p className="text-muted">
              Solicitud de <strong>{estadoModal.solicitud?.nombre}</strong>
            </p>
            <div className="mb-3">
              <label className="form-label">Estado</label>
              <select
                className="form-select"
                value={estadoModal.estado}
                onChange={(e) =>
                  setEstadoModal((prev) => ({ ...prev, estado: e.target.value }))
                }
              >
                <option value="pendiente">Pendiente</option>
                <option value="en_proceso">En proceso</option>
                <option value="gestionada">Gestionada</option>
                <option value="cerrada">Cerrada</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Observaciones</label>
              <textarea
                className="form-control"
                rows="4"
                value={estadoModal.observaciones_admin}
                onChange={(e) =>
                  setEstadoModal((prev) => ({
                    ...prev,
                    observaciones_admin: e.target.value,
                  }))
                }
              />
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button
                className="btn btn-outline-secondary"
                onClick={() => setEstadoModal((prev) => ({ ...prev, show: false }))}
              >
                Cancelar
              </button>
              <button className="btn btn-success" onClick={confirmEstadoUpdate}>
                Guardar estado
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Eliminar */}
      {deleteModal.show && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal">
            <div className="custom-modal-icon danger">
              <i className="bi bi-exclamation-triangle" />
            </div>
            <h5>Eliminar solicitud</h5>
            <p>
              ¿Seguro que deseas eliminar la solicitud de{" "}
              <strong>{deleteModal.solicitud?.nombre}</strong>?
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button
                className="btn btn-outline-secondary"
                onClick={() => setDeleteModal({ show: false, solicitud: null })}
              >
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={confirmDelete}>
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}