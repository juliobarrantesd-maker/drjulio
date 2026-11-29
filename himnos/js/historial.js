// historial.js — registro de "cuándo se cantó cada himno" usando IndexedDB

const Historial = (() => {
  const DB_NAME = 'himnario-db';
  const DB_VERSION = 1;
  const STORE = 'registros';
  let dbPromise = null;

  function abrirDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'auto_id', autoIncrement: true });
          store.createIndex('por_himno', 'id_himno', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function registrarCanto(idHimno, fechaISO, bloque = '') {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).add({ id_himno: Number(idHimno), fecha: fechaISO, bloque: bloque || '' });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function registrarVarios(idsHimnos, fechaISO, bloque = '') {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      idsHimnos.forEach(id => store.add({ id_himno: Number(id), fecha: fechaISO, bloque: bloque || '' }));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function todosAgrupadosPorFecha() {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => {
        const registros = req.result || [];
        // fechaISO -> nombreBloque -> [id_himno,...] en orden de registro, sin duplicar
        const gruposFecha = new Map();
        registros.forEach(r => {
          const nombreBloque = r.bloque || 'Servicio general';
          if (!gruposFecha.has(r.fecha)) gruposFecha.set(r.fecha, new Map());
          const gruposBloque = gruposFecha.get(r.fecha);
          if (!gruposBloque.has(nombreBloque)) gruposBloque.set(nombreBloque, []);
          const arr = gruposBloque.get(nombreBloque);
          if (!arr.includes(r.id_himno)) arr.push(r.id_himno);
        });
        const resultado = Array.from(gruposFecha.entries())
          .map(([fecha, gruposBloque]) => ({
            fecha,
            bloques: Array.from(gruposBloque.entries()).map(([nombre, ids]) => ({ nombre, ids })),
          }))
          .sort((a, b) => b.fecha.localeCompare(a.fecha));
        resolve(resultado);
      };
      req.onerror = () => reject(req.error);
    });
  }

  function formatearFechaLarga(fechaISO) {
    const [y, m, d] = fechaISO.split('-').map(Number);
    const fecha = new Date(y, m - 1, d);
    const texto = fecha.toLocaleDateString('es-NI', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  async function ultimaFecha(idHimno) {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const idx = tx.objectStore(STORE).index('por_himno');
      const req = idx.getAll(IDBKeyRange.only(Number(idHimno)));
      req.onsuccess = () => {
        const registros = req.result || [];
        if (registros.length === 0) return resolve(null);
        registros.sort((a, b) => b.fecha.localeCompare(a.fecha));
        resolve(registros[0].fecha);
      };
      req.onerror = () => reject(req.error);
    });
  }

  function formatearFecha(fechaISO) {
    if (!fechaISO) return null;
    const [y, m, d] = fechaISO.split('-');
    return `${d}/${m}/${y}`;
  }

  function hoyISO() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  return { registrarCanto, registrarVarios, ultimaFecha, formatearFecha, formatearFechaLarga, todosAgrupadosPorFecha, hoyISO };
})();
