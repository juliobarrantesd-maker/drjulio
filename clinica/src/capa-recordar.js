/* ================= RECORDATORIOS PARA MANDAR A MANO (WhatsApp / SMS) =================
   El correo y el SMS automático salen solos. WhatsApp no se puede mandar solo: cada día la recepción
   ve aquí (y en la 🔔, y por correo en la mañana) a quién hay que mandarle el recordatorio: 7 días antes y 1 día antes. */
function isoMas(n){ const d=new Date(); d.setDate(d.getDate()+n); return isoLocal(d); }
function veRecordar(){ return !!(YO && (esRecep() || YO.admin)); }
function porRecordar(){
  if(!veRecordar()) return [];
  const meta={}; meta[isoMas(7)]=7; meta[isoMas(1)]=1;
  const l=[];
  (DB.patients||[]).forEach(p=>{ if(p.borrado) return; (p.citas||[]).forEach(c=>{
    const off=meta[c.fecha]; if(!off || c.estado!=='pend') return;
    if(c.avisoMano && c.avisoMano[off]) return;
    l.push({p,c,off});
  }); });
  return l.sort((a,b)=>a.off-b.off || (a.c.hora||'').localeCompare(b.c.hora||''));
}
function itemRecordar(x){
  const {p,c,off}=x, m=FULL.medicos[c.medicoId||p.medicoId], ra=String(c.recordado||'');
  const auto= ra.startsWith('auto:correo')? '✉️ ya le llegó el correo automático' : ra.startsWith('auto:SMS')? '📱 ya le llegó el SMS automático' : '';
  return `<div class="rec-item">
    <div class="cita-top"><span class="cita-nom" onclick="abrirDetalle('${p.id}')">${esc(p.nombre)}</span><span class="rec-cuando ${off===1?'rec-man':''}">${off===1?'Mañana':'En 7 días'}</span></div>
    <div class="cita-meta">${esc(diaSemana(c.fecha))} ${esc(fmtDate(c.fecha))} · ${c.hora?esc(horaBonita(c.hora)):'sin hora'}${m?' · '+esc(m.nombre):''}${p.telefono?' · 📞 '+esc(p.telefono):' · ⚠ sin teléfono'}</div>
    ${auto?`<div class="cita-meta">${auto}</div>`:''}
    <div class="cita-btns">
      <button class="btn btn-wa btn-sm" onclick="enviarWhatsApp('${p.id}','${c.id}')">WhatsApp</button>
      <button class="btn btn-secondary btn-sm" onclick="enviarSMS('${p.id}','${c.id}')">SMS</button>
      <button class="btn btn-ghost btn-sm" onclick="yaAvise('${p.id}','${c.id}')">✓ Ya le avisé</button>
    </div></div>`;
}
function pintarRecordar(){
  const vista=$id('view-citas'); if(!vista) return;
  let box=$id('recordarHoy');
  if(!box){ box=document.createElement('div'); box.id='recordarHoy'; const pw=$id('pedidosWeb'); if(pw) pw.insertAdjacentElement('afterend', box); else vista.insertBefore(box, vista.firstChild); }
  const l=porRecordar();
  box.innerHTML= !l.length? '' : `<div class="card rec-card"><h2>📲 Recordatorios para mandar hoy <span class="web-n">${l.length}</span></h2>
    <div class="sub">Citas de <b>dentro de 7 días</b> y de <b>mañana</b>. Tocá <b>WhatsApp</b>: se abre el mensaje ya escrito, solo le das enviar. Al mandarlo, sale de esta lista.</div>
    ${l.map(itemRecordar).join('')}</div>`;
}
function marcarAvisoMano(pid,cid,via){
  const {p,c}=findCita(pid,cid); if(!c) return;
  const off= c.fecha===isoMas(7)? 7 : c.fecha===isoMas(1)? 1 : 0; if(!off) return;
  c.avisoMano=Object.assign({}, c.avisoMano||{}, {[off]:{t:new Date().toISOString(), por:(YO&&YO.nombre)||'', via:via||'WhatsApp'}}); c.mod=new Date().toISOString(); p.modificado=c.mod;
}
function yaAvise(pid,cid){ marcarAvisoMano(pid,cid,'marcado a mano'); saveDB(DB); registrar('Marcó recordatorio enviado', (findCita(pid,cid).p||{}).nombre||''); pintarRecordar(); pintarBotonesHoy(); }
const _waRec=enviarWhatsApp; enviarWhatsApp=function(pid,cid){ marcarAvisoMano(pid,cid,'WhatsApp'); const r=_waRec.apply(this, arguments); setTimeout(()=>{ pintarRecordar(); pintarBotonesHoy(); },450); return r; };
const _smsRec=enviarSMS; enviarSMS=function(pid,cid){ marcarAvisoMano(pid,cid,'SMS'); const r=_smsRec.apply(this, arguments); setTimeout(()=>{ pintarRecordar(); pintarBotonesHoy(); },450); return r; };
const _renderCitasRec=renderCitas; renderCitas=function(){ const r=_renderCitasRec.apply(this, arguments); pintarRecordar(); return r; };
// (los recordatorios tienen su propio botón arriba: ⏰ Recordar; la 🔔 queda para interconsultas)
const _refrescarRec=refrescarPantalla;
refrescarPantalla=function(){ const r=_refrescarRec.apply(this, arguments); try{ if($id('view-citas').classList.contains('active')) pintarRecordar(); pintarBotonesHoy(); }catch(e){} return r; };
const _empezarRec=empezarSesion;
empezarSesion=function(){ const r=_empezarRec.apply(this, arguments); setTimeout(()=>{ const n=porRecordar().length; if(n) toast('⏰ Hoy hay '+n+' recordatorio(s) de cita para mandar: tocá ⏰ Recordar arriba'); pintarBotonesHoy(); }, 1500); return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.rec-card{border:2px solid #1fa855;background:linear-gradient(180deg,#effaf3,#fff)}.rec-item{border-top:1px solid #dbe7f0;padding:10px 0}.rec-cuando{font-size:12px;font-weight:700;background:#e6f0fb;color:#0d4d8f;border-radius:999px;padding:2px 9px}.rec-man{background:#fff1da;color:#8a5a00}';
  document.head.appendChild(st); })();

