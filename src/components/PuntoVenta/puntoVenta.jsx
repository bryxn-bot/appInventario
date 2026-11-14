import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../services/api';

const soles = (n) => `S/ ${Number(n || 0).toFixed(2)}`;

function PuntoVenta() {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSel, setCategoriaSel] = useState('Todas');
  const [carrito, setCarrito] = useState([]);
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [boleta, setBoleta] = useState(null);

  const buscadorRef = useRef(null);

  const cargarProductos = async () => {
    try {
      const { data } = await api.get('/productos');
      setProductos(data);
    } catch {
      setError('No se pudieron cargar los productos');
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  // Lista de categorías a partir de los productos
  const categorias = useMemo(
    () => [...new Set(productos.map((p) => p.categoria?.nombre).filter(Boolean))].sort(),
    [productos]
  );

  // Filtra por categoría y luego por texto
  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoriaSel !== 'Todas' && p.categoria?.nombre !== categoriaSel) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        String(p.id).includes(q) ||
        p.codigoBarras?.toLowerCase().includes(q) ||
        p.categoria?.nombre?.toLowerCase().includes(q)
      );
    });
  }, [productos, busqueda, categoriaSel]);

  const total = carrito.reduce((s, i) => s + i.precio * (Number(i.cantidad) || 0), 0);
  const unidades = carrito.reduce((s, i) => s + (Number(i.cantidad) || 0), 0);
  const vuelto = montoRecibido !== '' ? Number(montoRecibido) - total : 0;

  const agregar = (p) => {
    setError('');
    setCarrito((prev) => {
      const existe = prev.find((i) => i.id === p.id);
      if (existe) {
        if (Number(existe.cantidad) >= p.stock) return prev;
        return prev.map((i) => (i.id === p.id ? { ...i, cantidad: (Number(i.cantidad) || 0) + 1 } : i));
      }
      return [...prev, { id: p.id, nombre: p.nombre, precio: Number(p.precio), stock: p.stock, cantidad: 1 }];
    });
  };

  // Lector de código de barras: la pistola escribe el código y pulsa Enter
  // (busca en TODOS los productos, sin importar la categoría elegida)
  const manejarEnter = (e) => {
    if (e.key !== 'Enter') return;
    const codigo = busqueda.trim();
    if (!codigo) return;
    const p =
      productos.find((x) => x.codigoBarras === codigo) ||
      (filtrados.length === 1 ? filtrados[0] : null);
    if (!p) return setError(`No se encontró el producto "${codigo}"`);
    if (!p.stock) return setError(`${p.nombre} no tiene stock`);
    agregar(p);
    setBusqueda('');
    buscadorRef.current?.focus();
  };

  // Botones + y −: al bajar de 1 el producto se quita del carrito
  const cambiarCantidad = (id, delta) => {
    setCarrito((prev) =>
      prev.flatMap((i) => {
        if (i.id !== id) return [i];
        const cant = (Number(i.cantidad) || 0) + delta;
        if (cant < 1) return [];
        return [{ ...i, cantidad: Math.min(cant, i.stock) }];
      })
    );
  };

  // Escribir la cantidad directamente (ej. 50)
  const escribirCantidad = (id, valor) => {
    if (valor === '') {
      setCarrito((prev) => prev.map((i) => (i.id === id ? { ...i, cantidad: '' } : i)));
      return;
    }
    const n = parseInt(valor);
    if (isNaN(n)) return;
    setCarrito((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        if (n > i.stock) setError(`Solo hay ${i.stock} unidades de ${i.nombre}`);
        else setError('');
        return { ...i, cantidad: Math.max(1, Math.min(n, i.stock)) };
      })
    );
  };

  // Si se deja vacío, vuelve a 1
  const terminarCantidad = (id) => {
    setCarrito((prev) =>
      prev.map((i) => (i.id === id && !(Number(i.cantidad) >= 1) ? { ...i, cantidad: 1 } : i))
    );
  };

  const quitar = (id) => setCarrito((prev) => prev.filter((i) => i.id !== id));

  const cobrar = async () => {
    setError('');
    if (!carrito.length) return setError('Agrega productos al carrito');
    if (carrito.some((i) => !(Number(i.cantidad) >= 1))) return setError('Revisa las cantidades');
    if (metodoPago === 'Efectivo' && montoRecibido !== '' && Number(montoRecibido) < total) {
      return setError('El monto recibido es menor al total');
    }

    setProcesando(true);
    try {
      const { data } = await api.post('/ventas', {
        items: carrito.map((i) => ({ productoId: i.id, cantidad: Number(i.cantidad) })),
        metodoPago,
        montoRecibido: metodoPago === 'Efectivo' && montoRecibido !== '' ? Number(montoRecibido) : null,
      });
      setBoleta({
        id: data.id,
        fecha: new Date(),
        items: carrito,
        total: data.total,
        metodoPago,
        montoRecibido: montoRecibido !== '' ? Number(montoRecibido) : null,
      });
      setCarrito([]);
      setMontoRecibido('');
      cargarProductos();
    } catch (e) {
      setError(e.response?.data?.error || 'Error al registrar la venta');
      cargarProductos();
    } finally {
      setProcesando(false);
    }
  };

  const imprimir = () => {
    const b = boleta;
    const filas = b.items
      .map(
        (i) => `<tr><td>${i.cantidad} x ${i.nombre}</td><td style="text-align:right">${soles(i.precio * i.cantidad)}</td></tr>`
      )
      .join('');
    const w = window.open('', '_blank', 'width=380,height=600');
    w.document.write(`
      <html><head><title>Boleta #${b.id}</title>
      <style>
        body{font-family:monospace;font-size:12px;width:72mm;margin:0 auto;padding:8px}
        h3,p{text-align:center;margin:2px 0} table{width:100%;border-collapse:collapse}
        hr{border:none;border-top:1px dashed #000}
      </style></head><body>
        <h3>SENATI - Sistema de Inventario</h3>
        <p>Boleta de venta N° ${String(b.id).padStart(6, '0')}</p>
        <p>${b.fecha.toLocaleString('es-PE')}</p><hr/>
        <table>${filas}</table><hr/>
        <table>
          <tr><td><b>TOTAL</b></td><td style="text-align:right"><b>${soles(b.total)}</b></td></tr>
          <tr><td>Pago (${b.metodoPago})</td><td style="text-align:right">${b.montoRecibido != null ? soles(b.montoRecibido) : '-'}</td></tr>
          ${b.montoRecibido != null ? `<tr><td>Vuelto</td><td style="text-align:right">${soles(b.montoRecibido - b.total)}</td></tr>` : ''}
        </table><hr/><p>¡Gracias por su compra!</p>
      </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div>
      <h2 className="fw-bold mb-3">Punto de Venta</h2>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-3 align-items-start">
        {/* PRODUCTOS */}
        <div className="col-lg-7">
          <input
            ref={buscadorRef}
            autoFocus
            className="form-control mb-3"
            placeholder="Escanea o busca por código de barras, producto o categoría..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={manejarEnter}
          />

          {/* Filtro por categorías */}
          <div className="d-flex flex-wrap gap-2 mb-3">
            {['Todas', ...categorias].map((c) => {
              const activa = categoriaSel === c;
              return (
                <button
                  key={c}
                  type="button"
                  className={`btn btn-sm rounded-pill ${activa ? 'btn-dark' : 'btn-outline-dark'}`}
                  style={activa ? { color: '#FFD60A' } : {}}
                  onClick={() => {
                    setCategoriaSel(c);
                    buscadorRef.current?.focus();
                  }}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded p-3 shadow-sm">
            <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="fw-semibold">{p.nombre}</div>
                        <small className="text-muted">
                          {p.categoria?.nombre}
                          {p.codigoBarras ? ` · ${p.codigoBarras}` : ' · Sin código'}
                        </small>
                      </td>
                      <td className="text-nowrap">{soles(p.precio)}</td>
                      <td>
                        <span className={`badge ${p.stock > 0 ? 'text-bg-success' : 'text-bg-danger'}`}>
                          {p.stock || 0}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-dark text-nowrap"
                          disabled={!p.stock}
                          onClick={() => agregar(p)}
                        >
                          + Agregar
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filtrados.length === 0 && (
                    <tr>
                      <td colSpan="4" className="text-center text-muted py-4">Sin resultados</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* CARRITO (fijo al hacer scroll) */}
        <div className="col-lg-5">
          <div className="bg-white rounded p-3 shadow-sm" style={{ position: 'sticky', top: 16 }}>
            <h5 className="fw-bold d-flex justify-content-between align-items-center">
              <span>Carrito</span>
              {unidades > 0 && (
                <span className="badge text-bg-dark">
                  {unidades} {unidades === 1 ? 'unidad' : 'unidades'}
                </span>
              )}
            </h5>

            {carrito.length === 0 ? (
              <p className="text-muted my-4 text-center">Aún no hay productos</p>
            ) : (
              <div style={{ maxHeight: '38vh', overflowY: 'auto' }}>
                {carrito.map((i) => (
                  <div key={i.id} className="d-flex align-items-center gap-2 border-bottom py-2">
                    <div className="flex-grow-1">
                      <div className="fw-semibold">{i.nombre}</div>
                      <small className="text-muted">{soles(i.precio)} c/u</small>
                    </div>

                    {/* − [cantidad editable] + */}
                    <div className="d-flex align-items-center gap-1">
                      <button className="btn btn-sm btn-outline-dark" onClick={() => cambiarCantidad(i.id, -1)}>−</button>
                      <input
                        type="number"
                        min="1"
                        max={i.stock}
                        className="form-control form-control-sm text-center fw-bold"
                        style={{ width: 64 }}
                        value={i.cantidad}
                        onChange={(e) => escribirCantidad(i.id, e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onBlur={() => terminarCantidad(i.id)}
                      />
                      <button
                        className="btn btn-sm btn-outline-dark"
                        disabled={Number(i.cantidad) >= i.stock}
                        onClick={() => cambiarCantidad(i.id, 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="text-end fw-semibold" style={{ minWidth: 76 }}>
                      {soles(i.precio * (Number(i.cantidad) || 0))}
                    </div>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => quitar(i.id)}>✕</button>
                  </div>
                ))}
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center border-top pt-2 mt-2">
              <span className="fs-5 fw-bold">Total</span>
              <span className="fs-2 fw-bold">{soles(total)}</span>
            </div>

            <div className="mt-3">
              <label className="form-label mb-1">Método de pago</label>
              <select
                className="form-select"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
              >
                <option>Efectivo</option>
                <option>Yape</option>
                <option>Plin</option>
                <option>Tarjeta</option>
              </select>
            </div>

            {metodoPago === 'Efectivo' && (
              <div className="mt-3">
                <label className="form-label mb-1">Monto recibido</label>
                <input
                  type="number"
                  min="0"
                  step="0.10"
                  className="form-control"
                  value={montoRecibido}
                  onChange={(e) => setMontoRecibido(e.target.value)}
                />
                {montoRecibido !== '' && (
                  <div className={`mt-1 fw-semibold ${vuelto < 0 ? 'text-danger' : 'text-success'}`}>
                    {vuelto < 0 ? `Faltan ${soles(-vuelto)}` : `Vuelto: ${soles(vuelto)}`}
                  </div>
                )}
              </div>
            )}

            <div className="d-flex gap-2 mt-3">
              <button
                className="btn btn-outline-secondary"
                disabled={!carrito.length}
                onClick={() => setCarrito([])}
              >
                Vaciar
              </button>
              <button
                className="btn btn-success flex-grow-1"
                disabled={procesando || !carrito.length}
                onClick={cobrar}
              >
                {procesando ? 'Procesando...' : `Cobrar ${soles(total)}`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOLETA */}
      {boleta && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Venta registrada ✔</h5>
              </div>
              <div className="modal-body">
                <p className="mb-1">Boleta N° <b>{String(boleta.id).padStart(6, '0')}</b></p>
                {boleta.items.map((i) => (
                  <div key={i.id} className="d-flex justify-content-between">
                    <span>{i.cantidad} x {i.nombre}</span>
                    <span>{soles(i.precio * i.cantidad)}</span>
                  </div>
                ))}
                <hr />
                <div className="d-flex justify-content-between fw-bold fs-5">
                  <span>Total</span><span>{soles(boleta.total)}</span>
                </div>
                {boleta.montoRecibido != null && (
                  <div className="d-flex justify-content-between">
                    <span>Vuelto</span><span>{soles(boleta.montoRecibido - boleta.total)}</span>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-primary" onClick={imprimir}>Imprimir boleta</button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setBoleta(null);
                    setTimeout(() => buscadorRef.current?.focus(), 100);
                  }}
                >
                  Nueva venta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PuntoVenta;