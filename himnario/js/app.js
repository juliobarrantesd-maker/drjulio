// app.js — Himnario Ducuali: vistas, buscador y favoritos

(() => {
  const STORAGE_KEY_FAVORITOS = 'himnario_ducuali_favoritos';
  const STORAGE_KEY_TEMA_VISUAL = 'himnario_ducuali_tema_visual';
  const STORAGE_KEY_TAMANO_LETRA = 'himnario_ducuali_tamano_letra';

  const views = {
    home: document.getElementById('view-home'),
    ajustes: document.getElementById('view-ajustes'),
    lista: document.getElementById('view-lista'),
    buscarNumero: document.getElementById('view-buscar-numero'),
    favoritos: document.getElementById('view-favoritos'),
    detalle: document.getElementById('view-detalle'),
    agregar: document.getElementById('view-agregar'),
    ayuda: document.getElementById('view-ayuda'),
  };
  const topTitle = document.getElementById('top-title');
  const btnBack = document.getElementById('btn-back');
  const btnInicio = document.getElementById('btn-inicio');
  const toastEl = document.getElementById('toast');
  const appContentEl = document.getElementById('app-content');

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
    const btn = document.getElementById('btn-tema-ajustes');
    if (btn) btn.textContent = tema === 'oscuro' ? 'Cambiar a claro' : 'Cambiar a oscuro';
  }
  let temaVisual = localStorage.getItem(STORAGE_KEY_TEMA_VISUAL) || 'claro';
  aplicarTemaVisual(temaVisual);
  function alternarTemaVisual() {
    temaVisual = temaVisual === 'oscuro' ? 'claro' : 'oscuro';
    localStorage.setItem(STORAGE_KEY_TEMA_VISUAL, temaVisual);
    aplicarTemaVisual(temaVisual);
  }

  // ---------- tamaño de letra (vista detalle) ----------
  function aplicarTamanoLetra(rem) {
    document.documentElement.style.setProperty('--hymn-font-size', rem + 'rem');
  }
  let tamanoLetra = parseFloat(localStorage.getItem(STORAGE_KEY_TAMANO_LETRA)) || 1.08;
  aplicarTamanoLetra(tamanoLetra);

  // ---------- estado de navegación ----------
  let vistaActual = 'home';
  let historialDeNavegacion = [];
  let idDetalleActual = null;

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

  // ---------- utilidades generales ----------
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.add('hidden'), 1800);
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
    if (nombre === 'home') topTitle.textContent = 'Himnario Ducuali';
    if (nombre === 'ajustes') topTitle.textContent = 'Ajustes';
    if (nombre === 'lista') topTitle.textContent = 'Himnario Ducuali';
    if (nombre === 'buscarNumero') topTitle.textContent = 'Buscar por número';
    if (nombre === 'favoritos') topTitle.textContent = 'Favoritos';
    if (nombre === 'agregar') topTitle.textContent = 'Agregar himno';
    if (nombre === 'ayuda') topTitle.textContent = 'Tutorial de uso';
    if (nombre === 'home') mostrarVersiculoAleatorio();
    if (nombre === 'lista') {
      renderLista();
      appContentEl.scrollTop = scrollListaGuardado;
    }
    if (nombre === 'favoritos') renderFavoritos();
    if (nombre === 'buscarNumero') {
      const inputNum = document.getElementById('input-buscar-numero-directo');
      inputNum.value = '';
      document.getElementById('buscar-numero-error').classList.add('hidden');
      appContentEl.scrollTop = 0;
      setTimeout(() => inputNum.focus(), 60);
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
    const activo = autocompleteBuscarNumero.obtenerActivo();
    if (activo) {
      errorEl.classList.add('hidden');
      autocompleteBuscarNumero.ocultar();
      abrirDetalle(activo.id);
      return;
    }
    const { himno: h, error } = resolverHimnoDesdeTexto(valor);
    if (!h) {
      errorEl.textContent = error;
      errorEl.classList.remove('hidden');
      return;
    }
    errorEl.classList.add('hidden');
    autocompleteBuscarNumero.ocultar();
    abrirDetalle(h.id);
  }
  document.getElementById('btn-buscar-numero-directo').addEventListener('click', buscarNumeroDirecto);
  const autocompleteBuscarNumero = crearAutocompleteHimno(
    document.getElementById('input-buscar-numero-directo'),
    document.getElementById('autocomplete-lista-buscar-numero'),
    (h) => {
      document.getElementById('buscar-numero-error').classList.add('hidden');
      abrirDetalle(h.id);
    }
  );
  document.getElementById('input-buscar-numero-directo').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); buscarNumeroDirecto(); }
  });

  // ---------- AJUSTES ----------
  document.getElementById('btn-tema-ajustes').addEventListener('click', alternarTemaVisual);
  document.getElementById('btn-font-mas-ajustes').addEventListener('click', () => cambiarTamanoLetra(0.1));
  document.getElementById('btn-font-menos-ajustes').addEventListener('click', () => cambiarTamanoLetra(-0.1));
  document.getElementById('btn-ajustes-agregar').addEventListener('click', () => { prepararFormularioAgregar(); mostrarVista('agregar'); });
  document.getElementById('btn-ajustes-ayuda').addEventListener('click', () => mostrarVista('ayuda'));

  // ---------- LISTA DE HIMNOS ----------
  const inputBuscar = document.getElementById('input-buscar');
  const listaHimnosEl = document.getElementById('lista-himnos');
  const listaVaciaEl = document.getElementById('lista-vacia');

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

    info.append(name);

    li.append(btnFav, num, info);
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
  const detalleRef = document.getElementById('detalle-ref');
  const detalleLetra = document.getElementById('detalle-letra');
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

  function abrirDetalle(id) {
    const h = HimnosData.obtener(id);
    if (!h) return;
    idDetalleActual = id;
    detalleNumero.textContent = h.id;
    detalleNombre.textContent = h.nombre;
    detalleRef.textContent = h.ref || '';
    detalleRef.classList.toggle('hidden', !h.ref);
    detalleLetra.textContent = HimnosData.expandirCoro(h.letra);
    actualizarEstrellaDetalle();
    topTitle.textContent = `Himno ${h.id}`;
    mostrarVista('detalle');
    appContentEl.scrollTop = 0;
  }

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
    // El teclado en pantalla (o el navegador colapsando su propia barra) cambia el
    // tamaño visible real sin que CSS se entere solo. Escuchamos visualViewport
    // para mantener la app (y su barra de arriba) ajustada al espacio visible de
    // verdad, en vez de quedar "fija" a un tamaño que ya no es el correcto.
    if (window.visualViewport) {
      const vv = window.visualViewport;
      const ajustarAlViewportVisual = () => {
        document.body.style.height = vv.height + 'px';
        document.body.style.top = vv.offsetTop + 'px';
      };
      vv.addEventListener('resize', ajustarAlViewportVisual);
      vv.addEventListener('scroll', ajustarAlViewportVisual);
      ajustarAlViewportVisual();
    }

    await HimnosData.cargar();
    renderLista();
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
