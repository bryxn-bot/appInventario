import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import HistorialExcel from './HistorialExcel';

const soles = (n) => `S/ ${Number(n || 0).toFixed(2)}`;
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

function Ventas({ usuario }) {
  const [fecha, setFecha] = useState(hoy());
  const [reporte, setReporte] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get('/ventas/reporte', { params: { fecha } });
      setReporte(data);
    } catch (e) {
      setError(e.response?.data?.error || 'No se pudo cargar el reporte');
    }
  }, [fecha]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const anular = async (v) => {
    if (!window.confirm(`¿Anular la venta #${v.id} por ${soles(v.total)}? Se devolverá el stock.`)) return;
    const motivo = window.prompt('Motivo de la anulación (opcional):');
    if (motivo === null) return;
    try {
      setError('');
      await api.put(`/ventas/${v.id}/anular`, { motivo });
      setMensaje(`Venta #${v.id} anulada y stock devuelto`);
      cargar();
    } catch (e) {
      setError(e.response?.data?.error || 'No se pudo anular la venta');
    }
  };

  const esAdmin = usuario?.rol === 'Administrador';

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-3">
          <Link className="btn btn-success" to="/punto-venta">
            <i className="bi bi-plus-lg me-1"></i> Nueva Venta
          </Link>
          <h2 className="fw-bold m-0">Ventas / Reporte del día</h2>
        </div>
          {usuario?.rol === "Administrador" && (
        <div className="mb-3">
          <HistorialExcel />
        </div>
      )}

        <div className="d-flex gap-2">
          <input
            type="date"
            className="form-control"
            value={fecha}
            max={hoy()}
            onChange={(e) => setFecha(e.target.value)}
          />
          <button className="btn btn-outline-primary" onClick={() => setFecha(hoy())}>Hoy</button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}

      {reporte && (
        <>
          <div className="row g-3 mb-3">
            {[
              ['Total vendido', soles(reporte.totalVendido)],
              ['N° de ventas', reporte.cantidadVentas],
              ['Ticket promedio', soles(reporte.ticketPromedio)],
              ['Anuladas', reporte.anuladas],
            ].map(([titulo, valor]) => (
              <div className="col-6 col-lg-3" key={titulo}>
                <div className="bg-white rounded shadow-sm p-3">
                  <small className="text-muted text-uppercase">{titulo}</small>
                  <div className="fs-3 fw-bold">{valor}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-3 mb-3">
            <div className="col-lg-5">
              <div className="bg-white rounded shadow-sm p-3 h-100">
                <h6 className="fw-bold">Por método de pago</h6>
                {reporte.porMetodo.length === 0 ? (
                  <p className="text-muted mb-0">Sin ventas</p>
                ) : (
                  reporte.porMetodo.map((m) => (
                    <div key={m.metodoPago} className="d-flex justify-content-between border-bottom py-1">
                      <span>{m.metodoPago} <small className="text-muted">({m.cantidad})</small></span>
                      <b>{soles(m.total)}</b>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="col-lg-7">
              <div className="bg-white rounded shadow-sm p-3 h-100">
                <h6 className="fw-bold">Productos más vendidos</h6>
                {reporte.topProductos.length === 0 ? (
                  <p className="text-muted mb-0">Sin ventas</p>
                ) : (
                  reporte.topProductos.map((p) => (
                    <div key={p.nombre} className="d-flex justify-content-between border-bottom py-1">
                      <span>{p.nombre}</span>
                      <span><b>{p.unidades}</b> uds · {soles(p.total)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded shadow-sm p-3">
            <h6 className="fw-bold">Ventas del {reporte.fecha}</h6>
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Hora</th>
                  <th>Vendedor</th>
                  <th>Productos</th>
                  <th>Pago</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {reporte.ventas.map((v) => {
                  const anulada = v.estado === 'Anulada';
                  return (
                    <tr key={v.id} className={anulada ? 'text-muted' : ''}>
                      <td>{String(v.id).padStart(3, '0')}</td>
                      <td>{new Date(v.createdAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td>{v.usuario?.nombre}</td>
                      <td style={{ maxWidth: 280 }}>
                        {v.detalle.map((d) => `${d.cantidad} x ${d.producto?.nombre}`).join(', ')}
                      </td>
                      <td>{v.metodoPago}</td>
                      <td style={anulada ? { textDecoration: 'line-through' } : {}}>{soles(v.total)}</td>
                      <td>
                        <span className={`badge ${anulada ? 'text-bg-secondary' : 'text-bg-success'}`}>
                          {v.estado}
                        </span>
                      </td>
                      <td className="text-end">
                        {esAdmin && !anulada && (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => anular(v)}>
                            Anular
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {reporte.ventas.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">No hay ventas en esta fecha</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default Ventas;