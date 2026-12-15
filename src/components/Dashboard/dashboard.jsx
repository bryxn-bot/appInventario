import { useState, useEffect } from "react";
import api from "../../services/api";
import "./dashboard.css";

const STOCK_MINIMO = 10; // Bajo stock: menor o igual a este valor
const COLORES = ["#4f7cff", "#ff9f43", "#2ecc9a", "#a55eea", "#ff5e8a", "#f7c948", "#4bcffa", "#8395a7"];

const Dashboard = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [movimientos, setMovimientos] = useState([]);

  useEffect(() => {
    const cargarDatos = async () => {
      const [prod, cat, prov, mov] = await Promise.all([
        api.get("/productos"),
        api.get("/categorias"),
        api.get("/proveedores"),
        api.get("/movimientos"),
      ]);
      setProductos(prod.data);
      setCategorias(cat.data);
      setProveedores(prov.data);
      setMovimientos(mov.data);
    };
    cargarDatos();
  }, []);

  const bajoStock = productos.filter((p) => p.stock <= STOCK_MINIMO);

  // Stock total agrupado por categoría
  const stockPorCategoria = Object.values(
    productos.reduce((acc, p) => {
      const nombre = p.categoria?.nombre || "Sin categoría";
      acc[nombre] = acc[nombre] || { nombre, total: 0 };
      acc[nombre].total += p.stock;
      return acc;
    }, {})
  );

  const totalStock = stockPorCategoria.reduce((s, c) => s + c.total, 0);

  let acumulado = 0;
  const segmentos = stockPorCategoria.map((c, i) => {
    const inicio = (acumulado / totalStock) * 100;
    acumulado += c.total;
    const fin = (acumulado / totalStock) * 100;
    return `${COLORES[i % COLORES.length]} ${inicio}% ${fin}%`;
  });

  const gradiente =
    totalStock > 0 ? `conic-gradient(${segmentos.join(", ")})` : "#e5e7eb";

  const tarjetas = [
    { titulo: "PRODUCTOS TOTALES", valor: productos.length, color: "#4f7cff" },
    { titulo: "CATEGORÍAS", valor: categorias.length, color: "#2ecc9a" },
    { titulo: "PROVEEDORES", valor: proveedores.length, color: "#ff9f43" },
    { titulo: "BAJO STOCK", valor: bajoStock.length, color: "#dc3545", nota: "alertas" },
  ];

  const formatoCantidad = (m) => {
    if (m.tipo_movimiento === "Entrada") return `+${m.cantidad}`;
    if (m.tipo_movimiento === "Salida") return `-${m.cantidad}`;
    return `=${m.cantidad}`;
  };

  const clasePill = (tipo) => {
    if (tipo === "Entrada") return "pill pill--entrada";
    if (tipo === "Salida") return "pill pill--salida";
    return "pill pill--otro";
  };

  return (
    <div className="dash">
      <h4 className="dash-titulo">Control de inventario</h4>
      <p className="dash-subtitulo">SENATI — resumen general del almacén</p>

      {/* Tarjetas resumen */}
      <div className="kpi-grid">
        {tarjetas.map((t) => (
          <div className="kpi-card" key={t.titulo} style={{ borderTopColor: t.color }}>
            <div className="kpi-label">{t.titulo}</div>
            <div className="kpi-fila">
              <span className="kpi-value">{t.valor}</span>
              {t.nota && (
                <span className="kpi-nota" style={{ color: t.color }}>
                  {t.nota}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Stock por categoría + Bajo stock */}
      <div className="dash-grid">
        <div className="panel">
          <div className="panel-title">Stock por categoría</div>
          <div className="panel-sub">Unidades disponibles por categoría</div>

          <div className="donut-wrap">
            <div className="donut" style={{ background: gradiente }}>
              <div className="donut-centro">
                <strong>{totalStock}</strong>
                <span>unidades</span>
              </div>
            </div>
          </div>

          <ul className="leyenda">
            {stockPorCategoria.map((c, i) => (
              <li key={c.nombre}>
                <span
                  className="punto"
                  style={{ background: COLORES[i % COLORES.length] }}
                ></span>
                {c.nombre}
                <strong>{c.total}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <div className="panel-title">Productos con bajo stock</div>
          <div className="panel-sub">Stock menor o igual a {STOCK_MINIMO} unidades</div>

          <div className="alertas">
            {bajoStock.length === 0 && (
              <div className="vacio">No hay productos con bajo stock.</div>
            )}
            {bajoStock.map((p) => (
              <div
                key={p.id}
                className={`alerta ${p.stock <= STOCK_MINIMO / 2 ? "alerta--rojo" : "alerta--ambar"}`}
              >
                <div className="alerta-nombre">{p.nombre}</div>
                <div className="alerta-detalle">
                  {p.stock} unidades · {p.categoria?.nombre || "Sin categoría"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Movimientos recientes */}
      <div className="panel panel-tabla">
        <div className="panel-title">Movimientos recientes (Kardex)</div>

        <div className="tabla-caja">
          <table className="dash-tabla">
            <thead>
              <tr>
                <th>FECHA</th>
                <th>PRODUCTO</th>
                <th>CANTIDAD</th>
                <th>TIPO</th>
                <th>USUARIO</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.length === 0 && (
                <tr>
                  <td colSpan="5" className="vacio">
                    Aún no hay movimientos
                  </td>
                </tr>
              )}
              {movimientos.slice(0, 6).map((m) => (
                <tr key={m.id}>
                  <td>
                    {new Date(m.fecha_hora).toLocaleDateString("es-PE", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td>{m.producto?.nombre}</td>
                  <td>{formatoCantidad(m)}</td>
                  <td>
                    <span className={clasePill(m.tipo_movimiento)}>{m.tipo_movimiento}</span>
                  </td>
                  <td>{m.usuario?.nombre}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
