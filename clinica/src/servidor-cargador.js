/* Servidor de la Clínica Seniors (Google Apps Script).
   Se pega UNA SOLA VEZ. Después se actualiza solo: cada vez que la app mejora, este servidor
   busca sus instrucciones nuevas en https://clinicaseniors.github.io/servidor.js
   No cambies nada: pegalo, guardá, ejecutá "instalar" e implementá como "Aplicación web". */
var CLAVE = '__CLAVE__';
var FUENTE = 'https://clinicaseniors.github.io/servidor.js';

function cargarServidor() {
  if (typeof atender === 'function') return;
  var cache = CacheService.getScriptCache(), pr = PropertiesService.getScriptProperties();
  var cod = cache.get('servidor');
  if (!cod) {
    try {
      var r = UrlFetchApp.fetch(FUENTE + '?t=' + Date.now(), { muteHttpExceptions: true });
      var t = r.getResponseCode() === 200 ? r.getContentText() : '';
      if (/function atender\(/.test(t)) { cod = t; try { cache.put('servidor', cod, 600); } catch (e) {} guardarCopia(pr, cod); }
    } catch (e) {}
  }
  if (!cod) cod = leerCopia(pr);   // si GitHub no responde, usa la última copia buena
  if (!cod) throw new Error('No se pudo cargar el servidor de la clínica');
  (0, eval)(cod);
}
/* copia de respaldo en las propiedades del proyecto (en trozos) */
function leerCopia(pr) {
  var n = Number(pr.getProperty('srv_n') || 0), t = '';
  for (var i = 0; i < n; i++) t += pr.getProperty('srv_' + i) || '';
  return n ? t : '';
}
function guardarCopia(pr, cod) {
  if (leerCopia(pr) === cod) return;
  var n = 0;
  for (var i = 0; i < cod.length; i += 8000) { pr.setProperty('srv_' + n, cod.slice(i, i + 8000)); n++; }
  pr.setProperty('srv_n', String(n));
}

function doGet(e) { cargarServidor(); return doGet_(e); }
function doPost(e) { cargarServidor(); return doPost_(e); }
function recordatorios() { cargarServidor(); return recordatorios_(); }
function instalar() { cargarServidor(); return instalar_(); }
