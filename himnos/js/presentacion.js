// presentacion.js — modo pantalla completa para el culto dominical

const Presentacion = (() => {
  let lista = [];       // array de himnos {id, nombre, letra}
  let indice = 0;
  let fontSize = 1.7;   // rem

  const el = {
    view: document.getElementById('view-presentacion'),
    actual: document.getElementById('pres-actual'),
    total: document.getElementById('pres-total'),
    numero: document.getElementById('pres-numero'),
    nombre: document.getElementById('pres-nombre'),
    letra: document.getElementById('pres-letra'),
    btnPrev: document.getElementById('btn-pres-prev'),
    btnNext: document.getElementById('btn-pres-next'),
    btnSalir: document.getElementById('btn-salir-presentacion'),
    btnFontMas: document.getElementById('btn-pres-font-mas'),
    btnFontMenos: document.getElementById('btn-pres-font-menos'),
  };

  let onSalir = null;

  function render() {
    const h = lista[indice];
    el.actual.textContent = indice + 1;
    el.total.textContent = lista.length;
    el.numero.textContent = `N.º ${h.id}`;
    el.nombre.textContent = h.nombre;
    el.letra.textContent = HimnosData.expandirCoro(h.letra);
    el.letra.style.setProperty('--pres-font-size', fontSize + 'rem');
    el.view.style.setProperty('--pres-font-size', fontSize + 'rem');
    el.btnPrev.disabled = indice === 0;
    el.btnNext.textContent = indice === lista.length - 1 ? 'Finalizar ✓' : 'Siguiente ›';
  }

  function siguiente() {
    if (indice < lista.length - 1) {
      indice++;
      render();
    } else {
      salir();
    }
  }

  function anterior() {
    if (indice > 0) {
      indice--;
      render();
    }
  }

  function salir() {
    el.view.classList.add('hidden');
    document.removeEventListener('keydown', onKeydown);
    if (typeof onSalir === 'function') onSalir(lista.map(h => h.id));
  }

  function onKeydown(e) {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); siguiente(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); anterior(); }
    else if (e.key === 'Escape') { salir(); }
  }

  function iniciar(himnos, callbackAlSalir) {
    if (!himnos.length) return;
    lista = himnos;
    indice = 0;
    onSalir = callbackAlSalir;
    el.view.classList.remove('hidden');
    render();
    if (el.view.requestFullscreen) {
      el.view.requestFullscreen().catch(() => {});
    }
    document.addEventListener('keydown', onKeydown);
  }

  el.btnPrev.addEventListener('click', anterior);
  el.btnNext.addEventListener('click', siguiente);
  el.btnSalir.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    salir();
  });
  el.btnFontMas.addEventListener('click', () => {
    fontSize = Math.min(fontSize + 0.2, 3.2);
    render();
  });
  el.btnFontMenos.addEventListener('click', () => {
    fontSize = Math.max(fontSize - 0.2, 1.0);
    render();
  });

  return { iniciar };
})();
