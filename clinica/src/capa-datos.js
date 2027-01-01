/* ================= CLÍNICA SENIORS: DATOS DE TODOS LOS MÉDICOS =================
   Esta parte reemplaza al almacenamiento del expediente personal.
   - FULL guarda en este aparato los expedientes de TODOS los médicos.
   - DB (lo que usa el resto de la app) es solo lo que le toca ver al médico que entró:
     sus pacientes, los que otro médico le compartió, o todo si es administrador.
   - Cada cambio se anota (quién hizo qué) y, si la clínica está conectada a Google,
     se sube a la hoja de cálculo de la clínica. */
const DB_KEY = 'clin_emr_v1';
const CFG_KEY = 'clin_cfg_v2';
const MINUTOS_BLOQUEO = 15;          // se cierra sola la sesión si nadie la usa
let YO = null;                       // médico que entró
let CFG = (function(){ try{ return JSON.parse(localStorage.getItem(CFG_KEY))||{}; }catch(e){ return {}; } })();
let SNAP = {};                       // foto de cada paciente, para saber qué cambió
let VISIBLES = new Set();
function fullVacio(){ return {patients:[], seq:{}, auto:{}, medicos:{}, medPend:{}, medVer:-1, actividad:[], actPend:[], pend:{}, since:{}, exps:[], hashes:{}, accesos:{}}; }
function cargarFull(){
  let f=null;
  try{ f=JSON.parse(localStorage.getItem(DB_KEY)); }catch(e){}
  if(!f){ try{ f=migrarViejo(); }catch(e){ f=null; } }
  f=Object.assign(fullVacio(), f||{});
  if(!f.auto) f.auto={};
  return f;
}
let FULL = cargarFull();
function guardarFull(){
  try{ localStorage.setItem(DB_KEY, JSON.stringify(FULL)); }
  catch(e){ alert('No se pudo guardar en este aparato (la memoria está llena). Guardá una copia en Respaldo.'); }
}
function guardarCFG(){ try{ localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); }catch(e){} }
function modoGoogle(){ return !!(CFG.url && CFG.clave); }
function esRecep(){ return !!YO && YO.rol==='recepcion'; }
let CITA_MED=null;   // doctor elegido en el formulario de cita
function puedoVer(p){ return !!YO && !!p && !p.borrado && (YO.admin || YO.rol==='recepcion' || p.medicoId===YO.id || (p.compartidos||[]).indexOf(YO.id)>=0); }
function vistaDB(){ return {patients: FULL.patients.filter(puedoVer), seq: FULL.seq, auto: FULL.auto}; }
function tomarFotos(){ SNAP={}; VISIBLES=new Set(); DB.patients.forEach(p=>{ SNAP[p.id]=JSON.stringify(p); VISIBLES.add(p.id); }); }
function recargarVista(){ DB=vistaDB(); tomarFotos(); }
function loadDB(){ return vistaDB(); }
function saveDB(db){ if(db && db!==DB) DB=db; clinGuardar(); refreshStats(); autoSyncDeb(); }
let DB = {patients:[], seq:FULL.seq, auto:FULL.auto};

/* Une dos versiones de un mismo paciente sin perder consultas ni citas.
   (Esta misma función la usa el servidor de Google.) */
/*MERGE-INICIO*/
function mergePat(cur, inc){
  function uniq(a){ var o=[]; a.forEach(function(x){ if(o.indexOf(x)<0) o.push(x); }); return o; }
  var borrE=uniq((cur._encBorr||[]).concat(inc._encBorr||[]));
  var borrC=uniq((cur._citBorr||[]).concat(inc._citBorr||[]));
  var em={}, cm={}, k;
  (cur.encuentros||[]).forEach(function(e){ em[e.id]=e; });
  (inc.encuentros||[]).forEach(function(e){ var c=em[e.id]; if(!c || (e.editado||'')>(c.editado||'')) em[e.id]=e; });
  (cur.citas||[]).forEach(function(c){ cm[c.id]=c; });
  (inc.citas||[]).forEach(function(c){ var x=cm[c.id]; if(!x || (c.mod||'')>(x.mod||'')) cm[c.id]=c; });
  var borrado=!!(cur.borrado||inc.borrado);
  if((Number(inc._upd)||0) > (Number(cur._upd)||0)){
    for(k in inc){ if(k!=='encuentros' && k!=='citas' && k!=='interconsultas' && k!=='escalas' && k!=='adjuntos' && k!=='_srv') cur[k]=inc[k]; }
  }
  ['interconsultas','escalas','adjuntos'].forEach(function(lista){
    var im={};
    (cur[lista]||[]).forEach(function(x){ im[x.id]=x; });
    (inc[lista]||[]).forEach(function(x){ var y=im[x.id]; if(!y || (x.mod||'')>(y.mod||'')) im[x.id]=y? Object.assign({}, y, x) : x; });
    if(Object.keys(im).length) cur[lista]=Object.keys(im).map(function(i){ return im[i]; });
  });
  cur.encuentros=Object.keys(em).map(function(i){ return em[i]; }).filter(function(e){ return borrE.indexOf(e.id)<0; });
  cur.citas=Object.keys(cm).map(function(i){ return cm[i]; }).filter(function(c){ return borrC.indexOf(c.id)<0; });
  if(borrE.length) cur._encBorr=borrE;
  if(borrC.length) cur._citBorr=borrC;
  if(borrado) cur.borrado=true;
  return cur;
}
/*MERGE-FIN*/

