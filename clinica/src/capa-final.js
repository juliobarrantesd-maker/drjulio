/* ================= CLÍNICA SENIORS: SESIÓN, MÉDICOS, ACTIVIDAD, GOOGLE ================= */
const CL_SESION='clin_sesion';
function $id(id){ return document.getElementById(id); }
async function hashPin(id,pin){
  const data=new TextEncoder().encode(id+':'+pin+':clinica-seniors');
  const b=await crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
}
function pinValido(p){ return String(p||'').length>=4; }
function medicosLista(){ return Object.values(FULL.medicos||{}).filter(m=>!m.eliminado && m.rol!=='eliminado'); }
function usuarioLibre(u, menosId){ return !medicosLista().some(m=>m.id!==menosId && usuarioDe(m)===u); }
const CL_RECORDAR='clin_sesion_recordada';
let RECORDAR=false;   // "¿Mantener la sesión iniciada?" → Sí
function guardarSesion(){
  const s=JSON.stringify({id:YO.id, h:YO.pinHash, t:Date.now()});
  try{ sessionStorage.setItem(CL_SESION, s); if(RECORDAR) localStorage.setItem(CL_RECORDAR, s); }catch(e){}
}
/* Como Hotmail: después de la contraseña, pregunta si se queda la sesión abierta en este aparato */
/* Le avisa a Chrome que el inicio de sesión salió bien, para que ofrezca "¿Guardar contraseña?" */
function ofrecerGuardarClave(usuario, clave, nombre){
  try{ if(window.PasswordCredential && navigator.credentials && navigator.credentials.store) navigator.credentials.store(new PasswordCredential({id:usuario, password:clave, name:nombre||usuario})).catch(()=>{}); }catch(e){}
}
function preguntarRecordar(){
  return new Promise(res=>{
    lgMsg(''); lgPanel('lgRecordar');
    $id('rec_si').onclick=()=>{ RECORDAR=true; res(); };
    $id('rec_no').onclick=()=>{ RECORDAR=false; try{ localStorage.removeItem(CL_RECORDAR); }catch(e){} res(); };
  });
}

/* ---------- datos del médico en los PDF ---------- */
function actualizarMED(){
  if(!YO) return;
  MED.nombre=YO.nombre||''; MED.minsa=YO.codigo||''; MED.tel=YO.tel||'(505) 2222-3467'; MED.email=YO.correo||'';
  MED.tagline=esJulioMED()? 'Medicina sencilla para tu salud y tu azúcar.' : 'Un nuevo concepto en salud';
  MED.esp=[YO.especialidad, YO.subespecialidad].filter(Boolean).join(' · ');
}
/* logo y frase del consultorio personal SOLO en el usuario del Dr. Julio (B.) */
function esJulioMED(){ return /\bjulio\b.*\bbarrantes\b/i.test(MED.nombre||'') && typeof LOGO_IMG_B64!=='undefined'; }
function medLinea(){ return [!esJulioMED()&&MED.esp, MED.minsa&&('Cód. MINSA '+MED.minsa), MED.tel&&('Tel. '+MED.tel)].filter(Boolean).join('  ·  '); }
function firmaMed(){
  if(YO && YO.firma && YO.firma.src) return {src:YO.firma.src, tipo:YO.firma.src.indexOf('image/png')>0?'PNG':'JPEG', w:YO.firma.w, h:YO.firma.h};
  if(YO && /\bjulio\b.*\bbarrantes\b/i.test(YO.nombre||'') && typeof SIG_B64!=='undefined') return {src:SIG_B64, tipo:'PNG', w:1170, h:383};
  return null;
}

/* ---------- pantalla de entrada ---------- */
function lgPanel(cual){ lgMsg(''); ['lgEntrar','lgInicio','lgConectar','lgOlvido','lgNuevo','lgRecordar'].forEach(x=>$id(x).classList.toggle('hidden', x!==cual)); }
function correoDe(m){ return String((m&&m.correo)||'').trim().toLowerCase(); }
function correoValido(c){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c); }
function correoLibre(c, menosId){ return !medicosLista().some(m=>m.id!==menosId && correoDe(m)===c); }
function buscarMedico(texto){
  const t=String(texto||'').trim().toLowerCase(), u=norm(t).replace(/\s+/g,'');
  return medicosLista().find(m=>(t.indexOf('@')>0 ? correoDe(m)===t : usuarioDe(m)===u));
}
function lgMsg(t, ok){ $id('loginMsg').innerHTML = t? '<div class="alert '+(ok?'alert-info':'alert-warn')+'" style="margin-top:10px;font-size:13px">'+t+'</div>' : ''; }
async function arrancar(){
  $id('loginScreen').classList.remove('hidden'); document.body.classList.add('sin-sesion');
  lgMsg('');
  // ¿enlace de conexión en la dirección?
  const m=location.hash.match(/conectar=([^&]+)/);
  if(m){ history.replaceState(null,'',location.pathname); conectarConCodigo(decodeURIComponent(m[1]), true); }
  await conexionDeLaClinica();
  if(!modoGoogle() && !medicosLista().length){ lgPanel('lgInicio'); return; }
  lgPanel('lgEntrar');
  $id('loginModo').textContent = modoGoogle()? '☁️ Conectada a la base de datos de la clínica' : '📱 Guardado solo en este aparato';
  // ¿ya había entrado en esta pestaña?
  let sesionOk=false;
  try{
    let s=JSON.parse(sessionStorage.getItem(CL_SESION)||'null');
    if(!s){ s=JSON.parse(localStorage.getItem(CL_RECORDAR)||'null'); if(s && Date.now()-(s.t||0) < 30*86400000) RECORDAR=true; else s=null; }
    const m2=s && FULL.medicos[s.id];
    if(m2 && m2.activo!==false && (modoGoogle()? FULL.hashes[s.id]===s.h : m2.pinHash===s.h)){
      YO=Object.assign({}, m2, {pinHash:s.h}); empezarSesion(true); return;
    }
  }catch(e){}
  if(!sesionOk) borrarCopiaDelAparato();
  if(modoGoogle()) refrescarMedicosLogin();
  setTimeout(()=>{ const u=$id('loginUsuario'); if(u && !u.value) u.focus(); }, 100);
}
/* La conexión a la base de datos de la clínica viene dentro de la app (conexion.json):
   cualquier doctor abre la dirección y entra con su correo, sin pegar enlaces. */
