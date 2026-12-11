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