/* Guarda lo que el médico cambió y anota la actividad */
function clinGuardar(){
  if(DB.auto) FULL.auto=DB.auto; else DB.auto=FULL.auto;
  if(DB.seq) FULL.seq=DB.seq;
  if(!YO){ guardarFull(); return; }
  const ahora=Date.now();
  const porId={}; FULL.patients.forEach(p=>porId[p.id]=p);
  const vistos=new Set(); let cambio=false;
  for(let i=0;i<DB.patients.length;i++){
    let p=DB.patients[i];
    const f=porId[p.id];
    if(f && f!==p){ mergePat(f,p); f._upd=ahora; DB.patients[i]=p=f; }
    else if(!f){
      if(!p.medicoId) p.medicoId=YO.id;
      if(!p.compartidos) p.compartidos=[];
      FULL.patients.push(p); porId[p.id]=p;
    }
    vistos.add(p.id);
    const antes = SNAP[p.id] ? JSON.parse(SNAP[p.id]) : null;
    const encAntes={}; ((antes&&antes.encuentros)||[]).forEach(e=>encAntes[e.id]=1);
    (p.encuentros||[]).forEach(e=>{ if(!encAntes[e.id] && !e.medicoId){ e.medicoId=YO.id; e.medicoNombre=YO.nombre; } });
    const citAntes={}; ((antes&&antes.citas)||[]).forEach(c=>citAntes[c.id]=1);
    (p.citas||[]).forEach(c=>{
      if(citAntes[c.id]) return;
      if(!c.medicoId) c.medicoId = CITA_MED || (esRecep()? p.medicoId : YO.id);
      if(!c.creadoPor) c.creadoPor=YO.id;
      if(c.medicoId && c.medicoId!==p.medicoId){ p.compartidos=p.compartidos||[]; if(p.compartidos.indexOf(c.medicoId)<0) p.compartidos.push(c.medicoId); }
    });
    if(SNAP[p.id]===JSON.stringify(p)) continue;
    anotarCambios(antes, p);
    p._upd=ahora;
    FULL.pend[p.id]=ahora; SNAP[p.id]=JSON.stringify(p); cambio=true;
  }
  VISIBLES.forEach(id=>{
    if(vistos.has(id)) return;
    const f=porId[id]; if(!f || f.borrado) return;
    registrar('Eliminó el expediente de', (f.nombre||'')+' (Exp. '+(f.expediente||'')+')');
    const queda={id:f.id, borrado:true, _upd:ahora, medicoId:f.medicoId, compartidos:f.compartidos||[], nombre:f.nombre, expediente:f.expediente, borradoPor:YO.id};
    Object.keys(f).forEach(k=>delete f[k]); Object.assign(f, queda);
    FULL.pend[id]=ahora; cambio=true;
  });
  VISIBLES=vistos;
  guardarFull();
  if(cambio && modoGoogle()) sincronizarPronto();
  pintarEstado();
}
function anotarCambios(a, p){
  const n=p.nombre||'';
  if(!a){ registrar(esRecep()? 'Registró al paciente' : 'Abrió el expediente de', n+' (Exp. '+(p.expediente||'')+')'); return; }
  const ea={}, ep={}, ca={}, cp={};
  (a.encuentros||[]).forEach(e=>ea[e.id]=e); (p.encuentros||[]).forEach(e=>ep[e.id]=e);
  (a.citas||[]).forEach(c=>ca[c.id]=c); (p.citas||[]).forEach(c=>cp[c.id]=c);
  (p.encuentros||[]).forEach(e=>{
    if(!ea[e.id]) registrar('Hizo consulta a', n+(e.dx?' — '+String(e.dx).split('\n')[0].slice(0,90):''));
    else if(JSON.stringify(ea[e.id])!==JSON.stringify(e)) registrar('Corrigió una consulta de', n);
  });
  Object.keys(ea).forEach(id=>{ if(!ep[id]){ p._encBorr=(p._encBorr||[]).concat(id); registrar('Borró una consulta de', n); } });
  (p.citas||[]).forEach(c=>{ if(!ca[c.id]) registrar('Agendó cita a', n+' — '+(c.fecha||'')+(c.hora?' '+c.hora:'')+(c.medicoId?' con '+nombreMedico(c.medicoId):'')); });
  Object.keys(ca).forEach(id=>{ if(!cp[id]) p._citBorr=(p._citBorr||[]).concat(id); });
  const cab=o=>{ const x=Object.assign({},o); ['encuentros','citas','interconsultas','escalas','adjuntos','_upd','_encBorr','_citBorr','modificado'].forEach(k=>delete x[k]); return JSON.stringify(x); };
  if(cab(a)!==cab(p)) registrar('Actualizó los datos de', n);
}
function registrar(accion, detalle){
  if(!YO) return;
  const x={t:Date.now(), m:YO.id, a:accion, d:detalle||''};
  FULL.actividad.unshift(x); if(FULL.actividad.length>3000) FULL.actividad.length=3000;
  if(modoGoogle()){ FULL.actPend.push(x); sincronizarPronto(); }
  guardarFull();
}
/* Nº de expediente: se cuentan los de TODOS los médicos (y los que Google conoce) */
function todosLosExpedientes(){
  return FULL.patients.filter(p=>!p.borrado).map(p=>({expediente:p.expediente})).concat((FULL.exps||[]).map(x=>({expediente:x})));
}


