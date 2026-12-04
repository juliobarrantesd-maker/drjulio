/* Expediente Clínica Seniors — servidor gratuito en Google (Apps Script).
   Guarda los expedientes de todos los médicos en una hoja de cálculo de esta cuenta
   ("Expediente Clínica Seniors (no borrar)"). Cada médico solo recibe lo que le toca ver.
   No cambies nada: pegalo, guardá e implementá como "Aplicación web". */
var CLAVE = '__CLAVE__';
var TROZO = 40000;

function P() { return PropertiesService.getScriptProperties(); }
function libro() {
  var id = P().getProperty('libro');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var ss = SpreadsheetApp.create('Expediente Clínica Seniors (no borrar)');
  P().setProperty('libro', ss.getId());
  return ss;
}
function hoja(ss, nombre, enc) {
  var h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.appendRow(enc); h.setFrozenRows(1); }
  return h;
}
function filas(h) {
  var n = h.getLastRow(); if (n < 2) return [];
  return h.getRange(2, 1, n - 1, Math.max(1, h.getLastColumn())).getValues();
}
function texto(s) { s = String(s == null ? '' : s); return /^[=+\-@0-9]/.test(s) ? "'" + s : s; }

/* ---- médicos ---- */
function leerMedicos(ss) {
  var h = hoja(ss, 'Medicos', ['id', 'datos', 'actualizado']);
  var M = { h: h, m: {}, fila: {} };
  filas(h).forEach(function (r, i) { if (!r[0]) return; try { M.m[r[0]] = JSON.parse(String(r[1]).slice(1)); M.fila[r[0]] = i + 2; } catch (e) {} });
  return M;
}
function guardarMedico(M, m) {
  var v = [m.id, '~' + JSON.stringify(m), new Date()];
  if (M.fila[m.id]) M.h.getRange(M.fila[m.id], 1, 1, 3).setValues([v]);
  else { M.h.appendRow(v); M.fila[m.id] = M.h.getLastRow(); }
  M.m[m.id] = m;
}
function publico(m) {
  return { id: m.id, nombre: m.nombre, usuario: m.usuario, especialidad: m.especialidad || '', codigo: m.codigo || '',
    tel: m.tel || '', correo: m.correo || '', admin: !!m.admin, rol: m.rol || 'medico', activo: m.activo !== false, pendiente: !!m.pendiente, firma: m.firma || null };
}
function porCorreo(M, c) {
  c = String(c || '').trim().toLowerCase(); if (!c) return null;
  for (var k in M.m) if (String(M.m[k].correo || '').trim().toLowerCase() === c) return M.m[k];
  return null;
}
function listaMedicos(M) { return Object.keys(M.m).map(function (k) { return publico(M.m[k]); }); }

/* ---- pacientes (el expediente completo va en trozos de texto) ---- */
function leerPacientes(ss) {
  var h = hoja(ss, 'Pacientes', ['id', 'médico', 'compartido con', 'borrado', 'servidor', 'nombre', 'expediente', 'trozos', 'datos']);
  var X = { h: h, lista: [], porId: {}, fila: {}, ancho: {} };
  filas(h).forEach(function (r, i) {
    if (!r[0]) return;
    var n = Number(r[7]) || 1, t = '';
    for (var k = 0; k < n; k++) t += String(r[8 + k] || '').slice(1);
    var p; try { p = JSON.parse(t); } catch (e) { return; }
    p._srv = Number(r[4]) || 0;
    X.lista.push(p); X.porId[p.id] = p; X.fila[p.id] = i + 2; X.ancho[p.id] = 8 + n;
  });
  return X;
}
function guardarPaciente(X, p) {
  var copia = {}; for (var k in p) if (k !== '_srv') copia[k] = p[k];
  var t = JSON.stringify(copia), tr = [];
  for (var i = 0; i < t.length; i += TROZO) tr.push('~' + t.slice(i, i + TROZO));
  var v = [p.id, p.medicoId || '', (p.compartidos || []).join(','), p.borrado ? 'sí' : '', p._srv, texto(p.nombre), texto(p.expediente), tr.length].concat(tr);
  var f = X.fila[p.id];
  if (f) { while (v.length < (X.ancho[p.id] || 0)) v.push(''); X.h.getRange(f, 1, 1, v.length).setValues([v]); }
  else { X.h.appendRow(v); X.fila[p.id] = X.h.getLastRow(); X.lista.push(p); }
  X.ancho[p.id] = 8 + tr.length; X.porId[p.id] = p;
}
/* La recepción solo maneja datos para agendar: nunca recibe ni cambia lo clínico */
var CAMPOS_RECEP = ['id', 'expediente', 'nombre', 'cedula', 'fnac', 'edad', 'sexo', 'telefono', 'correo', 'direccion', 'procedencia',
  'medicoId', 'compartidos', 'citas', '_citBorr', '_upd', 'borrado', 'creado', 'modificado'];