async function conexionDeLaClinica(){
  try{
    const r=await fetch('conexion.json?'+Date.now(), {cache:'no-store'}); if(!r.ok) return;
    const o=await r.json();
    if(o && o.u && o.k && (CFG.url!==o.u || CFG.clave!==o.k)){ CFG={url:o.u, clave:o.k}; guardarCFG(); }
  }catch(e){}
}
async function refrescarMedicosLogin(){
  try{
    const r=await llamar({accion:'medicos'});
    if(r.ok && r.medicos){ r.medicos.forEach(m=>{ if(!(FULL.medPend||{})[m.id]) FULL.medicos[m.id]=Object.assign({}, FULL.medicos[m.id]||{nombre:''}, m); }); guardarFull(); }
    else if(r.error==='clave') lgMsg('La app no se pudo conectar con la base de datos de la clínica. Avisale al administrador.');
  }catch(e){}
}
async function entrar(){
  const u=$id('loginUsuario').value.trim(), pin=$id('loginPin').value;
  if(!u || !pin) return lgMsg('Escribí tu correo y tu contraseña.');
  if(modoGoogle()) await refrescarMedicosLogin();
  let elegido=buscarMedico(u);
  if(elegido && elegido.pendiente) return lgMsg('Tu acceso todavía no está aprobado. El administrador de la clínica lo tiene que aprobar en <b>Médicos</b>.');
  if(elegido && elegido.activo===false) elegido=null;
  if(!elegido) return lgMsg('Correo o contraseña equivocados.');
  const h=await hashPin(elegido.id, pin);
  if(!modoGoogle()){
    if(elegido.pinHash!==h) return lgMsg('Correo o contraseña equivocados.');
    YO=Object.assign({}, elegido); ofrecerGuardarClave(u, pin, elegido.nombre); await preguntarRecordar(); return empezarSesion();
  }
  lgMsg('Revisando…', true);
  try{
    const r=await llamar({accion:'sync', medico:elegido.id, pin:h, since:FULL.since[elegido.id]||0, medVer:FULL.medVer, cambios:[], actividad:[], medicos:[]});
    if(!r.ok) return lgMsg(r.error==='pin'? 'Correo o contraseña equivocados.' : r.error==='clave'? 'La app no se pudo conectar con la base de datos de la clínica. Avisale al administrador.' : 'Google dijo: '+esc(r.error));
    YO=Object.assign({}, FULL.medicos[elegido.id]||elegido, {pinHash:h}); FULL.hashes[YO.id]=h;
    aplicarServidor(r);
    ofrecerGuardarClave(u, pin, YO.nombre);
    await preguntarRecordar();
    empezarSesion();
  }catch(e){
    if(FULL.hashes[elegido.id]===h){ YO=Object.assign({}, elegido, {pinHash:h}); empezarSesion(); toast('Sin internet: trabajás aquí y se sube después'); }
    else lgMsg('Sin internet. Para entrar hace falta internet (los expedientes están en la base de datos de la clínica).');
  }
}
function empezarSesion(silencioso){
  $id('loginPin').value=''; lgMsg('');
  $id('loginScreen').classList.add('hidden'); document.body.classList.remove('sin-sesion');
  guardarSesion();
  if(!silencioso) registrar('Entró a la app');
  if(!silencioso) setTimeout(avisosAlEntrar, 600);
  actualizarMED(); pintarCabecera();
  ['navMedicos','navActividad','filtroMedBox'].forEach(id=>{ const el=$id(id); if(el) el.classList.toggle('hidden', !YO.admin); });
  $id('autoCard').classList.add('hidden');   // los recordatorios los manda el servidor de la clínica
  pintarAvisoRec();
  document.body.classList.toggle('rol-recep', esRecep());
  recargarVista();
  currentPatientId=null;
  renderPatients(); refreshStats(); pintarEstado();
  try{ renderCitasBanner(); renderAuto(); }catch(e){}
  showView(esRecep()? 'citas' : 'pacientes');
  if(esRecep()){ limpiarFormCita(); renderCitas(); }
  ultimaAct=Date.now();
  if(modoGoogle()) sincronizar();
  if(autoActivo()) setTimeout(()=>autoSync(false), 1500);
}
function avisosAlEntrar(){
  if(!YO) return;
  if(!correoDe(YO)){ alert('Poné tu correo en Mi perfil (arriba a la derecha).\n\nCon tu correo entrás a la app y, si se te olvida la contraseña, te llega un código para cambiarla.'); return; }
  const pend=medicosLista().filter(m=>m.pendiente).length;
  if(YO.admin && pend) toast(pend+' doctor(es) esperando que lo aprobés en Médicos');
}
function pintarCabecera(){
  $id('hdrSub').textContent = YO? YO.nombre+(esRecep()?' · Recepción':YO.especialidad?' · '+YO.especialidad:'') : 'Clínica Seniors';
  $id('btnSalir').classList.toggle('hidden', !YO);
}
/* Con Google, los expedientes viven en la base de datos de la clínica (Google).
   En el aparato solo queda una copia mientras el médico está adentro; al salir se borra. */
function borrarCopiaDelAparato(){
  if(!modoGoogle()) return;
  if(Object.keys(FULL.pend).length || FULL.actPend.length || Object.keys(FULL.medPend||{}).length) return;   // primero tiene que subir
  FULL.patients=[]; FULL.since={}; FULL.actividad=[]; FULL.claveSms=''; FULL.accesos={}; FULL.exps=[]; FULL.hashes={};
  guardarFull();
}
function salir(sinAnotar){
  if(YO && !sinAnotar) registrar('Salió');
  guardarFull();
  try{ sessionStorage.removeItem(CL_SESION); localStorage.removeItem(CL_RECORDAR); }catch(e){}
  const subir = YO && modoGoogle() && (Object.keys(FULL.pend).length || FULL.actPend.length || Object.keys(FULL.medPend||{}).length);
  let hecho=false; const fin=()=>{ if(hecho) return; hecho=true; YO=null; borrarCopiaDelAparato(); location.replace(location.pathname); };
  if(subir && !sinAnotar){
    // antes de borrar la copia del aparato, esperar a que TODO (pacientes, médicos nuevos, actividad) llegue a la base de datos
    try{ toast('Guardando antes de salir…'); }catch(e){}
    (async()=>{ const t0=Date.now();
      while(Date.now()-t0<15000){
        while(sincronizando && Date.now()-t0<15000) await new Promise(r=>setTimeout(r,200));
        const falta=Object.keys(FULL.pend).length || FULL.actPend.length || Object.keys(FULL.medPend||{}).length;
        if(!falta) break;
        const ok=await sincronizar(); if(!ok && !sincronizando) break;
      }
      fin(); })();
  } else fin();
}
// Se cierra sola si nadie la toca
let ultimaAct=Date.now();
['click','keydown','touchstart','scroll','input'].forEach(e=>document.addEventListener(e, ()=>{ ultimaAct=Date.now(); }, {passive:true}));
setInterval(()=>{ if(YO && !RECORDAR && Date.now()-ultimaAct > MINUTOS_BLOQUEO*60000){ toast('Se cerró la sesión por seguridad'); salir(); } }, 20000);

/* ---------- primera vez: crear al administrador ---------- */
async function crearAdmin(){
  const nombre=$id('i_nombre').value.trim(), pin=$id('i_pin').value.trim();
  const correo=$id('i_correo').value.trim().toLowerCase();
  const usuario=norm($id('i_usuario').value.trim()||correo.split('@')[0]).replace(/[^a-z0-9]/g,'');
  if(!nombre) return alert('Escribí el nombre.');
  if(!correoValido(correo)) return alert('Escribí tu correo (con ese correo entrás y recuperás la contraseña).');
  if(!usuario) return alert('Escribí un usuario.');
  if(!pinValido(pin)) return alert('La contraseña tiene que tener al menos 4 letras o números.');
  if(pin!==$id('i_pin2').value.trim()) return alert('Las dos contraseñas no son iguales.');
  const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const m={id, nombre, usuario, especialidad:$id('i_esp').value.trim(), codigo:$id('i_cod').value.trim(), tel:'', correo, admin:true, activo:true, pinHash:await hashPin(id,pin)};
  FULL.medicos[id]=m; guardarFull();
  YO=Object.assign({}, m); empezarSesion();
}

