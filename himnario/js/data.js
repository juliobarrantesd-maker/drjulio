// data.js — carga de himnos.json + himnos personalizados agregados por el usuario

const HimnosData = (() => {
  const KEY_CUSTOM = 'himnario_ducuali_himnos_custom';
  let himnos = [];
  let porId = new Map();

  function leerCustom() {
    try { return JSON.parse(localStorage.getItem(KEY_CUSTOM)) || []; }
    catch { return []; }
  }

  function guardarCustom(lista) {
    localStorage.setItem(KEY_CUSTOM, JSON.stringify(lista));
  }

  function reindexar() {
    porId = new Map(himnos.map(h => [h.id, h]));
  }

  async function cargar() {
    const res = await fetch('data/himnos.json');
    const base = await res.json();
    const custom = leerCustom();
    himnos = [...base, ...custom].sort((a, b) => a.id - b.id);
    reindexar();
    return himnos;
  }

  function todos() {
    return himnos;
  }

  function obtener(id) {
    return porId.get(Number(id));
  }

  function siguienteNumeroDisponible() {
    if (!himnos.length) return 1;
    return Math.max(...himnos.map(h => h.id)) + 1;
  }

  function agregarHimno({ id, nombre, letra }) {
    const idFinal = id ? Number(id) : siguienteNumeroDisponible();
    if (porId.has(idFinal)) {
      throw new Error(`Ya existe un himno con el número ${idFinal}.`);
    }
    const nuevo = { id: idFinal, nombre: nombre.trim(), letra: letra.trim() };
    himnos.push(nuevo);
    himnos.sort((a, b) => a.id - b.id);
    reindexar();

    const custom = leerCustom();
    custom.push(nuevo);
    guardarCustom(custom);

    return nuevo;
  }

  function normalizar(str) {
    return str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // quita acentos para buscar sin tildes
  }

  function buscar(query) {
    const q = query.trim();
    if (!q) return himnos;

    // búsqueda por número exacto o que empiece con ese número
    if (/^\d+$/.test(q)) {
      return himnos.filter(h => String(h.id).startsWith(q));
    }

    const qn = normalizar(q);
    return himnos.filter(h =>
      normalizar(h.nombre).includes(qn) || normalizar(h.letra).includes(qn)
    );
  }

  // Muchos himnos originales traen el coro escrito UNA sola vez en el texto
  // (así viene en el himnario impreso), aunque en realidad se canta después
  // de cada estrofa. Esta función arma la versión "para cantar": detecta el
  // bloque que empieza con "Coro:" y lo repite después de cada estrofa.
  // No modifica el texto guardado, solo lo que se muestra en pantalla.
  // Es segura de aplicar más de una vez (idempotente): si ya viene repetido
  // (por ejemplo, un himno agregado a mano), el resultado es el mismo.
  function expandirCoro(letraOriginal) {
    const bloques = letraOriginal.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    const esCoro = (b) => /^coro\s*:/i.test(b);
    const idxCoro = bloques.findIndex(esCoro);
    if (idxCoro === -1) return letraOriginal; // no se detectó un coro, se deja tal cual

    const bloqueCoro = bloques[idxCoro];
    // Las estrofas ANTES del primer coro impreso van juntas, tal como están en el libro
    // (no se les inserta un coro de más entre ellas).
    const antesDelCoro = bloques.slice(0, idxCoro);
    // Las que vienen después sí alternan con el coro repetido, para cantarlas.
    const despuesDelCoro = bloques.slice(idxCoro + 1).filter(b => !esCoro(b));

    const resultado = [...antesDelCoro, bloqueCoro];
    despuesDelCoro.forEach(estrofa => {
      resultado.push(estrofa);
      resultado.push(bloqueCoro);
    });
    return resultado.join('\n\n');
  }

  return { cargar, todos, obtener, buscar, agregarHimno, siguienteNumeroDisponible, expandirCoro };
})();
