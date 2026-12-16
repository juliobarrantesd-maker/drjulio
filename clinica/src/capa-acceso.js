/* ================= ACCESO CON CONTRASEÑA TEMPORAL =================
   Al agregar a alguien, la app crea una contraseña temporal (24 horas), se la muestra al administrador
   y le llega por correo a la persona. Al entrar, la persona crea su propia contraseña.
   Si no entra en 24 horas, se vence: ya no sirve, se avisa a los administradores y se reenvía con un botón. */
const HORAS_TEMP=24;
function claveTemporal(){
  const L='ABCDEFGHJKMNPQRSTUVWXYZ', D='23456789', r=n=>{ const a=new Uint32Array(1); crypto.getRandomValues(a); return a[0]%n; };
  let s=''; for(let i=0;i<4;i++) s+=L[r(L.length)]; s+='-'; for(let i=0;i<4;i++) s+=D[r(D.length)];
  return s;
}
function tempVencida(m){ return !!(m && m.claveTemp && Date.now()>Number(m.claveTemp.vence)); }
function horaVence(t){ return new Date(t).toLocaleString('es-NI',{weekday:'long', day:'numeric', month:'long', hour:'numeric', minute:'2-digit'}); }

function mostrarClaveTemp(m, clave, reenvio){
  let el=$id('claveTempModal');
  if(!el){ el=document.createElement('div'); el.id='claveTempModal'; el.className='eq-modal'; document.body.appendChild(el); }
  el.innerHTML=`<div class="eq-caja" style="text-align:center">
    <h2 style="margin:4px 0 6px">${reenvio?'📨 Acceso reenviado':'✅ Acceso creado'}</h2>
    <div class="sub">${esc(m.nombre)} · ${esc(m.correo)}</div>
    <p style="margin:14px 0 6px">Contraseña temporal:</p>
    <div class="clave-temp">${esc(clave)}</div>
    <button class="btn btn-secondary btn-sm" onclick="copiarTexto('${esc(clave)}','Contraseña copiada ✓')">📋 Copiar</button>
    <p class="muted" style="font-size:13px;margin:14px 0 4px">${modoGoogle()?'Le llega por correo ahora mismo. ':''}Vale hasta el <b>${esc(horaVence(m.claveTemp.vence))}</b>. Al entrar, la app le pide crear su propia contraseña. Si no entra antes, se vence y te avisamos.</p>
    <button class="btn btn-primary" style="margin-top:10px" onclick="$id('claveTempModal').classList.add('hidden')">Listo</button></div>`;
  el.classList.remove('hidden');
}
// guardar sin que salga la sincronización antes de tiempo (la clave tiene que ir en el mismo envío)
async function sinSincronizar(fn){ const s=sincronizar; sincronizar=async()=>false; try{ return await fn(); } finally{ sincronizar=s; } }

