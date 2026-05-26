import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAuditoria } from '../../services/auditService';

const ITEMS_PER_PAGE = 8;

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

export default function AuditoriaPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [moduloFilter, setModuloFilter] = useState('');
  const [accionFilter, setAccionFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [detailModal, setDetailModal] = useState({ show: false, log: null });

  const loadAuditoria = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAuditoria();
      setLogs(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar auditoría');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAuditoria();
  }, [loadAuditoria]);

  const modulosDisponibles = useMemo(() => {
    return [...new Set(logs.map(log => log.modulo).filter(Boolean))];
  }, [logs]);

  const accionesDisponibles = useMemo(() => {
    return [...new Set(logs.map(log => log.accion).filter(Boolean))];
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const searchValue = search.toLowerCase().trim();
      const userText = log.usuario
        ? `${log.usuario.nombre || ''} ${log.usuario.apellido || ''} ${log.usuario.username || ''}`
        : '';
      const matchesSearch =
        !searchValue ||
        log.accion?.toLowerCase().includes(searchValue) ||
        log.modulo?.toLowerCase().includes(searchValue) ||
        log.descripcion?.toLowerCase().includes(searchValue) ||
        log.ip?.toLowerCase().includes(searchValue) ||
        userText.toLowerCase().includes(searchValue);
      const matchesModulo = !moduloFilter || log.modulo === moduloFilter;
      const matchesAccion = !accionFilter || log.accion === accionFilter;
      return matchesSearch && matchesModulo && matchesAccion;
    });
  }, [logs, search, moduloFilter, accionFilter]);

  const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE) || 1;
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredLogs.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredLogs, currentPage]);

  const totalLogin = logs.filter(log => log.accion?.includes('iniciar_sesion')).length;
  const totalCreate = logs.filter(log => log.accion?.includes('crear')).length;
  const totalUpdate = logs.filter(log => log.accion?.includes('actualizar')).length;
  const totalDelete = logs.filter(log => log.accion?.includes('eliminar')).length;

  // Función para manejar el clic en las tarjetas métricas
  const handleMetricClick = (type) => {
    if (type === 'total') {
      // Limpiar todos los filtros
      setSearch('');
      setModuloFilter('');
      setAccionFilter('');
    } else if (type === 'login') {
      setSearch('');
      setModuloFilter('');
      setAccionFilter('iniciar_sesion');
    } else if (type === 'create') {
      setSearch('');
      setModuloFilter('');
      setAccionFilter('crear');
    } else if (type === 'update') {
      setSearch('');
      setModuloFilter('');
      setAccionFilter('actualizar');
    } else if (type === 'delete') {
      setSearch('');
      setModuloFilter('');
      setAccionFilter('eliminar');
    }
    setCurrentPage(1);
  };

  function clearFilters() {
    setSearch('');
    setModuloFilter('');
    setAccionFilter('');
    setCurrentPage(1);
  }

  function openDetailModal(log) {
    setDetailModal({ show: true, log });
  }

  function formatDate(value) {
    if (!value) return 'Sin fecha';
    return new Date(value).toLocaleString();
  }

  function getActionBadge(accion) {
    if (accion?.includes('eliminar')) return 'status-badge status-unpublished';
    if (accion?.includes('crear')) return 'status-badge status-published';
    if (accion?.includes('actualizar')) return 'status-badge status-draft';
    if (accion?.includes('iniciar_sesion')) return 'status-badge status-login';
    return 'status-badge status-warning';
  }

  const metricCards = [
    { label: 'Total eventos', value: logs.length, icon: 'bi-activity', color: 'purple', sub: 'Registros', filterType: 'total' },
    { label: 'Inicios de sesión', value: totalLogin, icon: 'bi-box-arrow-in-right', color: 'blue', sub: 'Accesos', filterType: 'login' },
    { label: 'Creaciones', value: totalCreate, icon: 'bi-plus-circle', color: 'green', sub: 'Nuevos registros', filterType: 'create' },
    { label: 'Actualizaciones', value: totalUpdate, icon: 'bi-pencil-square', color: 'orange', sub: 'Modificaciones', filterType: 'update' },
    { label: 'Eliminaciones', value: totalDelete, icon: 'bi-trash', color: 'red', sub: 'Eliminaciones', filterType: 'delete' }
  ];

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando bitácora de auditoría...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div className="dashboard-hero mb-4">
        <div>
          <span className="dashboard-label">📋 Trazabilidad</span>
          <h1>Bitácora de auditoría</h1>
          <p>Consulta la trazabilidad de acciones realizadas en el CMS.</p>
        </div>
        <div className="dashboard-hero-icon">
          <i className="bi bi-activity" />
        </div>
      </div>

      {/* Tarjetas métricas clickeables */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-4 row-cols-lg-5 g-4 mb-4">
        {metricCards.map((card, i) => (
          <div key={i} className="col">
            <div
              className="dashboard-metric-link"
              onClick={() => handleMetricClick(card.filterType)}
              style={{ cursor: 'pointer' }}
            >
              <div className="dashboard-card">
                <div className={`dashboard-card-icon ${card.color}`}>
                  <i className={`bi ${card.icon}`} />
                </div>
                <small>{card.label}</small>
                <h3><AnimatedNumber value={card.value} /></h3>
                <span>{card.sub}</span>
                <div className="dashboard-card-arrow">
                  <i className="bi bi-arrow-right" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros (resto igual) */}
      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label className="form-label">Buscar</label>
              <input
                className="form-control"
                value={search}
                onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                placeholder="Usuario, acción, módulo, IP..."
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Módulo</label>
              <select
                className="form-select"
                value={moduloFilter}
                onChange={e => { setModuloFilter(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Todos</option>
                {modulosDisponibles.map(modulo => (
                  <option key={modulo} value={modulo}>{modulo}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Acción</label>
              <select
                className="form-select"
                value={accionFilter}
                onChange={e => { setAccionFilter(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Todas</option>
                {accionesDisponibles.map(accion => (
                  <option key={accion} value={accion}>{accion}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <button className="btn btn-outline-secondary w-100" onClick={clearFilters}>
                <i className="bi bi-x-circle me-1" /> Limpiar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla (resto igual) */}
      <div className="card border-0">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <span className="table-info-text">
              Mostrando <strong>{paginatedLogs.length}</strong> de <strong>{filteredLogs.length}</strong> resultado(s)
            </span>
            <span className="table-info-text">
              Página {currentPage} de {totalPages}
            </span>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><i className="bi bi-activity" /></div>
              <h5 className="empty-state-title">Sin resultados</h5>
              <p className="empty-state-text">No hay eventos que coincidan con los filtros.</p>
              <button className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>Limpiar filtros</button>
            </div>
          ) : (
            <>
              <div className="modern-table-wrapper">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Usuario</th>
                      <th>Acción</th>
                      <th>Módulo</th>
                      <th>IP</th>
                      <th className="text-end">Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLogs.map(log => (
                      <tr key={log.id}>
                        <td>
                          <div className="news-title">#{log.id}</div>
                          <div className="news-slug">{formatDate(log.created_at)}</div>
                        </td>
                        <td>
                          {log.usuario ? (
                            <>
                              <div className="news-title">{log.usuario.nombre} {log.usuario.apellido}</div>
                              <div className="news-slug">{log.usuario.username}</div>
                            </>
                          ) : (
                            <span className="text-muted small">Usuario público / sistema</span>
                          )}
                        </td>
                        <td>
                          <span className={getActionBadge(log.accion)}>{log.accion}</span>
                        </td>
                        <td>
                          <span className="country-pill">{log.modulo}</span>
                        </td>
                        <td>
                          <span className="text-muted small">{log.ip || 'Sin IP'}</span>
                        </td>
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => openDetailModal(log)}
                            title="Ver detalle"
                          >
                            <i className="bi bi-eye" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-center mt-4">
                <nav>
                  <ul className="pagination">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => setCurrentPage(p => p - 1)}>
                        <i className="bi bi-chevron-left" /> Anterior
                      </button>
                    </li>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <li key={i + 1} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => setCurrentPage(i + 1)}>{i + 1}</button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => setCurrentPage(p => p + 1)}>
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

      {/* Modal de detalle */}
      {detailModal.show && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal">
            <div className="custom-modal-icon">
              <i className="bi bi-activity" />
            </div>
            <h5>Detalle del evento</h5>
            <div className="mb-3">
              <small className="text-muted d-block">Acción</small>
              <strong>{detailModal.log?.accion}</strong>
            </div>
            <div className="mb-3">
              <small className="text-muted d-block">Módulo</small>
              <strong>{detailModal.log?.modulo}</strong>
            </div>
            <div className="mb-3">
              <small className="text-muted d-block">Descripción</small>
              <p className="mb-0">{detailModal.log?.descripcion || 'Sin descripción'}</p>
            </div>
            <div className="mb-3">
              <small className="text-muted d-block">IP</small>
              <strong>{detailModal.log?.ip || 'Sin IP'}</strong>
            </div>
            <div className="mb-3">
              <small className="text-muted d-block">Fecha</small>
              <strong>{formatDate(detailModal.log?.created_at)}</strong>
            </div>
            <div className="d-flex justify-content-end">
              <button className="btn btn-outline-secondary" onClick={() => setDetailModal({ show: false, log: null })}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}