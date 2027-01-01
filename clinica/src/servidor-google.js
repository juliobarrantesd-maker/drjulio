/* Expediente Clínica Seniors — servidor gratuito en Google (Apps Script).
   Guarda los expedientes de todos los médicos en una hoja de cálculo de esta cuenta
   ("Expediente Clínica Seniors (no borrar)"). Cada médico solo recibe lo que le toca ver.
   No cambies nada: pegalo, guardá e implementá como "Aplicación web". */
var CLAVE = '__CLAVE__';
var TROZO = 40000;
var APP = 'https://clinicaseniors.github.io';
var ZONA = 'America/Managua';
var HORA_AVISOS = 9;
var HORA_SUPERVISION = 17;   // a esta hora se avisa a los administradores lo que NO se mandó por WhatsApp   // a esta hora salen cada día los recordatorios (el teléfono de la clínica ya está encendido)
var CORREO_PRUEBAS = 'juliobd1994@icloud.com';   // único correo que se puede repetir (para hacer pruebas)
var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* Correr UNA vez desde el editor (elegí "instalar" arriba y tocá Ejecutar):
   da los permisos y deja programados los recordatorios de citas cada mañana. */
function instalar() {
  libro();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'recordatorios') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('recordatorios').timeBased().atHour(HORA_AVISOS).everyDays(1).inTimezone(ZONA).create();
  ScriptApp.newTrigger('recordatorios').timeBased().atHour(HORA_SUPERVISION).everyDays(1).inTimezone(ZONA).create();
  P().setProperty('trigHora', HORA_AVISOS + ',' + HORA_SUPERVISION);
  MailApp.getRemainingDailyQuota();
  UrlFetchApp.getRequest('https://api.sms-gate.app/');   // pide el permiso para mandar SMS
  carpetaAdjuntos();   // pide el permiso de Drive y crea la carpeta de estudios
}
function correoA(para, asunto, texto) {
  para = String(para || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) return false;
  try { MailApp.sendEmail(para, asunto, texto + '\n\n— Clínica Seniors · Un nuevo concepto en salud\nTica Bus ½ c. al norte, Managua · Tel. (505) 2222-3467 · WhatsApp (505) 7742-1553', { name: 'Clínica Seniors' }); return true; }
  catch (e) { return false; }
}
/* SMS desde el teléfono Android de la clínica, con la app gratis "SMS Gateway for Android" (sms-gate.app) */
function smsActivo() { return !!P().getProperty('smsUser'); }
function enviarSMS(tel, texto) {
  var pr = P(), u = pr.getProperty('smsUser'), c = pr.getProperty('smsPass');
  tel = telSMS(tel); if (!u || !c || !tel) return { ok: false, code: 0 };
  try {
    var r = UrlFetchApp.fetch('https://api.sms-gate.app/3rdparty/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(u + ':' + c) },
      payload: JSON.stringify({ textMessage: { text: texto }, phoneNumbers: [tel], ttl: 43200 }) });
    var code = r.getResponseCode(); return { ok: code >= 200 && code < 300, code: code };
  } catch (e) { return { ok: false, code: -1, error: String(e) }; }
}
/* Estudios e imágenes de los pacientes: carpeta propia en el Drive de la clínica */
function carpetaAdjuntos() {
  var pr = P(), id = pr.getProperty('carpetaAdj');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('Clínica Seniors — Estudios e imágenes (no borrar)');
  pr.setProperty('carpetaAdj', f.getId()); return f;
}
function codigo6() { return String(Math.floor(100000 + Math.random() * 900000)); }
function fechaBonita(iso) { var p = String(iso).split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
function hora12(h) { if (!h) return ''; var p = String(h).split(':'), n = Number(p[0]); return (n % 12 || 12) + ':' + p[1] + (n < 12 ? ' a. m.' : ' p. m.'); }
function textoCita(p, c, M, cuando) {
  var doc = M.m[c.medicoId || p.medicoId];
  return 'Hola ' + p.nombre + ',\n\n' + cuando + ' tiene su cita en la Clínica Seniors el ' + fechaBonita(c.fecha) + (c.hora ? ', a las ' + hora12(c.hora) : '') +
    (doc ? ', con ' + doc.nombre : '') + '.' + (c.motivo ? '\nMotivo: ' + c.motivo : '') +
    '\n\nUbicación: https://www.google.com/maps/search/?api=1&query=Cl%C3%ADnica+Seniors+Nicaragua' +
    '\n\nPor favor confírmenos si asistirá respondiendo este correo o por WhatsApp. ¡Gracias!';
}
function hoyMas(n) { return Utilities.formatDate(new Date(Date.now() + n * 86400000), ZONA, 'yyyy-MM-dd'); }

/* Cada mañana: correo a cada paciente con cita dentro de 7 días y dentro de 1 día */
function recordatorios() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var ss = libro(), props = P(), M = leerMedicos(ss), X = leerPacientes(ss);
    try { copiaDiaria(ss, props, M); } catch (e) { avisarFalla('copia', 'no se pudo hacer la copia de seguridad de hoy (' + String(e.message || e) + ').'); }
    try { var malSMS = revisarSMS(props); if (malSMS) avisarFalla('sms', 'los mensajes de texto NO están saliendo: ' + malSMS); } catch (e) {}
    var hora = Number(Utilities.formatDate(new Date(), ZONA, 'H'));
    if (hora >= 14 && hora < 24) { supervisionTarde(props, M, X); return; }   // la alarma de la tarde: solo la supervisión
    var meta = {}; meta[hoyMas(7)] = 'Dentro de una semana'; meta[hoyMas(1)] = 'Mañana';
    var reloj = Math.max(Date.now(), Number(props.getProperty('ultimo') || 0) + 1), cambio = false;
    X.lista.forEach(function (p) {
      if (p.borrado) return;
      var tocado = false;
      (p.citas || []).forEach(function (c) {
        var cuando = meta[c.fecha]; if (c.estado !== 'pend' || !cuando) return;
        var ks = 'sms_' + c.id + '_' + c.fecha + '_' + (cuando === 'Mañana' ? 1 : 7);
        if (smsActivo() && telSMS(p.telefono) && !props.getProperty(ks) && enviarSMS(p.telefono, textoSMS(p, c, M, cuando === 'Mañana' ? 'mañana' : 'en una semana')).ok) {
          props.setProperty(ks, '1'); c.recordado = 'auto:SMS ' + new Date().toISOString(); c.mod = new Date().toISOString(); tocado = true;
        }
        var k = 'avi_' + c.id + '_' + c.fecha + '_' + (cuando === 'Mañana' ? 1 : 7);
        if (!p.correo || props.getProperty(k)) return;
        if (correoA(p.correo, 'Recordatorio de su cita — Clínica Seniors', textoCita(p, c, M, cuando))) {
          props.setProperty(k, '1');
          c.recordado = 'auto:correo ' + new Date().toISOString(); c.mod = new Date().toISOString(); tocado = true;
        }
      });
      if (tocado) { p._srv = reloj++; guardarPaciente(X, p); cambio = true; }
    });
    if (cambio) props.setProperty('ultimo', String(reloj - 1));
    agendaDoctores(props, M, X);
    avisoRecepcion(props, M, X);
  } finally { lock.releaseLock(); }
}
/* Cada mañana: a la recepción, la lista de pacientes a los que hay que mandarles el recordatorio por WhatsApp */
function isoMenos(iso, n) { var p = String(iso).split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) - n, 12); return Utilities.formatDate(d, ZONA, 'yyyy-MM-dd'); }
function diasEntre(a, b) { var pa = String(a).split('-'), pb = String(b).split('-'); return Math.round((new Date(Number(pb[0]), Number(pb[1]) - 1, Number(pb[2]), 12) - new Date(Number(pa[0]), Number(pa[1]) - 1, Number(pa[2]), 12)) / 86400000); }
function creadaEl(c) { var n = parseInt(String(c.id || '').slice(1, 9), 36); return n > 1.6e12 && n < 4e12 ? Utilities.formatDate(new Date(n), ZONA, 'yyyy-MM-dd') : '9999-99-99'; }
/* La clínica no trabaja los domingos: el recordatorio que caería domingo toca el sábado */
function esDomingo(iso) { var p = String(iso).split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12).getDay() === 0; }
function diaAviso(fecha, n) { var d = isoMenos(fecha, n); return esDomingo(d) ? isoMenos(d, 1) : d; }
/* días de atraso, sin contar los domingos */
function diasAtraso(due, hoy) { var n = 0; for (var i = diasEntre(due, hoy) - 1; i >= 0; i--) if (!esDomingo(isoMenos(hoy, i))) n++; return n; }
/* el recordatorio de WhatsApp que toca mandar YA (el de 1 día si ya llegó su día; si no, el de 7), con sus días de atraso */
function avisoPendiente(c, hoy) {
  if (c.estado !== 'pend' || !c.fecha || c.fecha < hoy) return null;
  var am = c.avisoMano || {}, d1 = diaAviso(c.fecha, 1), d7 = diaAviso(c.fecha, 7), cr = creadaEl(c);
  if (d1 <= hoy) { if (am[1] || cr > d1) return null; return { off: 1, atraso: diasAtraso(d1, hoy) }; }
  if (d7 <= hoy && !am[7] && cr <= d7) return { off: 7, atraso: diasAtraso(d7, hoy) };
  return null;
}
function listaWA(M, X, hoy) {
  var l = [];
  X.lista.forEach(function (p) { if (p.borrado) return; (p.citas || []).forEach(function (c) {
    var a = avisoPendiente(c, hoy); if (!a) return;
    var doc = M.m[c.medicoId || p.medicoId], tel = String(p.telefono || '').replace(/\D/g, ''), d = diasEntre(hoy, c.fecha);
    l.push({ orden: (999 - a.atraso) + '' + c.fecha + (c.hora || '99'), atraso: a.atraso, texto: '• ' + p.nombre + ' — cita ' + (d <= 0 ? 'hoy' : d === 1 ? 'mañana' : 'en ' + d + ' días') + ', ' + fechaBonita(c.fecha) + (c.hora ? ' a las ' + hora12(c.hora) : '') + (doc ? ' con ' + doc.nombre : '') +
      (a.atraso ? '\n   ⚠ ATRASADO ' + a.atraso + (a.atraso === 1 ? ' día' : ' días') + ': no se mandó en su día' : '') +
      (tel ? '\n   Tel. ' + p.telefono + ' · WhatsApp: https://wa.me/' + (tel.length === 8 ? '505' + tel : tel) : '\n   ⚠ No tiene teléfono guardado') });
  }); });
  return l.sort(function (a, b) { return a.orden < b.orden ? -1 : 1; });
}
function avisoRecepcion(props, M, X) {
  var hoy = hoyMas(0), k = 'recep_' + hoy; if (esDomingo(hoy) || props.getProperty(k)) return;
  var l = listaWA(M, X, hoy);
  if (!l.length) { props.setProperty(k, '1'); return; }
  var atr = l.filter(function (x) { return x.atraso; }).length;
  var cuerpo = 'Buenos días.\n\nHoy hay que mandarle el recordatorio de su cita por WhatsApp a ' + (l.length === 1 ? 'este paciente' : 'estos ' + l.length + ' pacientes') + (atr ? ' (' + atr + ' atrasado' + (atr === 1 ? '' : 's') + ', primero)' : '') + ':\n\n' + l.map(function (x) { return x.texto; }).join('\n\n') +
    '\n\nLo más fácil: entrá a ' + APP + ' y tocá ⏰ Recordar; en cada paciente tocá WhatsApp (el mensaje sale ya escrito).';
  var rec = Object.keys(M.m).map(function (j) { return M.m[j]; }).filter(function (r) { return r.rol === 'recepcion' && r.activo !== false && !r.eliminado && !r.pendiente; });
  if (!rec.length) rec = Object.keys(M.m).map(function (j) { return M.m[j]; }).filter(function (a) { return a.admin && a.activo !== false && !a.eliminado; });
  var ok = false;
  rec.forEach(function (r) {
    if (correoA(r.correo, '📲 Recordatorios de citas para mandar hoy (' + l.length + ') — Clínica Seniors', 'Hola ' + r.nombre + ',\n\n' + cuerpo)) ok = true;
    if (smsActivo() && telSMS(r.tel) && enviarSMS(r.tel, 'Clínica Seniors: ' + String(r.nombre).split(' ')[0] + ', hoy hay ' + l.length + (l.length === 1 ? ' paciente para mandarle' : ' pacientes para mandarles') + ' recordatorio de cita por WhatsApp' + (atr ? ' (' + atr + ' atrasado' + (atr === 1 ? '' : 's') + ')' : '') + '. Abrí el expediente y tocá ⏰ Recordar.').ok) ok = true;
  });
  if (ok) props.setProperty(k, '1');
}
/* Por la tarde: a los administradores, los recordatorios de WhatsApp que tocaban hoy (o antes) y NO se mandaron */
function supervisionTarde(props, M, X) {
  var hoy = hoyMas(0), k = 'sup_' + hoy; if (esDomingo(hoy) || props.getProperty(k)) return;
  var l = listaWA(M, X, hoy); props.setProperty(k, '1');
  if (!l.length) return;
  var cuerpo = 'Estos recordatorios de cita por WhatsApp tocaban hoy (o antes) y todavía NO se han mandado:\n\n' + l.map(function (x) { return x.texto; }).join('\n\n') +
    '\n\nPara ver quién los tenía a cargo y los que sí se mandaron: ' + APP + ' → ⏰ Recordar → Supervisión.';
  Object.keys(M.m).forEach(function (j) { var a = M.m[j]; if (!a.admin || a.activo === false || a.eliminado) return;
    correoA(a.correo, '⛔ Recordatorios NO enviados hoy (' + l.length + ') — Clínica Seniors', 'Hola ' + a.nombre + ',\n\n' + cuerpo);
    if (smsActivo() && telSMS(a.tel)) enviarSMS(a.tel, 'Clínica Seniors: ' + l.length + ' recordatorio(s) de cita por WhatsApp NO se mandaron hoy. Ver: expediente → ⏰ Recordar → Supervisión.');
  });
}
/* Cada mañana: a cada doctor, un correo con todas sus citas de dentro de 2 días y de mañana */
function agendaDoctores(props, M, X) {
  [[2, 'pasado mañana'], [1, 'mañana'], [0, 'hoy']].forEach(function (d) {
    var fecha = hoyMas(d[0]), porDoc = {};
    X.lista.forEach(function (p) {
      if (p.borrado) return;
      (p.citas || []).forEach(function (c) {
        if (c.estado !== 'pend' || c.fecha !== fecha) return;
        var id = c.medicoId || p.medicoId; if (!M.m[id]) return;
        (porDoc[id] = porDoc[id] || []).push({ hora: c.hora || '', nombre: p.nombre, exp: p.expediente || '', motivo: c.motivo || '', tel: p.telefono || '' });
      });
    });
    Object.keys(porDoc).forEach(function (id) {
      var m = M.m[id], k = 'agdoc_' + id + '_' + fecha + '_' + d[0];
      if (m.eliminado || m.activo === false || m.rol === 'recepcion' || props.getProperty(k)) return;
      var l = porDoc[id].sort(function (a, b) { return (a.hora || '99') < (b.hora || '99') ? -1 : 1; });
      var lineas = l.map(function (x, i) { return (i + 1) + '. ' + (x.hora ? hora12(x.hora) : 'Sin hora') + ' — ' + x.nombre + (x.exp ? ' (Exp. ' + x.exp + ')' : '') + (x.motivo ? '\n   Motivo: ' + x.motivo : ''); }).join('\n');
      var n = l.length, cuantas = n === 1 ? 'una cita' : n + ' citas';
      // hoy: además un SMS al doctor con la lista del día
      if (d[0] === 0 && smsActivo() && telSMS(m.tel) && !props.getProperty('agsms_' + id + '_' + fecha)) {
        var cortas = l.slice(0, 8).map(function (x) { return (x.hora ? hora12(x.hora).replace(/ ?a\. m\./, 'am').replace(/ ?p\. m\./, 'pm') : 's/h') + ' ' + String(x.nombre).split(' ').slice(0, 2).join(' '); }).join('; ');
        if (enviarSMS(m.tel, 'Clínica Seniors: ' + m.nombre + ', hoy tiene ' + cuantas + ': ' + cortas + (l.length > 8 ? '; y ' + (l.length - 8) + ' más' : '') + '.').ok) props.setProperty('agsms_' + id + '_' + fecha, '1');
      }
      if (correoA(m.correo, '📅 ' + (d[0] === 0 ? 'Hoy' : d[0] === 1 ? 'Mañana' : 'Pasado mañana') + ' tenés ' + cuantas + ' — Clínica Seniors',
        'Hola ' + m.nombre + ',\n\nTe recordamos que ' + d[1] + ', ' + fechaBonita(fecha) + ', tenés ' + cuantas + ' en la Clínica Seniors:\n\n' + lineas + '\n\nPara ver los detalles entrá a ' + APP + ' → Citas.'))
        props.setProperty(k, '1');
    });
  });
}

