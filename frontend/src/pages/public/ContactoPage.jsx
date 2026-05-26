import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

import {
  banderaArgentina,
  banderaChile,
  banderaEcuador
} from '../../assets/logos/index.js';

const countriesMap = {
  argentina: { id: 4, nombre: 'Argentina', slug: 'argentina', bandera: banderaArgentina },
  chile:     { id: 5, nombre: 'Chile',     slug: 'chile',     bandera: banderaChile     },
  ecuador:   { id: 6, nombre: 'Ecuador',   slug: 'ecuador',   bandera: banderaEcuador   }
};

const initialForm = {
  nombre: '',
  correo: '',
  telefono: '',
  finalidad: '',
  mensaje: ''
};

export default function ContactoPage() {
  const { paisSlug } = useParams();
  const navigate = useNavigate();

  const currentPais =
    countriesMap[paisSlug] ||
    countriesMap[localStorage.getItem('publicCountry')] ||
    null;

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (paisSlug && countriesMap[paisSlug]) {
      localStorage.setItem('publicCountry', paisSlug);
    }
  }, [paisSlug]);

  function handleCountryChange(event) {
    const slug = event.target.value;
    setMessage('');
    setError('');
    if (slug && countriesMap[slug]) {
      localStorage.setItem('publicCountry', slug);
      navigate(`/paises/${slug}/solicitudes`, { replace: true });
    } else {
      localStorage.removeItem('publicCountry');
      navigate('/solicitudes', { replace: true });
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validateForm() {
    if (!currentPais) return 'Debes seleccionar un país de destino válido.';
    if (!form.nombre.trim()) return 'El nombre completo es obligatorio.';
    if (!form.correo.trim()) return 'El correo electrónico es obligatorio.';
    if (!form.telefono.trim()) return 'El número de teléfono es obligatorio.';
    if (!form.finalidad.trim()) return 'Debes seleccionar una finalidad.';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.correo)) return 'El formato del correo no es válido.';
    if (form.telefono.length < 7) return 'El teléfono debe tener al menos 7 caracteres.';
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      setLoading(false);
      return;
    }

    try {
      const payload = {
        pais_id: currentPais.id,
        nombre:    form.nombre.trim(),
        correo:    form.correo.trim(),
        telefono:  form.telefono.trim(),
        finalidad: form.finalidad,
        mensaje:   form.mensaje.trim()
      };
      await axiosClient.post('/solicitudes/public', payload);
      setMessage(`Solicitud procesada correctamente para ${currentPais.nombre}.`);
      setForm(initialForm);
    } catch (err) {
      setError(err.response?.data?.error || 'Error inesperado. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="public-contact-page">
      <section className="public-contact-hero">
        <div className="container text-center text-lg-start">
          <h1 className="d-inline-flex align-items-center gap-3 flex-wrap justify-content-center justify-content-lg-start animate-fade-in">
            {currentPais && (
              <img
                src={currentPais.bandera}
                alt={`Bandera de ${currentPais.nombre}`}
                className="hero-country-flag"
              />
            )}
            <span>
              {currentPais
                ? `Contáctanos en ${currentPais.nombre}`
                : 'Formulario de Contacto Multipaís'}
            </span>
          </h1>
          <p className="hero-subtitle">
            Registra tu requerimiento. Tu solicitud será direccionada
            automáticamente a la mesa de control del país seleccionado.
          </p>
        </div>
      </section>

      <section className="container public-contact-section">
        <div className="row g-4 align-items-stretch">

          {/* COLUMNA IZQUIERDA */}
          <div className="col-lg-5">
            <div className="public-contact-info-card interactive-card">
              <div className="contact-icon-box">
                <i className="bi bi-envelope-paper" />
              </div>
              <h2>Gestión Centralizada</h2>
              <p className="contact-info-desc">
                Al procesar el formulario, tus datos ingresan al flujo
                operativo interno de administración regional de manera segura.
              </p>

              <div className="contact-info-list">
                <div className="info-item-hover">
                  {currentPais ? (
                    <img
                      src={currentPais.bandera}
                      alt={`Bandera de ${currentPais.nombre}`}
                      className="info-flag-icon"
                    />
                  ) : (
                    <i className="bi bi-geo-alt-fill" />
                  )}
                  <span className="info-label">Destino de radicación</span>
                  <strong className="text-uppercase info-value">
                    {currentPais ? currentPais.nombre : 'Por definir...'}
                  </strong>
                </div>

                <div className="info-item-hover">
                  <i className="bi bi-shield-lock-fill" />
                  <span className="info-label">Tratamiento</span>
                  <strong className="info-value">Seguimiento de Ticket CMS</strong>
                </div>

                <div className="info-item-hover">
                  <i className="bi bi-hourglass-split" />
                  <span className="info-label">Estado de Ingreso</span>
                  <strong className="info-value">Pendiente de revisión</strong>
                </div>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA */}
          <div className="col-lg-7">
            <div className="public-contact-form-card interactive-card">
              <h2>Enviar nueva solicitud</h2>
              <p className="form-subtitle">Completa todos los campos para agilizar el proceso.</p>

              {message && (
                <div className="alert alert-success alert-dismissible fade show border-0 shadow-sm" role="alert">
                  <i className="bi bi-check-circle-fill me-2" />
                  <strong className="me-1">¡Éxito!</strong> {message}
                  <button type="button" className="btn-close" onClick={() => setMessage('')} />
                </div>
              )}

              {error && (
                <div className="alert alert-danger alert-dismissible fade show border-0 shadow-sm" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2" />
                  <strong className="me-1">Atención:</strong> {error}
                  <button type="button" className="btn-close" onClick={() => setError('')} />
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">

                  <div className="col-12 form-group-interactive">
                    <label htmlFor="pais-select" className="form-label">
                      ¿A qué región va dirigida esta solicitud?
                    </label>
                    <div className="input-flag-container">
                      <select
                        id="pais-select"
                        className="form-select custom-select-padding interactive-input"
                        value={currentPais ? currentPais.slug : ''}
                        onChange={handleCountryChange}
                        required
                      >
                        <option value="">Selecciona el país destino</option>
                        <option value="argentina">Argentina</option>
                        <option value="chile">Chile</option>
                        <option value="ecuador">Ecuador</option>
                      </select>
                      {currentPais && (
                        <img
                          src={currentPais.bandera}
                          alt=""
                          className="absolute-flag"
                        />
                      )}
                    </div>
                  </div>

                  <div className="col-md-6 form-group-interactive">
                    <label htmlFor="nombre" className="form-label">Nombre completo</label>
                    <input id="nombre" className="form-control interactive-input" name="nombre" value={form.nombre} onChange={handleChange} placeholder="Ej: Carlos Ramírez" required />
                  </div>

                  <div className="col-md-6 form-group-interactive">
                    <label htmlFor="correo" className="form-label">Correo electrónico</label>
                    <input id="correo" className="form-control interactive-input" type="email" name="correo" value={form.correo} onChange={handleChange} placeholder="nombre@correo.com" required />
                  </div>

                  <div className="col-md-6 form-group-interactive">
                    <label htmlFor="telefono" className="form-label">Teléfono / Celular</label>
                    <input id="telefono" className="form-control interactive-input" name="telefono" value={form.telefono} onChange={handleChange} placeholder="Ej: +57 3001234567" required />
                  </div>

                  <div className="col-md-6 form-group-interactive">
                    <label htmlFor="finalidad" className="form-label">Finalidad de la solicitud</label>
                    <select id="finalidad" className="form-select interactive-input" name="finalidad" value={form.finalidad} onChange={handleChange} required>
                      <option value="">Selecciona una opción</option>
                      <option value="Servicio">Servicio Técnico</option>
                      <option value="Programa EDIFICA">Programa EDIFICA</option>
                      <option value="Shows y conferencias">Shows y conferencias</option>
                    </select>
                  </div>

                  <div className="col-12 form-group-interactive">
                    <label htmlFor="mensaje" className="form-label">Mensaje / Requerimiento</label>
                    <textarea id="mensaje" className="form-control interactive-input" name="mensaje" rows="4" value={form.mensaje} onChange={handleChange} placeholder="Describe detalladamente tu requerimiento..." />
                  </div>
                </div>

                <button type="submit" className="public-submit-btn mt-4" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Procesando envío...
                    </>
                  ) : (
                    <>
                      Radicar Solicitud
                      <i className="bi bi-send-fill ms-2 btn-icon-animate" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

        </div>
      </section>
    </main>
  );
}
