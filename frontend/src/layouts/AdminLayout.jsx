import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
// CORRECCIÓN: Importamos solo el logo principal y el diccionario de banderas
import { logoPrincipal, banderasPais } from "../assets/logos/index.js";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // CORRECCIÓN: Buscamos de forma directa la bandera usando el slug del usuario
  const slug = user?.pais?.slug?.toLowerCase() || "";
  const bandera = banderasPais[slug];

  function handleLogout() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        {/* BRAND BOX */}
        <div className="brand-box">
          <img
            // CORRECCIÓN: El único logo que se renderiza siempre es el principal
            src={logoPrincipal}
            alt="CMS Multipaís"
            style={{ height: "48px", objectFit: "contain" }}
          />
          <div>
            <h4>CMS Multipaís</h4>
            <span>Panel administrativo</span>
          </div>
        </div>

        {/* BANDERA DEL PAÍS — entre brand-box y menú */}
        {user?.pais && bandera && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "6px",
              padding: "1rem 0",
              borderBottom: "1px solid rgba(255,255,255,0.1)",
              borderTop: "1px solid rgba(255,255,255,0.1)",
              margin: "0.5rem 1rem",
            }}
          >
            <img
              src={bandera}
              alt={`Bandera ${user.pais.nombre}`}
              style={{
                height: "64px",
                objectFit: "contain",
                borderRadius: "4px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
              }}
            />
          </div>
        )}

        <nav className="admin-menu">
          <NavLink to="/admin/dashboard" className="admin-link">
            <i className="bi bi-grid-1x2-fill" /> Dashboard
          </NavLink>
          <NavLink to="/admin/noticias" className="admin-link">
            <i className="bi bi-newspaper" /> Noticias
          </NavLink>
          <NavLink to="/admin/testimonios" className="admin-link">
            <i className="bi bi-chat-quote-fill" /> Testimonios
          </NavLink>

          {["superadmin", "admin_pais"].includes(user?.rol) && (
            <NavLink to="/admin/solicitudes" className="admin-link">
              <i className="bi bi-envelope-paper-fill" /> Solicitudes
            </NavLink>
          )}

          <NavLink to="/admin/profile" className="admin-link">
            <i className="bi bi-person-circle" /> Mi perfil
          </NavLink>
          <NavLink to="/admin/change-password" className="admin-link">
            <i className="bi bi-key-fill" /> Cambiar contraseña
          </NavLink>
          <NavLink to="/admin/security-question" className="admin-link">
            <i className="bi bi-shield-lock-fill" /> Pregunta de seguridad
          </NavLink>

          {user?.rol === "superadmin" && (
            <NavLink to="/admin/users" className="admin-link">
              <i className="bi bi-people-fill" /> Usuarios
            </NavLink>
          )}
          {(user?.rol === "superadmin" || user?.rol === "admin_pais") && (
            <NavLink to="/admin/auditoria" className="admin-link">
              <i className="bi bi-activity" /> Auditoría
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <small>Latinoamérica Comparte</small>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span className="theme-toggle-label">
              {document.documentElement.getAttribute("data-theme") === "dark"
                ? "☀️"
                : "🌙"}
            </span>
            <button
              className="theme-toggle"
              onClick={() => {
                const html = document.documentElement;
                const current = html.getAttribute("data-theme");
                html.setAttribute(
                  "data-theme",
                  current === "dark" ? "light" : "dark",
                );
              }}
              aria-label="Cambiar tema"
            />
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="topbar-label">Bienvenido</p>
            <h5>
              {user?.nombre} {user?.apellido}
            </h5>
            <span>{user?.rol}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right" /> Cerrar sesión
          </button>
        </header>

        <section className="admin-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
