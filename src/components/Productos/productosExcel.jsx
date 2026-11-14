import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import api from '../../services/api';

// Reconoce encabezados aunque tengan tildes, mayúsculas o espacios
const limpiar = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

const ALIAS = {
  nombre: ['nombre', 'producto', 'descripcion'],
  precio: ['precio', 'precioventa', 'pventa'],
  stock: ['stock', 'cantidad'],
  categoria: ['categoria'],
  codigoBarras: ['codigobarras', 'codigodebarras', 'codigo', 'barras'],
};

function ProductosExcel({ productos, onTerminado }) {
  const inputRef = useRef(null);
  const [cargando, setCargando] = useState(false);

  const exportar = () => {
    const filas = productos.map((p) => ({
      Nombre: p.nombre,
      Categoría: p.categoria?.nombre || '',
      'Código de barras': p.codigoBarras || '',
      Precio: Number(p.precio),
      Stock: p.stock,
    }));
    const ws = XLSX.utils.json_to_sheet(filas);
    ws['!cols'] = [{ wch: 40 }, { wch: 20 }, { wch: 20 }, { wch: 10 }, { wch: 8 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Productos');
    XLSX.writeFile(wb, `productos_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const plantilla = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ['Nombre', 'Categoría', 'Código de barras', 'Precio', 'Stock'],
      ['Cable THW 14 AWG rojo (rollo 100m)', 'Cables', '7750000000012', 120.5, 10],
    ]);
    ws['!cols'] = [{ wch: 40 }, { wch: 20 }, { wch: 20 }, { wch: 10 }, { wch: 8 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Productos');
    XLSX.writeFile(wb, 'plantilla_productos.xlsx');
  };

  const importar = async (e) => {
    const archivo = e.target.files[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    try {
      const wb = XLSX.read(await archivo.arrayBuffer());
      const hoja = wb.Sheets[wb.SheetNames[0]];
      const crudas = XLSX.utils.sheet_to_json(hoja, { defval: '' });

      const filas = crudas.map((fila) => {
        const salida = {};
        for (const [col, valor] of Object.entries(fila)) {
          const k = limpiar(col);
          for (const [campo, alias] of Object.entries(ALIAS)) {
            if (alias.includes(k)) salida[campo] = valor;
          }
        }
        return salida;
      });

      if (!filas.length) return alert('El Excel está vacío');
      if (!window.confirm(`Se importarán ${filas.length} filas. ¿Continuar?`)) return;

      setCargando(true);
      const { data } = await api.post('/productos/importar', { productos: filas });

      let msg = `✔ Productos creados: ${data.creados}\nCategorías nuevas: ${data.categoriasNuevas}`;
      if (data.omitidos.length) {
        msg += `\n\nOmitidos (${data.omitidos.length}):\n` + data.omitidos.slice(0, 15).join('\n');
        if (data.omitidos.length > 15) msg += '\n...';
      }
      alert(msg);
      onTerminado?.();
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo leer o importar el archivo');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="d-flex flex-wrap gap-2">
      <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="d-none" onChange={importar} />
      <button className="btn btn-outline-dark" disabled={cargando} onClick={() => inputRef.current.click()}>
        <i className="bi bi-file-earmark-arrow-up me-1"></i>
        {cargando ? 'Importando...' : 'Importar Excel'}
      </button>
      <button className="btn btn-outline-dark" onClick={exportar}>
        <i className="bi bi-file-earmark-arrow-down me-1"></i>Exportar Excel
      </button>
      <button className="btn btn-link text-dark" onClick={plantilla}>Descargar plantilla</button>
    </div>
  );
}

export default ProductosExcel;