/* ---- texto de los botones WhatsApp / SMS: siempre con el nombre del paciente y del doctor de la cita ---- */
textoRecordatorio=function(p,c){
  const nombre=(p.nombre||'').trim().split(/\s+/)[0]||'';
  const hoy=hoyLocal(), man=mananaLocal(), m=FULL.medicos[c.medicoId||p.medicoId];
  const cuando=(c.fecha===hoy?'hoy ':c.fecha===man?'mañana ':'el ')+diaSemana(c.fecha)+' '+fechaLarga(c.fecha);
  return 'Hola '+nombre+', le saludamos de la Clínica Seniors. Le recordamos su cita '+cuando+', a las '+(c.hora?horaBonita(c.hora):'(hora por confirmar)')+
    (m? ', con '+m.nombre : '')+'. Ubicación: https://www.google.com/maps/search/?api=1&query=Cl%C3%ADnica+Seniors+Nicaragua . Por favor confírmenos si asistirá. ¡Gracias!';
};

/* ================= BOTONES DE ARRIBA: 📋 Hoy (todos) y ⏰ Recordar (recepción) ================= */
function citasDeHoy(){
  const hoy=hoyLocal(), l=[];
  (DB.patients||[]).forEach(p=>{ if(p.borrado) return; (p.citas||[]).forEach(c=>{
    if(c.fecha!==hoy || (c.estado!=='pend' && c.estado!=='hecha')) return;
    const med=c.medicoId||p.medicoId;
    if(!esRecep() && med!==YO.id) return;       // cada doctor: solo los suyos
    l.push({p,c,med});
  }); });
  return l.sort((a,b)=>(a.c.hora||'99').localeCompare(b.c.hora||'99'));
}
function pintarBotonesHoy(){
  if(!YO) return;
  const av=$id('btnAvisos'); if(!av) return;
  let h=$id('btnHoy');
  if(!h){ h=document.createElement('button'); h.id='btnHoy'; h.className='salir btn-arriba'; h.onclick=abrirHoy; av.parentNode.insertBefore(h, av); }
  const n=citasDeHoy().filter(x=>x.c.estado==='pend').length;
  h.innerHTML='📋<span class="act-txt"> Hoy</span>'+(n?`<span class="campana-n">${n}</span>`:''); h.title='Pacientes de hoy';
  let r=$id('btnRecordar');
  if(veRecordar()){
    if(!r){ r=document.createElement('button'); r.id='btnRecordar'; r.className='salir btn-arriba'; r.onclick=abrirRecordar; av.parentNode.insertBefore(r, h); }
    const k=porRecordar().length;
    r.innerHTML='⏰<span class="act-txt"> Recordar</span>'+(k?`<span class="campana-n">${k}</span>`:''); r.classList.toggle('btn-pulso', k>0); r.title='Recordatorios para mandar hoy';
  } else if(r) r.remove();
}
function modalArriba(id, html){
  let el=$id(id); if(!el){ el=document.createElement('div'); el.id=id; el.className='eq-modal'; el.onclick=e=>{ if(e.target===el) el.classList.add('hidden'); }; document.body.appendChild(el); }
  el.innerHTML=`<div class="eq-caja" style="max-width:520px"><button type="button" class="eq-x" onclick="$id('${id}').classList.add('hidden')">✕</button>${html}</div>`;
  el.classList.remove('hidden');
}
function abrirHoy(){
  const l=citasDeHoy(), hoy=hoyLocal();
  modalArriba('hoyModal', `<h2 style="margin:2px 0 2px">📋 ${esRecep()?'Pacientes de hoy':'Mis pacientes de hoy'}</h2>
    <div class="sub">${esc(diaSemana(hoy))} ${esc(fechaLarga(hoy))} · ${l.length} ${l.length===1?'cita':'citas'}</div>
    ${l.map(x=>{ const m=FULL.medicos[x.med];
      return `<div class="hoy-f${x.c.estado==='hecha'?' hoy-ya':''}" ${!esRecep()?`onclick="$id('hoyModal').classList.add('hidden');abrirDetalle('${x.p.id}')"`:''}>
        <b class="hoy-h">${x.c.hora?esc(horaBonita(x.c.hora)):'Sin hora'}</b>
        <span><b>${esc(x.p.nombre)}</b>${esRecep()&&m?`<small>con ${esc(m.nombre)}</small>`:x.c.motivo?`<small>${esc(x.c.motivo)}</small>`:''}</span>
        ${x.c.estado==='hecha'?'<span class="hoy-ok">✓ vino</span>':''}</div>`; }).join('') || '<div class="muted" style="padding:10px 0">No hay citas para hoy.</div>'}`);
}
/* ---- supervisión (administradores): qué se mandó y qué NO se mandó ---- */
function infoAviso(a){ if(!a) return null; if(typeof a==='string') return {t:a, por:'', via:''}; return a; }
function creadaEl(c){ const n=parseInt(String(c.id||'').slice(1,9),36); return n>1.6e12 && n<4e12 ? isoLocal(new Date(n)) : '9999-99-99'; }   // si no se sabe cuándo se agendó, no se cuenta como olvidado
function supervision(){
  const hoy=hoyLocal(), env=[], noEnv=[];
  (DB.patients||[]).forEach(p=>{ if(p.borrado) return; (p.citas||[]).forEach(c=>{
    if(c.estado==='borrar') return;
    [7,1].forEach(off=>{
      const d=new Date(c.fecha+'T12:00'); d.setDate(d.getDate()-off); const dia=isoLocal(d);   // día en que tocaba mandarlo
      if(dia>hoy) return;
      const lim=new Date(); lim.setDate(lim.getDate()-14); if(dia<isoLocal(lim)) return;
      const a=infoAviso(c.avisoMano&&c.avisoMano[off]);
      const x={p,c,off,dia,a};
      if(a){ env.push(x); return; }
      if(creadaEl(c)>dia) return;                              // la cita se agendó después de ese día: no tocaba
      if(dia<hoy || c.estado==='pend') noEnv.push(x);
    });
  }); });
  const ord=(a,b)=>b.dia.localeCompare(a.dia)||(a.c.hora||'').localeCompare(b.c.hora||'');
  return {env:env.sort(ord), noEnv:noEnv.sort(ord)};
}
function filaSup(x, ok){
  const m=FULL.medicos[x.c.medicoId||x.p.medicoId], hoy=hoyLocal();
  const cuando=x.dia===hoy? 'hoy' : esc(diaSemana(x.dia))+' '+esc(fmtDate(x.dia));
  return `<div class="sup-f ${ok?'sup-ok':'sup-no'}"><span class="sup-i">${ok?'✅':'⛔'}</span><span>
    <b>${esc(x.p.nombre)}</b> <small>· cita ${esc(fmtDate(x.c.fecha))}${x.c.hora?' '+esc(horaBonita(x.c.hora)):''}${m?' con '+esc(m.nombre):''} · aviso de ${x.off===7?'7 días':'1 día'} (tocaba ${cuando})</small>
    <small class="sup-e">${ok? 'Enviado por '+esc(x.a.via||'WhatsApp')+(x.a.por?' · '+esc(x.a.por):'')+(x.a.t?' · '+esc(new Date(x.a.t).toLocaleString('es-NI',{day:'2-digit',month:'2-digit',hour:'numeric',minute:'2-digit'})):'') : (x.p.telefono? 'NO ENVIADO' : 'No enviado — el paciente no tiene teléfono')}</small></span></div>`;
}
function abrirRecordar(){
  const l=porRecordar();
  modalArriba('recModal', `<h2 style="margin:2px 0 2px">⏰ Recordatorios para mandar hoy</h2>
    <div class="sub">Tocá <b>WhatsApp</b>: el mensaje sale escrito, solo le das enviar.</div>
    ${l.map(itemRecordar).join('') || '<div class="muted" style="padding:10px 0">No hay recordatorios pendientes hoy. ✓</div>'}
    ${YO.admin? (()=>{ const s=supervision(), hoy=hoyLocal(), envHoy=s.env.filter(x=>x.dia===hoy), noAnt=s.noEnv.filter(x=>x.dia<hoy);
      return `<h3 class="sup-t">👁️ Supervisión</h3>
        <div class="sup-res"><span>✅ Enviados hoy: <b>${envHoy.length}</b></span><span>⛔ No enviados (últimos 14 días): <b>${noAnt.length}</b></span></div>
        ${noAnt.length? '<div class="sup-sub">No se enviaron</div>'+noAnt.map(x=>filaSup(x,false)).join('') : ''}
        ${s.env.length? '<div class="sup-sub">Enviados</div>'+s.env.slice(0,40).map(x=>filaSup(x,true)).join('') : '<div class="muted" style="font-size:13px">Todavía no hay recordatorios enviados.</div>'}`; })() : ''}`);
}
const _waRec2=enviarWhatsApp; enviarWhatsApp=function(){ const r=_waRec2.apply(this, arguments); setTimeout(()=>{ if($id('recModal') && !$id('recModal').classList.contains('hidden')) abrirRecordar(); },500); return r; };
const _yaAviseRec=yaAvise; yaAvise=function(){ const r=_yaAviseRec.apply(this, arguments); if($id('recModal') && !$id('recModal').classList.contains('hidden')) abrirRecordar(); return r; };
const _empezarHoy=empezarSesion; empezarSesion=function(){ const r=_empezarHoy.apply(this, arguments); setTimeout(pintarBotonesHoy, 300); return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.btn-arriba{position:relative;white-space:nowrap}.btn-arriba .campana-n{margin-left:4px}.btn-pulso{animation:pulsoRec 1.6s infinite}@keyframes pulsoRec{0%{box-shadow:0 0 0 0 rgba(255,90,90,.7)}70%{box-shadow:0 0 0 9px rgba(255,90,90,0)}100%{box-shadow:0 0 0 0 rgba(255,90,90,0)}}@media(max-width:600px){.btn-arriba .act-txt{display:none}}@media(max-width:480px){.topbar .salir,.topbar .btn-act-arriba{padding:4px 6px!important;margin-left:3px!important;font-size:12px!important}.topbar .btn-perfil{margin-left:3px!important;padding:2px 7px 2px 2px!important;gap:3px!important;font-size:11px!important}.topbar .btn-perfil .av-mini{width:24px!important;height:24px!important}.topbar .logo img{height:24px!important}.topbar{padding-left:6px!important;padding-right:6px!important}}.sup-t{margin:18px 0 6px;font-size:16px}.sup-res{display:flex;gap:16px;flex-wrap:wrap;font-size:13.5px;margin-bottom:6px}.sup-sub{font-weight:800;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#667;margin:10px 0 2px}.sup-f{display:flex;gap:10px;padding:8px 0;border-top:1px solid #eef1f5;font-family:"Helvetica Neue",Arial,sans-serif;font-size:13.5px}.sup-f small{display:block;color:#667;font-size:12px}.sup-no .sup-e{color:#c0392b;font-weight:800}.sup-ok .sup-e{color:#1f7a45}.hoy-f{display:flex;gap:12px;align-items:center;padding:10px 4px;border-top:1px solid #eef1f5;cursor:pointer;font-family:"Helvetica Neue",Arial,sans-serif}.hoy-f small{display:block;color:#667;font-size:12.5px}.hoy-h{min-width:78px;color:#0d4d8f}.hoy-ya{opacity:.55}.hoy-ok{margin-left:auto;font-size:12px;color:#1f9d55;font-weight:700}';
  document.head.appendChild(st); })();