/* ---------- olvidé mi contraseña (código al correo) ---------- */
function olvideInicio(){
  lgPanel('lgOlvido'); $id('ol_paso2').classList.add('hidden'); $id('ol_correo').value=$id('loginUsuario').value.indexOf('@')>0? $id('loginUsuario').value.trim() : '';
  $id('ol_local').classList.toggle('hidden', modoGoogle()); $id('ol_paso1').classList.toggle('hidden', !modoGoogle());
}
async function olvideCodigo(){
  const c=$id('ol_correo').value.trim().toLowerCase();
  if(!correoValido(c)) return lgMsg('Escribí tu correo.');
  lgMsg('Mandando el código…', true);
  try{
    const r=await llamar({accion:'codigo', correo:c});
    if(!r.ok) return lgMsg(r.error==='nocorreo'? 'Ese correo no está registrado en la clínica. Pedile al administrador que lo ponga en Médicos.' : 'No se pudo mandar el código: '+esc(r.error));
    $id('ol_paso2').classList.remove('hidden');
    lgMsg('Te mandamos un código de 6 números a <b>'+esc(c)+'</b>. Revisá tu correo (también en Spam).', true);
  }catch(e){ lgMsg('Sin internet. Probá otra vez cuando tengás conexión.'); }
}
async function olvideCambiar(){
  const c=$id('ol_correo').value.trim().toLowerCase(), cod=$id('ol_codigo').value.trim(), a=$id('ol_pin').value.trim();
  if(!/^\d{6}$/.test(cod)) return lgMsg('Escribí el código de 6 números que te llegó al correo.');
  if(!pinValido(a)) return lgMsg('La contraseña nueva tiene que tener al menos 4 letras o números.');
  if(a!==$id('ol_pin2').value.trim()) return lgMsg('Las dos contraseñas no son iguales.');
  await refrescarMedicosLogin();
  const m=buscarMedico(c); if(!m) return lgMsg('Ese correo no está registrado en la clínica.');
  try{
    const r=await llamar({accion:'nuevaClave', correo:c, codigo:cod, pin:await hashPin(m.id,a)});
    if(!r.ok) return lgMsg(r.error==='codigo'? 'El código no es correcto o ya venció (dura 30 minutos). Pedí otro.' : 'No se pudo: '+esc(r.error));
    ofrecerGuardarClave(c, a, m.nombre);
    setTimeout(()=>['ol_codigo','ol_pin','ol_pin2'].forEach(x=>$id(x).value=''), 400);
    lgPanel('lgEntrar'); $id('loginUsuario').value=c;
    lgMsg('Listo ✓ Ya podés entrar con tu contraseña nueva.', true);
  }catch(e){ lgMsg('Sin internet. Probá otra vez cuando tengás conexión.'); }
}

/* ---------- doctor nuevo: pide su acceso y el administrador lo aprueba ---------- */
async function pedirAcceso(){
  const v=k=>$id('n_'+k).value.trim();
  const nombre=v('nombre'), correo=v('correo').toLowerCase(), pin=v('pin');
  if(!nombre) return lgMsg('Escribí tu nombre como sale en el expediente.');
  if(!correoValido(correo)) return lgMsg('Escribí tu correo. Con ese correo vas a entrar.');
  if(!pinValido(pin)) return lgMsg('La contraseña tiene que tener al menos 4 letras o números.');
  if(pin!==v('pin2')) return lgMsg('Las dos contraseñas no son iguales.');
  if(modoGoogle()) await refrescarMedicosLogin();
  if(!correoLibre(correo)) return lgMsg('Ese correo ya está registrado. Si no te acordás de la contraseña, tocá "¿Olvidaste tu contraseña?".');
  const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  let usuario=norm(correo.split('@')[0]).replace(/[^a-z0-9]/g,'')||'doctor'; let n=2; const base=usuario; while(!usuarioLibre(usuario)) usuario=base+(n++);
  const m={id, nombre, usuario, correo, especialidad:v('esp'), codigo:v('cod'), tel:v('tel'), admin:false, activo:false, pendiente:true, pinHash:await hashPin(id,pin)};
  if(modoGoogle()){
    try{
      if($id('n_paso2').classList.contains('hidden')){
        lgMsg('Mandando el código a tu correo…', true);
        const r0=await llamar({accion:'verificar', correo});
        if(!r0.ok) return lgMsg(r0.error==='correo'? 'Ese correo ya está registrado.' : r0.error==='envio'? 'No se pudo mandar el correo. Revisá que esté bien escrito.' : 'No se pudo: '+esc(r0.error));
        $id('n_paso2').classList.remove('hidden'); $id('n_btn').textContent='Verificar y pedir mi acceso';
        return lgMsg('Te mandamos un código de 6 números a <b>'+esc(correo)+'</b>. Escribilo abajo (revisá también Spam).', true);
      }
      const cod=$id('n_codigo').value.trim();
      if(!/^\d{6}$/.test(cod)) return lgMsg('Escribí el código de 6 números que te llegó al correo.');
      const r=await llamar({accion:'solicitud', medico:m, codigo:cod});
      if(!r.ok) return lgMsg(r.error==='correo'? 'Ese correo ya está registrado.' : r.error==='codigo'? 'El código no es correcto o ya venció. Tocá "Volver" y pedí otro.' : 'No se pudo: '+esc(r.error));
    }catch(e){ return lgMsg('Sin internet. Probá otra vez cuando tengás conexión.'); }
  } else {
    FULL.medicos[id]=m; guardarFull();
  }
  ['nombre','esp','cod','tel','correo','pin','pin2','codigo'].forEach(k=>$id('n_'+k).value=''); $id('n_paso2').classList.add('hidden'); $id('n_btn').textContent='Pedir mi acceso';
  lgPanel('lgEntrar'); $id('loginUsuario').value=correo;
  lgMsg('Listo ✓ Tu solicitud llegó. Cuando el administrador de la clínica te apruebe, entrás con tu correo y tu contraseña.', true);
}

/* ---------- enlace para conectar otro aparato ---------- */
function codigoConexion(){ return btoa(unescape(encodeURIComponent(JSON.stringify({u:CFG.url, k:CFG.clave})))); }
function enlaceConexion(){ return location.origin+location.pathname+'#conectar='+codigoConexion(); }
function conectarConCodigo(txt, callado){
  txt=String(txt||'').trim(); const m=txt.match(/conectar=([^&\s]+)/); if(m) txt=decodeURIComponent(m[1]);
  let o=null; try{ o=JSON.parse(decodeURIComponent(escape(atob(txt)))); }catch(e){}
  if(!o || !o.u || !o.k){ if(!callado) alert('Ese código no es válido. Copiá el enlace completo que te mandó el administrador.'); return false; }
  CFG={url:o.u, clave:o.k}; guardarCFG();
  if(!callado){ toast('Aparato conectado a la clínica ✓'); arrancar(); }
  return true;
}

/* 📲 Conectar: por si acaso un teléfono no muestra lo mismo que la computadora.
   Arriba, al lado de la campana. Sale un cuadrito: el teléfono lo escanea y queda conectado
   a la base de datos de la clínica (después entra con su correo y contraseña; la sesión no pasa). */
function abrirConectar(){
  let ov=$id('conectarOv');
  if(!ov){ ov=document.createElement('div'); ov.id='conectarOv';
    ov.style.cssText='position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
    ov.innerHTML=`<div style="background:#fff;color:#1d2b2f;border-radius:18px;padding:20px;max-width:380px;width:100%;text-align:center;font-family:'Helvetica Neue',Arial,sans-serif">
      <div style="font-size:20px;font-weight:800;margin-bottom:6px">📲 Conectar el teléfono</div>
      <div style="font-size:15px;line-height:1.45">Escaneá este cuadrito con el teléfono.</div>
      <div id="conectarQR" style="width:220px;height:220px;margin:14px auto"></div>
      <div style="font-size:13.5px;line-height:1.45;color:#444">iPhone: dejá el dedo sobre <b>Chrome</b> → <b>Scan QR Code</b>.<br>Android: abrí la <b>cámara</b> y apuntá.<br>Después entrá con tu correo y contraseña.</div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="btn btn-secondary" style="flex:1" onclick="copiarTexto(enlaceConexion(),'Enlace copiado ✓')">📋 Copiar enlace</button>
        <button class="btn btn-primary" style="flex:1" onclick="$id('conectarOv').remove()">Listo</button></div></div>`;
    document.body.appendChild(ov); }
  const dibujar=()=>{ const b=$id('conectarQR'); if(!b) return; b.innerHTML=''; new QRCode(b,{text:enlaceConexion(),width:220,height:220,correctLevel:QRCode.CorrectLevel.L}); };
  if(window.QRCode) return dibujar();
  const sc=document.createElement('script'); sc.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  sc.onload=dibujar; sc.onerror=()=>{ const b=$id('conectarQR'); if(b){ b.style.height='auto'; b.textContent='Sin internet no sale el cuadrito: usá 📋 Copiar enlace.'; } };
  document.head.appendChild(sc);
}
(function(){ const av=$id('btnAvisos'); if(!av||$id('btnConectar')) return;
  const b=document.createElement('button'); b.id='btnConectar'; b.className='salir'; b.title='Conectar el teléfono'; b.textContent='📲 Conectar'; b.onclick=abrirConectar;
  av.parentNode.insertBefore(b, av); })();

