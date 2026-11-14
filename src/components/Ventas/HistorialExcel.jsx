import { useState } from 'react';
import * as XLSX from 'xlsx';
import api from '../../services/api';

function HistorialExcel() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [cargando, setCargando] = useState(false);

  const descargar = async () => {
    setCargando(true);
    try {
      const { data } = await api.get('/ventas/exportar', { params: { desde, hasta } });
      if (!data.resumen.length) return alert('No hay ventas en ese rango');

      const wsVentas = XLSX.utils.json_to_sheet(
        data.resumen.map((v) => ({
          'N° Venta': v.venta,
          Fecha: v.fecha,
          Vendedor: v.vendedor,
          'Método de pago': v.metodoPago,
          Total: v.total,
          Estado: v.estado,
          'Motivo anulación': v.motivoAnulacion,
        }))
      );
      wsVentas['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 18 }, { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 30 }];

      const wsDetalle = XLSX.utils.json_to_sheet(
        data.detalle.map((d) => ({
          'N° Venta': d.venta,
          Fecha: d.fecha,
          Producto: d.producto,
          'Código de barras': d.codigoBarras,
          Cantidad: d.cantidad,
          'Precio unit.': d.precioUnitario,
          Subtotal: d.subtotal,
          Estado: d.estado,
        }))
      );
      wsDetalle['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 40 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 12 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsVentas, 'Ventas');
      XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle');
      XLSX.writeFile(wb, `historial_ventas_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo descargar el historial');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="d-flex flex-wrap align-items-end gap-2">
      <div>
        <label className="form-label mb-0 small">Desde</label>
        <input type="date" className="form-control form-control-sm" value={desde} onChange={(e) => setDesde(e.target.value)} />
      </div>
      <div>
        <label className="form-label mb-0 small">Hasta</label>
        <input type="date" className="form-control form-control-sm" value={hasta} onChange={(e) => setHasta(e.target.value)} />
      </div>
      <button className="btn btn-outline-dark" disabled={cargando} onClick={descargar}>
        <i className="bi bi-file-earmark-excel me-1"></i>
        {cargando ? 'Generando...' : 'Descargar historial (Excel)'}
      </button>
    </div>
  );
}

export default HistorialExcel;