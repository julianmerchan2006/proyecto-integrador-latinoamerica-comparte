import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublicTestimonios } from '../../services/publicService';

export default function PublicTestimonioDetailPage() {
  const { paisSlug, id } = useParams();

  const [testimonio, setTestimonio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTestimonio() {
      try {
        setLoading(true);
        setError('');

        const data = await getPublicTestimonios(paisSlug);
        const found = data.find((item) => String(item.id) === String(id));

        if (!found) {
          setError('Testimonio no encontrado');
          return;
        }

        setTestimonio(found);
      } catch (err) {
        setError(
          err.response?.data?.error || 'No fue posible cargar el testimonio'
        );
      } finally {
        setLoading(false);
      }
    }

    loadTestimonio();
  }, [paisSlug, id]);

  // Pantalla de carga integrada al sistema de temas
  if (loading) {
    return (
      <main className="public-page testimonial-detail-view view-state-center">
        <div className="system-loader-box">
          <div className="system-spinner"></div>
          <span className="text-muted-system">Cargando historia de impacto...</span>
        </div>
      </main>
    );
  }

  // Pantalla de error adaptada dinámicamente
  if (error || !testimonio) {
    return (
      <main className="public-page testimonial-detail-view view-state-center">
        <div className="container py-5" style={{ maxWidth: '500px' }}>
          <div className="alert-interactive-error text-center shadow-sm">
            <i className="bi bi-exclamation-circle-fill d-block fs-2 mb-2 error-icon" />
            <p className="error-message-text">{error || 'Testimonio no encontrado'}</p>
            <div className="mt-4">
              <Link to={`/paises/${paisSlug}/testimonios`} className="btn-back-error">
                <i className="bi bi-arrow-left me-2" />
                Volver a testimonios
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="public-page testimonial-detail-view">
      <section className="container public-testimonial-detail-container">
        
        {/* Enlace de regreso con micro-interacción */}
        <div className="back-link-wrapper">
          <Link to={`/paises/${paisSlug}/testimonios`} className="public-article-back">
            <i className="bi bi-arrow-left" />
            <span>Volver a testimonios</span>
          </Link>
        </div>

        {/* Tarjeta con distribución asimétrica e interactiva */}
        <article className="public-testimonial-detail-card">
          
          {/* BLOQUE IZQUIERDO: Perfil de Identidad */}
          <aside className="testimonial-detail-left">
            {testimonio.destacado && (
              <span className="testimonial-detail-badge">
                <i className="bi bi-star-fill" /> Destacado
              </span>
            )}

            <div className="testimonial-detail-photo-wrap">
              {testimonio.foto_url ? (
                <img
                  src={testimonio.foto_url}
                  alt={testimonio.nombre}
                  className="testimonial-detail-photo"
                />
              ) : (
                <div className="testimonial-detail-photo placeholder">
                  <i className="bi bi-person" />
                </div>
              )}
            </div>

            <h1 className="profile-name">{testimonio.nombre}</h1>

            <p className="testimonial-detail-role">
              {testimonio.cargo || 'Participante'}
              {testimonio.empresa && <span className="company-accent">{testimonio.empresa}</span>}
            </p>

            <span className="country-pill-system">
              <i className="bi bi-geo-alt-fill" /> {testimonio.pais?.nombre || formatCountryName(paisSlug)}
            </span>

            {/* Redes Sociales */}
            {(testimonio.instagram_url || testimonio.facebook_url) && (
              <div className="testimonial-detail-socials">
                {testimonio.instagram_url && (
                  <a href={testimonio.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" className="social-icon-btn">
                    <i className="bi bi-instagram" />
                  </a>
                )}
                {testimonio.facebook_url && (
                  <a href={testimonio.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook" className="social-icon-btn">
                    <i className="bi bi-facebook" />
                  </a>
                )}
              </div>
            )}
          </aside>

          {/* BLOQUE DERECHO: Cuerpo de la Historia */}
          <div className="testimonial-detail-right">
            <div className="testimonial-detail-quote-bg">
              <i className="bi bi-quote" />
            </div>

            <span className="story-meta-label">Narrativa de Impacto</span>
            <h2 className="story-title">Historia de transformación</h2>

            <div className="testimonial-detail-content">
              {testimonio.contenido?.split('\n').map((paragraph, index) => {
                if (!paragraph.trim()) return null;
                return <p key={index}>{paragraph}</p>;
              })}
            </div>
          </div>

        </article>
      </section>
    </main>
  );
}

function formatCountryName(slug) {
  return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : '';
}