function soloRecep(p) { var o = {}; CAMPOS_RECEP.forEach(function (k) { if (p[k] !== undefined) o[k] = p[k]; }); o.encuentros = []; return o; }
function esDoctor(M, id) { var m = M.m[id]; return !!m && m.rol !== 'recepcion'; }
function ve(p, yo) { return !!p && (yo.admin || yo.rol === 'recepcion' || p.medicoId === yo.id || (p.compartidos || []).indexOf(yo.id) >= 0); }
function expLibre(exps, anio) {
  var n = 1; while (exps[('00' + n).slice(-3) + '-' + anio]) n++;
  return ('00' + n).slice(-3) + '-' + anio;
}

/* ---- actividad ---- */
function hojaAct(ss) { return hoja(ss, 'Actividad', ['fecha', 'médico', 'qué hizo', 'detalle', 'id médico', 'hora']); }
function anotar(H, M, medico, accion, detalle, t) {
  t = Number(t) || Date.now();
  H.appendRow([new Date(t), texto((M.m[medico] || {}).nombre || medico), texto(accion), texto(detalle), medico, t]);
}
function ultimas(H, n) {
  var tot = H.getLastRow(); if (tot < 2) return [];
  var desde = Math.max(2, tot - n + 1);
  return H.getRange(desde, 1, tot - desde + 1, 6).getValues().reverse().map(function (r) {
    return { t: Number(r[5]) || new Date(r[0]).getTime(), m: r[4], a: String(r[2]).replace(/^'/, ''), d: String(r[3]).replace(/^'/, '') };
  });
}

/* __MERGE__ */