/* ================= MÉDICOS (administrador) ================= */
let editMed=null;
function pintarMedicos(){
  const meds=medicosLista().sort((a,b)=>(b.admin?1:0)-(a.admin?1:0) || a.nombre.localeCompare(b.nombre));
  $id('listaMedicos').innerHTML = meds.map(m=>`<div class="med-item ${m.activo===false?'apagado':''}" onclick="editarMedico('${m.id}')">
      <div class="avatar">${esc(String(m.nombre||'?').replace(/^(dr|dra)\.?\s+/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</div>
      <div class="pinfo"><div class="pname">${esc(m.nombre)} ${m.admin?'<span class="tag-admin">Administrador</span>':''}${m.rol==='recepcion'?'<span class="tag-med">Recepción</span>':''} ${m.pendiente?'<span class="tag-off">Esperando aprobación — tocá para aprobar</span>':m.activo===false?'<span class="tag-off">Desactivado</span>':''}</div>
      <div class="pmeta">${esc(espDe(m))}${m.codigo?' · Cód. MINSA '+esc(m.codigo):''} · entra con: <b>${esc(correoDe(m)||usuarioDe(m))}</b></div></div>
      <div class="pexp">✏️</div></div>`).join('') || '<div class="muted">Todavía no hay médicos.</div>';
}
function tipoAcceso(rol){
  const rec=rol==='recepcion';
  $id('m_rol').value=rec?'recepcion':'medico';
  $id('cardMedicoForm').classList.toggle('es-recep', rec);
  $id('tipoMed').classList.toggle('on', !rec); $id('tipoRec').classList.toggle('on', rec);
  if(rec) $id('m_admin').value='0';
  $id('tipoAyuda').textContent = rec? 'La recepcionista entra con su correo y solo ve Citas: registra pacientes y les agenda cita con el doctor. No ve expedientes ni tiene pacientes a su cargo.' : 'El médico entra con su correo y ve sus pacientes y expedientes.';
  $id('m_guardar').textContent = rec? '💾 Guardar recepcionista' : '💾 Guardar médico';
  if(!editMed) $id('mTitulo').textContent = rec? 'Agregar recepcionista' : 'Agregar médico';
  document.querySelector('.tipo-acceso').classList.toggle('hidden', !!editMed);
  if(editMed) $id('tipoAyuda').innerHTML = rec? '🗂️ <b>Recepcionista</b>: solo ve Citas.' : '👨‍⚕️ <b>Médico</b>';
}
function limpiarMedico(){
  editMed=null; $id('m_admin').value='0'; ['nombre','esp','cod','usuario','pin','tel','correo'].forEach(k=>$id('m_'+k).value=''); $id('m_admin').value='0'; $id('m_rol').value='medico';
  $id('mTitulo').textContent='Agregar médico'; $id('m_pinLbl').textContent='Contraseña (mínimo 4)'; tipoAcceso('medico');
  $id('m_cancelar').classList.add('hidden'); $id('m_activo').classList.add('hidden'); $id('m_borrar').classList.add('hidden');
}
function editarMedico(id){
  const m=FULL.medicos[id]; if(!m) return; editMed=id;
  $id('m_nombre').value=m.nombre||''; $id('m_esp').value=m.especialidad||''; $id('m_cod').value=m.codigo||''; $id('m_usuario').value=usuarioDe(m);
  $id('m_tel').value=m.tel||''; $id('m_correo').value=m.correo||''; $id('m_pin').value=''; $id('m_admin').value=m.admin?'1':'0'; $id('m_rol').value=m.rol==='recepcion'?'recepcion':'medico';
  $id('mTitulo').textContent='Cambiar datos de '+m.nombre; $id('m_pinLbl').textContent='Contraseña nueva (dejar vacío para no cambiarla)'; tipoAcceso(m.rol);
  $id('m_cancelar').classList.remove('hidden');
  $id('m_borrar').classList.toggle('hidden', id===YO.id);
  const b=$id('m_activo'); b.classList.toggle('hidden', id===YO.id); b.textContent = m.pendiente? '✅ Aprobar su acceso' : m.activo===false? '✅ Volver a activar' : '⛔ Desactivar (ya no puede entrar)';
  $id('cardMedicoForm').scrollIntoView({behavior:'smooth'});
}
async function guardarMedico(){
  const nombre=$id('m_nombre').value.trim(), pin=$id('m_pin').value.trim();
  const correo=$id('m_correo').value.trim().toLowerCase();
  let usuario=norm($id('m_usuario').value.trim()).replace(/\s+/g,'');
  if(!nombre) return alert('Escribí el nombre del médico.');
  if(!correoValido(correo)) return alert('Escribí el correo del médico. Con ese correo entra a la app y recupera su contraseña.');
  if(!correoLibre(correo, editMed)) return alert('Ese correo ya lo tiene otro médico.');
  if(!usuario){ usuario=norm(correo.split('@')[0]).replace(/[^a-z0-9]/g,'')||'doctor'; let n=2, base=usuario; while(!usuarioLibre(usuario, editMed)) usuario=base+(n++); }
  if(!usuarioLibre(usuario, editMed)) return alert('Ese usuario ya lo tiene otro médico. Escribí otro.');
  if(!editMed && !pinValido(pin)) return alert('La contraseña tiene que tener al menos 4 letras o números.');
  if(pin && !pinValido(pin)) return alert('La contraseña tiene que tener al menos 4 letras o números.');
  const id=editMed || ('m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  const ant=FULL.medicos[id]||{};
  if(ant.admin && $id('m_admin').value!=='1' && id!==YO.id && !confirm(nombre+' es administrador(a). ¿Seguro que le querés QUITAR lo de administrador? (Si no, tocá Cancelar)')){ $id('m_admin').value='1'; return; }
  const m=Object.assign({}, ant, {id, nombre, usuario, especialidad:$id('m_esp').value.trim(), subespecialidad:$id('m_sub').value.trim(), titulo:$id('m_tit').value, codigo:$id('m_cod').value.trim(), tel:$id('m_tel').value.trim(), correo, admin:$id('m_admin').value==='1', rol:$id('m_rol').value, activo:ant.activo!==false});
  if(m.rol==='recepcion'){ m.admin=false; if(id===YO.id) return alert('El administrador no puede ser recepcionista.'); }
  if(id===YO.id) m.admin=true;   // el administrador no se puede quitar a sí mismo
  if(pin) m.pinHash=await hashPin(id,pin);
  FULL.medicos[id]=m; FULL.medPend[id]=Date.now();
  if(id===YO.id){ YO=Object.assign({}, m, {pinHash:YO.pinHash}); if(pin && !modoGoogle()){ YO.pinHash=m.pinHash; guardarSesion(); } actualizarMED(); pintarCabecera(); }
  registrar(editMed?'Cambió los datos del médico':'Agregó al médico', nombre);
  guardarFull(); if(modoGoogle()) sincronizar();
  toast(editMed?'Médico actualizado':'Médico agregado ✓ Ya puede entrar con su correo y contraseña');
  limpiarMedico(); pintarMedicos();
}
function borrarMedico(){
  const m=FULL.medicos[editMed]; if(!m || m.id===YO.id) return;
  if(!confirm('¿BORRAR a '+m.nombre+'?\n\nYa no va a aparecer en la lista ni va a poder entrar.\nSus pacientes, consultas y citas NO se borran: quedan para los administradores.')) return;
  m.eliminado=true; m.rol='eliminado'; m.activo=false; m.pendiente=false; m.admin=false; FULL.medPend[m.id]=Date.now();   // rol 'eliminado': también lo entiende el servidor viejo
  registrar('Borró a', m.nombre); guardarFull(); if(modoGoogle()) sincronizar();
  toast(m.nombre+' borrado'); limpiarMedico(); pintarMedicos();
}
function activarMedico(){
  const m=FULL.medicos[editMed]; if(!m) return;
  if(m.pendiente){
    m.pendiente=false; m.activo=true; FULL.medPend[m.id]=Date.now();
    registrar('Aprobó el acceso del médico', m.nombre); guardarFull(); if(modoGoogle()) sincronizar();
    toast('Aprobado ✓ '+m.nombre+' ya puede entrar con su correo'); limpiarMedico(); pintarMedicos(); return;
  }
  const apagar=m.activo!==false;
  if(apagar && !confirm('¿Desactivar a '+m.nombre+'? Ya no va a poder entrar. Sus pacientes no se borran (vos los seguís viendo).')) return;
  m.activo=!apagar; FULL.medPend[m.id]=Date.now();
  registrar(apagar?'Desactivó al médico':'Volvió a activar al médico', m.nombre);
  guardarFull(); if(modoGoogle()) sincronizar();
  limpiarMedico(); pintarMedicos();
}

/* ================= MI PERFIL ================= */
function pintarPerfil(){
  if(!YO) return;
  $id('perfilNombre').textContent=YO.nombre+(YO.especialidad?' · '+YO.especialidad:'')+(YO.codigo?' · Cód. MINSA '+YO.codigo:'');
  $id('pf_tel').value=YO.tel||''; $id('pf_correo').value=YO.correo||'';
  const f=firmaMed();
  $id('pf_firmaVer').innerHTML = f? '<img src="'+f.src+'" style="max-width:220px;max-height:80px;border:1px solid var(--line);border-radius:8px;background:#fff;padding:4px">' : '<span class="muted">Sin firma todavía.</span>';
}
function guardarPerfil(extra){
  const m=Object.assign({}, FULL.medicos[YO.id]||YO, {tel:$id('pf_tel').value.trim(), correo:$id('pf_correo').value.trim()}, extra||{});
  if(modoGoogle()) delete m.pinHash;
  if(extra && extra.pinHash) m.pinHash=extra.pinHash;
  FULL.medicos[YO.id]=m; FULL.medPend[YO.id]=Date.now();
  const ph=YO.pinHash;
  YO=Object.assign({}, m, {pinHash: (!modoGoogle() && m.pinHash)? m.pinHash : ph});
  guardarSesion(); actualizarMED(); guardarFull(); if(modoGoogle()) sincronizar();
  pintarPerfil();
}
function guardarMisDatos(){
  const c=$id('pf_correo').value.trim().toLowerCase();
  if(!correoValido(c)) return alert('Escribí bien tu correo (ej. nombre@gmail.com).');
  if(!correoLibre(c, YO.id)) return alert('Ese correo ya lo tiene otro médico.');
  $id('pf_correo').value=c; guardarPerfil(); toast('Tus datos se guardaron ✓');
}
async function cambiarMiClave(){
  const a=$id('pf_pin').value.trim(), b=$id('pf_pin2').value.trim();
  if(!pinValido(a)) return alert('La contraseña tiene que tener al menos 4 letras o números.');
  if(a!==b) return alert('Las dos contraseñas no son iguales.');
  guardarPerfil({pinHash:await hashPin(YO.id,a)});
  ofrecerGuardarClave(YO.correo||usuarioDe(YO), a, YO.nombre);
  setTimeout(()=>{ $id('pf_pin').value=''; $id('pf_pin2').value=''; }, 400);
  registrar('Cambió su contraseña');
  toast('Contraseña cambiada ✓');
}
function subirFirma(ev){
  const f=ev.target.files && ev.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    const img=new Image();
    img.onload=()=>{
      const w=Math.min(500, img.width), h=Math.round(img.height*w/img.width);
      const c=document.createElement('canvas'); c.width=w; c.height=h;
      const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,w,h); x.drawImage(img,0,0,w,h);
      let src=c.toDataURL('image/jpeg',0.8);
      if(src.length>38000) src=c.toDataURL('image/jpeg',0.5);
      guardarPerfil({firma:{src, w, h}}); toast('Firma guardada ✓ Sale en tus PDF');
    };
    img.src=r.result;
  };
  r.readAsDataURL(f); ev.target.value='';
}
function quitarFirma(){ if(!confirm('¿Quitar tu firma de los PDF?')) return; guardarPerfil({firma:null}); }