/* ================= SUPERVISIÓN DE TODO EL EQUIPO (administradores, en Actividad) ================= */
function pendientesDe(m){
  const hoy=hoyLocal(), lim=new Date(); lim.setDate(lim.getDate()-30); const desde=isoLocal(lim);
  const vivos=(DB.patients||[]).filter(p=>!p.borrado), al=[], ok=[];
  if(m.rol==='recepcion'){
    const noEnv=supervision().noEnv.filter(x=>x.dia<hoy).length;
    if(noEnv) al.push(noEnv+' recordatorio(s) de WhatsApp sin enviar (últimos 14 días)');
    const web=(FULL.pedidosWeb||[]).length; if(web) al.push(web+' pedido(s) de cita de la página web sin atender');
    try{ const ia=icPorAgendar().length; if(ia) al.push(ia+' interconsulta(s) por agendar'); }catch(e){}
    return {al, ok};
  }
  let hoyT=0, hoyV=0, sinCerrar=0;
  vivos.forEach(p=>(p.citas||[]).forEach(c=>{
    if((c.medicoId||p.medicoId)!==m.id || c.estado==='borrar') return;
    if(c.fecha===hoy){ hoyT++; if(c.estado==='hecha') hoyV++; }
    if(c.fecha<hoy && c.fecha>=desde && c.estado==='pend') sinCerrar++;
  }));
  if(hoyT) ok.push('Hoy: '+hoyV+' de '+hoyT+' cita(s) atendidas');
  if(sinCerrar) al.push(sinCerrar+' cita(s) pasadas sin marcar si el paciente vino');
  let icP=0; try{ icP=icTodas().filter(x=>x.ic.para===m.id && (x.ic.estado==='pendiente'||x.ic.estado==='aceptada')).length; }catch(e){}
  if(icP) al.push(icP+' interconsulta(s) sin responder');
  if(m.claveTemp) al.push(tempVencida(m)? 'su acceso temporal venció sin entrar' : 'todavía no ha entrado (acceso temporal)');
  return {al, ok};
}
const _pintarResumenSup=pintarResumen;
pintarResumen=function(){
  const r=_pintarResumenSup.apply(this, arguments);
  const cards=[...document.querySelectorAll('#resumenMedicos .res-card')], meds=medicosLista();
  let total=0, conPend=0;
  meds.forEach((m,i)=>{ const card=cards[i]; if(!card) return; const s=pendientesDe(m); total+=s.al.length; if(s.al.length) conPend++;
    card.insertAdjacentHTML('beforeend', (s.ok.length? `<div class="res-ok">${s.ok.map(esc).join('<br>')}</div>`:'') +
      (s.al.length? `<div class="res-al">${s.al.map(x=>'⚠️ '+esc(x)).join('<br>')}</div>` : `<div class="res-ok">✅ Nada pendiente</div>`));
    if(s.al.length) card.classList.add('res-pend');
  });
  const box=$id('supResumen');
  if(box) box.innerHTML = conPend? `<div class="alert alert-warn" style="font-size:13px;margin:6px 0 10px">⚠️ <b>${conPend}</b> persona(s) del equipo tienen cosas pendientes. Están marcadas en rojo abajo.</div>` : `<div class="alert alert-info" style="font-size:13px;margin:6px 0 10px">✅ Todo el equipo está al día.</div>`;
  return r;
};
(function(){ const st=document.createElement('style');
  st.textContent='.res-al{margin-top:8px;font-size:12.5px;color:#b42318;font-weight:700;line-height:1.5}.res-ok{margin-top:6px;font-size:12.5px;color:#1f7a45;line-height:1.5}.res-pend{border-color:#e5a3a3!important;box-shadow:inset 4px 0 0 #d23c3c}';
  document.head.appendChild(st); })();