function P() { return PropertiesService.getScriptProperties(); }
function libro() {
  var id = P().getProperty('libro');
  // si ya había hoja, NUNCA se crea otra vacía: se reintenta y, si no abre, se avisa del error
  if (id) {
    for (var i = 0; i < 3; i++) { try { return SpreadsheetApp.openById(id); } catch (e) { Utilities.sleep(700); } }
    avisarFalla('hoja', 'el servidor no pudo abrir la hoja donde se guardan los datos.');
    throw new Error('No se pudo abrir la hoja de la clínica. Probá otra vez en un momento.');
  }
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
/* Cada perfil se guarda en trozos (una celda de Google aguanta 50 000 letras; la foto y la firma pueden pasar eso).
   Columnas: id | trozo 1 | actualizado | trozo 2 | trozo 3 | … */
var TROZO_MED = 45000;
function leerMedicos(ss) {
  var h = hoja(ss, 'Medicos', ['id', 'datos', 'actualizado']);
  var M = { h: h, m: {}, fila: {}, ancho: {} };
  filas(h).forEach(function (r, i) {
    if (!r[0]) return;
    var t = String(r[1]).slice(1), n = 1;
    for (var k = 3; k < r.length; k++) { var x = String(r[k] || ''); if (x.charAt(0) !== '~') break; t += x.slice(1); n++; }
    try { M.m[r[0]] = JSON.parse(t); M.fila[r[0]] = i + 2; M.ancho[r[0]] = n + 2; } catch (e) {}
  });
  return M;
}
function guardarMedico(M, m) {
  var t = JSON.stringify(m), tr = [];
  for (var i = 0; i < t.length; i += TROZO_MED) tr.push('~' + t.slice(i, i + TROZO_MED));
  var v = [m.id, tr[0], new Date()].concat(tr.slice(1));
  var f = M.fila[m.id];
  if (f) { while (v.length < (M.ancho[m.id] || 0)) v.push(''); M.h.getRange(f, 1, 1, v.length).setValues([v]); }
  else { M.h.appendRow(v); M.fila[m.id] = M.h.getLastRow(); }
  M.ancho[m.id] = v.length; M.m[m.id] = m;
}
function publico(m) {
  return { id: m.id, nombre: m.nombre, usuario: m.usuario, especialidad: m.especialidad || '', subespecialidad: m.subespecialidad || '', titulo: m.titulo || '', codigo: m.codigo || '',
    tel: m.tel || '', correo: m.correo || '', admin: !!m.admin, rol: m.rol || 'medico', activo: m.activo !== false, pendiente: !!m.pendiente, firma: m.firma || null, foto: m.foto || null,
    claveTemp: m.claveTemp ? { vence: m.claveTemp.vence, avisado: !!m.claveTemp.avisado } : null, primerNombre: m.primerNombre || '', segundoNombre: m.segundoNombre || '', primerApellido: m.primerApellido || '', segundoApellido: m.segundoApellido || '' };
}
function porCorreo(M, c) {
  c = String(c || '').trim().toLowerCase(); if (!c) return null;
  for (var k in M.m) if (!M.m[k].eliminado && String(M.m[k].correo || '').trim().toLowerCase() === c) return M.m[k];
  return null;
}
function listaMedicos(M) { return Object.keys(M.m).filter(function (k) { return !M.m[k].eliminado && M.m[k].rol !== 'eliminado'; }).map(function (k) { return publico(M.m[k]); }); }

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
function soloRecep(p) { var o = {}; CAMPOS_RECEP.forEach(function (k) { if (p[k] !== undefined) o[k] = p[k]; }); o.encuentros = [];
  // de las interconsultas, la recepción solo sabe con quién hay que agendar
  if (p.interconsultas) o.interconsultas = p.interconsultas.map(function (x) { return { id: x.id, para: x.para, paraNombre: x.paraNombre, de: x.de, deNombre: x.deNombre, urgencia: x.urgencia, agendar: x.agendar, estado: x.estado, fecha: x.fecha, mod: x.mod }; });
  return o; }
function avisarInterconsultas(M, antes, p, yo) {
  (p.interconsultas || []).forEach(function (ic) {
    var a = antes[ic.id], para = M.m[ic.para], de = M.m[ic.de];
    if (!a && ic.de === yo.id && para) {
      correoA(para.correo, (ic.urgencia === 'Urgente' ? '🔴 URGENTE — ' : '') + yo.nombre + ' te pide interconsulta — Clínica Seniors',
        'Hola ' + para.nombre + ',\n\n' + yo.nombre + ' te pide una interconsulta para el paciente ' + p.nombre + ' (Exp. ' + (p.expediente || '') + ').\n\nUrgencia: ' + (ic.urgencia || 'Rutina') +
        '\nMotivo: ' + ic.motivo + '\n\n' + (ic.agendar ? 'Se le pidió a recepción que agende la cita con vos.\n\n' : '') + (ic.epicrisis || '') + '\n\nEntrá a ' + APP + ' → 🔔 para aceptarla y responder.');
      if (ic.agendar) Object.keys(M.m).forEach(function (k) { var r = M.m[k]; if (r.rol === 'recepcion' && r.activo !== false && !r.eliminado)
        correoA(r.correo, 'Agendar cita de interconsulta — ' + p.nombre, 'Hola ' + r.nombre + ',\n\nPor favor agendá una cita para ' + p.nombre + (p.telefono ? ' (tel. ' + p.telefono + ')' : '') + ' con ' + para.nombre + '.\nUrgencia: ' + (ic.urgencia || 'Rutina') + '\n\nEntrá a ' + APP + ' → 🔔.'); });
    } else if (a && a !== ic.estado && (ic.estado === 'respondida' || ic.estado === 'rechazada') && de) {
      correoA(de.correo, (ic.estado === 'respondida' ? 'Respuesta de interconsulta' : 'Interconsulta no aceptada') + ' — ' + p.nombre,
        'Hola ' + de.nombre + ',\n\n' + (para ? para.nombre : 'El especialista') + (ic.estado === 'respondida' ? ' respondió' : ' no puede atender') + ' la interconsulta de ' + p.nombre + '.\n\n' + (ic.respuesta || '') + '\n\nEntrá a ' + APP + ' → 🔔.');
    }
  });
}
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


/* ---- pedidos de cita desde la página web (clinicaseniors.github.io/sitio) ---- */
function hojaWeb(ss) { return hoja(ss, 'CitasWeb', ['id', 'recibida', 'nombre', 'edad', 'teléfono', 'especialidad', 'cuándo', 'motivo', 'estado', 'atendió', 'atendida']); }
function corto(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); }
function citaWeb(ss, M, d) {
  var w = d.cita || {};
  if (w.web) return { ok: true };   // campo trampa: lo llenan solo los robots
  var nombre = corto(w.nombre, 120), tel = corto(w.telefono, 30), dig = tel.replace(/\D/g, '');
  if (nombre.length < 3 || dig.length < 8) return { ok: false, error: 'datos' };
  var props = P(), ahora = Date.now();
  var kt = 'webtel_' + dig.slice(-8), ult = Number(props.getProperty(kt) || 0);
  if (ahora - ult < 10 * 60000) return { ok: true, repetida: true };
  var dia = Utilities.formatDate(new Date(), ZONA, 'yyyyMMdd'), kd = 'webdia_' + dia, n = Number(props.getProperty(kd) || 0);
  if (n >= 80) return { ok: false, error: 'limite' };
  props.setProperty(kt, String(ahora)); props.setProperty(kd, String(n + 1));
  var c = { id: 'w' + ahora.toString(36) + Math.floor(Math.random() * 1e4).toString(36), nombre: nombre, edad: corto(w.edad, 10), telefono: tel,
    especialidad: corto(w.especialidad, 80), cuando: corto(w.cuando, 60), motivo: corto(w.motivo, 600) };
  hojaWeb(ss).appendRow([c.id, new Date(), texto(c.nombre), texto(c.edad), texto(c.telefono), texto(c.especialidad), texto(c.cuando), texto(c.motivo), '', '', '']);
  var txt = 'Llegó un pedido de cita desde la página web de la clínica:\n\nPaciente: ' + c.nombre + (c.edad ? '\nEdad: ' + c.edad : '') + '\nTeléfono: ' + c.telefono +
    '\nEspecialidad: ' + (c.especialidad || '—') + '\nCuándo prefiere: ' + (c.cuando || '—') + (c.motivo ? '\nMotivo: ' + c.motivo : '') +
    '\n\nPara darle día y hora: entrá a ' + APP + ' → Citas → "Pedidos desde la página web" → Agendar. Al guardar la cita, al paciente le llega el aviso por mensaje de texto.';
  Object.keys(M.m).forEach(function (k) { var r = M.m[k]; if ((r.admin || r.rol === 'recepcion') && r.activo !== false && !r.eliminado && !r.pendiente) correoA(r.correo, '🌐 Pedido de cita: ' + c.nombre, 'Hola ' + r.nombre + ',\n\n' + txt); });
  if (smsActivo()) enviarSMS(tel, 'Clínica Seniors: Hola ' + nombre.split(' ')[0] + ', recibimos su pedido de cita. Pronto le escribimos con el día y la hora. Tel. 2222-3467');
  return { ok: true };
}
function pedidosWeb(ss, hechas, yo) {
  var h = hojaWeb(ss), rs = filas(h), out = [], quita = function (v) { return String(v).replace(/^'/, ''); };
  rs.forEach(function (r, i) {
    if (!r[0]) return;
    var est = String(r[8] || '');
    if (!est && hechas && hechas[r[0]]) { est = hechas[r[0]] === 'agendada' ? 'agendada' : 'descartada'; h.getRange(i + 2, 9, 1, 3).setValues([[est, texto(yo.nombre), new Date()]]); }
    if (!est) out.push({ id: r[0], recibida: new Date(r[1]).getTime(), nombre: quita(r[2]), edad: quita(r[3]), telefono: quita(r[4]), especialidad: quita(r[5]), cuando: quita(r[6]), motivo: quita(r[7]) });
  });
  return out.slice(-150);
}

/* __MERGE__ */

function claveVencida(m) { return !!(m && m.claveTemp && Number(m.claveTemp.vence) && Date.now() > Number(m.claveTemp.vence)); }
/* contraseñas temporales que se vencieron sin usarse: un correo a los administradores, una sola vez */
function avisarVencidas(M) {
  var hubo = false;
  Object.keys(M.m).forEach(function (k) {
    var m = M.m[k];
    if (m.eliminado || !claveVencida(m) || m.claveTemp.avisado) return;
    m.claveTemp.avisado = true; guardarMedico(M, m); hubo = true;
    Object.keys(M.m).forEach(function (j) { var a = M.m[j]; if (a.admin && a.activo !== false && !a.eliminado)
      correoA(a.correo, '⏰ Venció el acceso temporal de ' + m.nombre + ' — Clínica Seniors', 'Hola ' + a.nombre + ',\n\n' + m.nombre + ' (' + m.correo + ') no entró al expediente en las 24 horas y su contraseña temporal venció. Ya no puede entrar con ella.\n\nPara darle una nueva: entrá a ' + APP + ' → Médicos → tocá su nombre → 📨 Reenviar acceso.'); });
  });
  return hubo;
}
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* Mensajes de texto: el iPhone de la clínica pide cada mañana la lista y los manda (Atajos).
   Usa una clave aparte que solo ven los administradores. */
function telSMS(t) { var d = String(t || '').replace(/\D/g, ''); if (d.length === 8) d = '505' + d; return d.length >= 10 ? '+' + d : ''; }
function textoSMS(p, c, M, cuando) {
  var doc = M.m[c.medicoId || p.medicoId];
  if (cuando === 'agendada') return 'Clínica Seniors: Hola ' + String(p.nombre).split(' ')[0] + ', su cita quedó agendada para el ' + fechaBonita(c.fecha) + (c.hora ? ' a las ' + hora12(c.hora) : '') + (doc ? ' con ' + doc.nombre : '') + '. Tel. 2222-3467';
  return 'Clínica Seniors: Hola ' + String(p.nombre).split(' ')[0] + ', le recordamos su cita ' + cuando + ', ' + fechaBonita(c.fecha) + (c.hora ? ' a las ' + hora12(c.hora) : '') +
    (doc ? ' con ' + doc.nombre : '') + '. Por favor confirme su asistencia. Tel. 2222-3467';
}
function doGet(e) {
  var q = (e && e.parameter) || {};
  if (q.accion !== 'sms') return salida({ ok: true, app: 'clinica-seniors', v: 4 });
  var props = P();
  if (!q.k || q.k !== props.getProperty('claveSms')) return salida({ ok: false, error: 'clave' });
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var ss = libro(), M = leerMedicos(ss), X = leerPacientes(ss), out = [];
    var meta = {}; meta[hoyMas(1)] = ['mañana', 1]; meta[hoyMas(7)] = ['en una semana', 7];
    var reloj = Math.max(Date.now(), Number(props.getProperty('ultimo') || 0) + 1), cambio = false;
    X.lista.forEach(function (p) {
      var tel = telSMS(p.telefono); if (p.borrado || !tel) return;
      var tocado = false;
      (p.citas || []).forEach(function (c) {
        var m = meta[c.fecha]; if (c.estado !== 'pend' || !m) return;
        var k = 'sms_' + c.id + '_' + c.fecha + '_' + m[1];
        if (props.getProperty(k)) return;
        out.push({ tel: tel, msg: textoSMS(p, c, M, m[0]), nombre: p.nombre });
        if (q.prueba !== '1') { props.setProperty(k, '1'); c.recordado = 'auto:SMS ' + new Date().toISOString(); c.mod = new Date().toISOString(); tocado = true; }
      });
      if (tocado) { p._srv = reloj++; guardarPaciente(X, p); cambio = true; }
    });
    if (cambio) props.setProperty('ultimo', String(reloj - 1));
    return salida({ ok: true, total: out.length, citas: out });
  } finally { lock.releaseLock(); }
}
function doPost(e) {
  var d; try { d = JSON.parse(e.postData.contents); } catch (x) { return salida({ ok: false, error: 'datos' }); }
  if (d.clave !== CLAVE) return salida({ ok: false, error: 'clave' });
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { return salida(atender(d)); }
  catch (x) { return salida({ ok: false, error: String((x && x.message) || x) }); }
  finally { lock.releaseLock(); }
}
/* si cambió la hora de los avisos, el servidor mueve solo su alarma diaria (nadie tiene que tocar Google) */
function ajustarHora(props) {
  if (props.getProperty('trigHora') === HORA_AVISOS + ',' + HORA_SUPERVISION) return;
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'recordatorios') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('recordatorios').timeBased().atHour(HORA_AVISOS).everyDays(1).inTimezone(ZONA).create();
    ScriptApp.newTrigger('recordatorios').timeBased().atHour(HORA_SUPERVISION).everyDays(1).inTimezone(ZONA).create();
    props.setProperty('trigHora', HORA_AVISOS + ',' + HORA_SUPERVISION);
  } catch (e) {}
}
/* ---- copia de seguridad: cada día una copia completa de la hoja, en su propia carpeta; se guardan las últimas 30 ---- */
var CARPETA_COPIAS = 'Clínica Seniors — Copias de seguridad (no borrar)';
var COPIAS = 30;
function carpetaFija(prop, nombre) {
  var id = P().getProperty(prop);
  if (id) { try { var c = DriveApp.getFolderById(id); if (!c.isTrashed()) return c; } catch (e) {} }
  var f = DriveApp.createFolder(nombre); P().setProperty(prop, f.getId()); return f;
}
function copiaDiaria(ss, props, M) {
  var hoy = hoyMas(0); if (props.getProperty('copia') === hoy) return false;
  var ids = Object.keys(M.m); if (!ids.length) throw new Error('la lista de médicos salió vacía');   // nunca se copia una hoja vacía
  var carpeta = carpetaFija('carpetaCopias', CARPETA_COPIAS);
  DriveApp.getFileById(ss.getId()).makeCopy('Copia ' + hoy + ' — Expediente Clínica Seniors', carpeta);
  props.setProperty('copia', hoy);
  props.setProperty('correosAdmin', ids.map(function (k) { return M.m[k]; }).filter(function (m) { return m.admin && m.activo !== false && !m.eliminado && m.correo; }).map(function (m) { return m.correo; }).join(','));
  var l = [], it = carpeta.getFiles(); while (it.hasNext()) { var f = it.next(); if (/^Copia \d{4}-\d\d-\d\d — /.test(f.getName())) l.push(f); }
  l.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }).slice(COPIAS).forEach(function (f) { f.setTrashed(true); });
  return true;
}
/* si algo falla, los administradores se enteran (máximo un correo cada 6 horas por cada tipo de falla) */
function avisarFalla(tipo, detalle) {
  try {
    var k = 'falla_' + tipo; if (Date.now() - Number(P().getProperty(k) || 0) < 6 * 3600000) return;
    P().setProperty(k, String(Date.now()));
    String(P().getProperty('correosAdmin') || '').split(',').forEach(function (c) { if (c) correoA(c, '⚠️ Falla en el expediente — Clínica Seniors', 'Hola,\n\nEl expediente de la clínica tuvo un problema: ' + detalle + '\n\nNo borren nada en Google ni en la app. Si sigue pasando, avisen a quien les da soporte.'); });
  } catch (e) {}
}
/* la hoja vacía que se creó por error se pasa a otra carpeta (solo si de verdad está vacía y no está en uso) */
function apartarVacia(props) {
  var id = props.getProperty('libro_vacio'); if (!id || id === props.getProperty('libro')) return false;
  var v = SpreadsheetApp.openById(id);
  if (v.getSheets().some(function (s) { return s.getLastRow() > 1; })) return false;
  var f = DriveApp.getFileById(id); f.setName('VACÍA (creada por error, sin datos)');
  f.moveTo(carpetaFija('carpetaVacia', 'Clínica Seniors — Hoja vacía (no se usa)')); props.deleteProperty('libro_vacio');
  return true;
}
/* ¿el teléfono de los SMS está conectado y qué pasó con los últimos mensajes? Solo lectura, sin textos ni números. */
/* ¿de verdad están saliendo? Devuelve '' si todo bien, o qué le pasa al teléfono */
function revisarSMS(props) {
  props.setProperty('smsRev', String(Date.now())); var mal = '';
  if (smsActivo()) {
    var e = estadoSMS(), t = e.telefonos.lista, visto = Math.max.apply(null, [0].concat(t.map(function (x) { return Date.parse(x.visto) || 0; })));
    var fin = e.mensajes.lista.filter(function (x) { return x.estado !== 'Pending' && x.estado !== 'Processed'; }).slice(0, 3);
    if (e.telefonos.code === 401) mal = 'el usuario o la contraseña de SMS Gateway ya no sirven.';
    else if (e.telefonos.code !== 200) return props.getProperty('smsMal') || '';   // el servicio no contestó: no se saca ninguna conclusión
    else if (!visto || Date.now() - visto > 24 * 3600000) mal = 'el teléfono de la clínica no se conecta a SMS Gateway' + (visto ? ' desde el ' + Utilities.formatDate(new Date(visto), ZONA, 'dd/MM/yyyy') : '') + '.';
    else if (fin.length && fin.every(function (x) { return x.estado === 'Failed'; })) mal = 'el teléfono está conectado, pero los últimos mensajes fallaron al enviarse. Revisen el saldo y el chip.';
  }
  props.setProperty('smsMal', mal); return mal;
}
function estadoSMS() {
  var pr = P(), u = pr.getProperty('smsUser'), c = pr.getProperty('smsPass'), o = { activo: !!(u && c) }; if (!o.activo) return o;
  function pedir(ruta) {
    try { var r = UrlFetchApp.fetch('https://api.sms-gate.app/3rdparty/v1/' + ruta, { muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(u + ':' + c) } });
      var j = null; try { j = JSON.parse(r.getContentText()); } catch (e) {} return { code: r.getResponseCode(), j: j };
    } catch (e) { return { code: -1, error: String(e.message || e).slice(0, 150) }; }
  }
  var d = pedir('devices'), m = pedir('messages?limit=30');
  o.telefonos = { code: d.code, error: d.error, lista: (Array.isArray(d.j) ? d.j : []).map(function (x) { return { visto: x.lastSeen, creado: x.createdAt }; }) };
  o.mensajes = { code: m.code, error: m.error, lista: (Array.isArray(m.j) ? m.j : []).map(function (x) { return { estado: x.state, pasos: x.states, falla: (x.recipients || []).map(function (y) { return y.error ? String(y.error).replace(/\d{6,}/g, '#').slice(0, 120) : ''; }).join('') }; }) };
  return o;
}
/* Revisión: qué hojas de la clínica hay en esta cuenta y cuántas filas tienen (sin datos de nadie). Solo lectura. */
function diagnostico(d) {
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(d.llave || '')).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  if (h !== '137c669ab06e888130d5b7b0741eb8b52d58fb364d218468b94671814a4b4f35') return { ok: false, error: 'accion' };
  var actual = P().getProperty('libro'), vistos = {}, out = [];
  function ver(id, f) {
    if (!id || vistos[id]) return; vistos[id] = 1;
    var o = { id: id, actual: id === actual };
    try { f = f || DriveApp.getFileById(id); o.creada = f.getDateCreated().toISOString(); o.cambiada = f.getLastUpdated().toISOString(); o.papelera = f.isTrashed(); } catch (e) { o.errorDrive = String(e.message || e); }
    try { o.hojas = SpreadsheetApp.openById(id).getSheets().map(function (s) { return [s.getName(), Math.max(0, s.getLastRow() - 1)]; }); } catch (e) { o.errorHoja = String(e.message || e); }
    out.push(o);
  }
  ver(actual);
  var err = [];
  ["title contains 'Seniors' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false", "title contains 'Seniors' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = true"].forEach(function (q) {
    try { var it = DriveApp.searchFiles(q), n = 0; while (it.hasNext() && n++ < 15) { var f = it.next(); ver(f.getId(), f); } } catch (e) { err.push(String(e.message || e)); }
  });
  var hecho = {};
  if (d.mantenimiento) { try { var s0 = libro(); hecho.copia = copiaDiaria(s0, P(), leerMedicos(s0)); } catch (e) { hecho.errorCopia = String(e.message || e); } try { hecho.vacia = apartarVacia(P()); } catch (e) { hecho.errorVacia = String(e.message || e); } }
  return { ok: true, hecho: hecho, sms: d.sms ? estadoSMS() : null, libros: out, errores: err, medVer: P().getProperty('medVer'), ultimo: P().getProperty('ultimo') };
}
/* Si el servidor quedó apuntando a una hoja vacía, vuelve a la que tiene los médicos. Solo cambia a cuál apunta:
   no borra ni modifica ninguna hoja, y si hay duda (ninguna o más de una con datos) no hace nada. */
