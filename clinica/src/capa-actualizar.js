/* ================= LA APP SE ACTUALIZA SOLA =================
   Cada pocos minutos (y al volver a la app) se fija si hay versión nueva publicada.
   Si la hay, se recarga sola en un momento seguro: nunca con un formulario a medio llenar. */
let VERSION_NUEVA=null;
async function buscarVersion(){
  if(!window.APP_VER || VERSION_NUEVA) return;
  try{
    const r=await fetch('version.json?t='+Date.now(), {cache:'no-store'}); if(!r.ok) return;
    const v=(await r.json()).v;
    if(v && v!==window.APP_VER){
      // si ya se recargó para esta versión y GitHub todavía da la anterior, no insistir hasta más tarde
      let t={}; try{ t=JSON.parse(sessionStorage.getItem('intentoVersion')||'{}'); }catch(e){}
      if(t.v===v && Date.now()-t.t<10*60000) return;
      VERSION_NUEVA=v; intentarActualizar();
    }
  }catch(e){}
}
function momentoSeguro(){
  if(!YO) return true;                                   // en la pantalla de entrar no hay nada que perder
  if(sincronizando) return false;
  const ov=$id('toolOverlay'); if(ov && !ov.classList.contains('hidden')) return false;   // herramienta abierta
  const fi=$id('equipoFicha'); if(fi && !fi.classList.contains('hidden')) return true;
  const act=(document.querySelector('.view.active')||{}).id||'';
  if(['view-pacientes','view-detalle','view-reportes','view-equipo','view-avisos','view-actividad'].includes(act)) return true;
  if(act==='view-citas'){ return !citaPacienteId && !$id('cita_fecha').value && !$id('cita_motivo').value && $id('cpForm').classList.contains('hidden'); }
  return false;                                          // nuevo expediente, consulta, perfil, médicos, etc.: se espera
}
function aplicarVersion(){
  try{ guardarFull(); }catch(e){}
  try{ sessionStorage.setItem('recienActualizada','1'); }catch(e){}
  try{ sessionStorage.setItem('intentoVersion', JSON.stringify({v:VERSION_NUEVA, t:Date.now()})); }catch(e){}
  location.replace(location.pathname+'?v='+VERSION_NUEVA+location.hash);
}
function intentarActualizar(){
  if(!VERSION_NUEVA) return;
  if(momentoSeguro()) return aplicarVersion();
  // si está trabajando, solo se avisa; se actualiza sola cuando termine
  let a=$id('avisoVersion');
  if(!a){ a=document.createElement('div'); a.id='avisoVersion'; a.className='aviso-version';
    a.innerHTML='✨ Hay mejoras nuevas en la app. Se actualiza sola cuando termines lo que estás haciendo. <button type="button" onclick="aplicarVersion()">Actualizar ahora</button>';
    document.body.appendChild(a); }
}
setInterval(()=>{ buscarVersion(); intentarActualizar(); }, 3*60000);
setInterval(intentarActualizar, 20000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) buscarVersion(); else if(VERSION_NUEVA && momentoSeguro()) aplicarVersion(); });
setTimeout(buscarVersion, 8000);
try{ if(sessionStorage.getItem('recienActualizada')){ sessionStorage.removeItem('recienActualizada'); setTimeout(()=>toast('✨ App actualizada'), 1500); } }catch(e){}
(function(){ const st=document.createElement('style');
  st.textContent='.aviso-version{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:950;background:#0d4d8f;color:#fff;padding:10px 14px;border-radius:14px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);font:600 13px "Helvetica Neue",Arial,sans-serif;max-width:92vw;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.aviso-version button{border:0;background:#fff;color:#0d4d8f;border-radius:10px;padding:6px 10px;font:700 12.5px inherit;cursor:pointer}';
  document.head.appendChild(st); })();

/* ---- botón 🔄 Actualizar arriba, junto a Mi perfil ---- */
function actualizarAhora(){
  if(YO && !momentoSeguro() && !confirm('Estás llenando algo. Si actualizás ahora, se puede perder lo que no hayas guardado.\n\n¿Actualizar de todas formas?')) return;
  try{ guardarFull(); }catch(e){}
  const b=$id('btnActualizarArriba'); if(b){ b.disabled=true; b.innerHTML='⏳<span class="act-txt"> Actualizando…</span>'; }
  const ps=[];
  try{ if(navigator.serviceWorker && navigator.serviceWorker.getRegistration) ps.push(navigator.serviceWorker.getRegistration().then(r=>r&&r.unregister())); }catch(e){}
  try{ if(window.caches) ps.push(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('clinica-')===0).map(k=>caches.delete(k))))); }catch(e){}
  let hecho=false; const fin=()=>{ if(hecho) return; hecho=true; try{ sessionStorage.setItem('recienActualizada','1'); }catch(e){} location.replace(location.pathname+'?act='+Date.now()+location.hash); };
  Promise.all(ps).then(fin, fin); setTimeout(fin, 3000);
}
(function(){
  const perfil=$id('btnPerfil'); if(!perfil || $id('btnActualizarArriba')) return;
  const b=document.createElement('button'); b.type='button'; b.id='btnActualizarArriba'; b.className='btn-act-arriba'; b.title='Actualizar la app';
  b.innerHTML='🔄<span class="act-txt"> Actualizar</span>'; b.onclick=actualizarAhora;
  perfil.parentNode.insertBefore(b, perfil);
  const st=document.createElement('style');
  st.textContent='.btn-act-arriba{background:rgba(255,255,255,.12);color:#fff;border:1.5px solid rgba(255,255,255,.35);border-radius:999px;padding:6px 12px;margin-left:10px;font:700 13px "Helvetica Neue",Arial,sans-serif;cursor:pointer;white-space:nowrap;flex:none}.btn-act-arriba:hover{background:rgba(255,255,255,.22)}@media(max-width:600px){.btn-act-arriba .act-txt,#btnConectar .act-txt{display:none}.btn-act-arriba{padding:5px 9px;margin-left:6px}}@media(max-width:480px){.topbar{gap:0;padding-left:8px!important;padding-right:8px!important}.btn-act-arriba{padding:4px 7px;margin-left:4px;font-size:12px}.topbar .btn-perfil{margin-left:5px!important}.topbar .salir{margin-left:5px!important;padding:5px 7px!important}.topbar .logo{padding:3px 6px!important}.topbar .logo img{height:27px!important}}';
  document.head.appendChild(st);
})();

/* ---- la barra de arriba (logo, Mi perfil…) y las pestañas quedan fijas al bajar ---- */
(function(){
  const top=document.querySelector('.topbar'), nav=document.querySelector('nav.nav');
  if(!top || !nav || $id('cabeceraFija')) return;
  const w=document.createElement('div'); w.id='cabeceraFija';
  top.parentNode.insertBefore(w, top); w.appendChild(top); w.appendChild(nav);
  const st=document.createElement('style');
  st.textContent='#cabeceraFija{position:sticky;top:0;z-index:600;box-shadow:0 4px 14px -8px rgba(0,0,0,.45)}body.sin-sesion #cabeceraFija{position:static}';
  document.head.appendChild(st);
})();
(function(){ const c=$id('btnConectar'); if(c && !c.querySelector('.act-txt')){ c.innerHTML='📲<span class="act-txt"> Conectar</span>'; c.style.whiteSpace='nowrap'; } })();
