import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

// ── Fondo interactivo fuera del render ──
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

export default function PublicNoticiaDetailPage() {
  const { paisSlug, noticiaSlug } = useParams();

  const [noticia, setNoticia] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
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
    if (!paisSlug || !noticiaSlug) return;

    async function loadNoticia() {
      try {
        setLoading(true);
        setError('');
        const response = await axiosClient.get(
          `/public/paises/${paisSlug}/noticias/${noticiaSlug}`
        );
        setNoticia(response.data);
      } catch (err) {
        setError(err.response?.data?.error || 'No fue posible recuperar el artículo.');
      } finally {
        setLoading(false);
      }
    }

    loadNoticia();
  }, [paisSlug, noticiaSlug]);

  function formatCountryName(slug) {
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
  }

  function formatDate(value) {
    if (!value) return null;
    return new Date(value).toLocaleDateString('es', {
      day: '2-digit', month: 'long', year: 'numeric'
    });
  }

  if (loading) {
    return (
      <div className="pn-container" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <MapBackground transformStyle={transformStyle} />
        <div className="pn-card" style={{ marginTop: '25vh' }}>
          <div className="pn-loading">
            <div className="system-spinner" />
            <span className="pn-loading-text">Abriendo artículo...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !noticia) {
    return (
      <div className="pn-container" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <MapBackground transformStyle={transformStyle} />
        <div className="pn-card" style={{ marginTop: '20vh' }}>
          <div className="alert alert-danger">
            <i className="bi bi-exclamation-octagon-fill me-2" />
            {error || 'El artículo solicitado no existe o no está disponible.'}
          </div>
          <div className="text-center mt-3">
            <Link to={`/paises/${paisSlug}/noticias`} className="btn btn-primary">
              <i className="bi bi-arrow-left me-2" />Volver a noticias
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="pn-container"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <MapBackground transformStyle={transformStyle} />

      <div className="pn-content">
        <div className="pnd-wrapper">

          {/* BACK LINK */}
          <Link to={`/paises/${paisSlug}/noticias`} className="pnd-back">
            <i className="bi bi-arrow-left" />
            Volver a noticias de {formatCountryName(paisSlug)}
          </Link>

          {/* CARD PRINCIPAL */}
          <article className="pnd-card">

            {/* IMAGEN */}
            {noticia.imagen_principal_url && (
              <div className="pnd-image-wrap">
                <img
                  src={noticia.imagen_principal_url}
                  alt={noticia.titulo}
                  className="pnd-image"
                  loading="lazy"
                />
                {/* Overlay degradado sobre la imagen */}
                <div className="pnd-image-overlay" />
              </div>
            )}

            <div className="pnd-body">

              {/* META PILLS */}
              <div className="pnd-meta">
                <span className="pnd-meta-pill">
                  <i className="bi bi-geo-alt-fill" />
                  {noticia.pais?.nombre || formatCountryName(paisSlug)}
                </span>
                <span className="pnd-meta-pill">
                  <i className="bi bi-person-circle" />
                  {noticia.autor?.nombre || 'Latinoamérica Comparte'}
                </span>
                {noticia.fecha_publicacion && (
                  <span className="pnd-meta-pill">
                    <i className="bi bi-calendar3" />
                    {formatDate(noticia.fecha_publicacion)}
                  </span>
                )}
                <span className="pnd-meta-pill">
                  <i className="bi bi-tags-fill" />
                  Actualidad
                </span>
              </div>

              {/* TÍTULO */}
              <h1 className="pnd-title">{noticia.titulo}</h1>

              {/* RESUMEN */}
              {noticia.resumen && (
                <div className="pnd-summary">
                  <p>{noticia.resumen}</p>
                </div>
              )}

              {/* DIVIDER */}
              <div className="pnd-divider" />

              {/* CONTENIDO */}
              <div className="pnd-content">
                {noticia.contenido
                  ?.split('\n')
                  .filter(p => p.trim() !== '')
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))
                }
              </div>

              {/* FOOTER */}
              <div className="pnd-footer">
                <Link to={`/paises/${paisSlug}/noticias`} className="btn btn-outline-secondary">
                  <i className="bi bi-arrow-left me-2" />Volver a noticias
                </Link>
                <div className="pnd-footer-meta">
                  <span className="pnd-meta-pill">
                    <i className="bi bi-globe2" />
                    {noticia.pais?.nombre || formatCountryName(paisSlug)}
                  </span>
                </div>
              </div>

            </div>
          </article>

        </div>
      </div>
    </div>
  );
}