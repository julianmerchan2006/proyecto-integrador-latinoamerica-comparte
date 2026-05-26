import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublicTestimonios } from '../../services/publicService';

const ITEMS_PER_PAGE = 6;

// ── Componente de Fondo Interactivo (Estandarizado) ──
function MapBackground({ transformStyle }) {
  return (
    <div className="pn-bg-wrapper" style={{ perspective: '1200px' }}>
      <div
        className="pn-map-interactive"
        aria-hidden="true"
        style={{
          transform: `translate(calc(-50% + ${transformStyle.x}px), calc(-50% + ${transformStyle.y}px))
                      rotateX(${transformStyle.rotateX}deg)
                      rotateY(${transformStyle.rotateY}deg)`
        }}
      >
        <div className="pn-map-glow" />
        <div className="pn-map-overlay" />
        <div className="pn-radar-pulse pulse-1" />
        <div className="pn-radar-pulse pulse-2" />
        <div className="pn-node node-1" />
        <div className="pn-node node-2" />
        <div className="pn-node node-3" />
        <svg className="pn-connections" viewBox="0 0 800 800">
          <path d="M 350,280 L 420,450" className="pn-stream stream-1" />
          <path d="M 420,450 L 390,600" className="pn-stream stream-2" />
          <path d="M 390,260 L 460,300" className="pn-stream stream-3" />
        </svg>
      </div>
    </div>
  );
}