/* ================= ACTIVIDAD (administrador) ================= */
function horaBonitaAct(t){ const d=new Date(t); return d.toLocaleDateString('es-NI',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('es-NI',{hour:'2-digit',minute:'2-digit'}); }
function ultimoAcceso(id){
  let t=Number((FULL.accesos||{})[id])||0;
  const a=FULL.actividad.find(x=>x.m===id); if(a && a.t>t) t=a.t;
  return t;
}
function pintarResumen(){
  const hoy=new Date(); hoy.setHours(0,0,0,0);
  const vivos=FULL.patients.filter(p=>!p.borrado);
  $id('resumenMedicos').innerHTML = medicosLista().map(m=>{
    if(m.rol==='recepcion'){
      let ag=0, agHoy=0; vivos.forEach(p=>(p.citas||[]).forEach(c=>{ if(c.creadoPor===m.id){ ag++; if(new Date(c.mod||0)>=hoy) agHoy++; } }));
      const u0=ultimoAcceso(m.id);
      return `<div class="res-card"><div class="res-n">${esc(m.nombre)} <span class="tag-med">Recepción</span>${m.activo===false?' <span class="tag-off">Desactivado</span>':''}</div><div class="res-e">Agenda citas</div>
        <div class="res-nums"><div><b>${ag}</b>citas agendadas</div><div><b>${agHoy}</b>hoy</div></div><div class="res-u">Última vez que entró: <b>${u0?horaBonitaAct(u0):'nunca'}</b></div></div>`;
    }
    const pac=vivos.filter(p=>p.medicoId===m.id).length;
    let con=0, conHoy=0;
    vivos.forEach(p=>(p.encuentros||[]).forEach(e=>{ if(e.medicoId===m.id){ con++; if(new Date(e.fecha)>=hoy) conHoy++; } }));
    const u=ultimoAcceso(m.id);
    return `<div class="res-card" onclick="verPacientesDe('${m.id}')">
      <div class="res-n">${esc(m.nombre)}${m.activo===false?' <span class="tag-off">Desactivado</span>':''}</div>
      <div class="res-e">${esc(espDe(m))}</div>
      <div class="res-nums"><div><b>${pac}</b>pacientes</div><div><b>${con}</b>consultas</div><div><b>${conHoy}</b>hoy</div></div>
      <div class="res-u">Última vez que entró: <b>${u?horaBonitaAct(u):'nunca'}</b></div></div>`;
  }).join('');
}
function pintarActividad(){
  const sel=$id('actFiltro'), v=sel.value||'todos';
  sel.innerHTML='<option value="todos">Todos los médicos</option>'+medicosLista().map(m=>`<option value="${esc(m.id)}">${esc(m.nombre)}</option>`).join('');
  sel.value=[...sel.options].some(o=>o.value===v)? v : 'todos';
  const lista=FULL.actividad.filter(a=>sel.value==='todos' || a.m===sel.value).slice(0,300);
  $id('listaActividad').innerHTML = lista.map(a=>`<div class="act-item"><span class="act-t">${horaBonitaAct(a.t)}</span> <b>${esc(nombreMedico(a.m))}</b> ${esc(a.a)} ${esc(a.d||'')}</div>`).join('')
    || '<div class="muted">Todavía no hay actividad.</div>';
}
function verPacientesDe(id){ showView('pacientes'); $id('filtroMedico').value=id; renderPatients($id('searchBox').value); }
function prepararFiltroMedico(){
  const sel=$id('filtroMedico'); if(!sel || !YO || !YO.admin) return;
  const v=sel.value||'todos';
  sel.innerHTML='<option value="todos">👥 Pacientes de todos los médicos</option>'+medicosLista().map(m=>`<option value="${esc(m.id)}">Pacientes de ${esc(m.nombre)}</option>`).join('');
  sel.value=[...sel.options].some(o=>o.value===v)? v : 'todos';
}

/* ---------- compartir un expediente con otro médico ---------- */
function puedeCompartir(p){ return !!YO && (YO.admin || !p || p.medicoId===YO.id); }
function pintarCompartir(p){
  const box=$id('f_compartirBox'); if(!box) return;
  const dueno=(p&&p.medicoId)||YO.id;
  const otros=doctores().filter(m=>m.id!==dueno);
  box.classList.toggle('hidden', !puedeCompartir(p) || !otros.length);
  $id('f_compartir').innerHTML=otros.map(m=>`<label class="chk"><input type="checkbox" value="${esc(m.id)}" ${((p&&p.compartidos)||[]).indexOf(m.id)>=0?'checked':''}> ${esc(m.nombre)} <span class="muted">${esc(m.especialidad||'')}</span></label>`).join('');
}
function leerCompartir(){ return [...document.querySelectorAll('#f_compartir input:checked')].map(x=>x.value); }

/* ================= CONECTAR LA CLÍNICA A GOOGLE ================= */
function codigoGoogleClinica(clave){ return $id('gasClinica').textContent.replace('__CLAVE__', clave).trim(); }
function pintarGoogle(){
  const el=$id('googleClinica'); if(!el || !YO) return;
  if(modoGoogle()){
    el.innerHTML = `<div class="alert alert-info" style="font-size:13px">✅ <b>Conectada.</b> Todo se guarda en la base de datos de la clínica.</div>`
      + (YO.admin? `<button class="btn btn-secondary btn-sm" onclick="copiarTexto(codigoGoogleClinica(CFG.clave),'Código copiado ✓')">📋 Copiar código del servidor</button> ` : '')
      + `<button class="btn btn-ghost btn-sm" onclick="sincronizar().then(ok=>toast(ok?'Todo al día ✓':'No se pudo conectar'))">🔄 Revisar ahora</button>`
      + (YO.admin? ` <button class="btn btn-ghost btn-sm" onclick="desconectarClinica()">Desconectar este aparato</button>` : '')
;
    return;
  }
  if(!YO.admin){ el.innerHTML='<div class="muted">Esta clínica todavía guarda solo en este aparato. El administrador la puede conectar a Google.</div>'; return; }
  if(!CFG.claveNueva){ CFG.claveNueva=Array.from(crypto.getRandomValues(new Uint8Array(18))).map(b=>b.toString(16).padStart(2,'0')).join(''); guardarCFG(); }
  el.innerHTML = `<div class="sub">Gratis. Así cada doctor entra desde su teléfono o computadora y todo queda guardado en el Google de la clínica. Se hace <b>una sola vez</b>, mejor en la computadora.</div>
    <ol class="auto-pasos">
      <li><button class="btn btn-primary btn-sm" onclick="copiarTexto(codigoGoogleClinica(CFG.claveNueva),'Código copiado ✓ Ahora pegalo en Google')">📋 Copiar código</button></li>
      <li>Abrí <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener"><b>script.google.com</b></a> con la cuenta de Google <b>de la clínica</b>. Borrá lo que aparece y <b>pegá</b> el código. Tocá 💾 Guardar.</li>
      <li>Arriba, al lado de <b>▶ Ejecutar</b>, elegí <b>instalar</b> y tocá <b>▶ Ejecutar</b>. Google pide permiso: <b>Revisar permisos</b> → la cuenta de la clínica → <b>Configuración avanzada</b> → <b>Ir a … (no seguro)</b> → <b>Permitir</b>. (Dice "no seguro" solo porque el programa es de la clínica y Google no lo revisó.)</li>
      <li>Arriba a la derecha: <b>Implementar → Nueva implementación</b>. En el engranaje elegí <b>Aplicación web</b>. "Ejecutar como": <b>Yo</b>. "Quién tiene acceso": <b>Cualquier usuario</b>. Tocá <b>Implementar</b>.</li>
      <li>Copiá la <b>URL de la aplicación web</b> (termina en /exec) y pegala aquí:</li>
    </ol>
    <input id="g_url" placeholder="https://script.google.com/macros/s/…/exec">
    <button class="btn btn-primary" style="margin-top:8px" onclick="conectarClinica()">Conectar y subir los expedientes</button>`;
}
async function conectarClinica(){
  let u=($id('g_url').value||'').trim().replace(/\?.*$/,'').replace(/\/dev$/,'/exec');
  if(!/^https:\/\/script\.google(usercontent)?\.com\/.*\/macros\/s\//.test(u) && !/^https:\/\/script\.google\.com\/macros\/s\//.test(u)) return alert('Ese no parece el enlace correcto. Tiene que empezar con https://script.google.com/macros/s/ y terminar en /exec');
  const viejo=Object.assign({}, CFG);
  CFG={url:u, clave:viejo.claveNueva};
  toast('Conectando con Google…');
  try{
    const r=await llamar({accion:'inicial', medicos:medicosLista(), pacientes:FULL.patients, actividad:FULL.actividad.slice(0,1000).reverse()});
    if(!r.ok){ CFG=viejo; return alert(r.error==='clave'? 'Google no reconoce el código. Copiá el código otra vez, reemplazalo en Google y hacé una implementación nueva.' : 'Google respondió: '+r.error); }
    guardarCFG();
    FULL.since={}; FULL.actPend=[]; FULL.medPend={}; FULL.pend={}; FULL.hashes[YO.id]=YO.pinHash;
    if(r.ya){ FULL.patients.forEach(p=>FULL.pend[p.id]=Date.now()); }
    guardarFull(); guardarSesion();
    await sincronizar();
    pintarGoogle(); pintarEstado();
    alert(r.ya? 'Listo ✓ Este aparato se unió al Google de la clínica.' : 'Listo ✓ La clínica quedó guardada en Google.\n\nÚltimo paso: tocá "Copiar para Claude" y pegáselo a Claude.');
  }catch(e){ CFG=viejo; alert('No se pudo conectar con Google. Revisá que el enlace termine en /exec y que en "Quién tiene acceso" diga "Cualquier usuario".'); }
}
function desconectarClinica(){
  if(!confirm('¿Desconectar este aparato del Google de la clínica? Los datos siguen en Google; aquí queda lo que ya tenías.')) return;
  CFG={}; guardarCFG(); pintarGoogle(); pintarEstado();
}

/* ================= ENGANCHES A LA APP DEL EXPEDIENTE ================= */
const _showViewOrig=showView;
showView=function(v){
  if(!YO) return;
  if((v==='medicos'||v==='actividad') && !YO.admin) v='pacientes';
  if(v==='mensajes') v='ajustes';
  if(esRecep() && !['citas','ajustes','avisos','perfil','equipo'].includes(v)) v='citas';
  _showViewOrig(v);
  if(v==='medicos'){ pintarMedicos(); limpiarMedico(); }
  if(v==='actividad'){ pintarResumen(); pintarActividad(); if(modoGoogle()) sincronizar(); }
  if(v==='ajustes'){ pintarPerfil(); pintarGoogle(); pintarSMS(); }
  if(v==='pacientes') prepararFiltroMedico();
};
const _renderPatientsOrig=renderPatients;
renderPatients=function(f){ prepararFiltroMedico(); return _renderPatientsOrig(f); };
const VISTO={};
const _abrirDetalleOrig=abrirDetalle;
abrirDetalle=function(id){
  if(esRecep()) return toast('La recepción no abre expedientes. Solo agenda citas.');
  const p=getPatient(id);
  if(p && (!VISTO[id] || Date.now()-VISTO[id]>30*60000)){ VISTO[id]=Date.now(); registrar('Vio el expediente de', p.nombre); }
  return _abrirDetalleOrig(id);
};
function refrescarPantalla(){
  const act=(document.querySelector('.view.active')||{}).id||'';
  if(act==='view-pacientes') _renderPatientsOrig($id('searchBox').value);
  if(act==='view-detalle' && currentPatientId){
    if(getPatient(currentPatientId)) _abrirDetalleOrig(currentPatientId); else showView('pacientes');
  }
  if(act==='view-citas'){ try{ renderCitas(); }catch(e){} }
  if(act==='view-medicos') pintarMedicos();
  if(act==='view-actividad'){ pintarResumen(); pintarActividad(); }
  try{ renderCitasBanner(); }catch(e){}
  refreshStats();
}
const _goNuevoOrig=goNuevo;
goNuevo=function(){ const r=_goNuevoOrig(); pintarCompartir(null); return r; };
const _editarPacienteOrig=editarPaciente;
editarPaciente=function(){ const r=_editarPacienteOrig(); pintarCompartir(getPatient(editingPatientId||currentPatientId)); return r; };
const _readPatientFormOrig=readPatientForm;
readPatientForm=function(){
  const d=_readPatientFormOrig();
  const p=editingPatientId? getPatient(editingPatientId) : null;
  if(puedeCompartir(p) && !$id('f_compartirBox').classList.contains('hidden')) d.compartidos=leerCompartir();
  return d;
};
const _eliminarOrig=eliminarPaciente;
eliminarPaciente=function(){
  const p=getPatient(currentPatientId);
  if(p && !YO.admin) return alert('Solo los administradores pueden eliminar pacientes.');
  return _eliminarOrig();
};
const _editarEncOrig=editarEncuentro;
editarEncuentro=function(id){
  const p=getPatient(currentPatientId); const e=p && (p.encuentros||[]).find(x=>x.id===id);
  if(e && e.medicoId && e.medicoId!==YO.id && !YO.admin) return alert('Esta consulta la hizo '+(e.medicoNombre||nombreMedico(e.medicoId))+'. Solo ese médico la puede cambiar. Podés hacer una consulta nueva.');
  return _editarEncOrig(id);
};
// Recordatorios automáticos de citas: desde el aparato del administrador o de la recepción (ven todas las citas)
autoActivo=function(){ return !!(YO && (YO.admin || esRecep()) && DB.auto && DB.auto.url); };

/* ================= CITAS DE LA CLÍNICA ================= */
function guardarSMS(){
  const u=$id('sms_u').value.trim(), p=$id('sms_p').value.trim();
  if(!u||!p) return alert('Escribí el usuario y la contraseña que salen en la app SMS Gateway del teléfono de la clínica.');
  FULL.smsPend={u,p}; guardarFull(); $id('sms_p').value='';
  registrar('Activó los mensajes de texto automáticos'); toast('Guardando…'); sincronizar().then(()=>pintarSMS());
}
function quitarSMS(){ if(!confirm('¿Apagar los mensajes de texto automáticos?')) return; FULL.smsPend={quitar:true}; guardarFull(); sincronizar().then(()=>pintarSMS()); }
function probarSMS2(){
  const t=$id('sms_tel').value.trim(); if(!t) return alert('Escribí tu número para mandarte un mensaje de prueba.');
  FULL.smsPruebaTel=t; guardarFull(); toast('Mandando mensaje de prueba…'); sincronizar();
}
function avisoPruebaSMS(r){
  alert(r.ok? '📨 El servicio recibió el mensaje de prueba. Solo funciona si te llega al celular en unos minutos. Si no te llega, revisá el saldo y el internet del teléfono de la clínica.' :
    r.code===401? '❌ El usuario o la contraseña de SMS Gateway no son correctos. Copialos otra vez de la app del teléfono.' :
    r.code===0? '❌ Primero guardá el usuario y la contraseña de SMS Gateway.' :
    '❌ No salió (código '+r.code+'). Revisá que en el teléfono de la clínica la app SMS Gateway esté abierta, con "Cloud server" encendido y con internet.');
}
function pintarSMS(){
  const el=$id('smsCard'); if(!el) return;
  el.classList.toggle('hidden', !(YO && (YO.admin || esRecep()) && modoGoogle()));
  const est=$id('smsEstado'); if(est) est.innerHTML = FULL.smsActivo && FULL.smsMal? '<div class="alert alert-warn" style="font-size:13px">⚠️ <b>Los mensajes NO están saliendo:</b> '+esc(FULL.smsMal)+' <a href="#" onclick="quitarSMS();return false">Desconectar</a></div>' : FULL.smsActivo? '<div class="alert alert-info" style="font-size:13px">✅ <b>Teléfono conectado.</b> Los mensajes salen solos: al agendar, 7 días antes y 1 día antes. <a href="#" onclick="quitarSMS();return false">Desconectar</a></div>' : '<div class="alert alert-warn" style="font-size:13px">⏳ <b>Todavía no conectado:</b> hasta que lo conectés, no sale ningún mensaje de texto.</div>';
}
function pintarAvisoRec(){
  pintarSMS();
  const el=$id('estadoMensajes'); if(!el) return;
  const g=modoGoogle();
  el.innerHTML=`<div class="est-linea">📧 <span><b>Correos a pacientes:</b> ${g?'✅ funcionando solos':'⏳ se activan con la base de datos de la clínica'}</span></div>
    <div class="est-linea">📱 <span><b>Mensajes de texto:</b> ${FULL.smsActivo&&FULL.smsMal?'⚠️ NO están saliendo: '+esc(FULL.smsMal):FULL.smsActivo?'✅ funcionando solos':'⏳ todavía no activados (falta el teléfono Android)'}</span></div>
    <div class="est-linea">💬 <span><b>WhatsApp / SMS a mano:</b> ✅ botones en cada cita</span></div>`;
}
function doctores(){ return medicosLista().filter(m=>m.rol!=='recepcion' && m.activo!==false && !m.pendiente).sort((a,b)=>a.nombre.localeCompare(b.nombre)); }
function medicoDeCita(x){ return x.c.medicoId || x.p.medicoId; }
function pintarSelectDoctores(){
  const sel=$id('cita_medico'); if(!sel || !YO) return;
  const v=sel.value;
  sel.innerHTML='<option value="">— Elegí el doctor —</option>'+doctores().map(m=>`<option value="${esc(m.id)}">${esc(m.nombre)}${m.especialidad?' · '+esc(m.especialidad):''}</option>`).join('');
  if([...sel.options].some(o=>o.value===v && v)) sel.value=v; else if(!esRecep() && doctores().some(m=>m.id===YO.id)) sel.value=YO.id;
  const fil=$id('cita_filtro'), fv=fil.value;
  fil.innerHTML='<option value="todos">Citas de todos los doctores</option>'+doctores().map(m=>`<option value="${esc(m.id)}">Citas de ${esc(m.nombre)}</option>`).join('');
  if([...fil.options].some(o=>o.value===fv && fv)) fil.value=fv; else fil.value=(!esRecep() && !YO.admin)? YO.id : 'todos';
  if(![...fil.options].some(o=>o.value===fil.value)) fil.value='todos';
}
let _filtrarCitas=false, CAL_MES=null, CAL_DIA=null;
const _todasOrig=todasLasCitas;
todasLasCitas=function(){
  const l=_todasOrig(); if(!_filtrarCitas) return l;
  const v=($id('cita_filtro')||{}).value||'todos';
  return l.filter(x=>(v==='todos' || medicoDeCita(x)===v) && (!CAL_DIA || x.c.fecha===CAL_DIA));
};
const _renderCitasOrig=renderCitas;
renderCitas=function(){
  pintarSelectDoctores(); pintarCalendario(); pintarAvisoRec();
  _filtrarCitas=true; try{ return _renderCitasOrig(); } finally{ _filtrarCitas=false; }
};
const _bannerOrig=renderCitasBanner;
renderCitasBanner=function(){ pintarSelectDoctores(); const d=CAL_DIA; CAL_DIA=null; _filtrarCitas=true; try{ return _bannerOrig(); } finally{ _filtrarCitas=false; CAL_DIA=d; } };
const _citaItemOrig=citaItemHTML;
citaItemHTML=function(x,v){
  const m=FULL.medicos[medicoDeCita(x)];
  return _citaItemOrig(x,v).replace('<div class="cita-btns">', `<div class="cita-meta">🩺 Con <b>${esc(m?m.nombre:'—')}</b></div><div class="cita-btns">`);
};
const _guardarCitaOrig=guardarCita;
guardarCita=function(){
  const med=$id('cita_medico').value;
  if(!med){ toast('Elegí con qué doctor es la cita'); return; }
  CITA_MED=med; try{ return _guardarCitaOrig(); } finally{ CITA_MED=null; }
};
const _editarCitaOrig=editarCita;
editarCita=function(pid,cid){
  const r=_editarCitaOrig(pid,cid);
  const {p,c}=findCita(pid,cid); if(c) $id('cita_medico').value=c.medicoId||(p&&p.medicoId)||'';
  return r;
};
function calCambiarMes(n){ const d=new Date(CAL_MES+'-01T12:00'); d.setMonth(d.getMonth()+n); CAL_MES=isoLocal(d).slice(0,7); renderCitas(); }
function calElegir(dia){ CAL_DIA = CAL_DIA===dia? null : dia; if(CAL_DIA) $id('cita_fecha').value=CAL_DIA; renderCitas(); }
function pintarCalendario(){
  const box=$id('calCitas'); if(!box) return;
  if(!CAL_MES) CAL_MES=hoyLocal().slice(0,7);
  _filtrarCitas=true; const d0=CAL_DIA; CAL_DIA=null; const lista=citasPendientes(); CAL_DIA=d0; _filtrarCitas=false;
  const cuenta={}; lista.forEach(x=>cuenta[x.c.fecha]=(cuenta[x.c.fecha]||0)+1);
  const [y,mo]=CAL_MES.split('-').map(Number), primero=new Date(y,mo-1,1), dias=new Date(y,mo,0).getDate();
  const blancos=(primero.getDay()+6)%7, hoy=hoyLocal();
  let h=`<div class="cal-top"><button class="btn btn-ghost btn-sm" onclick="calCambiarMes(-1)">‹</button><b>${primero.toLocaleDateString('es-NI',{month:'long',year:'numeric'})}</b><button class="btn btn-ghost btn-sm" onclick="calCambiarMes(1)">›</button></div>
    <div class="cal-grid">${['L','M','M','J','V','S','D'].map(x=>`<div class="cal-h">${x}</div>`).join('')}${'<div></div>'.repeat(blancos)}`;
  for(let d=1; d<=dias; d++){
    const iso=CAL_MES+'-'+String(d).padStart(2,'0'), n=cuenta[iso]||0;
    h+=`<div class="cal-d${iso===hoy?' hoy':''}${iso===CAL_DIA?' sel':''}${n?' con':''}" onclick="calElegir('${iso}')">${d}${n?`<span>${n}</span>`:''}</div>`;
  }
  h+='</div>'+(CAL_DIA? `<div class="cal-pie">Viendo solo el <b>${esc(diaSemana(CAL_DIA))} ${esc(fmtDate(CAL_DIA))}</b> · <a href="#" onclick="calElegir(CAL_DIA);return false">ver todas</a></div>` : '<div class="cal-pie muted">Tocá un día para ver sus citas.</div>');
  box.innerHTML=h;
}
/* paciente nuevo desde la cita (lo usa la recepción) */
function nuevoPacienteCita(){ $id('cpForm').classList.toggle('hidden'); $id('cp_nombre').focus(); }
function guardarPacienteCita(){
  const v=k=>$id('cp_'+k).value.trim();
  const med=$id('cita_medico').value;
  if(!v('nombre')) return toast('Escribí el nombre completo');
  if(!med) return toast('Primero elegí con qué doctor es la cita');
  if(v('cedula')){ const dup=FULL.patients.find(p=>!p.borrado && norm(p.cedula)===norm(v('cedula'))); if(dup && !confirm('Ya existe un paciente con esa cédula: '+dup.nombre+'. ¿Crear otro de todas formas?')) return; }
  let edad=''; if(v('fnac')){ const b=new Date(v('fnac')+'T12:00'), n=new Date(); let e=n.getFullYear()-b.getFullYear(); const m=n.getMonth()-b.getMonth(); if(m<0||(m===0&&n.getDate()<b.getDate())) e--; edad=e>=0?String(e):''; }
  const now=new Date().toISOString();
  const p={id:uid(), expediente:genExpediente(v('cedula')), creado:now, modificado:now, encuentros:[], citas:[],
    nombre:v('nombre'), cedula:v('cedula'), fnac:v('fnac'), edad, sexo:$id('cp_sexo').value, civil:'', ocupacion:'', procedencia:'',
    telefono:v('tel'), correo:v('correo'), direccion:v('dir'), app:'', apnp:'', afam:'', aqx:'', ago:'', alergias:'', medicoId:med, compartidos:[]};
  DB.patients.push(p); saveDB(DB);
  ['nombre','cedula','fnac','tel','correo','dir'].forEach(k=>$id('cp_'+k).value=''); $id('cp_sexo').value='';
  $id('cpForm').classList.add('hidden');
  elegirPacienteCita(p.id); toast('Paciente registrado (Exp. '+p.expediente+'). Ahora poné la fecha y la hora.');
  $id('cita_fecha').focus();
}
window.addEventListener('online', ()=>{ if(YO) sincronizar(); });
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && YO && modoGoogle()) sincronizar(); });
setInterval(()=>{ if(YO && modoGoogle() && document.visibilityState==='visible') sincronizar(); }, 120000);
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
/* 👁 ver la contraseña mientras se escribe */
function ojitos(){
  document.querySelectorAll('input[type=password]').forEach(inp=>{
    if(inp.dataset.ojo) return; inp.dataset.ojo='1';
    const w=document.createElement('span'); w.className='pw-wrap'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    const b=document.createElement('button'); b.type='button'; b.className='pw-ojo'; b.textContent='👁'; b.title='Ver contraseña';
    b.onclick=()=>{ const ver=inp.type==='password'; inp.type=ver?'text':'password'; b.textContent=ver?'🙈':'👁'; b.title=ver?'Ocultar contraseña':'Ver contraseña'; };
    w.appendChild(b);
  });
}
ojitos();
arrancar();