const _guardarMedicoAcc=guardarMedico;
guardarMedico=async function(){
  const nuevo=!editMed, escrita=$id('m_pin').value.trim();
  let clave=null;
  if(nuevo && !escrita){ clave=claveTemporal(); $id('m_pin').value=clave; }
  const antes=new Set(Object.keys(FULL.medicos));
  let r; try{ r=await sinSincronizar(()=>_guardarMedicoAcc.apply(this, arguments)); } finally{ if(clave) $id('m_pin').value=''; }
  const id=nuevo? Object.keys(FULL.medicos).find(k=>!antes.has(k)) : null;
  if(clave && id){
    const m=FULL.medicos[id]; m.claveTemp={vence:Date.now()+HORAS_TEMP*3600000}; m._claveTemp=clave; FULL.medPend[id]=Date.now(); guardarFull();
    mostrarClaveTemp(m, clave, false);
  } else if(!nuevo && escrita && editMed && FULL.medicos[editMed]){ FULL.medicos[editMed].claveTemp=null; FULL.medPend[editMed]=Date.now(); guardarFull(); }
  if(modoGoogle()) sincronizar();
  pintarMedicos();
  return r;
};
async function reenviarAcceso(){
  const m=editMed && FULL.medicos[editMed]; if(!m) return;
  if(!confirm('¿Crear una contraseña temporal nueva para '+m.nombre+' y mandársela a '+m.correo+'?\n\nLa contraseña que tenía deja de servir.')) return;
  const clave=claveTemporal();
  m.pinHash=await hashPin(m.id, clave); m.claveTemp={vence:Date.now()+HORAS_TEMP*3600000}; m._claveTemp=clave;
  FULL.medPend[m.id]=Date.now(); registrar('Reenvió el acceso a', m.nombre); guardarFull();
  if(modoGoogle()) sincronizar();
  mostrarClaveTemp(m, clave, true); pintarMedicos(); pintarEstadoAcceso();
}
// en el formulario: para gente nueva no se escribe contraseña; al editar, botón de reenviar y estado
function pintarEstadoAcceso(){
  const caja=$id('m_pin').closest('div'), lbl=$id('m_pinLbl');
  let nota=$id('m_tempNota'); if(!nota){ nota=document.createElement('div'); nota.id='m_tempNota'; nota.className='alert alert-info'; nota.style.cssText='font-size:13px;margin:8px 0'; caja.parentNode.insertBefore(nota, caja.parentNode.firstChild); }
  let b=$id('m_reenviar'); if(!b){ b=document.createElement('button'); b.id='m_reenviar'; b.type='button'; b.className='btn btn-secondary btn-sm'; b.textContent='📨 Reenviar acceso'; b.onclick=reenviarAcceso; $id('m_guardar').insertAdjacentElement('afterend', b); }
  const m=editMed && FULL.medicos[editMed];
  caja.classList.toggle('hidden', !editMed);
  b.classList.toggle('hidden', !m || m.id===YO.id || m.pendiente);
  if(!editMed) nota.innerHTML='🔑 No tenés que inventar contraseña: al guardar, la app crea una <b>contraseña temporal</b> que dura 24 horas, te la muestra y le llega por correo. Al entrar, la persona crea la suya.';
  else if(m && m.claveTemp) nota.innerHTML= tempVencida(m)? `⛔ <b>Su contraseña temporal venció</b> (${esc(horaVence(m.claveTemp.vence))}) y ya no puede entrar. Tocá <b>📨 Reenviar acceso</b>.` : `⏳ Todavía no ha entrado. Su contraseña temporal vale hasta el <b>${esc(horaVence(m.claveTemp.vence))}</b>.`;
  else nota.innerHTML='';
  nota.classList.toggle('hidden', !nota.innerHTML);
  if(lbl) lbl.textContent='Contraseña nueva (dejar vacío para no cambiarla)';
}
const _limpiarMedicoAcc=limpiarMedico; limpiarMedico=function(){ const r=_limpiarMedicoAcc.apply(this, arguments); pintarEstadoAcceso(); return r; };
const _editarMedicoAcc=editarMedico; editarMedico=function(id){ const r=_editarMedicoAcc.apply(this, arguments); pintarEstadoAcceso(); return r; };
// en la lista de Médicos: franja verde (esperando que entre, contraseña vigente) o roja (vencida), con Reenviar y Borrar
const _pintarMedicosAcc=pintarMedicos;
pintarMedicos=function(){
  const r=_pintarMedicosAcc.apply(this, arguments);
  medicosLista().forEach(m=>{ if(!m.claveTemp) return;
    const it=document.querySelector(`#listaMedicos .med-item[onclick="editarMedico('${m.id}')"]`); if(!it) return;
    const v=tempVencida(m);
    it.insertAdjacentHTML('afterend', `<div class="franja ${v?'franja-roja':'franja-verde'}">
      <span>${v? '⛔ <b>Contraseña temporal vencida</b> — no entró en 24 horas ('+esc(horaVence(m.claveTemp.vence))+'). Ya no puede entrar con ella.'
               : '⏳ <b>Pendiente de respuesta</b> — todavía no ha entrado. Contraseña temporal vigente hasta el '+esc(horaVence(m.claveTemp.vence))}</span>
      <span class="franja-b"><button type="button" class="btn btn-sm ${v?'btn-primary':'btn-secondary'}" onclick="reenviarDesdeLista('${m.id}')">📨 Reenviar</button>
      <button type="button" class="btn btn-sm btn-danger" onclick="borrarDesdeLista('${m.id}')">🗑️ Borrar</button></span></div>`);
    it.classList.add(v?'med-vencido':'med-espera');
  });
  const venc=medicosLista().filter(tempVencida);
  let av=$id('avisoVencidos'); if(!av){ av=document.createElement('div'); av.id='avisoVencidos'; $id('listaMedicos').parentNode.insertBefore(av, $id('listaMedicos')); }
  av.innerHTML= venc.length? `<div class="alert alert-warn" style="font-size:13px">⏰ Se venció el acceso temporal de <b>${venc.map(m=>esc(m.nombre)).join(', ')}</b>. Reenviale el acceso o borralo.</div>` : '';
  return r;
};
function reenviarDesdeLista(id){ editarMedico(id); reenviarAcceso(); }
function borrarDesdeLista(id){ editarMedico(id); borrarMedico(); }
// al entrar: contraseña temporal vencida → no entra; vigente → tiene que crear la suya
/* ---- correo de pruebas: es el ÚNICO que se puede repetir en varias cuentas ---- */
const CORREO_PRUEBAS='juliobd1994@icloud.com';
const _correoLibreAcc=correoLibre;
correoLibre=function(c, menosId){ if(String(c||'').trim().toLowerCase()===CORREO_PRUEBAS) return true; return _correoLibreAcc(c, menosId); };
const _entrarAcc=entrar;
entrar=async function(){
  const u=$id('loginUsuario').value.trim();
  if(modoGoogle()) try{ await refrescarMedicosLogin(); }catch(e){}
  if(u.toLowerCase()===CORREO_PRUEBAS){
    // varias cuentas con ese correo: entra la que tenga esa contraseña
    const cands=medicosLista().filter(m=>correoDe(m)===CORREO_PRUEBAS && m.activo!==false && !m.pendiente && !tempVencida(m));
    if(cands.length>1){
      for(const m of cands){ $id('loginUsuario').value=usuarioDe(m); window._accVencida=false; await _entrarAcc.apply(this, arguments); $id('loginUsuario').value=u; if(YO) return; }
      return lgMsg('Correo o contraseña equivocados.');
    }
  }
  const m=u && buscarMedico(u);
  if(m && tempVencida(m)) return lgMsg('Tu contraseña temporal venció (duraba 24 horas). Pedile al administrador de la clínica que te reenvíe el acceso.');
  window._accVencida=false;
  const r=await _entrarAcc.apply(this, arguments);
  if(window._accVencida && !YO) lgMsg('Tu contraseña temporal venció (duraba 24 horas). Pedile al administrador de la clínica que te reenvíe el acceso.');
  return r;
};
const _llamarAcc=llamar;
llamar=async function(d){
  const r=await _llamarAcc(d);
  if(r && r.error==='vencida'){ window._accVencida=true; if(YO){ alert('Tu contraseña temporal venció. Pedile al administrador que te reenvíe el acceso.'); salir(true); } else lgMsg('Tu contraseña temporal venció (duraba 24 horas). Pedile al administrador de la clínica que te reenvíe el acceso.'); return {ok:false, error:'pin_vencida'}; }
  return r;
};
function pedirClavePropia(){
  if(!YO || !YO.claveTemp || $id('clavePropia')) return;
  const el=document.createElement('div'); el.id='clavePropia'; el.className='eq-modal';
  el.innerHTML=`<form class="eq-caja" method="post" action="about:blank" target="lgMarco" onsubmit="guardarClavePropia()"><h2 style="margin:4px 0 6px">🔑 Creá tu contraseña</h2>
    <div class="sub">Entraste con una contraseña temporal. Creá la tuya para seguir (mínimo 6 letras o números).</div>
    <input type="text" autocomplete="username" value="${esc(YO.correo||'')}" tabindex="-1" aria-hidden="true" class="campo-oculto" readonly>
    <label>Contraseña nueva</label><input id="cp_n1" type="password" autocomplete="new-password">
    <label>Repetila</label><input id="cp_n2" type="password" autocomplete="new-password">
    <div id="cp_msg" class="muted" style="font-size:13px;min-height:18px;margin-top:6px"></div>
    <button type="submit" class="btn btn-primary" style="margin-top:8px;width:100%">💾 Guardar mi contraseña</button>
    <button type="button" class="btn btn-ghost btn-sm" style="margin-top:6px;width:100%" onclick="salir()">Salir</button></form>`;
  document.body.appendChild(el); try{ ojitos(); }catch(e){} setTimeout(()=>$id('cp_n1').focus(),100);
}
async function guardarClavePropia(){
  const a=$id('cp_n1').value, b=$id('cp_n2').value;
  if(a.length<6) return $id('cp_msg').textContent='Tiene que tener al menos 6 letras o números.';
  if(a!==b) return $id('cp_msg').textContent='Las dos contraseñas no son iguales.';
  const h=await hashPin(YO.id, a);
  guardarPerfil({pinHash:h, claveTemp:null});
  ofrecerGuardarClave(YO.correo||usuarioDe(YO), a, YO.nombre);
  setTimeout(()=>{ const el=$id('clavePropia'); if(el) el.remove(); }, 300); registrar('Creó su propia contraseña', '');
  toast('✅ Listo, ya tenés tu propia contraseña');
}
const _empezarAcc=empezarSesion;
empezarSesion=function(){ const r=_empezarAcc.apply(this, arguments); setTimeout(pedirClavePropia, 300); return r; };
const _pintarPerfilAcc=pintarPerfil; pintarPerfil=function(){ const r=_pintarPerfilAcc.apply(this, arguments); const u=$id('pf_usuarioLlavero'); if(u && YO) u.value=YO.correo||usuarioDe(YO); return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.campo-oculto{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;left:-9999px!important}.clave-temp{font:800 30px/1.2 ui-monospace,Menlo,monospace;letter-spacing:3px;background:#f0f6fc;border:2px dashed #1d5fa8;border-radius:14px;padding:12px;margin:6px 0 10px;color:#0d4d8f;user-select:all}.franja{font-family:"Helvetica Neue",Arial,sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:-6px 0 10px;padding:10px 12px;border-radius:0 0 12px 12px;font-size:13px}.franja-verde{background:#e3f6ea;border-left:5px solid #1f9d55;color:#145c33}.franja-roja{background:#fdeaea;border-left:5px solid #d23c3c;color:#8a1f1f}.franja-b{display:flex;gap:6px}.med-espera{border-left:5px solid #1f9d55!important}.med-vencido{border-left:5px solid #d23c3c!important}';
  document.head.appendChild(st); })();

