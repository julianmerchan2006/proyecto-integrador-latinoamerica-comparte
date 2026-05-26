import { Link } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState, startTransition } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  deleteTestimonio,
  getTestimonios,
  updateTestimonioEstado,
  updateTestimonioDestacado
} from '../../services/testimonioService';

const ITEMS_PER_PAGE = 5;

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(() => value || 0);
  useEffect(() => {
    if (!value || value === 0) {
      const timerZero = setTimeout(() => setDisplay(0), 0);
      return () => clearTimeout(timerZero);
    }
    let start = 0;
    const duration = 600;
    const frameRate = 16;
    const totalFrames = duration / frameRate;
    const step = Math.ceil(value / totalFrames);
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(start);
      }
    }, frameRate);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{display}</span>;
}

export default function TestimoniosPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === 'superadmin';
  const isAdmin = user?.rol === 'admin' || user?.rol === 'admin_pais';
  const isEditor = user?.rol === 'editor';
  const paisId = user?.pais_id;

  const [testimonios, setTestimonios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [paisFilter, setPaisFilter] = useState('');
  const [destacadoFilter, setDestacadoFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteModal, setDeleteModal] = useState({ show: false, testimonio: null });
  const [imagePreview, setImagePreview] = useState({ show: false, url: '', title: '' });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  const loadTestimonios = useCallback(async (isRefreshing = false) => {
    try {
      if (isRefreshing) setLoading(true);
      setError('');
      const data = await getTestimonios();
      let filtered = data;
      if (!isSuperAdmin && paisId) {
        filtered = data.filter(t => t.pais?.id === paisId);
      }
      setTestimonios(filtered);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar testimonios');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, paisId]);

  useEffect(() => {
    const handler = setTimeout(() => loadTestimonios(), 0);
    return () => clearTimeout(handler);
  }, [loadTestimonios]);

  const paisesDisponibles = useMemo(() => {
    if (!isSuperAdmin) return [];
    const map = new Map();
    testimonios.forEach(t => {
      if (t.pais?.id) map.set(t.pais.id, t.pais);
    });
    return Array.from(map.values());
  }, [testimonios, isSuperAdmin]);

  const filteredTestimonios = useMemo(() => {
    return testimonios.filter(t => {
      const q = search.toLowerCase().trim();
      const matchesSearch = !q ||
        t.nombre?.toLowerCase().includes(q) ||
        t.empresa?.toLowerCase().includes(q) ||
        t.cargo?.toLowerCase().includes(q);
      const matchesEstado = !estadoFilter || t.estado === estadoFilter;
      const matchesPais = !isSuperAdmin || !paisFilter || Number(t.pais?.id) === Number(paisFilter);
      const matchesDestacado = destacadoFilter === '' || String(t.destacado) === destacadoFilter;
      return matchesSearch && matchesEstado && matchesPais && matchesDestacado;
    });
  }, [testimonios, search, estadoFilter, paisFilter, destacadoFilter, isSuperAdmin]);

  const totalPages = Math.ceil(filteredTestimonios.length / ITEMS_PER_PAGE) || 1;
  const paginatedTestimonios = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredTestimonios.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredTestimonios, currentPage]);

  const totalPublicados = useMemo(() => testimonios.filter(t => t.estado === 'publicado').length, [testimonios]);
  const totalBorradores = useMemo(() => testimonios.filter(t => t.estado === 'borrador').length, [testimonios]);
  const totalDestacados = useMemo(() => testimonios.filter(t => t.destacado).length, [testimonios]);

  const handleMetricClick = (tipo) => {
    startTransition(() => {
      setCurrentPage(1);
      if (tipo === 'total') {
        setEstadoFilter('');
        setDestacadoFilter('');
      } else if (tipo === 'publicados') {
        setEstadoFilter('publicado');
        setDestacadoFilter('');
      } else if (tipo === 'borradores') {
        setEstadoFilter('borrador');
        setDestacadoFilter('');
      } else if (tipo === 'destacados') {
        setDestacadoFilter('true');
        setEstadoFilter('');
      }
    });
  };

  function clearFilters() {
    startTransition(() => {
      setSearch('');
      setEstadoFilter('');
      setPaisFilter('');
      setDestacadoFilter('');
      setCurrentPage(1);
    });
  }

  function getEstadoBadge(estado) {
    if (estado === 'publicado') return 'status-badge status-published';
    if (estado === 'despublicado') return 'status-badge status-unpublished';
    return 'status-badge status-draft';
  }

  function getEstadoLabel(estado) {
    if (estado === 'publicado') return 'Publicado';
    if (estado === 'despublicado') return 'Despublicado';
    return 'Borrador';
  }

  async function handleCambiarEstado(id, estado) {
    setMessage('');
    setError('');
    try {
      await updateTestimonioEstado(id, estado);
      setMessage('Estado actualizado correctamente');
      await loadTestimonios(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cambiar estado');
    }
  }

  async function handleCambiarDestacado(id, destacado) {
    setMessage('');
    setError('');
    try {
      await updateTestimonioDestacado(id, destacado);
      setMessage(destacado ? 'Testimonio destacado' : 'Testimonio no destacado');
      await loadTestimonios(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cambiar destacado');
    }
  }

  async function confirmDelete() {
    if (!deleteModal.testimonio) return;
    setMessage('');
    setError('');
    try {
      await deleteTestimonio(deleteModal.testimonio.id);
      setMessage('Testimonio eliminado correctamente');
      setDeleteModal({ show: false, testimonio: null });
      await loadTestimonios(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al eliminar testimonio');
    }
  }

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const x = (clientX - rect.width / 2) * 0.03;
    const y = (clientY - rect.height / 2) * 0.03;
    const rY = ((clientX - rect.width / 2) / rect.width) * 6;
    const rX = -((clientY - rect.height / 2) / rect.height) * 6;
    setMousePos({ x, y, rX, rY });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0, rX: 0, rY: 0 });
  };

  // Permisos actualizados
  const canCreate = isSuperAdmin || isAdmin || isEditor;           // todos pueden crear
  const canChangeState = isSuperAdmin || isAdmin;                 // solo superadmin y admin (incluye admin_pais) pueden cambiar estado
  const canChangeDestacado = isSuperAdmin || isAdmin;             // solo superadmin y admin pueden cambiar destacado
  const canDelete = isSuperAdmin || isAdmin;                      // admin_pais también puede eliminar (si no, cambiar a isSuperAdmin)

  const metricCards = [
    { label: 'Total testimonios', value: testimonios.length, icon: 'bi-chat-quote-fill', color: 'purple', filterType: 'total' },
    { label: 'Publicados', value: totalPublicados, icon: 'bi-check-circle-fill', color: 'green', filterType: 'publicados' },
    { label: 'Borradores', value: totalBorradores, icon: 'bi-pencil-square', color: 'orange', filterType: 'borradores' },
    { label: 'Destacados', value: totalDestacados, icon: 'bi-star-fill', color: 'blue', filterType: 'destacados' }
  ];

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando testimonios...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2" />{message}
          <button type="button" className="btn-close" onClick={() => setMessage('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />{error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div
        className="dashboard-hero mb-4 interactive-hero"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ perspective: "1000px" }}
      >
        <div className="hero-cyber-mesh" aria-hidden="true">
          <div className="hero-glow-backdrop" />
          <div
            className="hero-map-overlay"
            style={{
              transform: `translate(calc(${mousePos.x}px), calc(${mousePos.y}px)) rotateX(${mousePos.rX}deg) rotateY(${mousePos.rY}deg)`
            }}
          />
          <div className="hero-radar-pulse" />
        </div>
        <div className="position-relative d-flex justify-content-between align-items-end w-100 flex-wrap gap-3" style={{ zIndex: 3 }}>
          <div>
            <span className="dashboard-label">⭐ Control de Reputación</span>
            <h1 className="mb-1">Testimonios</h1>
            <p className="mb-0 text-muted">Audita, filtra y valida las historias de éxito desplegadas en la red multipaís.</p>
          </div>
          <div className="dashboard-hero-icon">
            <i className="bi bi-chat-quote" />
          </div>
        </div>
      </div>

      {canCreate && (
        <div className="mb-4 text-end">
          <Link to="/admin/testimonios/create" className="btn btn-primary px-4 py-2 fw-semibold shadow-sm">
            <i className="bi bi-plus-circle-fill me-2" /> Agregar Testimonio
          </Link>
        </div>
      )}

      <div className="row g-3 mb-4">
        {metricCards.map((card, i) => (
          <div key={i} className="col-md-3">
            <div className="dashboard-metric-link" onClick={() => handleMetricClick(card.filterType)} style={{ cursor: 'pointer' }}>
              <div className="dashboard-card">
                <div className={`dashboard-card-icon ${card.color}`}><i className={`bi ${card.icon}`} /></div>
                <small>{card.label}</small>
                <h3><AnimatedNumber value={card.value} /></h3>
                <span>{card.label === 'Total testimonios' ? 'registros activos' : 'segmentados'}</span>
                <div className="dashboard-card-arrow"><i className="bi bi-funnel" /></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card border-0 mb-4">
        <div className="card-body p-4">
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label small text-uppercase tracking-wider">Buscar por Persona</label>
              <input className="form-control" value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} placeholder="Nombre, cargo o empresa..." />
            </div>
            <div className="col-md-2">
              <label className="form-label small text-uppercase tracking-wider">Canal de Estado</label>
              <select className="form-select" value={estadoFilter} onChange={e => { setEstadoFilter(e.target.value); setCurrentPage(1); }}>
                <option value="">Todos los canales</option>
                <option value="borrador">Borrador</option>
                <option value="publicado">Publicado</option>
                <option value="despublicado">Despublicado</option>
              </select>
            </div>
            {isSuperAdmin && (
              <div className="col-md-2">
                <label className="form-label small text-uppercase tracking-wider">Región Destino</label>
                <select className="form-select" value={paisFilter} onChange={e => { setPaisFilter(e.target.value); setCurrentPage(1); }}>
                  <option value="">Todos los países</option>
                  {paisesDisponibles.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </div>
            )}
            <div className="col-md-2">
              <label className="form-label small text-uppercase tracking-wider">Destacado</label>
              <select className="form-select" value={destacadoFilter} onChange={e => { setDestacadoFilter(e.target.value); setCurrentPage(1); }}>
                <option value="">Todos</option>
                <option value="true">Destacados (Sí)</option>
                <option value="false">Estándar (No)</option>
              </select>
            </div>
            <div className={isSuperAdmin ? 'col-md-3' : 'col-md-5'}>
              <button className="btn btn-outline-secondary w-100 py-2" onClick={clearFilters}><i className="bi bi-arrow-counterclockwise me-1" /> Reestablecer Filtros</button>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <span className="table-info-text small">Mostrando <strong>{paginatedTestimonios.length}</strong> de <strong>{filteredTestimonios.length}</strong> registros analizados</span>
            <span className="table-info-text small fw-semibold">Índice {currentPage} / {totalPages}</span>
          </div>

          {filteredTestimonios.length === 0 ? (
            <div className="empty-state py-5 text-center">
              <div className="empty-state-icon text-muted mb-3" style={{ fontSize: '2.5rem' }}><i className="bi bi-chat-left-dots-fill" /></div>
              <h5 className="empty-state-title fw-bold">Sin registros coincidentes</h5>
              <p className="empty-state-text text-muted mb-3">La matriz de búsqueda no arrojó resultados para los parámetros actuales.</p>
              <button className="btn btn-outline-secondary btn-sm px-3" onClick={clearFilters}>Limpiar Filtros</button>
            </div>
          ) : (
            <>
              <div className="modern-table-wrapper rounded-3 border overflow-hidden">
                <table className="modern-table mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>Foto</th>
                      <th>Perfil de Usuario</th>
                      <th>Asignación</th>
                      <th>Canal Estado</th>
                      <th>Home Destacado</th>
                      <th className="text-end" style={{ width: '200px' }}>Terminal de Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTestimonios.map(t => (
                      <tr key={t.id} className="align-middle">
                        <td>
                          {t.foto_url ? (
                            <button type="button" className="image-preview-button" onClick={() => setImagePreview({ show: true, url: t.foto_url, title: t.nombre })}>
                              <img src={t.foto_url} alt={t.nombre} />
                            </button>
                          ) : (
                            <div className="image-placeholder"><i className="bi bi-person-fill" /></div>
                          )}
                        </td>
                        <td>
                          <div className="news-title fs-6">#{t.id} - {t.nombre}</div>
                          <div className="news-slug text-muted small">{t.cargo || 'Sin cargo corporativo'} · <strong className="text-indigo">{t.empresa || 'Sin empresa'}</strong></div>
                        </td>
                        <td><span className="country-pill bg-light border text-dark px-2 py-1 rounded small fw-medium">{t.pais?.nombre || 'Global'}</span></td>
                        <td>
                          <span className={`${getEstadoBadge(t.estado)} px-3 py-1 rounded-pill small fw-semibold`}>
                            {getEstadoLabel(t.estado)}
                          </span>
                        </td>
                        <td>
                          {canChangeDestacado ? (
                            <div className="form-check form-switch">
                              <input className="form-check-input" type="checkbox" role="switch" checked={t.destacado} onChange={() => handleCambiarDestacado(t.id, !t.destacado)} id={`destacado-switch-${t.id}`} />
                              <label className="form-check-label visually-hidden" htmlFor={`destacado-switch-${t.id}`}>Destacado</label>
                            </div>
                          ) : (
                            <span className={`status-badge ${t.destacado ? 'status-published' : 'status-unpublished'} px-2 py-1 rounded small`}>
                              {t.destacado ? <i className="bi bi-star-fill me-1" /> : ''} {t.destacado ? 'Sí' : 'No'}
                            </span>
                          )}
                        </td>
                        <td className="text-end">
                          <div className="table-actions d-inline-flex gap-1">
                            <Link to={`/admin/testimonios/${t.id}/edit`} className="btn btn-sm btn-outline-primary table-action-btn" title="Editar Contenido"><i className="bi bi-pencil-fill" /></Link>
                            {canChangeState && t.estado !== 'publicado' && (
                              <button type="button" className="btn btn-sm btn-outline-success table-action-btn" onClick={() => handleCambiarEstado(t.id, 'publicado')} title="Publicar e Indexar"><i className="bi bi-cloud-check-fill" /></button>
                            )}
                            {canChangeState && t.estado === 'publicado' && (
                              <button type="button" className="btn btn-sm btn-outline-secondary table-action-btn" onClick={() => handleCambiarEstado(t.id, 'despublicado')} title="Ocultar de la Red"><i className="bi bi-eye-slash-fill" /></button>
                            )}
                            {canDelete && (
                              <button type="button" className="btn btn-sm btn-outline-danger table-action-btn" onClick={() => setDeleteModal({ show: true, testimonio: t })} title="Eliminar Registro"><i className="bi bi-trash3-fill" /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-center mt-4">
                <nav>
                  <ul className="pagination pagination-sm">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button type="button" className="page-link" onClick={() => setCurrentPage(p => p - 1)}><i className="bi bi-chevron-left" /></button>
                    </li>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <li key={i+1} className={`page-item ${currentPage === i+1 ? 'active' : ''}`}>
                        <button type="button" className="page-link" onClick={() => setCurrentPage(i+1)}>{i+1}</button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button type="button" className="page-link" onClick={() => setCurrentPage(p => p + 1)}><i className="bi bi-chevron-right" /></button>
                    </li>
                  </ul>
                </nav>
              </div>
            </>
          )}
        </div>
      </div>

      {canDelete && deleteModal.show && (
        <div className="custom-modal-backdrop" style={{ background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(4px)' }}>
          <div className="custom-modal p-4 border shadow-lg" style={{ maxWidth: '450px' }}>
            <div className="custom-modal-icon danger mb-3 text-danger fs-3"><i className="bi bi-exclamation-octagon-fill" /></div>
            <h5 className="fw-bold text-dark">Confirmar Destrucción de Datos</h5>
            <p className="text-muted small">¿Estás seguro de que deseas remover el testimonio de <strong className="text-dark">{deleteModal.testimonio?.nombre}</strong>?</p>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" className="btn btn-light" onClick={() => setDeleteModal({ show: false, testimonio: null })}>Abortar</button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {imagePreview.show && (
        <div className="custom-modal-backdrop" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }} onClick={() => setImagePreview({ show: false, url: '', title: '' })}>
          <div className="custom-modal p-3 bg-white border-0 rounded-3" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="mb-0 fw-bold text-dark">{imagePreview.title}</h6>
              <button type="button" className="btn-close" onClick={() => setImagePreview({ show: false, url: '', title: '' })} />
            </div>
            <img src={imagePreview.url} alt={imagePreview.title} className="w-100 rounded" style={{ maxHeight: '400px', objectFit: 'contain' }} />
          </div>
        </div>
      )}
    </div>
  );
}