export default function PublicTestimoniosPage() {
  const { paisSlug } = useParams();

  const [testimonios, setTestimonios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [transformStyle, setTransformStyle] = useState({
    x: 0, y: 0, rotateX: 0, rotateY: 0
  });

  // Manejo del efecto Parallax 3D
  function handleMouseMove(e) {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    setTransformStyle({
      x:       (clientX - innerWidth  / 2) * 0.03,
      y:       (clientY - innerHeight / 2) * 0.03,
      rotateY: ((clientX - innerWidth  / 2) / innerWidth)   * 18,
      rotateX: -((clientY - innerHeight / 2) / innerHeight) * 18,
    });
  }

  function handleMouseLeave() {
    setTransformStyle({ x: 0, y: 0, rotateX: 0, rotateY: 0 });
  }

  useEffect(() => {
    if (!paisSlug) return;
    localStorage.setItem('publicCountry', paisSlug);

    async function loadTestimonios() {
      try {
        setLoading(true);
        setError('');
        const data = await getPublicTestimonios(paisSlug);
        setTestimonios(data);
      } catch (err) {
        setError(err.response?.data?.error || 'Error al cargar testimonios públicos');
      } finally {
        setLoading(false);
      }
    }

    loadTestimonios();
  }, [paisSlug]);

  const filteredTestimonios = useMemo(() => {
    const q = search.toLowerCase().trim();
    return testimonios.filter((t) => {
      const matchesSearch =
        !q ||
        t.nombre?.toLowerCase().includes(q) ||
        t.cargo?.toLowerCase().includes(q) ||
        t.empresa?.toLowerCase().includes(q) ||
        t.contenido?.toLowerCase().includes(q);
      const matchesFeatured = !onlyFeatured || t.destacado;
      return matchesSearch && matchesFeatured;
    });
  }, [testimonios, search, onlyFeatured]);

  // Paginación Estandarizada
  const totalPages = Math.ceil(filteredTestimonios.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const s = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredTestimonios.slice(s, s + ITEMS_PER_PAGE);
  }, [filteredTestimonios, currentPage]);

  function handlePageChange(page) {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function formatCountryName(slug) {
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
  }

  // --- RENDERS CONDICIONALES ---
  if (loading) {
    return (
      <div className="pn-container" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <MapBackground transformStyle={transformStyle} />
        <div className="pn-card">
          <div className="pn-loading">
            <div className="system-spinner" />
            <span className="pn-loading-text">
              Cargando testimonios de {formatCountryName(paisSlug)}...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pn-container" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <MapBackground transformStyle={transformStyle} />
        <div className="pn-card">
          <div className="alert alert-danger">{error}</div>
          <div className="text-center mt-3">
            <Link to={`/paises/${paisSlug}/testimonios`} className="btn btn-primary">
              <i className="bi bi-arrow-clockwise me-2" />Intentar de nuevo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pn-container" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      <MapBackground transformStyle={transformStyle} />

      <div className="pn-content">
        
        {/* HERO Y FILTROS */}
        <div className="pn-hero">
          <div className="pn-hero-inner">
            <span className="public-badge">Historias que inspiran</span>
            <h1 className="pn-hero-title">
              Testimonios de{' '}
              <span className="pn-hero-accent">{formatCountryName(paisSlug)}</span>
            </h1>
            <p className="pn-hero-subtitle">
              Conoce experiencias reales de personas, empresas y comunidades en esta región.
            </p>

            <div className="pn-search-box d-flex flex-column flex-md-row align-items-center gap-3">
              <div className="position-relative flex-grow-1 w-100">
                <i className="bi bi-search pn-search-icon" />
                <input
                  className="pn-search-input w-100"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                  placeholder="Buscar por nombre, cargo, empresa..."
                />
                {search && (
                  <button className="pn-search-clear" onClick={() => { setSearch(''); setCurrentPage(1); }}>
                    <i className="bi bi-x" />
                  </button>
                )}
              </div>
              
              {/* Switch de Filtro Destacados */}
              <div className="form-check form-switch m-0 d-flex align-items-center gap-2">
                <input
                  className="form-check-input mt-0"
                  type="checkbox"
                  role="switch"
                  id="onlyFeatured"
                  checked={onlyFeatured}
                  onChange={(e) => { setOnlyFeatured(e.target.checked); setCurrentPage(1); }}
                  style={{ cursor: 'pointer' }}
                />
                <label className="form-check-label text-nowrap fw-semibold mb-0" htmlFor="onlyFeatured" style={{ color: 'var(--text-primary)', cursor: 'pointer' }}>
                  Solo destacados
                </label>
              </div>
            </div>

            <div className="pn-results-count mt-3">
              <span className="pn-results-number">{filteredTestimonios.length}</span>
              <span className="pn-results-label">
                {filteredTestimonios.length === 1 ? 'testimonio encontrado' : 'testimonios encontrados'}
              </span>
            </div>
          </div>
        </div>

        {/* GRID DE TESTIMONIOS */}
        <div className="pn-grid-section">
          {filteredTestimonios.length === 0 ? (
            <div className="pn-empty">
              <div className="pn-empty-icon"><i className="bi bi-chat-quote" /></div>
              <h3 className="pn-empty-title">Sin resultados</h3>
              <p className="pn-empty-text">
                {search || onlyFeatured
                  ? 'No hay testimonios que coincidan con los filtros actuales.'
                  : 'No hay testimonios publicados para este país aún.'}
              </p>
              {(search || onlyFeatured) && (
                <button
                  className="btn btn-outline-secondary btn-sm mt-2"
                  onClick={() => { setSearch(''); setOnlyFeatured(false); }}
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="public-news-grid">
                {paginated.map((testimonio, i) => (
                  <article
                    key={testimonio.id}
                    className="public-news-card pn-card-animated"
                    style={{ animationDelay: `${i * 0.08}s`, position: 'relative' }}
                  >
                    <div className="public-news-body text-center pt-4">
                      
                      {/* Meta Tags Posicionados Arriba */}
                      <div className="pn-card-meta justify-content-center mb-3">
                        <span className="public-news-badge">
                          <i className="bi bi-geo-alt-fill me-1" />
                          {testimonio.pais?.nombre || formatCountryName(paisSlug)}
                        </span>
                        {testimonio.destacado && (
                          <span className="badge" style={{ background: 'rgba(234, 179, 8, 0.2)', color: '#eab308' }}>
                            <i className="bi bi-star-fill me-1" /> Destacado
                          </span>
                        )}
                      </div>

                      {/* Avatar del Autor */}
                      <div className="mx-auto mb-3" style={{ width: '85px', height: '85px', borderRadius: '50%', padding: '3px', border: '2px solid var(--accent-light)' }}>
                        {testimonio.foto_url ? (
                          <img 
                            src={testimonio.foto_url} 
                            alt={testimonio.nombre} 
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} 
                          />
                        ) : (
                          <div className="w-100 h-100 d-flex align-items-center justify-content-center bg-secondary text-white" style={{ borderRadius: '50%' }}>
                            <i className="bi bi-person fs-2" />
                          </div>
                        )}
                      </div>

                      {/* Contenido */}
                      <h3>{testimonio.nombre}</h3>
                      <div className="mb-3">
                        <small style={{ color: 'var(--text-muted)' }}>
                          {testimonio.cargo || 'Participante'}
                          {testimonio.empresa && ` · ${testimonio.empresa}`}
                        </small>
                      </div>

                      <div className="position-relative px-2">
                        <i className="bi bi-quote position-absolute top-0 start-0 opacity-25" style={{ fontSize: '2rem', color: 'var(--accent)', transform: 'translateY(-15px)' }} />
                        <p className="fst-italic" style={{ position: 'relative', zIndex: 1 }}>"{testimonio.contenido}"</p>
                      </div>

                      {/* Footer y Redes */}
                      <div className="public-news-footer mt-4 pt-3 border-top" style={{ borderColor: 'var(--card-border)', justifyContent: 'space-between' }}>
                        <div className="d-flex gap-2">
                          {testimonio.instagram_url && (
                            <a href={testimonio.instagram_url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)' }}>
                              <i className="bi bi-instagram fs-5" />
                            </a>
                          )}
                          {testimonio.facebook_url && (
                            <a href={testimonio.facebook_url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)' }}>
                              <i className="bi bi-facebook fs-5" />
                            </a>
                          )}
                        </div>
                        <Link to={`/paises/${paisSlug}/testimonios/${testimonio.id}`} className="public-read-link">
                          Leer más <i className="bi bi-arrow-right" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="pn-pagination mt-5">
                  <ul className="pagination justify-content-center">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => handlePageChange(currentPage - 1)}>
                        <i className="bi bi-chevron-left" />
                      </button>
                    </li>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <li key={i + 1} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => handlePageChange(i + 1)}>
                          {i + 1}
                        </button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => handlePageChange(currentPage + 1)}>
                        <i className="bi bi-chevron-right" />
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
}