/* ================= RESPALDO: solo administradores ================= */
function pintarNavRespaldo(){ const b=document.querySelector('.nav button[data-view="ajustes"]'); if(b) b.classList.toggle('hidden', !(YO && YO.admin)); document.querySelectorAll('.solo-admin').forEach(e=>e.classList.toggle('hidden', !(YO && YO.admin))); }
const _showViewAcc=showView;
showView=function(v){ if(v==='ajustes' && YO && !YO.admin) v=esRecep()? 'citas' : 'pacientes'; return _showViewAcc(v); };
const _empezarAcc2=empezarSesion;
empezarSesion=function(){ const r=_empezarAcc2.apply(this, arguments); pintarNavRespaldo(); return r; };
const _aplicarAcc=aplicarServidor;
aplicarServidor=function(){ const r=_aplicarAcc.apply(this, arguments); pintarNavRespaldo(); return r; };

/* ================= ESTE APARATO RECUERDA LOS CORREOS =================
   El último correo con que se entró aquí queda escrito solo; los anteriores salen como sugerencia al tocar el campo. */
const CL_CORREOS='clin_correos_usados';
function correosUsados(){ try{ return JSON.parse(localStorage.getItem(CL_CORREOS)||'[]').filter(Boolean); }catch(e){ return []; } }
function recordarCorreo(c){
  c=String(c||'').trim().toLowerCase(); if(!c) return;
  const l=[c].concat(correosUsados().filter(x=>x!==c)).slice(0,6);
  try{ localStorage.setItem(CL_CORREOS, JSON.stringify(l)); }catch(e){}
}
function ponerCorreoRecordado(){
  const u=$id('loginUsuario'); if(!u) return;
  let dl=$id('correosUsados'); if(!dl){ dl=document.createElement('datalist'); dl.id='correosUsados'; u.parentNode.appendChild(dl); u.setAttribute('list','correosUsados'); }
  const l=correosUsados(); dl.innerHTML=l.map(c=>`<option value="${esc(c)}">`).join('');
  if(!u.value && l[0]){ u.value=l[0]; setTimeout(()=>{ const p=$id('loginPin'); if(p && !$id('lgEntrar').classList.contains('hidden')) p.focus(); }, 150); }
}
const _lgPanelAcc=lgPanel;
lgPanel=function(cual){ const r=_lgPanelAcc.apply(this, arguments); if(cual==='lgEntrar') ponerCorreoRecordado(); return r; };
const _empezarAcc3=empezarSesion;
empezarSesion=function(){ try{ if(YO) recordarCorreo(YO.correo || $id('loginUsuario').value); }catch(e){} return _empezarAcc3.apply(this, arguments); };
document.addEventListener('DOMContentLoaded', ponerCorreoRecordado); setTimeout(ponerCorreoRecordado, 600);
