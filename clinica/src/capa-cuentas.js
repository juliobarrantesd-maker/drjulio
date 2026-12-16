/* ================= CAMBIAR DE CUENTA (solo el Dr. Julio y sus cuentas de prueba) =================
   Como en Facebook: el aparato recuerda su cuenta y las de prueba (correo juliobd1994@icloud.com)
   y se pasa de una a otra sin salir ni escribir la contraseña. A nadie más le aparece. */
const CUENTA_DUENO='drjuliobarrantesduarte@gmail.com', CL_CUENTAS='clin_cuentas_dueno';
function esCuentaDueno(m){ const c=correoDe(m); return c===CUENTA_DUENO || c===CORREO_PRUEBAS; }
function cuentasGuardadas(){ try{ return JSON.parse(localStorage.getItem(CL_CUENTAS)||'[]'); }catch(e){ return []; } }
function guardarCuentas(l){ try{ localStorage.setItem(CL_CUENTAS, JSON.stringify(l)); }catch(e){} }
function recordarCuentaActual(){
  if(!YO || !esCuentaDueno(YO) || !YO.pinHash) return;
  const l=cuentasGuardadas().filter(x=>x.id!==YO.id);
  l.unshift({id:YO.id, h:YO.pinHash, nombre:YO.nombre, rol:esRecep()?'Recepción':(YO.admin?'Administrador':'Médico'), correo:correoDe(YO)});
  guardarCuentas(l.slice(0,12));
}
function pintarCambiarCuenta(){
  const t=document.querySelector('#view-perfil .perfil-cab'); if(!t) return;
  let b=$id('btnCambiarCuenta');
  if(!YO || !esCuentaDueno(YO)){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement('button'); b.id='btnCambiarCuenta'; b.type='button'; b.className='btn btn-secondary btn-sm'; b.style.marginLeft='auto'; b.textContent='🔁 Cambiar de cuenta'; b.onclick=abrirCuentas; t.appendChild(b); }
}
function abrirCuentas(){
  const l=cuentasGuardadas();
  modalArriba('cuentasModal', `<h2 style="margin:2px 0 4px">🔁 Cambiar de cuenta</h2><div class="sub">Tocá la cuenta a la que querés pasar.</div>
    ${l.map(x=>`<div class="hoy-f" onclick="cambiarACuenta('${esc(x.id)}')" style="${x.id===YO.id?'opacity:.55;cursor:default':''}">
      ${avatarHTML(FULL.medicos[x.id]||x,'av-eq')}<span><b>${esc((FULL.medicos[x.id]||x).nombre)}</b><small>${esc(x.rol)} · ${esc(x.correo)}</small></span>
      ${x.id===YO.id? '<span class="hoy-ok">✓ estás aquí</span>' : '<span class="hoy-ok" style="color:#1d5fa8">Entrar ›</span>'}</div>`).join('')}
    <div class="muted" style="font-size:12.5px;margin-top:12px">Para agregar otra cuenta de prueba: tocá <b>Salir</b>, entrá una vez con ella y ya queda en esta lista.</div>`);
}
async function cambiarACuenta(id){
  if(!YO || id===YO.id) return;
  const x=cuentasGuardadas().find(c=>c.id===id); if(!x) return;
  toast('Cambiando de cuenta…');
  // primero se sube todo lo pendiente de la cuenta actual
  const t0=Date.now();
  while(Date.now()-t0<15000){
    while(sincronizando && Date.now()-t0<15000) await new Promise(r=>setTimeout(r,200));
    const falta=Object.keys(FULL.pend).length || FULL.actPend.length || Object.keys(FULL.medPend||{}).length;
    if(!falta) break; const ok=await sincronizar(); if(!ok && !sincronizando) break;
  }
  if(Object.keys(FULL.pend).length || Object.keys(FULL.medPend||{}).length) return alert('Todavía hay cambios sin guardar (falta internet). Esperá un momento y probá otra vez.');
  registrar('Cambió a la cuenta', x.nombre); try{ await sincronizar(); }catch(e){}
  borrarCopiaDelAparato();
  FULL.hashes[id]=x.h; guardarFull();
  try{ sessionStorage.setItem(CL_SESION, JSON.stringify({id, h:x.h, t:Date.now()})); }catch(e){}
  location.replace(location.pathname);
}
const _empezarCuentas=empezarSesion;
empezarSesion=function(){ const r=_empezarCuentas.apply(this, arguments); try{ recordarCuentaActual(); }catch(e){} return r; };
const _showViewCuentas=showView; showView=function(v){ const r=_showViewCuentas(v); if(v==='perfil') pintarCambiarCuenta(); return r; };
// si la contraseña de una cuenta guardada cambió, se quita de la lista
const _llamarCuentas=llamar;
llamar=async function(d){ const r=await _llamarCuentas(d); if(d && d.accion==='sync' && r && r.error==='pin') guardarCuentas(cuentasGuardadas().filter(x=>!(x.id===d.medico && x.h===d.pin))); return r; };
