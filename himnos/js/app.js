// app.js — router simple entre vistas + lógica de UI + bloques de cantos

(() => {
  const STORAGE_KEY_SERVICIO_LEGACY = 'himnario_servicio_seleccionado';
  const STORAGE_KEY_BLOQUE_LEGACY = 'himnario_bloque_actual';
  const STORAGE_KEY_BLOQUES = 'himnario_bloques';
  const STORAGE_KEY_TEMAS_USUARIO = 'himnario_temas_usuario';
  const STORAGE_KEY_FAVORITOS = 'himnario_favoritos';
  const STORAGE_KEY_TEMA_VISUAL = 'himnario_tema_visual';
  const STORAGE_KEY_TAMANO_LETRA = 'himnario_tamano_letra';

  const views = {
    home: document.getElementById('view-home'),
    ajustes: document.getElementById('view-ajustes'),
    lista: document.getElementById('view-lista'),
    buscarNumero: document.getElementById('view-buscar-numero'),
    favoritos: document.getElementById('view-favoritos'),
    temas: document.getElementById('view-temas'),
    temaDetalle: document.getElementById('view-tema-detalle'),
    detalle: document.getElementById('view-detalle'),
    bloques: document.getElementById('view-bloques'),
    bloqueDetalle: document.getElementById('view-bloque-detalle'),
    reporte: document.getElementById('view-reporte'),
    agregar: document.getElementById('view-agregar'),
    ayuda: document.getElementById('view-ayuda'),
  };
  const topTitle = document.getElementById('top-title');
  const btnBack = document.getElementById('btn-back');
  const btnInicio = document.getElementById('btn-inicio');
  const btnServicio = document.getElementById('btn-servicio');
  const btnReporte = document.getElementById('btn-reporte');
  const btnAgregarHimno = document.getElementById('btn-agregar-himno');
  const btnAyuda = document.getElementById('btn-ayuda');
  const btnFavoritos = document.getElementById('btn-favoritos');
  const btnTemas = document.getElementById('btn-temas');
  const btnTema = document.getElementById('btn-tema');
  const badgeServicio = document.getElementById('badge-servicio');
  const toastEl = document.getElementById('toast');
  const appContentEl = document.getElementById('app-content');

  // ---------- temas creados por el usuario (permanentes, no se limpian) ----------
  function cargarTemasUsuario() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY_TEMAS_USUARIO)) || []; }
    catch { return []; }
  }
  let temasUsuario = cargarTemasUsuario();
  function guardarTemasUsuario() {
    localStorage.setItem(STORAGE_KEY_TEMAS_USUARIO, JSON.stringify(temasUsuario));
  }
  function obtenerTemaUsuario(id) {
    return temasUsuario.find(t => t.id === id) || null;
  }
  function crearTemaUsuario(nombre) {
    const nuevo = { id: generarIdBloque(), nombre: nombre || `Tema ${temasUsuario.length + 1}`, himnos: [] };
    temasUsuario.push(nuevo);
    guardarTemasUsuario();
    return nuevo;
  }
  function eliminarTemaUsuario(id) {
    temasUsuario = temasUsuario.filter(t => t.id !== id);
    guardarTemasUsuario();
  }
  function agregarHimnoATema(temaId, himnoId) {
    const t = obtenerTemaUsuario(temaId);
    if (!t) return;
    if (!t.himnos.includes(himnoId)) t.himnos.push(himnoId);
    guardarTemasUsuario();
  }
  function quitarHimnoDeTema(temaId, himnoId) {
    const t = obtenerTemaUsuario(temaId);
    if (!t) return;
    t.himnos = t.himnos.filter(x => x !== himnoId);
    guardarTemasUsuario();
  }
  function nombresTemasDe(himnoId) {
    return temasUsuario.filter(t => t.himnos.includes(himnoId)).map(t => t.nombre);
  }

  // ---------- favoritos ----------
  function cargarFavoritos() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY_FAVORITOS)) || []; }
    catch { return []; }
  }
  let favoritos = cargarFavoritos();
  function guardarFavoritos() {
    localStorage.setItem(STORAGE_KEY_FAVORITOS, JSON.stringify(favoritos));
  }
  function esFavorito(id) {
    return favoritos.includes(id);
  }
  function toggleFavorito(id) {
    if (esFavorito(id)) favoritos = favoritos.filter(x => x !== id);
    else favoritos.push(id);
    guardarFavoritos();
  }

  // ---------- tema visual (claro/oscuro) ----------
  function aplicarTemaVisual(tema) {
    document.body.classList.toggle('tema-oscuro', tema === 'oscuro');
    const iconSol = document.getElementById('icon-sol');
    const iconLuna = document.getElementById('icon-luna');
    // en modo oscuro se muestra el sol (para volver a claro), y viceversa
    iconSol.classList.toggle('hidden', tema !== 'oscuro');
    iconLuna.classList.toggle('hidden', tema === 'oscuro');
  }
  let temaVisual = localStorage.getItem(STORAGE_KEY_TEMA_VISUAL) || 'claro';
  aplicarTemaVisual(temaVisual);
  btnTema.addEventListener('click', () => {
    temaVisual = temaVisual === 'oscuro' ? 'claro' : 'oscuro';
    localStorage.setItem(STORAGE_KEY_TEMA_VISUAL, temaVisual);
    aplicarTemaVisual(temaVisual);
  });

  // ---------- tamaño de letra (vista detalle) ----------
  function aplicarTamanoLetra(rem) {
    document.documentElement.style.setProperty('--hymn-font-size', rem + 'rem');
  }
  let tamanoLetra = parseFloat(localStorage.getItem(STORAGE_KEY_TAMANO_LETRA)) || 1.08;
  aplicarTamanoLetra(tamanoLetra);

  // ---------- estado de bloques ----------
  let bloques = cargarBloques();
  let bloqueEnEdicionId = null; // el bloque que se está viendo en view-bloque-detalle
  let vistaActual = 'lista';
  let historialDeNavegacion = [];
  let idDetalleActual = null;

  function cargarBloques() {
    try {
      const datos = JSON.parse(localStorage.getItem(STORAGE_KEY_BLOQUES));
      if (Array.isArray(datos)) return datos;
    } catch { /* noop */ }

    // migración desde la versión anterior de un solo bloque, si existía algo
    try {
      const seleccionVieja = JSON.parse(localStorage.getItem(STORAGE_KEY_SERVICIO_LEGACY)) || [];
      const nombreViejo = localStorage.getItem(STORAGE_KEY_BLOQUE_LEGACY) || '';
      if (seleccionVieja.length) {
        const migrado = [{
          id: generarIdBloque(),
          nombre: nombreViejo || 'Bloque 1',
          himnos: seleccionVieja,
        }];
        localStorage.removeItem(STORAGE_KEY_SERVICIO_LEGACY);
        localStorage.removeItem(STORAGE_KEY_BLOQUE_LEGACY);
        guardarBloquesEnStorage(migrado);
        return migrado;
      }
    } catch { /* noop */ }
    return [];
  }

  function generarIdBloque() {
    return 'b_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  // Resuelve lo que el usuario escribió en un campo de "agregar por número o nombre"
  // a un himno concreto. Acepta: un número solo, "N - Nombre" (lo que deja el
  // autocompletado del datalist), o un nombre/palabra para buscar por texto.
  function resolverHimnoDesdeTexto(valor) {
    const texto = valor.trim();
    if (!texto) return { himno: null, error: null };

    const conNumeroYGuion = texto.match(/^(\d+)\s*-/);
    if (conNumeroYGuion) {
      const h = HimnosData.obtener(Number(conNumeroYGuion[1]));
      return h ? { himno: h, error: null } : { himno: null, error: `No existe el himno N.º ${conNumeroYGuion[1]}.` };
    }

    if (/^\d+$/.test(texto)) {
      const h = HimnosData.obtener(Number(texto));
      return h ? { himno: h, error: null } : { himno: null, error: `No existe el himno N.º ${texto}.` };
    }

    const resultados = HimnosData.buscar(texto);
    if (resultados.length === 0) return { himno: null, error: `No se encontró ningún himno con "${texto}".` };
    if (resultados.length === 1) return { himno: resultados[0], error: null };
    return { himno: null, error: `Hay ${resultados.length} himnos que coinciden con "${texto}". Elige uno de la lista o escribe el número.` };
  }

  // Dropdown de sugerencias propio de la app (no el del teclado del celular),
  // para los campos "N.º o nombre del himno" al armar un bloque o un tema.
  function crearAutocompleteHimno(inputEl, listaEl, onSeleccionar) {
    let indiceActivo = -1;
    let resultadosActuales = [];

    function ocultar() {
      listaEl.classList.add('hidden');
      listaEl.innerHTML = '';
      indiceActivo = -1;
      resultadosActuales = [];
    }

    function actualizarActivo() {
      Array.from(listaEl.children).forEach((li, idx) => li.classList.toggle('ac-activo', idx === indiceActivo));
    }

    function mostrarResultados(texto) {
      const q = texto.trim();
      if (!q) { ocultar(); return; }
      const resultados = /^\d+$/.test(q)
        ? HimnosData.todos().filter(h => String(h.id).startsWith(q)).slice(0, 8)
        : HimnosData.buscar(q).slice(0, 8);

      resultadosActuales = resultados;
      indiceActivo = -1;
      listaEl.innerHTML = '';

      if (resultados.length === 0) {
        const li = document.createElement('li');
        li.className = 'ac-info';
        li.textContent = 'Sin resultados';
        listaEl.appendChild(li);
      } else {
        resultados.forEach(h => {
          const li = document.createElement('li');
          const num = document.createElement('span');
          num.className = 'ac-num';
          num.textContent = h.id;
          const nombre = document.createElement('span');
          nombre.textContent = h.nombre;
          li.append(num, nombre);
          // mousedown (no click) para que dispare antes de que el input pierda el foco
          li.addEventListener('mousedown', (e) => {
            e.preventDefault();
            onSeleccionar(h);
            ocultar();
          });
          listaEl.appendChild(li);
        });
      }
      listaEl.classList.remove('hidden');
    }

    inputEl.addEventListener('input', () => mostrarResultados(inputEl.value));
    inputEl.addEventListener('focus', () => { if (inputEl.value.trim()) mostrarResultados(inputEl.value); });
    inputEl.addEventListener('blur', () => setTimeout(ocultar, 150));
    inputEl.addEventListener('keydown', (e) => {
      if (listaEl.classList.contains('hidden') || resultadosActuales.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        indiceActivo = Math.min(indiceActivo + 1, resultadosActuales.length - 1);
        actualizarActivo();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        indiceActivo = Math.max(indiceActivo - 1, 0);
        actualizarActivo();
      } else if (e.key === 'Escape') {
        ocultar();
      }
    });

    return {
      ocultar,
      obtenerActivo: () => (indiceActivo >= 0 ? resultadosActuales[indiceActivo] : null),
    };
  }

  function guardarBloquesEnStorage(lista) {
    localStorage.setItem(STORAGE_KEY_BLOQUES, JSON.stringify(lista));
  }
  function guardarBloques() {
    guardarBloquesEnStorage(bloques);
  }

  function obtenerBloque(id) {
    return bloques.find(b => b.id === id) || null;
  }

  function crearBloque(nombre) {
    const nuevo = { id: generarIdBloque(), nombre: nombre || `Bloque ${bloques.length + 1}`, himnos: [] };
    bloques.push(nuevo);
    guardarBloques();
    return nuevo;
  }

  function eliminarBloque(id) {
    bloques = bloques.filter(b => b.id !== id);
    guardarBloques();
  }

  function agregarHimnoABloque(bloqueId, himnoId) {
    const b = obtenerBloque(bloqueId);
    if (!b) return;
    if (!b.himnos.includes(himnoId)) b.himnos.push(himnoId);
    guardarBloques();
  }

  function quitarHimnoDeBloque(bloqueId, himnoId) {
    const b = obtenerBloque(bloqueId);
    if (!b) return;
    b.himnos = b.himnos.filter(x => x !== himnoId);
    guardarBloques();
  }

  // ---------- utilidades generales ----------
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.add('hidden'), 1800);
  }

  function actualizarBadge() {
    const n = bloques.length;
    if (n > 0) {
      badgeServicio.textContent = n;
      badgeServicio.classList.remove('hidden');
    } else {
      badgeServicio.classList.add('hidden');
    }
  }

  let scrollListaGuardado = 0;

  function mostrarVista(nombre, { push = true } = {}) {
    if (vistaActual === 'lista' && nombre !== 'lista') {
      scrollListaGuardado = appContentEl.scrollTop;
    }
    Object.values(views).forEach(v => v.classList.add('hidden'));
    views[nombre].classList.remove('hidden');
    if (push) historialDeNavegacion.push(nombre);
    vistaActual = nombre;
    btnBack.classList.toggle('hidden', nombre === 'home');
    if (nombre === 'home') topTitle.textContent = 'Himnario';
    if (nombre === 'ajustes') topTitle.textContent = 'Ajustes';
    if (nombre === 'lista') topTitle.textContent = 'Himnario de la iglesia de Cristo';
    if (nombre === 'buscarNumero') topTitle.textContent = 'Buscar por número';
    if (nombre === 'favoritos') topTitle.textContent = 'Favoritos';
    if (nombre === 'temas') topTitle.textContent = 'Temas';
    if (nombre === 'temaDetalle') topTitle.textContent = 'Tema';
    if (nombre === 'bloques') topTitle.textContent = 'Bloques de hoy';
    if (nombre === 'bloqueDetalle') topTitle.textContent = 'Bloque';
    if (nombre === 'reporte') topTitle.textContent = 'Reporte de himnos cantados';
    if (nombre === 'agregar') topTitle.textContent = 'Agregar himno';
    if (nombre === 'ayuda') topTitle.textContent = 'Tutorial de uso';
    if (nombre === 'home') mostrarVersiculoAleatorio();
    if (nombre === 'lista') {
      renderLista();
      appContentEl.scrollTop = scrollListaGuardado;
    }
    if (nombre === 'favoritos') renderFavoritos();
    if (nombre === 'temas') renderListaTemas();
    if (nombre === 'buscarNumero') {
      const inputNum = document.getElementById('input-buscar-numero-directo');
      inputNum.value = '';
      document.getElementById('buscar-numero-error').classList.add('hidden');
      inputNum.focus();
    }
  }

  function irAlInicio() {
    scrollListaGuardado = 0;
    inputBuscar.value = '';
    historialDeNavegacion = ['home'];
    mostrarVista('home', { push: false });
  }
  btnInicio.addEventListener('click', irAlInicio);

  function volverAtras() {
    historialDeNavegacion.pop(); // vista actual
    const prev = historialDeNavegacion.pop() || 'lista';
    mostrarVista(prev);
  }

  btnBack.addEventListener('click', volverAtras);

  btnServicio.addEventListener('click', () => { renderListaBloques(); mostrarVista('bloques'); });
  btnReporte.addEventListener('click', () => { renderReporte(); mostrarVista('reporte'); });
  btnAgregarHimno.addEventListener('click', () => { prepararFormularioAgregar(); mostrarVista('agregar'); });
  btnAyuda.addEventListener('click', () => mostrarVista('ayuda'));

  // ---------- INICIO (menú principal) ----------
  // Pasaje fijo elegido por el usuario — NO cambiar ni rotar este versículo.
  const VERSICULO_FIJO = {
    texto: '"La palabra de Cristo more en abundancia en vosotros... cantando con gracia en vuestros corazones al Señor con salmos e himnos y cánticos espirituales."',
    cita: 'Colosenses 3:16',
  };
  function mostrarVersiculoAleatorio() {
    document.getElementById('home-versiculo-texto').textContent = VERSICULO_FIJO.texto;
    document.getElementById('home-versiculo-cita').textContent = VERSICULO_FIJO.cita;
  }

  document.getElementById('btn-home-buscar-numero').addEventListener('click', () => {
    mostrarVista('buscarNumero');
  });
  document.getElementById('btn-home-buscar-todos').addEventListener('click', () => {
    inputBuscar.value = '';
    mostrarVista('lista');
  });
  document.getElementById('btn-home-favoritos').addEventListener('click', () => mostrarVista('favoritos'));
  document.getElementById('btn-home-ajustes').addEventListener('click', () => mostrarVista('ajustes'));

  function buscarNumeroDirecto() {
    const inputNum = document.getElementById('input-buscar-numero-directo');
    const errorEl = document.getElementById('buscar-numero-error');
    const valor = inputNum.value.trim();
    if (!valor) return;
    const h = HimnosData.obtener(Number(valor));
    if (!h) {
      errorEl.textContent = `No existe el himno N.º ${valor}.`;
      errorEl.classList.remove('hidden');
      return;
    }
    errorEl.classList.add('hidden');
    abrirDetalle(h.id);
  }
  document.getElementById('btn-buscar-numero-directo').addEventListener('click', buscarNumeroDirecto);
  document.getElementById('input-buscar-numero-directo').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); buscarNumeroDirecto(); }
  });

  // ---------- AJUSTES ----------
  document.getElementById('btn-tema-ajustes').addEventListener('click', () => btnTema.click());
  document.getElementById('btn-font-mas-ajustes').addEventListener('click', () => cambiarTamanoLetra(0.1));
  document.getElementById('btn-font-menos-ajustes').addEventListener('click', () => cambiarTamanoLetra(-0.1));
  document.getElementById('btn-ajustes-temas').addEventListener('click', () => mostrarVista('temas'));
  document.getElementById('btn-ajustes-bloques').addEventListener('click', () => mostrarVista('bloques'));
  document.getElementById('btn-ajustes-reporte').addEventListener('click', () => { renderReporte(); mostrarVista('reporte'); });
  document.getElementById('btn-ajustes-agregar').addEventListener('click', () => { prepararFormularioAgregar(); mostrarVista('agregar'); });
  document.getElementById('btn-ajustes-ayuda').addEventListener('click', () => mostrarVista('ayuda'));

  // ---------- LISTA DE HIMNOS ----------
  const inputBuscar = document.getElementById('input-buscar');
  const listaHimnosEl = document.getElementById('lista-himnos');
  const listaVaciaEl = document.getElementById('lista-vacia');

  btnTemas.addEventListener('click', () => mostrarVista('temas'));

  // Nombres de los bloques (si hay alguno) que ya contienen este himno, para mostrar como etiqueta.
  function nombresBloquesDe(himnoId) {
    return bloques.filter(b => b.himnos.includes(himnoId)).map(b => b.nombre);
  }

  // Construye (o reconstruye) las <option> de un <select> de bloques para un himno dado.
  function llenarSelectDeBloques(select) {
    select.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Agregar a un bloque...';
    select.appendChild(placeholder);

    bloques.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = b.nombre;
      select.appendChild(opt);
    });

    const nuevoOpt = document.createElement('option');
    nuevoOpt.value = '__nuevo__';
    nuevoOpt.textContent = '+ Nuevo bloque...';
    select.appendChild(nuevoOpt);
  }

  // Maneja la selección: agrega el himno al bloque elegido (creándolo si se pidió uno nuevo),
  // y refresca la etiqueta correspondiente sin perder de vista al usuario.
  // Cuando se crea un bloque nuevo, hay que agregarlo como opción a TODOS los
  // selectores ya dibujados en pantalla (no solo el que se usó para crearlo),
  // para no obligar a rehacer la búsqueda para verlo disponible en otras filas.
  function agregarOpcionBloqueATodosLosSelects(bloque) {
    document.querySelectorAll('.select-bloque-fila, #select-bloque-detalle').forEach(select => {
      if (select.querySelector(`option[value="${bloque.id}"]`)) return;
      const opt = document.createElement('option');
      opt.value = bloque.id;
      opt.textContent = bloque.nombre;
      const opcionNuevoBloque = select.querySelector('option[value="__nuevo__"]');
      if (opcionNuevoBloque) select.insertBefore(opt, opcionNuevoBloque);
      else select.appendChild(opt);
    });
  }

  function agregarOpcionTemaATodosLosSelects(tema) {
    document.querySelectorAll('.select-tema-fila, #select-tema-detalle').forEach(select => {
      if (select.querySelector(`option[value="${tema.id}"]`)) return;
      const opt = document.createElement('option');
      opt.value = tema.id;
      opt.textContent = tema.nombre;
      const opcionNuevoTema = select.querySelector('option[value="__nuevo__"]');
      if (opcionNuevoTema) select.insertBefore(opt, opcionNuevoTema);
      else select.appendChild(opt);
    });
  }

  function manejarSeleccionDeBloque(himnoId, valor, actualizarTags) {
    if (!valor) return;
    let bloqueDestino;
    if (valor === '__nuevo__') {
      bloqueDestino = crearBloque(`Bloque ${bloques.length + 1}`);
      agregarHimnoABloque(bloqueDestino.id, himnoId);
      agregarOpcionBloqueATodosLosSelects(bloqueDestino);
      toast(`Creado "${bloqueDestino.nombre}" y agregado ahí.`);
      actualizarBadge();
    } else {
      bloqueDestino = obtenerBloque(valor);
      if (!bloqueDestino) return;
      if (bloqueDestino.himnos.includes(himnoId)) {
        toast(`Ya está en "${bloqueDestino.nombre}".`);
        return;
      }
      agregarHimnoABloque(bloqueDestino.id, himnoId);
      toast(`Agregado a "${bloqueDestino.nombre}".`);
    }
    actualizarTags();
    if (vistaActual === 'bloqueDetalle' && bloqueEnEdicionId === bloqueDestino.id) {
      renderBloqueDetalle();
    }
  }

  // Crea una <li> completa para un himno: estrella de favorito, número, nombre,
  // etiquetas de bloque y el selector para agregarlo a un bloque. La reutilizan
  // tanto la lista principal como la vista de favoritos.
  function crearFilaHimno(h) {
    const li = document.createElement('li');
    li.className = 'hymn-item';
    li.dataset.id = h.id;

    const btnFav = document.createElement('button');
    btnFav.type = 'button';
    btnFav.className = 'btn-favorito-fila' + (esFavorito(h.id) ? ' activo' : '');
    btnFav.textContent = esFavorito(h.id) ? '★' : '☆';
    btnFav.setAttribute('aria-label', 'Marcar como favorito');
    btnFav.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorito(h.id);
      btnFav.classList.toggle('activo', esFavorito(h.id));
      btnFav.textContent = esFavorito(h.id) ? '★' : '☆';
      if (vistaActual === 'favoritos') renderFavoritos();
    });

    const num = document.createElement('span');
    num.className = 'hymn-number';
    num.textContent = h.id;

    const info = document.createElement('div');
    info.className = 'hymn-item-info';

    const name = document.createElement('span');
    name.className = 'hymn-name';
    name.textContent = h.nombre;

    const tags = document.createElement('span');
    tags.className = 'hymn-bloques-tags';
    const nombresBloques = nombresBloquesDe(h.id);
    tags.textContent = nombresBloques.length ? `En: ${nombresBloques.join(', ')}` : '';

    const tagsTemas = document.createElement('span');
    tagsTemas.className = 'hymn-bloques-tags';
    const nombresTemas = nombresTemasDe(h.id);
    tagsTemas.textContent = nombresTemas.length ? `Temas: ${nombresTemas.join(', ')}` : '';

    info.append(name, tags, tagsTemas);

    const select = document.createElement('select');
    select.className = 'select-himno-fila select-bloque-fila';
    llenarSelectDeBloques(select);
    select.addEventListener('click', (e) => e.stopPropagation());
    select.addEventListener('change', () => {
      manejarSeleccionDeBloque(h.id, select.value, () => {
        const nombresActualizados = nombresBloquesDe(h.id);
        tags.textContent = nombresActualizados.length ? `En: ${nombresActualizados.join(', ')}` : '';
      });
      llenarSelectDeBloques(select); // por si se creó un bloque nuevo, y deja el placeholder seleccionado
    });

    const selectTema = document.createElement('select');
    selectTema.className = 'select-himno-fila select-tema-fila';
    llenarSelectDeTemas(selectTema);
    selectTema.addEventListener('click', (e) => e.stopPropagation());
    selectTema.addEventListener('change', () => {
      manejarSeleccionDeTema(h.id, selectTema.value, () => {
        const nombresActualizados = nombresTemasDe(h.id);
        tagsTemas.textContent = nombresActualizados.length ? `Temas: ${nombresActualizados.join(', ')}` : '';
      });
      llenarSelectDeTemas(selectTema); // por si se creó un tema nuevo, y deja el placeholder seleccionado
    });

    const selects = document.createElement('div');
    selects.className = 'hymn-item-selects';
    selects.append(select, selectTema);

    li.append(btnFav, num, info, selects);
    li.addEventListener('click', () => abrirDetalle(h.id));
    return li;
  }

  function renderLista(query = inputBuscar.value) {
    const resultados = HimnosData.buscar(query);
    const scrollPrevio = appContentEl.scrollTop;
    listaHimnosEl.innerHTML = '';
    listaVaciaEl.classList.toggle('hidden', resultados.length > 0);

    const frag = document.createDocumentFragment();
    resultados.forEach(h => frag.appendChild(crearFilaHimno(h)));
    listaHimnosEl.appendChild(frag);
    appContentEl.scrollTop = scrollPrevio;
  }

  // ---------- FAVORITOS ----------
  const listaFavoritosEl = document.getElementById('lista-favoritos');
  const favoritosVacioEl = document.getElementById('favoritos-vacio');

  btnFavoritos.addEventListener('click', () => mostrarVista('favoritos'));

  function renderFavoritos() {
    const resultados = favoritos.map(id => HimnosData.obtener(id)).filter(Boolean);
    listaFavoritosEl.innerHTML = '';
    favoritosVacioEl.classList.toggle('hidden', resultados.length > 0);
    const frag = document.createDocumentFragment();
    resultados.forEach(h => frag.appendChild(crearFilaHimno(h)));
    listaFavoritosEl.appendChild(frag);
  }

  inputBuscar.addEventListener('input', () => renderLista(inputBuscar.value));

  // ---------- DETALLE DE UN HIMNO ----------
  const detalleNumero = document.getElementById('detalle-numero');
  const detalleNombre = document.getElementById('detalle-nombre');
  const detalleHistorial = document.getElementById('detalle-historial');
  const detalleLetra = document.getElementById('detalle-letra');
  const selectBloqueDetalle = document.getElementById('select-bloque-detalle');
  const detalleBloquesTags = document.getElementById('detalle-bloques-tags');
  const selectTemaDetalle = document.getElementById('select-tema-detalle');
  const detalleTemasTags = document.getElementById('detalle-temas-tags');
  const btnMarcarCantado = document.getElementById('btn-marcar-cantado');
  const btnFavoritoDetalle = document.getElementById('btn-favorito-detalle');
  const btnFontMas = document.getElementById('btn-font-mas');
  const btnFontMenos = document.getElementById('btn-font-menos');

  btnFavoritoDetalle.addEventListener('click', () => {
    toggleFavorito(idDetalleActual);
    actualizarEstrellaDetalle();
  });
  function actualizarEstrellaDetalle() {
    const activo = esFavorito(idDetalleActual);
    btnFavoritoDetalle.textContent = activo ? '★' : '☆';
    btnFavoritoDetalle.classList.toggle('activo', activo);
  }

  function cambiarTamanoLetra(delta) {
    tamanoLetra = Math.min(2.2, Math.max(0.8, Math.round((tamanoLetra + delta) * 10) / 10));
    localStorage.setItem(STORAGE_KEY_TAMANO_LETRA, tamanoLetra);
    aplicarTamanoLetra(tamanoLetra);
  }
  btnFontMas.addEventListener('click', () => cambiarTamanoLetra(0.1));
  btnFontMenos.addEventListener('click', () => cambiarTamanoLetra(-0.1));

  function actualizarTagsDetalle(id) {
    const nombres = nombresBloquesDe(id);
    detalleBloquesTags.textContent = nombres.length ? `En: ${nombres.join(', ')}` : '';
  }
  function actualizarTagsTemasDetalle(id) {
    const nombres = nombresTemasDe(id);
    detalleTemasTags.textContent = nombres.length ? `En: ${nombres.join(', ')}` : '';
  }

  selectBloqueDetalle.addEventListener('change', () => {
    manejarSeleccionDeBloque(idDetalleActual, selectBloqueDetalle.value, () => actualizarTagsDetalle(idDetalleActual));
    llenarSelectDeBloques(selectBloqueDetalle);
  });

  selectTemaDetalle.addEventListener('change', () => {
    manejarSeleccionDeTema(idDetalleActual, selectTemaDetalle.value, () => actualizarTagsTemasDetalle(idDetalleActual));
    llenarSelectDeTemas(selectTemaDetalle);
  });

  async function abrirDetalle(id) {
    const h = HimnosData.obtener(id);
    if (!h) return;
    idDetalleActual = id;
    detalleNumero.textContent = h.id;
    detalleNombre.textContent = h.nombre;
    detalleLetra.textContent = HimnosData.expandirCoro(h.letra);
    llenarSelectDeBloques(selectBloqueDetalle);
    actualizarTagsDetalle(id);
    llenarSelectDeTemas(selectTemaDetalle);
    actualizarTagsTemasDetalle(id);
    actualizarEstrellaDetalle();
    topTitle.textContent = `Himno ${h.id}`;
    await refrescarHistorialDetalle(id);
    mostrarVista('detalle');
  }

  async function refrescarHistorialDetalle(id) {
    const fecha = await Historial.ultimaFecha(id);
    detalleHistorial.textContent = fecha
      ? `Última vez cantado: ${Historial.formatearFecha(fecha)}`
      : 'Aún no hay registro de que se haya cantado.';
  }

  btnMarcarCantado.addEventListener('click', async () => {
    await Historial.registrarCanto(idDetalleActual, Historial.hoyISO());
    await refrescarHistorialDetalle(idDetalleActual);
    toast('Registrado como cantado hoy.');
  });

  // ---------- LISTA DE BLOQUES (view-bloques) ----------
  const listaBloquesEl = document.getElementById('lista-bloques');
  const bloquesVacioEl = document.getElementById('bloques-vacio');
  const inputNuevoBloqueNombre = document.getElementById('input-nuevo-bloque-nombre');
  const btnCrearBloque = document.getElementById('btn-crear-bloque');

  function renderListaBloques() {
    listaBloquesEl.innerHTML = '';
    bloquesVacioEl.classList.toggle('hidden', bloques.length > 0);

    bloques.forEach(b => {
      const li = document.createElement('li');
      li.className = 'bloque-card';

      const top = document.createElement('div');
      top.className = 'bloque-card-top';
      top.addEventListener('click', () => abrirBloqueDetalle(b.id));

      const nombre = document.createElement('span');
      nombre.className = 'bloque-card-nombre';
      nombre.textContent = b.nombre;

      const count = document.createElement('span');
      count.className = 'bloque-card-count';
      count.textContent = `${b.himnos.length} himno${b.himnos.length === 1 ? '' : 's'}`;

      top.append(nombre, count);

      const acciones = document.createElement('div');
      acciones.className = 'bloque-card-actions';

      const btnPresentar = document.createElement('button');
      btnPresentar.className = 'btn-primary';
      btnPresentar.textContent = 'Presentar';
      btnPresentar.addEventListener('click', (e) => {
        e.stopPropagation();
        presentarBloque(b.id);
      });

      const btnEditar = document.createElement('button');
      btnEditar.className = 'btn-secondary';
      btnEditar.textContent = 'Editar';
      btnEditar.addEventListener('click', (e) => {
        e.stopPropagation();
        abrirBloqueDetalle(b.id);
      });

      acciones.append(btnEditar, btnPresentar);
      li.append(top, acciones);
      listaBloquesEl.appendChild(li);
    });
  }

  btnCrearBloque.addEventListener('click', () => {
    const nombre = inputNuevoBloqueNombre.value.trim() || `Bloque ${bloques.length + 1}`;
    const nuevo = crearBloque(nombre);
    inputNuevoBloqueNombre.value = '';
    actualizarBadge();
    abrirBloqueDetalle(nuevo.id);
  });
  inputNuevoBloqueNombre.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); btnCrearBloque.click(); }
  });

  function presentarBloque(bloqueId) {
    const b = obtenerBloque(bloqueId);
    if (!b || !b.himnos.length) { toast('Ese bloque no tiene himnos todavía.'); return; }
    const himnos = b.himnos.map(id => HimnosData.obtener(id)).filter(Boolean);
    Presentacion.iniciar(himnos, (idsHimnos) => abrirModalRegistro(idsHimnos, b.nombre));
  }

  // ---------- DETALLE DE UN BLOQUE (view-bloque-detalle) ----------
  const listaBloqueHimnosEl = document.getElementById('lista-bloque-himnos');
  const bloqueDetalleVacioEl = document.getElementById('bloque-detalle-vacio');
  const inputBloqueDetalleNombre = document.getElementById('input-bloque-detalle-nombre');
  const inputAgregarNumero = document.getElementById('input-agregar-numero');
  const btnAgregarNumero = document.getElementById('btn-agregar-numero');
  const btnEliminarBloque = document.getElementById('btn-eliminar-bloque');
  const btnRegistrarBloque = document.getElementById('btn-registrar-bloque');
  const btnIniciarPresentacion = document.getElementById('btn-iniciar-presentacion');

  function abrirBloqueDetalle(bloqueId) {
    const b = obtenerBloque(bloqueId);
    if (!b) return;
    bloqueEnEdicionId = bloqueId;
    inputBloqueDetalleNombre.value = b.nombre;
    renderBloqueDetalle();
    actualizarBadge();
    mostrarVista('bloqueDetalle');
  }

  function renderBloqueDetalle() {
    const b = obtenerBloque(bloqueEnEdicionId);
    if (!b) return;
    listaBloqueHimnosEl.innerHTML = '';
    bloqueDetalleVacioEl.classList.toggle('hidden', b.himnos.length > 0);

    b.himnos.forEach((id, idx) => {
      const h = HimnosData.obtener(id);
      if (!h) return;
      const li = document.createElement('li');
      li.className = 'hymn-item';
      li.draggable = true;
      li.dataset.idx = idx;

      const handle = document.createElement('span');
      handle.className = 'drag-handle';
      handle.textContent = '⠿';

      const orden = document.createElement('span');
      orden.className = 'servicio-order';
      orden.textContent = idx + 1 + '.';

      const num = document.createElement('span');
      num.className = 'hymn-number';
      num.textContent = h.id;

      const name = document.createElement('span');
      name.className = 'hymn-name';
      name.textContent = h.nombre;

      const btnUp = document.createElement('button');
      btnUp.className = 'btn-mover';
      btnUp.textContent = '↑';
      btnUp.disabled = idx === 0;
      btnUp.addEventListener('click', (e) => { e.stopPropagation(); moverHimnoEnBloque(idx, -1); });

      const btnDown = document.createElement('button');
      btnDown.className = 'btn-mover';
      btnDown.textContent = '↓';
      btnDown.disabled = idx === b.himnos.length - 1;
      btnDown.addEventListener('click', (e) => { e.stopPropagation(); moverHimnoEnBloque(idx, 1); });

      const btnQuitar = document.createElement('button');
      btnQuitar.className = 'btn-quitar';
      btnQuitar.textContent = '✕';
      btnQuitar.addEventListener('click', (e) => {
        e.stopPropagation();
        quitarHimnoDeBloque(bloqueEnEdicionId, id);
        actualizarBadge();
        renderBloqueDetalle();
      });

      li.append(handle, orden, num, name, btnUp, btnDown, btnQuitar);
      li.addEventListener('click', () => abrirDetalle(id));

      li.addEventListener('dragstart', (e) => {
        li.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(idx));
      });
      li.addEventListener('dragend', () => {
        li.classList.remove('dragging');
        listaBloqueHimnosEl.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      });
      li.addEventListener('dragover', (e) => {
        e.preventDefault();
        li.classList.add('drag-over');
      });
      li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        li.classList.remove('drag-over');
        const origenIdx = Number(e.dataTransfer.getData('text/plain'));
        const destinoIdx = Number(li.dataset.idx);
        if (origenIdx === destinoIdx) return;
        const bAct = obtenerBloque(bloqueEnEdicionId);
        const [movido] = bAct.himnos.splice(origenIdx, 1);
        bAct.himnos.splice(destinoIdx, 0, movido);
        guardarBloques();
        renderBloqueDetalle();
      });

      listaBloqueHimnosEl.appendChild(li);
    });
  }

  function moverHimnoEnBloque(idx, delta) {
    const b = obtenerBloque(bloqueEnEdicionId);
    if (!b) return;
    const nuevoIdx = idx + delta;
    if (nuevoIdx < 0 || nuevoIdx >= b.himnos.length) return;
    [b.himnos[idx], b.himnos[nuevoIdx]] = [b.himnos[nuevoIdx], b.himnos[idx]];
    guardarBloques();
    renderBloqueDetalle();
  }

  inputBloqueDetalleNombre.addEventListener('input', () => {
    const b = obtenerBloque(bloqueEnEdicionId);
    if (!b) return;
    b.nombre = inputBloqueDetalleNombre.value;
    guardarBloques();
  });

  function agregarHimnoAlBloqueEnEdicion(h) {
    const b = obtenerBloque(bloqueEnEdicionId);
    if (!b) return;
    if (b.himnos.includes(h.id)) { toast(`El himno ${h.id} ya está en este bloque.`); return; }
    agregarHimnoABloque(bloqueEnEdicionId, h.id);
    actualizarBadge();
    renderBloqueDetalle();
    toast(`Agregado: ${h.id} - ${h.nombre}`);
  }

  function agregarPorNumero() {
    const valor = inputAgregarNumero.value.trim();
    if (!valor) return;
    const activo = autocompleteBloque.obtenerActivo();
    if (activo) {
      agregarHimnoAlBloqueEnEdicion(activo);
      inputAgregarNumero.value = '';
      autocompleteBloque.ocultar();
      inputAgregarNumero.focus();
      return;
    }
    const { himno: h, error } = resolverHimnoDesdeTexto(valor);
    if (!h) { toast(error); return; }
    agregarHimnoAlBloqueEnEdicion(h);
    inputAgregarNumero.value = '';
    autocompleteBloque.ocultar();
    inputAgregarNumero.focus();
  }
  btnAgregarNumero.addEventListener('click', agregarPorNumero);
  const autocompleteBloque = crearAutocompleteHimno(
    inputAgregarNumero,
    document.getElementById('autocomplete-lista-bloque'),
    (h) => { agregarHimnoAlBloqueEnEdicion(h); inputAgregarNumero.value = ''; inputAgregarNumero.focus(); }
  );
  inputAgregarNumero.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); agregarPorNumero(); }
  });

  btnEliminarBloque.addEventListener('click', () => {
    const b = obtenerBloque(bloqueEnEdicionId);
    if (!b) return;
    if (!confirm(`¿Eliminar el bloque "${b.nombre}"? Esto no borra el historial de lo ya registrado.`)) return;
    eliminarBloque(bloqueEnEdicionId);
    toast('Bloque eliminado.');
    actualizarBadge();
    renderLista();
    volverAtras();
  });

  btnRegistrarBloque.addEventListener('click', () => {
    const b = obtenerBloque(bloqueEnEdicionId);
    if (!b || !b.himnos.length) { toast('Agrega al menos un himno primero.'); return; }
    abrirModalRegistro(b.himnos.slice(), b.nombre);
  });

  btnIniciarPresentacion.addEventListener('click', () => presentarBloque(bloqueEnEdicionId));

  // ---------- TEMAS (creados por el usuario, permanentes) ----------
  const listaTemasEl = document.getElementById('lista-temas');
  const temasVacioEl = document.getElementById('temas-vacio');
  const inputNuevoTemaNombre = document.getElementById('input-nuevo-tema-nombre');
  const btnCrearTema = document.getElementById('btn-crear-tema');
  const listaTemaHimnosEl = document.getElementById('lista-tema-himnos');
  const temaDetalleVacioEl = document.getElementById('tema-detalle-vacio');
  const inputTemaDetalleNombre = document.getElementById('input-tema-detalle-nombre');
  const inputAgregarNumeroTema = document.getElementById('input-agregar-numero-tema');
  const btnAgregarNumeroTema = document.getElementById('btn-agregar-numero-tema');
  const btnEliminarTema = document.getElementById('btn-eliminar-tema');
  let temaEnEdicionId = null;

  function renderListaTemas() {
    listaTemasEl.innerHTML = '';
    temasVacioEl.classList.toggle('hidden', temasUsuario.length > 0);

    temasUsuario.forEach(t => {
      const li = document.createElement('li');
      li.className = 'bloque-card';

      const top = document.createElement('div');
      top.className = 'bloque-card-top';
      top.addEventListener('click', () => abrirTemaDetalle(t.id));

      const nombre = document.createElement('span');
      nombre.className = 'bloque-card-nombre';
      nombre.textContent = t.nombre;

      const count = document.createElement('span');
      count.className = 'bloque-card-count';
      count.textContent = `${t.himnos.length} himno${t.himnos.length === 1 ? '' : 's'}`;

      top.append(nombre, count);
      li.appendChild(top);
      listaTemasEl.appendChild(li);
    });
  }

  btnCrearTema.addEventListener('click', () => {
    const nombre = inputNuevoTemaNombre.value.trim() || `Tema ${temasUsuario.length + 1}`;
    const nuevo = crearTemaUsuario(nombre);
    inputNuevoTemaNombre.value = '';
    abrirTemaDetalle(nuevo.id);
  });
  inputNuevoTemaNombre.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); btnCrearTema.click(); }
  });

  function abrirTemaDetalle(temaId) {
    const t = obtenerTemaUsuario(temaId);
    if (!t) return;
    temaEnEdicionId = temaId;
    inputTemaDetalleNombre.value = t.nombre;
    renderTemaDetalle();
    mostrarVista('temaDetalle');
  }

  function renderTemaDetalle() {
    const t = obtenerTemaUsuario(temaEnEdicionId);
    if (!t) return;
    listaTemaHimnosEl.innerHTML = '';
    temaDetalleVacioEl.classList.toggle('hidden', t.himnos.length > 0);

    t.himnos.forEach(id => {
      const h = HimnosData.obtener(id);
      if (!h) return;
      const li = document.createElement('li');
      li.className = 'hymn-item';

      const num = document.createElement('span');
      num.className = 'hymn-number';
      num.textContent = h.id;

      const name = document.createElement('span');
      name.className = 'hymn-name';
      name.textContent = h.nombre;

      const btnQuitar = document.createElement('button');
      btnQuitar.className = 'btn-quitar';
      btnQuitar.textContent = '✕';
      btnQuitar.addEventListener('click', (e) => {
        e.stopPropagation();
        quitarHimnoDeTema(temaEnEdicionId, id);
        renderTemaDetalle();
      });

      li.append(num, name, btnQuitar);
      li.addEventListener('click', () => abrirDetalle(id));
      listaTemaHimnosEl.appendChild(li);
    });
  }

  inputTemaDetalleNombre.addEventListener('input', () => {
    const t = obtenerTemaUsuario(temaEnEdicionId);
    if (!t) return;
    t.nombre = inputTemaDetalleNombre.value;
    guardarTemasUsuario();
  });

  function agregarHimnoAlTemaEnEdicion(h) {
    const t = obtenerTemaUsuario(temaEnEdicionId);
    if (!t) return;
    if (t.himnos.includes(h.id)) { toast(`El himno ${h.id} ya está en este tema.`); return; }
    agregarHimnoATema(temaEnEdicionId, h.id);
    renderTemaDetalle();
    toast(`Agregado: ${h.id} - ${h.nombre}`);
  }

  function agregarPorNumeroATema() {
    const valor = inputAgregarNumeroTema.value.trim();
    if (!valor) return;
    const activo = autocompleteTema.obtenerActivo();
    if (activo) {
      agregarHimnoAlTemaEnEdicion(activo);
      inputAgregarNumeroTema.value = '';
      autocompleteTema.ocultar();
      inputAgregarNumeroTema.focus();
      return;
    }
    const { himno: h, error } = resolverHimnoDesdeTexto(valor);
    if (!h) { toast(error); return; }
    agregarHimnoAlTemaEnEdicion(h);
    inputAgregarNumeroTema.value = '';
    autocompleteTema.ocultar();
    inputAgregarNumeroTema.focus();
  }
  btnAgregarNumeroTema.addEventListener('click', agregarPorNumeroATema);
  const autocompleteTema = crearAutocompleteHimno(
    inputAgregarNumeroTema,
    document.getElementById('autocomplete-lista-tema'),
    (h) => { agregarHimnoAlTemaEnEdicion(h); inputAgregarNumeroTema.value = ''; inputAgregarNumeroTema.focus(); }
  );
  inputAgregarNumeroTema.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); agregarPorNumeroATema(); }
  });

  btnEliminarTema.addEventListener('click', () => {
    const t = obtenerTemaUsuario(temaEnEdicionId);
    if (!t) return;
    if (!confirm(`¿Eliminar el tema "${t.nombre}"?`)) return;
    eliminarTemaUsuario(temaEnEdicionId);
    toast('Tema eliminado.');
    renderLista();
    volverAtras();
  });

  // Construye las <option> de un <select> de temas para un himno, con la opción de crear uno nuevo.
  function llenarSelectDeTemas(select) {
    select.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Agregar a un tema...';
    select.appendChild(placeholder);

    temasUsuario.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.nombre;
      select.appendChild(opt);
    });

    const nuevoOpt = document.createElement('option');
    nuevoOpt.value = '__nuevo__';
    nuevoOpt.textContent = '+ Nuevo tema...';
    select.appendChild(nuevoOpt);
  }

  function manejarSeleccionDeTema(himnoId, valor, actualizarTags) {
    if (!valor) return;
    let temaDestino;
    if (valor === '__nuevo__') {
      temaDestino = crearTemaUsuario(`Tema ${temasUsuario.length + 1}`);
      agregarHimnoATema(temaDestino.id, himnoId);
      agregarOpcionTemaATodosLosSelects(temaDestino);
      toast(`Creado "${temaDestino.nombre}" y agregado ahí.`);
    } else {
      temaDestino = obtenerTemaUsuario(valor);
      if (!temaDestino) return;
      if (temaDestino.himnos.includes(himnoId)) {
        toast(`Ya está en "${temaDestino.nombre}".`);
        return;
      }
      agregarHimnoATema(temaDestino.id, himnoId);
      toast(`Agregado a "${temaDestino.nombre}".`);
    }
    actualizarTags();
    if (vistaActual === 'temaDetalle' && temaEnEdicionId === temaDestino.id) {
      renderTemaDetalle();
    }
  }

  // ---------- MODAL de registro (tras presentación o registro directo) ----------
  const modalRegistro = document.getElementById('modal-registro');
  const inputModalBloque = document.getElementById('input-modal-bloque');
  const btnRegistroSi = document.getElementById('btn-registro-si');
  const btnRegistroNo = document.getElementById('btn-registro-no');
  let idsPendientesRegistro = [];

  function abrirModalRegistro(idsHimnos, nombreSugerido) {
    idsPendientesRegistro = idsHimnos;
    inputModalBloque.value = nombreSugerido || '';
    modalRegistro.classList.remove('hidden');
    inputModalBloque.focus();
  }

  btnRegistroSi.addEventListener('click', async () => {
    const nombreFinal = inputModalBloque.value.trim();
    await Historial.registrarVarios(idsPendientesRegistro, Historial.hoyISO(), nombreFinal);
    modalRegistro.classList.add('hidden');
    toast(nombreFinal ? `"${nombreFinal}" registrado.` : 'Registrado.');

    if (vistaActual === 'bloqueDetalle') {
      renderListaBloques();
      volverAtras();
    }
    if (vistaActual === 'detalle') refrescarHistorialDetalle(idDetalleActual);
  });
  btnRegistroNo.addEventListener('click', () => {
    modalRegistro.classList.add('hidden');
  });

  // ---------- REPORTE (historial agrupado por fecha) ----------
  const reporteContenido = document.getElementById('reporte-contenido');
  const reporteVacio = document.getElementById('reporte-vacio');
  const btnExportarReporte = document.getElementById('btn-exportar-reporte');
  let ultimoReporteTexto = '';

  async function renderReporte() {
    const grupos = await Historial.todosAgrupadosPorFecha();
    reporteContenido.innerHTML = '';
    reporteVacio.classList.toggle('hidden', grupos.length > 0);
    btnExportarReporte.classList.toggle('hidden', grupos.length === 0);

    const lineasTexto = [];

    grupos.forEach(grupoFecha => {
      const divFecha = document.createElement('div');
      divFecha.className = 'reporte-fecha-grupo';

      const tituloFecha = document.createElement('div');
      tituloFecha.className = 'reporte-fecha-titulo';
      tituloFecha.textContent = Historial.formatearFechaLarga(grupoFecha.fecha);
      divFecha.appendChild(tituloFecha);

      lineasTexto.push(tituloFecha.textContent + ':');

      grupoFecha.bloques.forEach(grupoBloque => {
        const divBloque = document.createElement('div');
        divBloque.className = 'reporte-bloque-grupo';

        const tituloBloque = document.createElement('div');
        tituloBloque.className = 'reporte-bloque-titulo';
        tituloBloque.textContent = grupoBloque.nombre;
        divBloque.appendChild(tituloBloque);

        lineasTexto.push(`  ${grupoBloque.nombre}:`);

        const ul = document.createElement('ul');
        ul.className = 'reporte-fecha-himnos';
        grupoBloque.ids.forEach(id => {
          const h = HimnosData.obtener(id);
          if (!h) return;
          const li = document.createElement('li');

          const num = document.createElement('span');
          num.className = 'hymn-number';
          num.textContent = h.id;

          const name = document.createElement('span');
          name.className = 'hymn-name';
          name.textContent = h.nombre;

          li.append(num, name);
          li.addEventListener('click', () => abrirDetalle(id));
          ul.appendChild(li);

          lineasTexto.push(`    ${h.id} - ${h.nombre}`);
        });
        divBloque.appendChild(ul);
        divFecha.appendChild(divBloque);
      });

      reporteContenido.appendChild(divFecha);
      lineasTexto.push('');
    });

    ultimoReporteTexto = lineasTexto.join('\n');
  }

  btnExportarReporte.addEventListener('click', () => {
    const blob = new Blob([ultimoReporteTexto], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `himnos-cantados-${Historial.hoyISO()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // ---------- AGREGAR HIMNO ----------
  const inputNuevoNumero = document.getElementById('input-nuevo-numero');
  const inputNuevoNombre = document.getElementById('input-nuevo-nombre');
  const inputNuevoCoro = document.getElementById('input-nuevo-coro');
  const estrofasContenedor = document.getElementById('estrofas-contenedor');
  const btnAgregarEstrofa = document.getElementById('btn-agregar-estrofa');
  const btnGuardarNuevo = document.getElementById('btn-guardar-nuevo');
  const btnCancelarNuevo = document.getElementById('btn-cancelar-nuevo');

  function crearCampoEstrofa(texto = '') {
    const div = document.createElement('div');
    div.className = 'estrofa-campo';

    const header = document.createElement('div');
    header.className = 'estrofa-campo-header';

    const label = document.createElement('span');
    label.className = 'estrofa-campo-label';

    const btnQuitar = document.createElement('button');
    btnQuitar.type = 'button';
    btnQuitar.className = 'btn-quitar-estrofa';
    btnQuitar.textContent = '✕';
    btnQuitar.addEventListener('click', () => {
      div.remove();
      renumerarEstrofas();
    });

    header.append(label, btnQuitar);

    const textarea = document.createElement('textarea');
    textarea.className = 'estrofa-textarea';
    textarea.rows = 4;
    textarea.placeholder = 'Texto de esta estrofa...';
    textarea.value = texto;

    div.append(header, textarea);
    return div;
  }

  function renumerarEstrofas() {
    const campos = estrofasContenedor.querySelectorAll('.estrofa-campo');
    campos.forEach((campo, idx) => {
      campo.querySelector('.estrofa-campo-label').textContent = `Estrofa ${idx + 1}`;
      campo.querySelector('.btn-quitar-estrofa').classList.toggle('hidden', campos.length <= 1);
    });
  }

  function agregarCampoEstrofa(texto = '') {
    estrofasContenedor.appendChild(crearCampoEstrofa(texto));
    renumerarEstrofas();
  }

  btnAgregarEstrofa.addEventListener('click', () => agregarCampoEstrofa());

  function prepararFormularioAgregar() {
    inputNuevoNumero.value = '';
    inputNuevoNumero.placeholder = `Sugerido: ${HimnosData.siguienteNumeroDisponible()}`;
    inputNuevoNombre.value = '';
    inputNuevoCoro.value = '';
    estrofasContenedor.innerHTML = '';
    agregarCampoEstrofa();
    agregarCampoEstrofa();
  }

  function ensamblarLetra() {
    const coro = inputNuevoCoro.value.trim();
    const estrofas = Array.from(estrofasContenedor.querySelectorAll('.estrofa-textarea'))
      .map(t => t.value.trim())
      .filter(Boolean);

    const bloquesTexto = [];
    estrofas.forEach(estrofa => {
      bloquesTexto.push(estrofa);
      if (coro) bloquesTexto.push(`Coro:\n${coro}`);
    });
    return { letra: bloquesTexto.join('\n\n'), estrofasCount: estrofas.length };
  }

  btnCancelarNuevo.addEventListener('click', volverAtras);

  btnGuardarNuevo.addEventListener('click', () => {
    const nombre = inputNuevoNombre.value.trim();
    if (!nombre) { toast('Ponle un nombre al himno.'); inputNuevoNombre.focus(); return; }

    const { letra, estrofasCount } = ensamblarLetra();
    if (estrofasCount === 0) { toast('Agrega al menos una estrofa con texto.'); return; }

    const numeroTexto = inputNuevoNumero.value.trim();
    try {
      const nuevo = HimnosData.agregarHimno({
        id: numeroTexto ? Number(numeroTexto) : null,
        nombre,
        letra,
      });
      toast(`Himno ${nuevo.id} guardado.`);
      renderLista(inputBuscar.value);
      historialDeNavegacion.pop(); // descarta la entrada 'agregar' para que "atrás" no vuelva a un formulario vacío
      abrirDetalle(nuevo.id);
    } catch (err) {
      toast(err.message);
    }
  });

  // ---------- arranque ----------
  async function iniciar() {
    await HimnosData.cargar();
    renderLista();
    renderListaBloques();
    actualizarBadge();
    mostrarVista('home', { push: false });
    historialDeNavegacion = ['home'];

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  iniciar().catch(err => {
    console.error('Error iniciando la app:', err);
    alert('Ocurrió un error cargando el himnario: ' + err.message);
  });
})();
