import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createNoticia,
  getNoticiaById,
  updateNoticia,
  uploadNoticiaImage
} from '../../services/noticiaService';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../hooks/useAuth';

const generateSlug = (text) => {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
};

export default function NoticiaFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === 'superadmin';

  const [paises, setPaises] = useState([]);
  const [form, setForm] = useState({
    pais_id: '',
    titulo: '',
    slug: '',
    resumen: '',
    contenido: '',
    imagen_principal_url: '',
    estado: 'borrador'
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // 🌌 Estado para la perspectiva tridimensional del Hero
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  // Cargar países
  useEffect(() => {
    const loadPaises = async () => {
      try {
        const res = await axiosClient.get('/paises');
        let paisesData = res.data;
        if (!isSuperAdmin && user?.pais_id) {
          paisesData = paisesData.filter(p => p.id === user.pais_id);
        }
        setPaises(paisesData);
        if (!isSuperAdmin && user?.pais_id && !form.pais_id) {
          setForm(prev => ({ ...prev, pais_id: user.pais_id }));
        }
      } catch {
        setError('Error al cargar países');
      }
    };
    loadPaises();
  }, [isSuperAdmin, user?.pais_id, form.pais_id]);

  // Cargar noticia si es edición
  useEffect(() => {
    if (!isEdit) return;
    async function loadNoticia() {
      setLoadingData(true);
      try {
        const data = await getNoticiaById(id);
        setForm({
          pais_id: data.pais?.id || '',
          titulo: data.titulo || '',
          slug: data.slug || '',
          resumen: data.resumen || '',
          contenido: data.contenido || '',
          imagen_principal_url: data.imagen_principal_url || '',
          estado: data.estado || 'borrador'
        });
        setPreview(data.imagen_principal_url || '');
      } catch (err) {
        setError(err.response?.data?.error || 'Error al cargar noticia');
      } finally {
        setLoadingData(false);
      }
    }
    loadNoticia();
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (name === 'titulo') {
      const newSlug = generateSlug(value);
      setForm(prev => ({
        ...prev,
        slug: prev.slug === generateSlug(prev.titulo) ? newSlug : prev.slug
      }));
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) {
      setFile(null);
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setForm(prev => ({ ...prev, imagen_principal_url: '' }));
  };

  const handleUrlChange = (e) => {
    const url = e.target.value;
    setForm(prev => ({ ...prev, imagen_principal_url: url }));
    setPreview(url);
    setFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        pais_id: Number(form.pais_id),
        slug: form.slug || generateSlug(form.titulo)
      };
      let noticiaId = id;
      if (isEdit) {
        await updateNoticia(id, payload);
      } else {
        const response = await createNoticia(payload);
        noticiaId = response.noticia.id;
      }
      if (file) {
        await uploadNoticiaImage(noticiaId, file);
      }
      setMessage(isEdit ? 'Noticia actualizada correctamente' : 'Noticia creada correctamente');
      setTimeout(() => navigate('/admin/noticias'), 800);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar noticia');
    } finally {
      setLoading(false);
    }
  };

  // Giroscopio interactivo para el Hero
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

  if (loadingData) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando noticia...</span>
        </div>
      </div>
    );
  }

  const estadoConfig = {
    borrador:     { cls: 'status-draft',     label: 'Borrador' },
    publicado:    { cls: 'status-published',   label: 'Publicado' },
    despublicado: { cls: 'status-unpublished', label: 'Despublicado' }
  };

  return (
    <div className="dashboard-wrapper">
      {/* 🚀 CSS INCORPORADO PARA MODO CLARO INNOVADOR Y COMPONENTES FORM */}
      <style>{`
        /* Adaptabilidad de Variables en Modo Claro */
        body.light-mode, body.light, [data-theme="light"] {
          --light-bg-card: #ffffff;
          --light-border: rgba(0, 0, 0, 0.08);
          --input-bg: #f8fafc;
          --input-text: #0f172a;
          --input-border: #e2e8f0;
        }

        /* 1. HERO BANNER INTERACTIVO */
        .light-mode .dashboard-hero, .light .dashboard-hero, [data-theme="light"] .dashboard-hero {
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%) !important;
          border: 1px solid rgba(0, 0, 0, 0.08) !important;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.04) !important;
        }
        .light-mode .dashboard-hero h1, .light .dashboard-hero h1, [data-theme="light"] .dashboard-hero h1 {
          color: #0f172a !important;
        }
        .light-mode .dashboard-label, .light .dashboard-label, [data-theme="light"] .dashboard-label {
          background: rgba(15, 23, 42, 0.08) !important;
          color: #0f172a !important;
          border: 1px solid rgba(15, 23, 42, 0.15) !important;
        }
        .light-mode .hero-cyber-mesh {
          opacity: 0.25 !important;
          mix-blend-mode: multiply !important;
        }

        /* 2. ESTILIZACIÓN DE TARJETAS DE FORMULARIO */
        .light-mode .card, .light .card, [data-theme="light"] .card {
          background: #ffffff !important;
          border: 1px solid rgba(0, 0, 0, 0.06) !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02) !important;
        }
        .light-mode .form-section-title, .light .form-section-title {
          color: #0f172a !important;
        }
        .light-mode .form-section-subtitle, .light .form-section-subtitle {
          color: #64748b !important;
        }

        /* 3. INPUTS CIBERNÉTICOS ADAPTATIVOS */
        .light-mode .form-control, .light-mode .form-select,
        .light .form-control, .light .form-select,
        [data-theme="light"] .form-control, [data-theme="light"] .form-select {
          background-color: #f8fafc !important;
          color: #0f172a !important;
          border: 1px solid #cbd5e1 !important;
        }
        .light-mode .form-control:focus, .light-mode .form-select:focus,
        .light .form-control:focus, .light .form-select:focus {
          background-color: #ffffff !important;
          border-color: #6366f1 !important;
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.15) !important;
        }
        .light-mode .form-hint, .light .form-hint {
          color: #64748b !important;
        }

        /* 4. PREVISUALIZACIÓN DE IMÁGENES HOLOGRÁFICAS */
        .image-preview-box {
          position: relative;
          border-radius: 12px;
          overflow: hidden;
          border: 2px dashed rgba(99, 102, 241, 0.3);
          background: rgba(99, 102, 241, 0.02);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .image-preview-box:hover {
          border-color: #6366f1;
          box-shadow: 0 8px 25px rgba(99, 102, 241, 0.15);
        }
        .image-preview-img {
          width: 100%;
          max-height: 280px;
          object-fit: cover;
          display: block;
          transition: transform 0.5s ease;
        }
        .image-preview-box:hover .image-preview-img {
          transform: scale(1.02);
        }

        /* 5. TARJETA DE CONSEJOS (TIPS) */
        .light-mode .form-tips-card, .light .form-tips-card, [data-theme="light"] .form-tips-card {
          background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%) !important;
          border: 1px solid rgba(34, 197, 94, 0.2) !important;
        }
        .light-mode .form-tips-title, .light .form-tips-title {
          color: #166534 !important;
        }
        .light-mode .form-tips-list li, .light .form-tips-list li {
          color: #1e293b !important;
        }
        .light-mode .form-tips-icon, .light .form-tips-icon {
          color: #22c55e !important;
          background: rgba(34, 197, 94, 0.1) !important;
        }
      `}</style>

      {/* ALERTAS DE SISTEMA */}
      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {message}
          <button type="button" className="btn-close" onClick={() => setMessage('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      {/* HERO BANNER GIROSCOPIADO INTERACTIVO */}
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
            <span className="dashboard-label">{isEdit ? '✏️ Modo Edición' : '➕ Modo Creación'}</span>
            <h1 className="mb-1">{isEdit ? 'Editar noticia' : 'Nueva noticia'}</h1>
            <p className="mb-0 text-muted">Completa los parámetros de datos para la publicación multipaís.</p>
          </div>
          <div className="dashboard-hero-icon">
            <i className="bi bi-newspaper" />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          {/* COLUMNA PRINCIPAL */}
          <div className="col-lg-8">
            
            {/* INFORMAClÓN BÁSICA */}
            <div className="card border-0 mb-4">
              <div className="card-body">
                <div className="form-section-header mb-4">
                  <div className="form-section-icon purple">
                    <i className="bi bi-info-circle" />
                  </div>
                  <div>
                    <h5 className="form-section-title">Información básica</h5>
                    <p className="form-section-subtitle">Define las claves de indexación, título y enlaces permanentes.</p>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Título <span className="text-danger">*</span></label>
                  <input
                    className="form-control form-control-interactive"
                    name="titulo"
                    value={form.titulo}
                    onChange={handleChange}
                    placeholder="Escribe el título de la noticia..."
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Slug (URL amigable)</label>
                  <input
                    className="form-control form-control-interactive"
                    name="slug"
                    value={form.slug}
                    onChange={handleChange}
                    placeholder="se-genera-automaticamente"
                  />
                  <small className="form-hint">Déjalo vacío para que el sistema asigne la ruta basada en el título.</small>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Resumen de entrada <span className="text-danger">*</span></label>
                  <textarea
                    className="form-control form-control-interactive"
                    name="resumen"
                    rows="3"
                    value={form.resumen}
                    onChange={handleChange}
                    placeholder="Escribe una introducción corta para los listados..."
                    required
                  />
                  <small className="form-hint">Este fragmento se renderizará en los feeds globales de las tarjetas públicas.</small>
                </div>
              </div>
            </div>

            {/* CONTENIDO PRINCIPAL */}
            <div className="card border-0 mb-4">
              <div className="card-body">
                <div className="form-section-header mb-4">
                  <div className="form-section-icon blue">
                    <i className="bi bi-file-text" />
                  </div>
                  <div>
                    <h5 className="form-section-title">Cuerpo de la noticia</h5>
                    <p className="form-section-subtitle">Desarrollo narrativo completo del módulo.</p>
                  </div>
                </div>

                <textarea
                  className="form-control form-control-interactive"
                  name="contenido"
                  rows="12"
                  value={form.contenido}
                  onChange={handleChange}
                  placeholder="Escribe el desarrollo completo del artículo..."
                  required
                />
              </div>
            </div>

            {/* COMPONENTE DE IMAGEN MULTIMEDIA */}
            <div className="card border-0 mb-4">
              <div className="card-body">
                <div className="form-section-header mb-4">
                  <div className="form-section-icon orange">
                    <i className="bi bi-image" />
                  </div>
                  <div>
                    <h5 className="form-section-title">Imagen principal</h5>
                    <p className="form-section-subtitle">Vincular mediante CDN remoto o subir archivo directo al servidor.</p>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">URL de la imagen</label>
                    <input
                      className="form-control form-control-interactive"
                      name="imagen_principal_url"
                      value={form.imagen_principal_url}
                      onChange={handleUrlChange}
                      placeholder="https://images.unsplash.com/foto..."
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Subir archivo local</label>
                    <input
                      className="form-control form-control-interactive"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                  </div>
                </div>

                {preview && (
                  <div className="image-preview-box mt-4">
                    <img src={preview} alt="Holograma de previsualización" className="image-preview-img" />
                    <div className="image-preview-overlay">
                      <span><i className="bi bi-eye-fill me-2" />Previsualización activa</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUMNA LATERAL (PROCESAMIENTO Y ESTADO) */}
          <div className="col-lg-4">
            <div className="card border-0 mb-4">
              <div className="card-body">
                <h5 className="form-section-title mb-4">Configuración de despliegue</h5>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Asignación de Región / País <span className="text-danger">*</span></label>
                  <select
                    className="form-select form-select-interactive"
                    name="pais_id"
                    value={form.pais_id}
                    onChange={handleChange}
                    required
                    disabled={!isSuperAdmin}
                  >
                    <option value="">Seleccione el país destino</option>
                    {paises.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre}</option>
                    ))}
                  </select>
                  {!isSuperAdmin && (
                    <small className="form-hint d-block mt-2">País fijado por credenciales regionales. Modificación restringida.</small>
                  )}
                </div>

                <div className="mb-4">
                  <label className="form-label fw-semibold">Estado de Indexación</label>
                  <select
                    className="form-select form-select-interactive"
                    name="estado"
                    value={form.estado}
                    onChange={handleChange}
                  >
                    <option value="borrador">Borrador</option>
                    <option value="publicado">Publicado</option>
                    <option value="despublicado">Despublicado</option>
                  </select>
                </div>

                <div className="estado-indicator p-3 rounded d-flex align-items-center justify-content-between" style={{ background: 'rgba(0,0,0,0.02)', border: '1px solid rgba(0,0,0,0.05)' }}>
                  <span className="estado-indicator-label text-muted small">Canal de estado:</span>
                  <span className={`status-badge ${estadoConfig[form.estado]?.cls} px-3 py-1 rounded-pill fw-semibold`}>
                    {estadoConfig[form.estado]?.label}
                  </span>
                </div>

                <button className="btn btn-primary w-100 mt-4 py-2 fw-semibold dynamic-btn" disabled={loading}>
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2" />Sincronizando...</>
                  ) : (
                    <><i className={`bi ${isEdit ? 'bi-cloud-arrow-up' : 'bi-plus-circle-fill'} me-2`} />
                    {isEdit ? 'Guardar Cambios' : 'Lanzar Publicación'}</>
                  )}
                </button>

                <Link to="/admin/noticias" className="btn btn-outline-secondary w-100 mt-2 py-2 small fw-semibold">
                  Volver al listado
                </Link>
              </div>
            </div>

            {/* SECCIÓN INTELECTUAL DE CONSEJOS */}
            <div className="form-tips-card p-4 rounded h-auto">
              <div className="d-flex align-items-center gap-2 mb-3">
                <div className="form-tips-icon"><i className="bi bi-lightning-charge-fill" /></div>
                <h6 className="form-tips-title mb-0 fw-bold">Protocolos del CMS</h6>
              </div>
              <ul className="form-tips-list ps-3 mb-0 low-gap">
                <li>Los slugs autogenerados limpian tildes y caracteres especiales para SEO.</li>
                <li>Los resúmenes atractivos incrementan el CTR en los portales públicos.</li>
                <li>Mantener en borrador hasta validar la resolución de la portada.</li>
              </ul>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}