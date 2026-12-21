import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import logo from "../../assets/logo-punto-electric.jpg";
import "./layout.css";

const Layout = ({ usuario, onLogout }) => {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();

  // Enlaces que se usan a diario
  const links = [
    { to: "/dashboard", texto: "Inicio (Dashboard)", icono: "bi-house" },
    { to: "/productos", texto: "Productos", icono: "bi-box-seam" },
    { to: "/kardex", texto: "Kardex / Movimientos", icono: "bi-arrow-left-right" },
    { to: "/punto-venta", texto: "Punto de Venta", icono: "bi-cart" },
    { to: "/cotizaciones", texto: "Cotizaciones", icono: "bi-file-earmark-text" },
    { to: "/ventas", texto: "Ventas / Reporte", icono: "bi-receipt" },
  ];

  // Enlaces dentro del desplegable "Administración"
  const adminLinks = [
    { to: "/categorias", texto: "Categorías", icono: "bi-folder" },
    { to: "/proveedores", texto: "Proveedores", icono: "bi-people" },
  ];

  if (usuario.rol === "Administrador") {
    adminLinks.push({ to: "/usuarios", texto: "Usuarios", icono: "bi-person" });
  }

  adminLinks.push({ to: "/configuracion", texto: "Configuración", icono: "bi-gear" });

  const hayHijoActivo = adminLinks.some((l) => pathname.startsWith(l.to));
  const [adminAbierto, setAdminAbierto] = useState(hayHijoActivo);

  const iniciales = usuario.nombre
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src={logo} alt="Punto Electric" className="sidebar-logo" />
        </div>

        <nav className="sidebar-nav">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                "sidebar-link" + (isActive ? " active" : "")
              }
            >
              <i className={`bi ${l.icono}`}></i>
              {l.texto}
            </NavLink>
          ))}

          {/* Grupo desplegable */}
          <button
            type="button"
            className={
              "sidebar-link sidebar-group-btn" +
              (hayHijoActivo && !adminAbierto ? " active" : "")
            }
            onClick={() => setAdminAbierto(!adminAbierto)}
          >
            <i className="bi bi-sliders"></i>
            Administración
            <i className={"bi bi-chevron-down chevron" + (adminAbierto ? " abierto" : "")}></i>
          </button>

          {adminAbierto && (
            <div className="sidebar-submenu">
              {adminLinks.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    "sidebar-link sub-link" + (isActive ? " active" : "")
                  }
                >
                  <i className={`bi ${l.icono}`}></i>
                  {l.texto}
                </NavLink>
              ))}
            </div>
          )}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-user" onClick={() => setMenuAbierto(!menuAbierto)}>
            <div className="avatar">{iniciales}</div>
            <span>{usuario.nombre}</span>
            <i className="bi bi-chevron-down"></i>

            {menuAbierto && (
              <div className="user-menu">
                <div className="user-menu-rol">{usuario.rol}</div>
                <button onClick={onLogout}>
                  <i className="bi bi-box-arrow-right"></i> Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;