/* ---- quién es el médico de cada paciente (se usa en la lista y el expediente) ---- */
function nombreMedico(id){ const m=FULL.medicos[id]; return m? m.nombre : '—'; }
function filtroMedicoOk(p){
  if(!YO || !YO.admin) return true;
  const v=(document.getElementById('filtroMedico')||{}).value||'todos';
  return v==='todos' || p.medicoId===v || (p.compartidos||[]).indexOf(v)>=0;
}
function etiquetaMedico(p){
  if(!YO) return '';
  if(p.medicoId===YO.id && !(p.compartidos||[]).length) return '';
  const nm=p.medicoId===YO.id? 'compartido' : nombreMedico(p.medicoId);
  if(nm==='—') return '';
  return ' · <span class="tag-med">'+esc(nm)+'</span>';
}
function lineaMedicos(p){
  const comp=(p.compartidos||[]).map(nombreMedico).filter(x=>x!=='—');
  return `<div class="kv">Médico tratante: <b>${esc(nombreMedico(p.medicoId))}</b>${comp.length?' · también lo ve: '+esc(comp.join(', ')):''}</div>`;
}

/* ================= GOOGLE DE LA CLÍNICA ================= */
async function llamar(datos){
  const r=await fetch(CFG.url, {method:'POST', body:JSON.stringify(Object.assign({clave:CFG.clave}, datos)), redirect:'follow'});
  const t=await r.text();
  try{ return JSON.parse(t); }catch(e){ throw new Error('Google no respondió bien'); }
}
let _syncT=null, sincronizando=false, ultimaSync=0, errorSync='';
function sincronizarPronto(){ clearTimeout(_syncT); _syncT=setTimeout(sincronizar, 1500); }
async function sincronizar(){
  if(!modoGoogle() || !YO || sincronizando) return false;
  sincronizando=true; pintarEstado(true);
  let ok=false;
  try{
    const env=Object.assign({}, FULL.pend);
    const cambios=Object.keys(env).map(id=>FULL.patients.find(p=>p.id===id)).filter(Boolean);
    const act=FULL.actPend.slice(0,200);
    const medEnv=Object.assign({}, FULL.medPend||{});
    const medicos=Object.keys(medEnv).map(id=>FULL.medicos[id]).filter(Boolean);
    const smsEnv=FULL.smsPend||null, prueba=FULL.smsPruebaTel||'';
    const r=await llamar({accion:'sync', medico:YO.id, pin:YO.pinHash, since:FULL.since[YO.id]||0, medVer:FULL.medVer, cambios, actividad:act, medicos, sms:smsEnv, smsPrueba:prueba});
    if(!r.ok){
      if(r.error==='pin'){ sincronizando=false; alert('Tu contraseña cambió o tu usuario fue desactivado. Volvé a entrar.'); salir(true); return false; }
      if(r.error==='clave') throw new Error('Google ya no reconoce el código de la clínica. Pedile al administrador el enlace nuevo.');
      throw new Error(r.error||'error');
    }
    Object.keys(env).forEach(id=>{ if(FULL.pend[id]===env[id]) delete FULL.pend[id]; });
    FULL.actPend=FULL.actPend.slice(act.length);
    if(smsEnv && FULL.smsPend===smsEnv) delete FULL.smsPend;
    if(prueba && FULL.smsPruebaTel===prueba) delete FULL.smsPruebaTel;
    Object.keys(medEnv).forEach(id=>{
      if(FULL.medPend[id]===medEnv[id]){ delete FULL.medPend[id]; if(id===YO.id && FULL.medicos[id] && FULL.medicos[id].pinHash){ YO.pinHash=FULL.medicos[id].pinHash; FULL.hashes[YO.id]=YO.pinHash; guardarSesion(); } }
    });
    aplicarServidor(r);
    errorSync=''; ultimaSync=Date.now(); ok=true;
  }catch(e){
    errorSync=String(e.message||e);
  }finally{
    sincronizando=false; pintarEstado();
    if(YO && modoGoogle() && (Object.keys(FULL.pend).length || FULL.actPend.length || Object.keys(FULL.medPend||{}).length)){
      clearTimeout(_syncT); _syncT=setTimeout(sincronizar, ok?1500:30000);
    }
  }
  return ok;
}
function aplicarServidor(r){
  const porId={}; FULL.patients.forEach(p=>porId[p.id]=p);
  (r.pacientes||[]).forEach(ip=>{
    if(ip._sinAcceso){ if(porId[ip.id] && !YO.admin){ FULL.patients=FULL.patients.filter(p=>p.id!==ip.id); delete porId[ip.id]; } return; }
    delete ip._srv;
    const c=porId[ip.id];
    if(c) mergePat(c, ip); else { FULL.patients.push(ip); porId[ip.id]=ip; }
  });
  if(r.medicos){
    // lo que el servidor no manda (foto, nombre por partes en servidores viejos) se conserva
    const vienen={}; r.medicos.forEach(m=>{ vienen[m.id]=1; if(!(FULL.medPend||{})[m.id]){ const ant=FULL.medicos[m.id]||{}; const n=Object.assign({}, m); ['foto','titulo','primerNombre','segundoNombre','primerApellido','segundoApellido','subespecialidad'].forEach(k=>{ if(n[k]===undefined && ant[k]!==undefined) n[k]=ant[k]; }); FULL.medicos[m.id]=n; } });
    // el que ya no está en el servidor (lo borraron) se marca borrado aquí también
    Object.keys(FULL.medicos).forEach(id=>{ if(!vienen[id] && !(FULL.medPend||{})[id]) FULL.medicos[id].eliminado=true; });
    FULL.medVer=r.medVer;
  }
  if(r.exps) FULL.exps=r.exps;
  if(r.actividad) FULL.actividad=FULL.actPend.slice().reverse().concat(r.actividad);
  if(r.accesos) FULL.accesos=r.accesos;
  if(r.claveSms) FULL.claveSms=r.claveSms;
  if(r.smsActivo!==undefined) FULL.smsActivo=r.smsActivo;
  if(r.smsMal!==undefined) FULL.smsMal=r.smsMal;
  if(r.smsPrueba && typeof avisoPruebaSMS==='function') setTimeout(()=>avisoPruebaSMS(r.smsPrueba),50);
  if(r.ahora) FULL.since[YO.id]=r.ahora;
  const yo=FULL.medicos[YO.id];
  if(yo){ YO=Object.assign({}, yo, {pinHash:YO.pinHash}); actualizarMED(); pintarCabecera(); }
  recargarVista(); guardarFull(); refrescarPantalla();
}
function pintarEstado(subiendo){
  const el=document.getElementById('estadoBar'); if(!el) return;
  if(!YO){ el.className='estado hidden'; return; }
  if(!modoGoogle()){ el.className='estado off'; el.textContent='📱 Guardado solo en este aparato'+(YO.admin?' · conectá la base de datos en Respaldo para usarlo en varios aparatos':''); return; }
  const n=Object.keys(FULL.pend).length;
  if(subiendo){ el.className='estado pend'; el.textContent='🔄 Guardando en la base de datos de la clínica…'; return; }
  if(errorSync){ el.className='estado pend'; el.textContent='⏳ '+(n?n+' cambio(s) esperando para guardarse · ':'')+errorSync.slice(0,120); return; }
  if(n){ el.className='estado pend'; el.textContent='⏳ '+n+' cambio(s) esperando internet para guardarse en la base de datos de la clínica'; return; }
  el.className='estado ok'; el.textContent='☁️ Todo guardado en la base de datos de la clínica'+(ultimaSync?' · '+new Date(ultimaSync).toLocaleTimeString('es-NI',{hour:'2-digit',minute:'2-digit'}):'');
}

