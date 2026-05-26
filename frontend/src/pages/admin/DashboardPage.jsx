import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardData } from '../../services/dashboardService';
import { useAuth } from '../../hooks/useAuth';

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (value === 0) return;
    let start = 0;
    const step = Math.ceil(value / (800 / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(start);
    }, 16);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{display}</span>;
}

function DashboardBar({ label, value, total, color }) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="dashboard-bar-item">
      <div className="dashboard-bar-header">
        <span className="dashboard-bar-label">{label}</span>
        <strong className="dashboard-bar-value">
          {value} <small className="dashboard-bar-pct">({percent}%)</small>
        </strong>
      </div>
      <div className="dashboard-bar">
        <div style={{ width: `${percent}%`, background: color }} />
      </div>
    </div>
  );
}

function DashboardList({ title, items, empty, icon }) {
  return (
    <div className="card border-0 h-100 bg-card-custom">
      <div className="card-body">
        <div className="dashboard-list-header">
          <div className="dashboard-list-icon">
            <i className={`bi ${icon}`} />
          </div>
          <h5 className="dashboard-list-title">{title}</h5>
        </div>
        {items.length === 0 ? (
          <div className="alert alert-warning mb-0">{empty}</div>
        ) : (
          <div className="dashboard-list">
            {items.map((item) =>
              item.to ? (
                <Link key={item.id} to={item.to} className="dashboard-list-item">
                  <strong>{item.title}</strong>
                  <span>{item.subtitle}</span>
                </Link>
              ) : (
                <div key={item.id} className="dashboard-list-item">
                  <strong>{item.title}</strong>
                  <span>{item.subtitle}</span>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) return 'Sin fecha';
  return new Date(value).toLocaleDateString('es', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === 'superadmin';
  const isAdmin = user?.rol === 'admin' || user?.rol === 'admin_pais';
  const userPaisId = user?.pais_id;

  const [data, setData] = useState({
    noticias: [], testimonios: [], solicitudes: [], usuarios: [], auditoria: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // 🌌 Estado para el rastreo del mouse (Efecto Innovador de perspectiva)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, rX: 0, rY: 0 });

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        const result = await getDashboardData();
        let filteredNoticias = result.noticias || [];
        let filteredTestimonios = result.testimonios || [];
        let filteredSolicitudes = result.solicitudes || [];

        if (!isSuperAdmin && userPaisId) {
          filteredNoticias = filteredNoticias.filter(n => n.pais?.id === userPaisId);
          filteredTestimonios = filteredTestimonios.filter(t => t.pais?.id === userPaisId);
          filteredSolicitudes = filteredSolicitudes.filter(s => s.pais?.id === userPaisId);
        }

        setData({
          noticias: filteredNoticias,
          testimonios: filteredTestimonios,
          solicitudes: filteredSolicitudes,
          usuarios: result.usuarios || [],
          auditoria: result.auditoria || []
        });
      } catch {
        setError('Error al cargar información del dashboard');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, [isSuperAdmin, userPaisId]);

  const stats = useMemo(() => ({
    noticiasPublicadas: data.noticias.filter(i => i.estado === 'publicado').length,
    noticiasBorrador: data.noticias.filter(i => i.estado === 'borrador').length,
    testimoniosDestacados: data.testimonios.filter(i => i.destacado).length,
    testimoniosPublicados: data.testimonios.filter(i => i.estado === 'publicado').length,
    solicitudesPendientes: data.solicitudes.filter(i => i.estado === 'pendiente').length,
    solicitudesProceso: data.solicitudes.filter(i => i.estado === 'en_proceso').length,
    solicitudesGestionadas: data.solicitudes.filter(i => i.estado === 'gestionada').length,
    usuariosActivos: data.usuarios.filter(i => i.estado === 'activo').length,
  }), [data]);

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches';
  const emoji = hora < 12 ? '☀️' : hora < 18 ? '👋' : '🌙';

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

  const metricCards = [
    { icon: 'bi-newspaper', color: 'purple', label: 'Noticias', value: data.noticias.length, sub: `${stats.noticiasPublicadas} publicadas`, to: '/admin/noticias', alert: false },
    { icon: 'bi-chat-quote-fill', color: 'blue', label: 'Testimonios', value: data.testimonios.length, sub: `${stats.testimoniosDestacados} destacados`, to: '/admin/testimonios', alert: false },
    { icon: 'bi-envelope-paper-fill', color: 'orange', label: 'Solicitudes', value: data.solicitudes.length, sub: `${stats.solicitudesPendientes} pendientes`, to: '/admin/solicitudes', alert: stats.solicitudesPendientes > 0 },
    ...(isSuperAdmin ? [
      { icon: 'bi-people-fill', color: 'green', label: 'Usuarios activos', value: stats.usuariosActivos, sub: `${data.usuarios.length} registrados`, to: '/admin/users', alert: false }
    ] : [])
  ];

  const quickActions = [
    ...((isSuperAdmin || isAdmin) ? [
      { to: '/admin/noticias/create', icon: 'bi-plus-circle', label: 'Nueva noticia', desc: 'Crear y publicar' },
      { to: '/admin/testimonios/create', icon: 'bi-chat-quote', label: 'Nuevo testimonio', desc: 'Agregar historia' }
    ] : []),
    { to: '/admin/solicitudes', icon: 'bi-envelope', label: 'Ver solicitudes', desc: `${stats.solicitudesPendientes} pendientes` },
    { to: '/admin/profile', icon: 'bi-person-circle', label: 'Mi perfil', desc: 'Editar datos' },
    ...((isSuperAdmin || isAdmin) ? [
      { to: '/admin/auditoria', icon: 'bi-activity', label: 'Auditoría', desc: 'Ver bitácora' },
    ] : []),
    ...(isSuperAdmin ? [
      { to: '/admin/users', icon: 'bi-people', label: 'Gestionar usuarios', desc: `${stats.usuariosActivos} activos` },
    ] : [])
  ];

  const miniStats = [
    { label: 'Noticias publicadas', value: stats.noticiasPublicadas, cls: 'mini-stat--purple' },
    { label: 'En borrador', value: stats.noticiasBorrador, cls: 'mini-stat--amber' },
    { label: 'Testimonios activos', value: stats.testimoniosPublicados, cls: 'mini-stat--blue' },
    { label: 'Destacados', value: stats.testimoniosDestacados, cls: 'mini-stat--pink' },
  ];

  const ultimasSolicitudes = data.solicitudes.slice(0, 5).map(i => ({
    id: i.id,
    title: i.nombre,
    subtitle: `${i.correo} · ${i.estado}`,
    to: `/admin/solicitudes/${i.id}/edit`
  }));
  const ultimasNoticias = data.noticias.slice(0, 5).map(i => ({
    id: i.id,
    title: i.titulo,
    subtitle: `${i.pais?.nombre || 'Sin país'} · ${i.estado}`,
    to: `/admin/noticias/${i.id}/edit`
  }));
  const actividadReciente = data.auditoria.slice(0, 5).map(i => ({
    id: i.id,
    title: i.accion,
    subtitle: `${i.modulo} · ${formatDate(i.created_at)}`
  }));

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="system-spinner" />
        <span className="dashboard-loading-text">Cargando dashboard...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {/* 🚀 ARQUITECTURA CSS EN MODO CLARO INTUITIVO E INNOVADOR */}
      <style>{`
        /* Adaptación de Variables Globales */
        body.light-mode, body.light, [data-theme="light"] {
          --light-bg-card: #ffffff;
          --light-border: rgba(0, 0, 0, 0.08);
          --light-text-title: #0f172a;
          --light-text-desc: #475569;
        }

        /* 1. HERO BANNER INTERACTIVO EN MODO CLARO */
        .light-mode .dashboard-hero, .light .dashboard-hero, [data-theme="light"] .dashboard-hero {
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%) !important;
          border: 1px solid rgba(0, 0, 0, 0.08) !important;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.04) !important;
        }
        .light-mode .dashboard-hero h1, .light .dashboard-hero h1, [data-theme="light"] .dashboard-hero h1 {
          color: #0f172a !important;
          text-shadow: none !important;
        }
        .light-mode .dashboard-hero p, .light .dashboard-hero p, [data-theme="light"] .dashboard-hero p {
          color: #475569 !important;
        }
        .light-mode .dashboard-label, .light .dashboard-label, [data-theme="light"] .dashboard-label {
          background: rgba(15, 23, 42, 0.08) !important;
          color: #0f172a !important;
          border: 1px solid rgba(15, 23, 42, 0.15) !important;
        }
        .light-mode .hero-cyber-mesh, .light .hero-cyber-mesh, [data-theme="light"] .hero-cyber-mesh {
          opacity: 0.35 !important;
          mix-blend-mode: multiply !important;
        }
        .light-mode .hero-glow-backdrop, .light .hero-glow-backdrop {
          background: radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%) !important;
        }

        /* 2. TARJETAS DE MÉTRICAS CON EFECTO ELEVADO */
        .light-mode .dashboard-card, .light .dashboard-card, [data-theme="light"] .dashboard-card {
          background: #ffffff !important;
          border: 1px solid rgba(0, 0, 0, 0.07) !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02) !important;
        }
        .light-mode .dashboard-card h3, .light .dashboard-card h3, [data-theme="light"] .dashboard-card h3 {
          color: #0f172a !important;
        }
        .light-mode .dashboard-card small, .light .dashboard-card small, [data-theme="light"] .dashboard-card small {
          color: #475569 !important;
        }
        .light-mode .dashboard-card span, .light .dashboard-card span, [data-theme="light"] .dashboard-card span {
          color: #64748b !important;
        }
        .light-mode .dashboard-card-arrow, .light .dashboard-card-arrow {
          color: #cbd5e1 !important;
        }

        /* 3. SECCIONES CENTRALES (Glassmorphism sutil para luz) */
        .light-mode .card, .light .card, [data-theme="light"] .card,
        .light-mode .bg-card-custom, .light .bg-card-custom, [data-theme="light"] .bg-card-custom {
          background: #ffffff !important;
          border: 1px solid rgba(0, 0, 0, 0.06) !important;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.02) !important;
        }
        .light-mode .dashboard-section-title, .light .dashboard-section-title,
        .light-mode .dashboard-list-title, .light .dashboard-list-title {
          color: #0f172a !important;
        }

        /* 4. COMPONENTES DE DATOS DINÁMICOS */
        .light-mode .dashboard-bar-label, .light .dashboard-bar-label {
          color: #334155 !important;
        }
        .light-mode .dashboard-bar-value, .light .dashboard-bar-value {
          color: #0f172a !important;
        }
        .light-mode .dashboard-bar, .light .dashboard-bar {
          background: #e2e8f0 !important;
        }
        .light-mode .dashboard-mini-stats-label, .light .dashboard-mini-stats-label {
          color: #475569 !important;
          border-color: #f1f5f9 !important;
        }
        .light-mode .mini-stat, .light .mini-stat {
          background: #f8fafc !important;
          border: 1px solid #e2e8f0 !important;
        }
        .light-mode .mini-stat-value, .light .mini-stat-value {
          color: #0f172a !important;
        }
        .light-mode .mini-stat-label, .light .mini-stat-label {
          color: #64748b !important;
        }

        /* 5. BOTONES DE ACCIÓN RÁPIDA INNOVADORES */
        .light-mode .dashboard-action, .light .dashboard-action, [data-theme="light"] .dashboard-action {
          background: #f8fafc !important;
          border: 1px solid #e2e8f0 !important;
        }
        .light-mode .dashboard-action:hover, .light .dashboard-action:hover {
          background: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03) !important;
        }
        .light-mode .dashboard-action-label, .light .dashboard-action-label {
          color: #0f172a !important;
        }
        .light-mode .dashboard-action-desc, .light .dashboard-action-desc {
          color: #64748b !important;
        }

        /* 6. LISTAS E HISTORIALES ELEVADOS */
        .light-mode .dashboard-list-item, .light .dashboard-list-item {
          border-bottom: 1px solid #f1f5f9 !important;
        }
        .light-mode .dashboard-list-item:hover, .light .dashboard-list-item:hover {
          background: #f8fafc !important;
        }
        .light-mode .dashboard-list-item strong, .light .dashboard-list-item strong {
          color: #1e293b !important;
        }
        .light-mode .dashboard-list-item span, .light .dashboard-list-item span {
          color: #64748b !important;
        }
        .light-mode .dashboard-list-icon, .light .dashboard-list-icon {
          background: #f1f5f9 !important;
          color: #475569 !important;
        }
      `}</style>

      {/* HERO BANNER INTERACTIVO ADAPTATIVO */}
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
          <svg className="hero-data-channels" viewBox="0 0 600 200">
            <path d="M 80,40 L 220,160" className="hero-data-stream stream-alpha" />
            <path d="M 400,150 L 490,40" className="hero-data-stream stream-beta" />
          </svg>
        </div>

        <div className="position-relative d-flex justify-content-between align-items-end w-100 flex-wrap gap-3" style={{ zIndex: 3 }}>
          <div>
            <span className="dashboard-label">{saludo} {emoji}</span>
            <h1 className="mb-1">Hola, {user?.nombre} 👋</h1>
            <p className="mb-0 text-muted">Aquí tienes el resumen de actividad de tu CMS Multipaís.</p>
          </div>
          <div className="dashboard-hero-icon">
            <i className="bi bi-speedometer2" />
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger mb-4">{error}</div>}

      {/* TARJETAS MÉTRICAS PRINCIPALES */}
      <div className="row g-3 mb-4">
        {metricCards.map((card, i) => (
          <div key={i} className={isSuperAdmin ? 'col-md-3' : 'col-md-4'}>
            <Link to={card.to} className="dashboard-metric-link">
              <div className="dashboard-card">
                {card.alert && <span className="dashboard-alert-dot" />}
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
            </Link>
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        {/* PANEL DE PROGRESO Y ESTADÍSTICAS */}
        <div className="col-lg-5">
          <div className="card border-0 h-100">
            <div className="card-body">
              <div className="dashboard-section-header">
                <h5 className="dashboard-section-title">Estado de solicitudes</h5>
                <Link to="/admin/solicitudes" className="dashboard-section-link">Ver todas →</Link>
              </div>
              <DashboardBar label="Pendientes" value={stats.solicitudesPendientes} total={data.solicitudes.length} color="linear-gradient(90deg,#fbbf24,#f59e0b)" />
              <DashboardBar label="En proceso" value={stats.solicitudesProceso} total={data.solicitudes.length} color="linear-gradient(90deg,#818cf8,#6366f1)" />
              <DashboardBar label="Gestionadas" value={stats.solicitudesGestionadas} total={data.solicitudes.length} color="linear-gradient(90deg,#34d399,#10b981)" />
              
              <div className="dashboard-mini-stats-section">
                <p className="dashboard-mini-stats-label">Contenido</p>
                <div className="dashboard-mini-stats-grid">
                  {miniStats.map((s, i) => (
                    <div key={i} className={`mini-stat ${s.cls}`}>
                      <div className="mini-stat-value">{s.value}</div>
                      <div className="mini-stat-label">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ACCESOS RÁPIDOS INTERACTIVOS */}
        <div className="col-lg-7">
          <div className="card border-0 h-100">
            <div className="card-body">
              <h5 className="dashboard-section-title" style={{ marginBottom: '20px' }}>Accesos rápidos</h5>
              <div className="dashboard-actions">
                {quickActions.map((action, i) => (
                  <Link key={i} to={action.to} className="dashboard-action dashboard-action--tall">
                    <div className="dashboard-action-top">
                      <i className={`bi ${action.icon}`} />
                      <span className="dashboard-action-label">{action.label}</span>
                    </div>
                    <span className="dashboard-action-desc">{action.desc}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BLOQUES INFERIORES DE LISTADOS */}
      <div className="row g-4">
        <div className="col-lg-4">
          <DashboardList title="Últimas solicitudes" icon="bi-envelope-paper" empty="No hay solicitudes." items={ultimasSolicitudes} />
        </div>
        <div className="col-lg-4">
          <DashboardList title="Últimas noticias" icon="bi-newspaper" empty="No hay noticias." items={ultimasNoticias} />
        </div>
        {(isSuperAdmin || isAdmin) && (
          <div className="col-lg-4">
            <DashboardList title="Actividad reciente" icon="bi-activity" empty="No hay auditoría." items={actividadReciente} />
          </div>
        )}
      </div>
    </div>
  );
}