function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return salida({ ok: true, app: 'clinica-seniors', v: 2 }); }
function doPost(e) {
  var d; try { d = JSON.parse(e.postData.contents); } catch (x) { return salida({ ok: false, error: 'datos' }); }
  if (d.clave !== CLAVE) return salida({ ok: false, error: 'clave' });
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { return salida(atender(d)); }
  catch (x) { return salida({ ok: false, error: String((x && x.message) || x) }); }
  finally { lock.releaseLock(); }
}
function atender(d) {
  var ss = libro(), props = P();
  var M = leerMedicos(ss);
  var medVer = Number(props.getProperty('medVer') || 0);
  var reloj = Math.max(Date.now(), Number(props.getProperty('ultimo') || 0) + 1), ultimo = Number(props.getProperty('ultimo') || 0);

  // antes de entrar solo se dice lo mínimo para encontrar al médico por su correo
  if (d.accion === 'medicos') return { ok: true, medicos: Object.keys(M.m).map(function (k) { var m = M.m[k];
    return { id: m.id, usuario: m.usuario || '', correo: String(m.correo || '').toLowerCase(), activo: m.activo !== false, pendiente: !!m.pendiente }; }) };

  // un doctor nuevo pide acceso: queda esperando que el administrador lo apruebe
  if (d.accion === 'solicitud') {
    var s = d.medico || {}, correoS = String(s.correo || '').trim().toLowerCase();
    if (!s.id || !s.nombre || !s.pinHash || !/@/.test(correoS)) return { ok: false, error: 'datos' };
    if (M.m[s.id] || porCorreo(M, correoS)) return { ok: false, error: 'correo' };
    var nuevo = { id: s.id, nombre: String(s.nombre).slice(0, 120), usuario: String(s.usuario || '').slice(0, 60), correo: correoS,
      especialidad: String(s.especialidad || '').slice(0, 120), codigo: String(s.codigo || '').slice(0, 30), tel: String(s.tel || '').slice(0, 40),
      admin: false, activo: false, pendiente: true, pinHash: String(s.pinHash) };
    guardarMedico(M, nuevo); props.setProperty('medVer', String(medVer + 1));
    anotar(hojaAct(ss), M, nuevo.id, 'Pidió acceso a la app', correoS);
    return { ok: true };
  }

  // olvidé mi contraseña: se manda un código de 6 números al correo del médico
  if (d.accion === 'codigo') {
    var mc = porCorreo(M, d.correo);
    if (!mc || mc.activo === false) return { ok: false, error: 'nocorreo' };
    var cod = String(Math.floor(100000 + Math.random() * 900000));
    props.setProperty('rec_' + mc.id, JSON.stringify({ c: cod, t: Date.now(), n: 0 }));
    MailApp.sendEmail(mc.correo, 'Código para cambiar tu contraseña — Clínica Seniors',
      'Hola ' + mc.nombre + ',\n\nTu código para cambiar la contraseña del expediente de la Clínica Seniors es:\n\n' + cod +
      '\n\nDura 30 minutos. Si no lo pediste vos, no hagás nada.\n\nClínica Seniors');
    return { ok: true };
  }
  if (d.accion === 'nuevaClave') {
    var mr = porCorreo(M, d.correo);
    if (!mr) return { ok: false, error: 'nocorreo' };
    var rec = null; try { rec = JSON.parse(props.getProperty('rec_' + mr.id) || 'null'); } catch (e) {}
    if (!rec || Date.now() - rec.t > 30 * 60000 || rec.n >= 5) return { ok: false, error: 'codigo' };
    if (String(d.codigo) !== rec.c) { rec.n++; props.setProperty('rec_' + mr.id, JSON.stringify(rec)); return { ok: false, error: 'codigo' }; }
    if (!d.pin) return { ok: false, error: 'datos' };
    props.deleteProperty('rec_' + mr.id);
    mr.pinHash = String(d.pin); guardarMedico(M, mr); props.setProperty('medVer', String(medVer + 1));
    anotar(hojaAct(ss), M, mr.id, 'Cambió su contraseña con el código del correo', '');
    return { ok: true };
  }

  if (d.accion === 'inicial') {
    if (Object.keys(M.m).length) return { ok: true, ya: true };
    (d.medicos || []).forEach(function (m) { if (m && m.id) guardarMedico(M, m); });
    props.setProperty('medVer', String(medVer + 1));
    var X0 = leerPacientes(ss);
    (d.pacientes || []).forEach(function (p) { if (p && p.id) { p._srv = reloj++; guardarPaciente(X0, p); } });
    props.setProperty('ultimo', String(reloj - 1));
    var H0 = hojaAct(ss);
    (d.actividad || []).forEach(function (a) { anotar(H0, M, a.m, a.a, a.d, a.t); });
    return { ok: true };
  }
  if (d.accion !== 'sync') return { ok: false, error: 'accion' };

  var yo = M.m[d.medico];
  if (!yo || yo.pinHash !== d.pin || yo.activo === false) return { ok: false, error: 'pin' };

  // médicos: el administrador agrega y cambia; cada médico solo su perfil (teléfono, correo, firma, contraseña)
  var medCambio = false;
  (d.medicos || []).forEach(function (m) {
    if (!m || !m.id) return;
    var ant = M.m[m.id], n = {}, k;
    if (yo.admin) {
      for (k in (ant || {})) n[k] = ant[k];
      for (k in m) n[k] = m[k];
      if (!m.pinHash && ant) n.pinHash = ant.pinHash;
      if (m.id === yo.id) n.admin = true;
    } else if (m.id === yo.id && ant) {
      for (k in ant) n[k] = ant[k];
      ['tel', 'correo', 'firma', 'pinHash'].forEach(function (c) { if (m[c] !== undefined) n[c] = m[c]; });
    } else return;
    if (!n.pinHash) return;
    guardarMedico(M, n); medCambio = true;
  });
  if (medCambio) { medVer++; props.setProperty('medVer', String(medVer)); yo = M.m[yo.id]; }

  // pacientes
  var X = leerPacientes(ss), exps = {};
  X.lista.forEach(function (p) { if (!p.borrado && p.expediente) exps[p.expediente] = p.id; });
  (d.cambios || []).forEach(function (c) {
    if (!c || !c.id) return;
    var recep = yo.rol === 'recepcion' && !yo.admin;
    if (recep) { c = soloRecep(c); delete c.borrado; }
    var ant = X.porId[c.id];
    if (ant) {
      if (!ve(ant, yo)) return;
      if (c.borrado && !ant.borrado && !yo.admin && ant.medicoId !== yo.id) return;
      var dueno = ant.medicoId, comp = ant.compartidos;
      mergePat(ant, c);
      if (!yo.admin) { ant.medicoId = dueno; if (dueno !== yo.id) ant.compartidos = comp; }
      if (recep) {   // si agenda con otro doctor, ese doctor también ve el expediente
        ant.compartidos = (comp || []).slice();
        (ant.citas || []).forEach(function (ci) { if (ci.medicoId && ci.medicoId !== dueno && esDoctor(M, ci.medicoId) && ant.compartidos.indexOf(ci.medicoId) < 0) ant.compartidos.push(ci.medicoId); });
      }
      c = ant;
    } else if (recep) {
      if (!esDoctor(M, c.medicoId)) return;
      c.compartidos = (c.compartidos || []).filter(function (id) { return esDoctor(M, id); });
    } else if (!yo.admin || !c.medicoId) c.medicoId = yo.id;
    var mx = /^(\d{3})-(\d{4})$/.exec(c.expediente || '');
    if (!c.borrado && mx && exps[c.expediente] && exps[c.expediente] !== c.id) {
      c.expediente = expLibre(exps, mx[2]);
      c._upd = Math.max(Number(c._upd) || 0, Date.now()) + 1;
    }
    if (!c.borrado && c.expediente) exps[c.expediente] = c.id;
    c._srv = reloj++;
    guardarPaciente(X, c);
  });
  if (reloj - 1 > ultimo) { ultimo = reloj - 1; props.setProperty('ultimo', String(ultimo)); }

  var H = hojaAct(ss);
  (d.actividad || []).slice(0, 300).forEach(function (a) { anotar(H, M, yo.id, a.a, a.d, Math.min(Number(a.t) || Date.now(), Date.now())); });
  props.setProperty('acceso_' + yo.id, String(Date.now()));

  var since = Number(d.since) || 0, out = [];
  X.lista.forEach(function (p) {
    if (p._srv <= since) return;
    out.push(!ve(p, yo) ? { id: p.id, _sinAcceso: true } : (yo.rol === 'recepcion' && !yo.admin) ? soloRecep(p) : p);
  });
  var res = { ok: true, ahora: ultimo, pacientes: out, exps: Object.keys(exps) };
  if (Number(d.medVer) !== medVer) { res.medicos = listaMedicos(M); res.medVer = medVer; }
  if (yo.admin) {
    res.actividad = ultimas(H, 400);
    res.accesos = {};
    Object.keys(M.m).forEach(function (id) { var v = props.getProperty('acceso_' + id); if (v) res.accesos[id] = Number(v); });
  }
  return res;
}