function reconectarHoja(ss, props) {
  var buenas = [], it = DriveApp.searchFiles("title = 'Expediente Clínica Seniors (no borrar)' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false and 'me' in owners");
  while (it.hasNext()) {
    var id = it.next().getId(); if (id === ss.getId()) continue;
    var otro = SpreadsheetApp.openById(id);
    if (!otro.getSheetByName('Medicos') || !otro.getSheetByName('Pacientes')) continue;
    if (Object.keys(leerMedicos(otro).m).length) buenas.push(id);
  }
  if (buenas.length !== 1) return false;
  props.setProperty('libro_vacio', ss.getId()); props.setProperty('libro', buenas[0]);
  return true;
}
function atender(d) {
  if (d.accion === 'diagnostico') return diagnostico(d);
  var ss = libro(), props = P();
  ajustarHora(props);
  var M = leerMedicos(ss);
  // la clínica ya tenía médicos y la lista salió vacía: algo anda mal con la hoja. No se responde "contraseña equivocada"
  // (eso haría que los aparatos cierren la sesión y borren su copia) ni se deja empezar de cero encima.
  if (!Object.keys(M.m).length && Number(props.getProperty('medVer') || 0) > 0 && reconectarHoja(ss, props)) { ss = libro(); M = leerMedicos(ss); }
  if (!Object.keys(M.m).length && Number(props.getProperty('medVer') || 0) > 0) return { ok: false, error: 'La base de datos de la clínica está en reparación. No cierres la sesión ni borrés la app.' };
  var medVer = Number(props.getProperty('medVer') || 0);
  // una sola vez al estrenar esta versión: que todos los aparatos vuelvan a bajar los perfiles (con foto)
  if (!props.getProperty('mig_v4')) { medVer++; props.setProperty('medVer', String(medVer)); props.setProperty('mig_v4', '1'); }
  var reloj = Math.max(Date.now(), Number(props.getProperty('ultimo') || 0) + 1), ultimo = Number(props.getProperty('ultimo') || 0);

  // la página web pública manda pedidos de cita (sin usuario)
  if (d.accion === 'citaWeb') return citaWeb(ss, M, d);

  // antes de entrar solo se dice lo mínimo para encontrar al médico por su correo
  if (d.accion === 'medicos') return { ok: true, medicos: Object.keys(M.m).filter(function (k) { return !M.m[k].eliminado; }).map(function (k) { var m = M.m[k];
    return { id: m.id, usuario: m.usuario || '', correo: String(m.correo || '').toLowerCase(), activo: m.activo !== false, pendiente: !!m.pendiente }; }) };

  // un doctor nuevo pide acceso: queda esperando que el administrador lo apruebe
  if (d.accion === 'verificar') {
    var cv = String(d.correo || '').trim().toLowerCase();
    if (!/@/.test(cv)) return { ok: false, error: 'datos' };
    if (porCorreo(M, cv) && cv !== CORREO_PRUEBAS) return { ok: false, error: 'correo' };
    var cod0 = codigo6();
    props.setProperty('ver_' + cv, JSON.stringify({ c: cod0, t: Date.now(), n: 0 }));
    if (!correoA(cv, 'Tu código de verificación — Clínica Seniors', 'Hola,\n\nTu código para verificar tu correo en el expediente de la Clínica Seniors es:\n\n' + cod0 + '\n\nDura 30 minutos.')) return { ok: false, error: 'envio' };
    return { ok: true };
  }
  if (d.accion === 'solicitud') {
    var s = d.medico || {}, correoS = String(s.correo || '').trim().toLowerCase();
    if (!s.id || !s.nombre || !s.pinHash || !/@/.test(correoS)) return { ok: false, error: 'datos' };
    if (M.m[s.id] || (porCorreo(M, correoS) && correoS !== CORREO_PRUEBAS)) return { ok: false, error: 'correo' };
    var ver = null; try { ver = JSON.parse(props.getProperty('ver_' + correoS) || 'null'); } catch (e) {}
    if (!ver || Date.now() - ver.t > 30 * 60000 || ver.n >= 5) return { ok: false, error: 'codigo' };
    if (String(d.codigo) !== ver.c) { ver.n++; props.setProperty('ver_' + correoS, JSON.stringify(ver)); return { ok: false, error: 'codigo' }; }
    props.deleteProperty('ver_' + correoS);
    var nuevo = { id: s.id, nombre: String(s.nombre).slice(0, 120), usuario: String(s.usuario || '').slice(0, 60), correo: correoS,
      especialidad: String(s.especialidad || '').slice(0, 120), codigo: String(s.codigo || '').slice(0, 30), tel: String(s.tel || '').slice(0, 40),
      admin: false, activo: false, pendiente: true, pinHash: String(s.pinHash) };
    guardarMedico(M, nuevo); props.setProperty('medVer', String(medVer + 1));
    anotar(hojaAct(ss), M, nuevo.id, 'Pidió acceso a la app', correoS);
    Object.keys(M.m).forEach(function (k) { var a = M.m[k]; if (a.admin && a.activo !== false)
      correoA(a.correo, nuevo.nombre + ' pidió acceso — Clínica Seniors', 'Hola ' + a.nombre + ',\n\n' + nuevo.nombre + (nuevo.especialidad ? ' (' + nuevo.especialidad + ')' : '') + ' pidió acceso al expediente de la clínica con el correo ' + correoS + '.\n\nPara aprobarlo: entrá a ' + APP + ' → Médicos → tocá su nombre → Aprobar su acceso.'); });
    return { ok: true };
  }

  // olvidé mi contraseña: se manda un código de 6 números al correo del médico
  if (d.accion === 'codigo') {
    var mc = porCorreo(M, d.correo);
    if (!mc || mc.activo === false) return { ok: false, error: 'nocorreo' };
    var cod = codigo6();
    props.setProperty('rec_' + mc.id, JSON.stringify({ c: cod, t: Date.now(), n: 0 }));
    if (!correoA(mc.correo, 'Código para cambiar tu contraseña — Clínica Seniors',
      'Hola ' + mc.nombre + ',\n\nTu código para cambiar la contraseña del expediente de la Clínica Seniors es:\n\n' + cod +
      '\n\nDura 30 minutos. Si no lo pediste vos, no hagás nada.')) return { ok: false, error: 'envio' };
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
    correoA(mr.correo, 'Tu contraseña fue cambiada — Clínica Seniors', 'Hola ' + mr.nombre + ',\n\nTu contraseña del expediente de la Clínica Seniors se cambió exitosamente.\n\nSi no fuiste vos, avisale de inmediato al administrador de la clínica.');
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
  if (d.accion === 'adjunto' || d.accion === 'verAdjunto') {
    var yoA = M.m[d.medico];
    if (!yoA || yoA.pinHash !== d.pin || yoA.activo === false || claveVencida(yoA)) return { ok: false, error: 'pin' };
    if (yoA.rol === 'recepcion' && !yoA.admin) return { ok: false, error: 'permiso' };
    var pa = leerPacientes(ss).porId[d.pacienteId];
    if (!pa || !ve(pa, yoA)) return { ok: false, error: 'permiso' };
    if (d.accion === 'adjunto') {
      var archivo = carpetaAdjuntos().createFile(Utilities.newBlob(Utilities.base64Decode(d.datos), d.tipo || 'application/octet-stream', d.nombre || 'estudio'));
      archivo.setDescription((pa.nombre || '') + ' · Exp. ' + (pa.expediente || '') + ' · ' + (d.desc || '') + ' · ' + yoA.nombre);
      props.setProperty('adj_' + archivo.getId(), pa.id);
      anotar(hojaAct(ss), M, yoA.id, 'Subió un estudio de', pa.nombre + ' — ' + (d.desc || ''));
      return { ok: true, fileId: archivo.getId() };
    }
    if (props.getProperty('adj_' + d.fileId) !== pa.id) return { ok: false, error: 'permiso' };
    var bl = DriveApp.getFileById(d.fileId).getBlob();
    return { ok: true, tipo: bl.getContentType(), datos: Utilities.base64Encode(bl.getBytes()) };
  }
  if (d.accion !== 'sync') return { ok: false, error: 'accion' };

  var yo = M.m[d.medico];
  if (!yo || yo.pinHash !== d.pin || yo.activo === false) return { ok: false, error: 'pin' };
  if (claveVencida(yo)) return { ok: false, error: 'vencida' };

  // médicos: el administrador agrega y cambia; cada médico solo su perfil (teléfono, correo, firma, contraseña)
  var medCambio = false;
  (d.medicos || []).forEach(function (m) {
    if (!m || !m.id) return;
    var temp = yo.admin ? String(m._claveTemp || '') : ''; delete m._claveTemp;
    var ant = M.m[m.id], n = {}, k;
    if (yo.admin) {
      for (k in (ant || {})) n[k] = ant[k];
      for (k in m) n[k] = m[k];
      if (!m.pinHash && ant) n.pinHash = ant.pinHash;
      if (m.id === yo.id) n.admin = true;
      if (n.claveTemp === null) delete n.claveTemp;
    } else if (m.id === yo.id && ant) {
      for (k in ant) n[k] = ant[k];
      if (m.pinHash && m.pinHash !== ant.pinHash) delete n.claveTemp;   // ya creó su propia contraseña
      ['tel', 'correo', 'firma', 'pinHash', 'foto', 'nombre', 'titulo', 'primerNombre', 'segundoNombre', 'primerApellido', 'segundoApellido', 'codigo', 'especialidad', 'subespecialidad'].forEach(function (c) { if (m[c] !== undefined) n[c] = m[c]; });
    } else return;
    if (!n.pinHash) return;
    guardarMedico(M, n); medCambio = true;
    var entra = '\n\nEntrá en ' + APP + ' con tu correo (' + n.correo + ') y la contraseña que elegiste.';
    var cambio = !yo.admin || m.id === yo.id ? (ant && m.pinHash && m.pinHash !== ant.pinHash) : false;
    var conTemp = temp ? '\n\nEntrá en ' + APP + '\n\nTu correo: ' + n.correo + '\nTu contraseña temporal: ' + temp +
      '\n\nEsta contraseña vale solo 24 horas. Al entrar, la app te pide crear tu propia contraseña. Si se vence, pedile al administrador que te reenvíe el acceso.' : '';
    if (!ant && !n.pendiente && n.activo !== false) correoA(n.correo, 'Tu acceso al expediente — Clínica Seniors', 'Hola ' + n.nombre + ',\n\n' + yo.nombre + ' te dio acceso al expediente clínico de la Clínica Seniors' + (n.rol === 'recepcion' ? ' (recepción: agenda de citas)' : '') + '.' + (conTemp || entra));
    else if (cambio) correoA(n.correo, 'Tu contraseña fue cambiada — Clínica Seniors', 'Hola ' + n.nombre + ',\n\nTu contraseña del expediente de la Clínica Seniors se cambió exitosamente.\n\nDesde ahora entrás en ' + APP + ' con tu correo (' + n.correo + ') y tu contraseña nueva. Si algún día la olvidás, tocá "¿Olvidaste tu contraseña?" en la pantalla de entrada y te llega un código a este correo.\n\nSi no fuiste vos quien la cambió, avisale de inmediato al administrador de la clínica.');
    else if (ant && temp) correoA(n.correo, 'Tu nuevo acceso al expediente — Clínica Seniors', 'Hola ' + n.nombre + ',\n\n' + yo.nombre + ' te reenvió el acceso al expediente clínico de la Clínica Seniors.' + conTemp);
    // aviso por mensaje de texto: que revise su correo (la contraseña NO va en el SMS)
    if (temp && smsActivo() && telSMS(n.tel)) enviarSMS(n.tel, 'Clínica Seniors: ' + n.nombre + ', le enviamos a su correo ' + n.correo + ' el acceso al expediente clínico, con su contraseña temporal (vale 24 horas). Revise su correo, también la carpeta de spam.');
    else if (ant && ant.pendiente && !n.pendiente && n.activo !== false) correoA(n.correo, 'Tu acceso fue aprobado — Clínica Seniors', 'Hola ' + n.nombre + ',\n\n¡Bienvenido! Tu acceso al expediente de la Clínica Seniors fue aprobado.' + entra);
  });
  if (avisarVencidas(M)) medCambio = true;
  if (medCambio) { medVer++; props.setProperty('medVer', String(medVer)); yo = M.m[yo.id]; }
  var smsPrueba = null;
  if ((yo.admin || yo.rol === 'recepcion') && d.sms) {
    if (d.sms.u && d.sms.p) { props.setProperty('smsUser', String(d.sms.u).trim()); props.setProperty('smsPass', String(d.sms.p).trim()); }
    else if (d.sms.quitar) { props.deleteProperty('smsUser'); props.deleteProperty('smsPass'); }
  }
  if ((yo.admin || yo.rol === 'recepcion') && d.smsPrueba) smsPrueba = enviarSMS(d.smsPrueba, 'Clínica Seniors: mensaje de prueba. Los recordatorios de citas por texto ya funcionan.');

  // pacientes
  var X = leerPacientes(ss), exps = {};
  X.lista.forEach(function (p) { if (!p.borrado && p.expediente) exps[p.expediente] = p.id; });
  (d.cambios || []).forEach(function (c) {
    if (!c || !c.id) return;
    var recep = yo.rol === 'recepcion' && !yo.admin;
    if (recep) { c = soloRecep(c); delete c.borrado; delete c.interconsultas; }
    var ant = X.porId[c.id];
    var citasAntes = {}; ((ant && ant.citas) || []).forEach(function (ci) { citasAntes[ci.id] = 1; });
    var icAntes = {}; ((ant && ant.interconsultas) || []).forEach(function (x) { icAntes[x.id] = x.estado; });
    if (ant) {
      if (!ve(ant, yo)) return;
      if (c.borrado && !ant.borrado && !yo.admin) return;   // solo los administradores borran pacientes
      var dueno = ant.medicoId, comp = ant.compartidos;
      mergePat(ant, c);
      if (!yo.admin) { ant.medicoId = dueno; if (dueno !== yo.id) ant.compartidos = comp; }
      // quien pide una interconsulta comparte el expediente con el especialista
      (ant.interconsultas || []).forEach(function (x) { if (!icAntes[x.id] && x.de === yo.id && esDoctor(M, x.para) && x.para !== ant.medicoId) { ant.compartidos = (ant.compartidos || []).slice(); if (ant.compartidos.indexOf(x.para) < 0) ant.compartidos.push(x.para); } });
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
    if (!c.borrado && !recep) avisarInterconsultas(M, icAntes, c, yo);
    var hoy0 = hoyMas(0);
    if (!c.borrado && c.correo) (c.citas || []).forEach(function (ci) {
      if (!citasAntes[ci.id] && ci.estado === 'pend' && ci.fecha >= hoy0 && !P().getProperty('conf_' + ci.id)) {
        if (correoA(c.correo, 'Su cita está agendada — Clínica Seniors', textoCita(c, ci, M, 'Le confirmamos que'))) P().setProperty('conf_' + ci.id, '1');
      }
    });
    if (!c.borrado && smsActivo() && telSMS(c.telefono)) (c.citas || []).forEach(function (ci) {
      if (!citasAntes[ci.id] && ci.estado === 'pend' && ci.fecha >= hoy0 && !P().getProperty('smsconf_' + ci.id)) {
        if (enviarSMS(c.telefono, textoSMS(c, ci, M, 'agendada')).ok) P().setProperty('smsconf_' + ci.id, '1');
      }
    });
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
  if (yo.admin || yo.rol === 'recepcion') { res.smsActivo = smsActivo();
    if (res.smsActivo && Date.now() - Number(props.getProperty('smsRev') || 0) > 15 * 60000) { try { revisarSMS(props); } catch (e) {} }
    res.smsMal = props.getProperty('smsMal') || ''; res.pedidosWeb = pedidosWeb(ss, d.webHechas, yo); }
  if (yo.admin) {
    if (!props.getProperty('claveSms')) props.setProperty('claveSms', Utilities.getUuid().replace(/-/g, ''));
    res.claveSms = props.getProperty('claveSms');
    res.smsActivo = smsActivo();
    if (smsPrueba) res.smsPrueba = smsPrueba;
    res.actividad = ultimas(H, 400);
    res.accesos = {};
    Object.keys(M.m).forEach(function (id) { var v = props.getProperty('acceso_' + id); if (v) res.accesos[id] = Number(v); });
  }
  return res;
}
