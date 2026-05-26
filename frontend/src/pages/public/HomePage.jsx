import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { banderasPais } from "../../assets/logos/index.js";

const countries = [
  { slug: "argentina", name: "Argentina" },
  { slug: "chile", name: "Chile" },
  { slug: "ecuador", name: "Ecuador" },
];

const stats = [
  { value: "3", label: "Países activos" },
  { value: "500+", label: "Historias de vida" },
  { value: "12K+", label: "Personas impactadas" },
  { value: "8+", label: "Años de impacto" },
];

export default function HomePage() {
  const [activeCountry, setActiveCountry] = useState(
    localStorage.getItem("publicCountry") || "argentina",
  );
  const [hoveredCountry, setHoveredCountry] = useState(null);
  const [visible, setVisible] = useState(false);

  // Coordenadas para Paralaje e Inclinación 3D
  const [transformStyle, setTransformStyle] = useState({
    x: 0,
    y: 0,
    rotateX: 0,
    rotateY: 0,
  });

  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const handleMouseMove = (e) => {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;

    const moveX = (clientX - innerWidth / 2) * 0.03;
    const moveY = (clientY - innerHeight / 2) * 0.03;
    const rotateY = ((clientX - innerWidth / 2) / innerWidth) * 18;
    const rotateX = -((clientY - innerHeight / 2) / innerHeight) * 18;

    setTransformStyle({ x: moveX, y: moveY, rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setTransformStyle({ x: 0, y: 0, rotateX: 0, rotateY: 0 });
  };

  function toggleTheme() {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }

  function saveCountry(slug) {
    localStorage.setItem("publicCountry", slug);
    setActiveCountry(slug);
  }

  const displayCountry = hoveredCountry || activeCountry;

  return (
    <>
      <button
        onClick={toggleTheme}
        className="theme-toggle-btn"
        aria-label="Cambiar tema claro/oscuro"
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          zIndex: 1000,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(8px)",
          border: "none",
          borderRadius: "50%",
          width: "44px",
          height: "44px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.4rem",
          color: "#fff",
          transition: "all 0.2s ease",
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
        }}
      >
        {theme === "light" ? "🌙" : "☀️"}
      </button>

      <section
        className="home-page"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div className="home-hero-section" style={{ perspective: "1200px" }}>
          {/* CONTENEDOR SUPREMO DEL MAPA INTERACTIVO */}
          <div
            className="home-hero-map-wrapper"
            aria-hidden="true"
            style={{
              transform: `translate(calc(-50% + ${transformStyle.x}px), calc(-50% + ${transformStyle.y}px)) 
                          rotateX(${transformStyle.rotateX}deg) 
                          rotateY(${transformStyle.rotateY}deg)`,
            }}
          >
            {/* CAPA DE RESPALDO DE LUZ AMBIENTAL (Glow Backdrop) */}
            <div className="map-glow-backdrop" />

            {/* Silueta Continental */}
            <div className="hero-map-overlay-high" />

            {/* Pulsos concéntricos de Red */}
            <div className="map-radar-pulse pulse-1" />
            <div className="map-radar-pulse pulse-2" />

            {/* Nodos de Red Eléctricos */}
            <div className="map-node node-co" title="Colombia" />
            <div className="map-node node-ec" />
            <div className="map-node node-cl" />
            <div className="map-node node-ar" />

            {/* Micro-flujos de datos en tiempo real */}
            <svg className="map-high-connections" viewBox="0 0 800 800">
              <path
                d="M 390,260 L 360,310"
                className="data-stream stream-fast"
              />
              <path
                d="M 360,310 L 380,560"
                className="data-stream stream-medium"
              />
              <path
                d="M 380,560 L 410,620"
                className="data-stream stream-slow"
              />
              <path
                d="M 390,260 L 460,300"
                className="data-stream stream-cross"
              />
            </svg>
          </div>

          <div className="hero-particles" aria-hidden="true">
            {[...Array(6)].map((_, i) => (
              <div key={i} className={`particle particle-${i + 1}`} />
            ))}
          </div>

          <div
            className={`home-hero-content ${visible ? "home-hero-content--visible" : ""}`}
          >
            <div className="home-hero-top">
              <span className="public-badge">Red Latinoamericana</span>
            </div>

            <h1 className="home-hero-title">
              Un propósito que nació
              <br />
              <span className="home-hero-accent">de Colombia</span>
            </h1>

            <p className="home-hero-subtitle">
              Hoy inspira a toda Latinoamérica
            </p>

            <div className="home-countries-section">
              <p className="home-countries-label">Elige tu portal</p>

              <div className="home-countries-row">
                {countries.map((country, i) => {
                  const isActive = activeCountry === country.slug;
                  const isHovered = hoveredCountry === country.slug;
                  return (
                    <Link
                      key={country.slug}
                      to={`/paises/${country.slug}/noticias`}
                      className={`home-country-bubble ${isActive ? "home-country-bubble--active" : ""} ${isHovered ? "home-country-bubble--hovered" : ""}`}
                      onClick={() => saveCountry(country.slug)}
                      onMouseEnter={() => setHoveredCountry(country.slug)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      style={{ animationDelay: `${i * 0.1}s` }}
                    >
                      <div className="home-country-flag-wrap">
                        <img
                          src={banderasPais[country.slug.toLowerCase()]}
                          alt={`Bandera ${country.name}`}
                          className="home-country-flag"
                        />
                      </div>

                      <span className="home-country-code">{country.code}</span>
                      <span className="home-country-name">{country.name}</span>

                      {isActive && (
                        <span
                          className="home-country-active-dot"
                          aria-label="País seleccionado"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>

              <div className="home-cta-row">
                <Link
                  to={`/paises/${displayCountry}/noticias`}
                  className="home-cta-primary"
                  onClick={() => saveCountry(displayCountry)}
                >
                  <i className="bi bi-newspaper" /> Ver noticias
                </Link>
                <Link
                  to={`/paises/${displayCountry}/testimonios`}
                  className="home-cta-secondary"
                  onClick={() => saveCountry(displayCountry)}
                >
                  <i className="bi bi-chat-quote" /> Testimonios
                </Link>
                <Link
                  to={`/paises/${displayCountry}/solicitudes`}
                  className="home-cta-outline"
                  onClick={() => saveCountry(displayCountry)}
                >
                  <i className="bi bi-envelope-paper" /> Solicitudes
                </Link>
              </div>
            </div>

            <p className="home-hero-description">
              Una red que une personas, empresas y comunidades para construir
              una región más humana, productiva y consciente.
            </p>
          </div>
        </div>

        <div className="home-stats-section">
          <div className="home-stats-grid">
            {stats.map((stat, i) => (
              <div key={i} className="home-stat-card">
                <strong className="home-stat-value">{stat.value}</strong>
                <span className="home-stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
