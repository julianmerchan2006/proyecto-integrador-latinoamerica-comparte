import { useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { logoPrincipal } from "../assets/logos/index.js";

const defaultCountry = "argentina";

const countries = [
  { slug: "ecuador", name: "Ecuador" },
  { slug: "argentina", name: "Argentina" },
  { slug: "chile", name: "Chile" },
];

const navItems = [
  { label: "Noticias", path: "noticias" },
  { label: "Testimonios", path: "testimonios" },
  { label: "Solicitudes", path: "solicitudes" },
];

export default function PublicLayout() {
  const { paisSlug } = useParams();
  const [openMenu, setOpenMenu] = useState(null);

  const selectedCountry =
    paisSlug || localStorage.getItem("publicCountry") || defaultCountry;

  function handleCountryClick(slug) {
    localStorage.setItem("publicCountry", slug);
    setOpenMenu(null);
  }

  function toggleMenu(label) {
    setOpenMenu((prev) => (prev === label ? null : label));
  }

  return (
    <div className="public-site">
      <header className="public-navbar">
        {/* LOGO */}
        <Link to="/" className="public-logo">
          <img
            src={logoPrincipal}
            alt="Latinoamérica Comparte"
            style={{ height: "70px", objectFit: "contain" }}
          />
        </Link>

        <nav className="public-menu">
          {navItems.map(({ label, path }) => (
            <div
              key={label}
              className="navbar-item-dropdown"
              onMouseEnter={() => setOpenMenu(label)}
              onMouseLeave={() => setOpenMenu(null)}
              style={{ position: "relative" }}
            >
              {/* TRIGGER */}
              <NavLink
                to={`/paises/${selectedCountry}/${path}`}
                className={({ isActive }) =>
                  `dropdown-trigger${isActive ? " dropdown-trigger--active" : ""}`
                }
                onClick={() => toggleMenu(label)}
              >
                {label}
                <i
                  className="bi bi-chevron-down"
                  style={{
                    fontSize: "0.72rem",
                    marginLeft: "5px",
                    transition: "transform 0.2s ease",
                    transform:
                      openMenu === label ? "rotate(180deg)" : "rotate(0deg)",
                    display: "inline-block",
                  }}
                />
              </NavLink>

              {/* DROPDOWN */}
              <div
                className={`dropdown-menu-box${openMenu === label ? " dropdown-menu-box--open" : ""}`}
              >
                <div className="dropdown-header">Portal por país</div>
                {countries.map((country) => (
                  <Link
                    key={country.slug}
                    to={`/paises/${country.slug}/${path}`}
                    className={`dropdown-item${selectedCountry === country.slug ? " dropdown-item--active" : ""}`}
                    onClick={() => handleCountryClick(country.slug)}
                  >
                    <i
                      className="bi bi-globe2"
                      style={{ fontSize: "0.85rem", opacity: 0.7 }}
                    />
                    {country.name}
                    {selectedCountry === country.slug && (
                      <i
                        className="bi bi-check2"
                        style={{ marginLeft: "auto", color: "#00c896" }}
                      />
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))}

          <Link to="/admin/login" className="public-login-btn">
            Ingresar
          </Link>
        </nav>
      </header>

      <Outlet />
    </div>
  );
}
