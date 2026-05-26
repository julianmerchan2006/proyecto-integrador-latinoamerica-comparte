import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublicNoticias } from '../../services/publicService';

const ITEMS_PER_PAGE = 6;

// ── Componente fuera del render ──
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

export default function PublicNoticiasPage() {
  const { paisSlug } = useParams();

  const [noticias, setNoticias]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [search, setSearch]           = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [transformStyle, setTransformStyle] = useState({
    x: 0, y: 0, rotateX: 0, rotateY: 0
  });

  function handleMouseMove(e) {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    setTransformStyle({
      x:       (clientX - innerWidth  / 2) * 0.03,
      y:       (clientY - innerHeight / 2) * 0.03,
      rotateY: ((clientX - innerWidth  / 2) / innerWidth)   *  18,
      rotateX: -((clientY - innerHeight / 2) / innerHeight) *  18,
    });
  }

  function handleMouseLeave() {
    setTransformStyle({ x: 0, y: 0, rotateX: 0, rotateY: 0 });
  }

  useEffect(() => {
    if (!paisSlug) return;
    localStorage.setItem('publicCountry', paisSlug);

    async function loadNoticias() {
      try {
        setLoading(true);
        setError('');
        const data = await getPublicNoticias(paisSlug);
        setNoticias(data);
      } catch (err) {
        setError(err.response?.data?.error || 'Error al cargar noticias');
      } finally {
        setLoading(false);
      }
    }

    loadNoticias();
  }, [paisSlug]);

  const filteredNoticias = useMemo(() => {
    const q = search.toLowerCase().trim();
    return noticias.filter(n =>
      !q ||
      n.titulo?.toLowerCase().includes(q) ||
      n.resumen?.toLowerCase().includes(q)
    );
  }, [noticias, search]);

  const totalPages = Math.ceil(filteredNoticias.length / ITEMS_PER_PAGE) || 1;

  const paginated = useMemo(() => {
    const s = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredNoticias.slice(s, s + ITEMS_PER_PAGE);
  }, [filteredNoticias, currentPage]);

  function handlePageChange(page) {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function formatCountryName(slug) {
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
  }

  if (loading) {
    return (
      <div className="pn-container" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <MapBackground transformStyle={transformStyle} />
        <div className="pn-card">
          <div className="pn-loading">
            <div className="system-spinner" />
            <span className="pn-loading-text">
              Cargando noticias de {formatCountryName(paisSlug)}...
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
            <Link to={`/paises/${paisSlug}/noticias`} className="btn btn-primary">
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

        {/* HERO */}
        <div className="pn-hero">
          <div className="pn-hero-inner">
            <span className="public-badge">Noticias públicas</span>
            <h1 className="pn-hero-title">
              Noticias de{' '}
              <span className="pn-hero-accent">{formatCountryName(paisSlug)}</span>
            </h1>
            <p className="pn-hero-subtitle">
              Consulta novedades, historias y actualizaciones publicadas para este país.
            </p>

            {/* BUSCADOR */}
            <div className="pn-search-box">
              <i className="bi bi-search pn-search-icon" />
              <input
                className="pn-search-input"
                value={search}
                onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                placeholder={`Buscar en noticias de ${formatCountryName(paisSlug)}...`}
              />
              {search && (
                <button
                  className="pn-search-clear"
                  onClick={() => { setSearch(''); setCurrentPage(1); }}
                >
                  <i className="bi bi-x" />
                </button>
              )}
            </div>

            {/* Contador */}
            <div className="pn-results-count">
              <span className="pn-results-number">{filteredNoticias.length}</span>
              <span className="pn-results-label">
                {filteredNoticias.length === 1 ? 'noticia encontrada' : 'noticias encontradas'}
              </span>
            </div>
          </div>
        </div>

        {/* GRID */}
        <div className="pn-grid-section">
          {filteredNoticias.length === 0 ? (
            <div className="pn-empty">
              <div className="pn-empty-icon"><i className="bi bi-newspaper" /></div>
              <h3 className="pn-empty-title">Sin resultados</h3>
              <p className="pn-empty-text">
                {search
                  ? `No hay noticias que coincidan con "${search}".`
                  : 'No hay noticias publicadas para este país aún.'}
              </p>
              {search && (
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setSearch('')}
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="public-news-grid">
                {paginated.map((noticia, i) => (
                  <article
                    key={noticia.id}
                    className="public-news-card pn-card-animated"
                    style={{ animationDelay: `${i * 0.08}s` }}
                  >
                    <div className="public-news-image">
                      {noticia.imagen_principal_url ? (
                        <img src={noticia.imagen_principal_url} alt={noticia.titulo} />
                      ) : (
                        <div className="public-image-placeholder">
                          <i className="bi bi-newspaper" />
                        </div>
                      )}
                    </div>

                    <div className="public-news-body">
                      <div className="pn-card-meta">
                        <span className="public-news-badge">
                          <i className="bi bi-geo-alt-fill me-1" />
                          {noticia.pais?.nombre || formatCountryName(paisSlug)}
                        </span>
                        {noticia.fecha_publicacion && (
                          <span className="pn-card-date">
                            <i className="bi bi-calendar3 me-1" />
                            {new Date(noticia.fecha_publicacion).toLocaleDateString('es', {
                              day: '2-digit', month: 'short', year: 'numeric'
                            })}
                          </span>
                        )}
                      </div>

                      <h3>{noticia.titulo}</h3>
                      <p>{noticia.resumen}</p>

                      <div className="public-news-footer">
                        <small>
                          {noticia.autor
                            ? `${noticia.autor.nombre} ${noticia.autor.apellido}`
                            : 'Latinoamérica Comparte'}
                        </small>
                        <Link
                          to={`/paises/${paisSlug}/noticias/${noticia.slug}`}
                          className="public-read-link"
                        >
                          Leer más <i className="bi bi-arrow-right" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pn-pagination">
                  <ul className="pagination">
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