/* ================= DATOS DE LA APP VIEJA DE LA CLÍNICA ================= */
function migrarViejo(){
  let v=null; try{ v=JSON.parse(localStorage.getItem('clin_local')); }catch(e){}
  if(!v || !v.medicos || !Object.keys(v.medicos).length) return null;
  const f=fullVacio();
  Object.values(v.medicos).forEach(m=>{
    f.medicos[m.id]={id:m.id, nombre:m.nombre||'', usuario:usuarioDe(m), especialidad:m.especialidad||'', codigo:m.codigo||'', tel:'', correo:'', admin:!!m.admin, activo:m.activo!==false, pinHash:m.pinHash};
  });
  const edadDe=n=>{ if(!n) return ''; const b=new Date(n+'T12:00'), h=new Date(); let e=h.getFullYear()-b.getFullYear(); const d=h.getMonth()-b.getMonth(); if(d<0||(d===0&&h.getDate()<b.getDate())) e--; return e>=0?String(e):''; };
  const cons=Object.values(v.consultas||{}).filter(c=>!c.borrado);
  const extra=c=>{
    const t=[];
    const met=c.met||{}, ger=c.ger||{};
    if(Object.keys(met).length) t.push('Control metabólico: '+Object.keys(met).map(k=>k+' '+met[k]).join(', '));
    if(Object.keys(ger).length) t.push('Valoración geriátrica: '+Object.keys(ger).map(k=>k+' '+ger[k]).join(', '));
    if(c.gluc) t.push('Glicemia capilar: '+c.gluc);
    if(c.sat) t.push('SatO2: '+c.sat);
    return t.join('\n');
  };
  Object.values(v.pacientes||{}).forEach(o=>{
    if(o.borrado) return;
    const p={id:o.id, expediente:o.exp||'', nombre:o.nombre||'', cedula:o.cedula||'', fnac:o.nac||'', edad:edadDe(o.nac), sexo:o.sexo||'', civil:o.civil||'',
      ocupacion:o.ocup||'', procedencia:'', telefono:o.tel||'', correo:'', direccion:o.dir||'',
      app:[o.app, o.meds?'Medicamentos: '+o.meds:''].filter(Boolean).join('\n'), apnp:o.apnp||'', ago:o.go||'',
      afam:o.af||'', aqx:o.quir||'', alergias:o.alergias||'', creado:new Date().toISOString(), modificado:new Date().toISOString(),
      medicoId:o.medicoId, compartidos:o.compartidos||[], encuentros:[], citas:[], _upd:Date.now()};
    cons.filter(c=>c.pacienteId===o.id).forEach(c=>{
      p.encuentros.push({id:c.id, fecha:(c.fecha||new Date().toISOString().slice(0,10)).slice(0,10)+'T12:00:00.000Z', tipo:'Evolución (SOAP)', via:'Clínica',
        mc:c.motivo||'', hea:c.hea||'', pa:c.pa||'', fc:c.fc||'', fr:c.fr||'', temp:c.t||'', peso:c.peso||'', talla:c.talla||'', imc:c.imc||'',
        examen:c.ef||'', ef:c.ef?{gen:c.ef}:{}, analisis:extra(c), educ:'', dx:c.dx||'', plan:c.plan||'', meds:[], lab:c.exam||'',
        medicoId:c.medicoId, medicoNombre:((v.medicos||{})[c.medicoId]||{}).nombre||''});
    });
    f.patients.push(p);
  });
  return f;
}
function usuarioDe(m){ return norm(m.usuario || String(m.nombre||'').replace(/^(dr|dra)\.?\s+/i,'').split(/\s+/)[0]).replace(/\s+/g,''); }
