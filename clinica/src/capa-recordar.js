/* ================= RECORDATORIOS PARA MANDAR A MANO (WhatsApp / SMS) =================
   El correo y el SMS automático salen solos. WhatsApp no se puede mandar solo: cada día la recepción
   ve aquí (y en la 🔔, y por correo en la mañana) a quién hay que mandarle el recordatorio: 7 días antes y 1 día antes
   (la clínica no trabaja los domingos: lo que caería domingo toca el sábado). */
function isoMas(n){ const d=new Date(); d.setDate(d.getDate()+n); return isoLocal(d); }
function veRecordar(){ return !!(YO && (esRecep() || YO.admin)); }
function isoMenos(iso,n){ const d=new Date(iso+'T12:00'); d.setDate(d.getDate()-n); return isoLocal(d); }
function diasEntre(a,b){ return Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/86400000); }
function creadaEl(c){ const n=parseInt(String(c.id||'').slice(1,9),36); return n>1.6e12 && n<4e12 ? isoLocal(new Date(n)) : '9999-99-99'; }   // si no se sabe, no se cuenta como olvidado
function esDomingo(iso){ return new Date(iso+'T12:00').getDay()===0; }
function diaAviso(fecha,n){ const d=isoMenos(fecha,n); return esDomingo(d)? isoMenos(d,1) : d; }   // domingo → sábado
function diasAtraso(due,hoy){ let n=0; for(let i=diasEntre(due,hoy)-1;i>=0;i--) if(!esDomingo(isoMenos(hoy,i))) n++; return n; }   // sin contar domingos
/* el recordatorio que toca mandar YA para esta cita (o null): el de 1 día si ya llegó su día; si no, el de 7 días.
   Si no se mandó en su día, sigue aquí como atrasado hasta que se mande o pase la cita. */
function avisoPendiente(c, hoy){
  if(c.estado!=='pend' || !c.fecha || c.fecha<hoy) return null;
  const am=c.avisoMano||{}, d1=diaAviso(c.fecha,1), d7=diaAviso(c.fecha,7), cr=creadaEl(c);
  if(d1<=hoy){ if(am[1] || cr>d1) return null; return {off:1, due:d1, atraso:diasAtraso(d1,hoy)}; }
  if(d7<=hoy && !am[7] && cr<=d7) return {off:7, due:d7, atraso:diasAtraso(d7,hoy)};
  return null;
}
function porRecordar(){
  if(!veRecordar()) return [];
  const hoy=hoyLocal(), l=[];
  (DB.patients||[]).forEach(p=>{ if(p.borrado) return; (p.citas||[]).forEach(c=>{ const a=avisoPendiente(c,hoy); if(a) l.push(Object.assign({p,c},a)); }); });
  return l.sort((a,b)=>b.atraso-a.atraso || a.c.fecha.localeCompare(b.c.fecha) || (a.c.hora||'').localeCompare(b.c.hora||''));
}
function itemRecordar(x){
  const {p,c,off}=x, m=FULL.medicos[c.medicoId||p.medicoId], ra=String(c.recordado||'');
  const auto= ra.startsWith('auto:correo')? '✉️ ya le llegó el correo automático' : ra.startsWith('auto:SMS')? '📱 ya le llegó el SMS automático' : '';
  return `<div class="rec-item">
    <div class="cita-top"><span class="cita-nom" onclick="abrirDetalle('${p.id}')">${esc(p.nombre)}</span><span>${x.atraso? `<span class="rec-cuando rec-atr">⚠ atrasado ${x.atraso} ${x.atraso===1?'día':'días'}</span> `:''}<span class="rec-cuando ${off===1?'rec-man':''}">${(()=>{ const d=diasEntre(hoyLocal(),c.fecha); return d<=0?'Cita hoy':d===1?'Cita mañana':'Cita en '+d+' días'; })()}</span></span></div>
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
    <div class="sub">Citas de <b>dentro de 7 días</b> y de <b>mañana</b> (lo del domingo se manda el sábado). Tocá <b>WhatsApp</b>: se abre el mensaje ya escrito, solo le das enviar. Al mandarlo, sale de esta lista.</div>
    ${l.map(itemRecordar).join('')}</div>`;
}
function marcarAvisoMano(pid,cid,via){
  const {p,c}=findCita(pid,cid); if(!c) return;
  const a=avisoPendiente(c, hoyLocal()); const off= a? a.off : (diaAviso(c.fecha,1)<=hoyLocal()? 1 : 7);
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
  st.textContent='.rec-card{border:2px solid #1fa855;background:linear-gradient(180deg,#effaf3,#fff)}.rec-item{border-top:1px solid #dbe7f0;padding:10px 0}.rec-cuando{font-size:12px;font-weight:700;background:#e6f0fb;color:#0d4d8f;border-radius:999px;padding:2px 9px}.rec-man{background:#fff1da;color:#8a5a00}.rec-atr{background:#fdeaea;color:#b42318}';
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
    if(c.fecha!==hoy || !['pend','hecha','falto'].includes(c.estado)) return;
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
function botonesVino(p,c){
  if(c.estado==='hecha') return '<span class="hoy-ok">✓ vino</span>';
  if(c.estado==='falto') return '<span class="hoy-no">✗ no vino</span>';
  return `<span class="vino-b"><button type="button" class="btn btn-secondary btn-sm" onclick="event.stopPropagation();marcarCita('${p.id}','${c.id}','hecha')">✓ Vino</button><button type="button" class="btn btn-ghost btn-sm" onclick="event.stopPropagation();marcarCita('${p.id}','${c.id}','falto')">✗ No vino</button></span>`;
}
/* citas que ya pasaron y nadie marcó si el paciente vino (últimos 60 días) */
function sinCerrar(medId){
  const hoy=hoyLocal(), desde=isoMenos(hoy,60), l=[];
  (DB.patients||[]).forEach(p=>{ if(p.borrado) return; (p.citas||[]).forEach(c=>{
    if(c.estado!=='pend' || !c.fecha || c.fecha>=hoy || c.fecha<desde) return;
    const med=c.medicoId||p.medicoId;
    if(medId? med!==medId : (!esRecep() && med!==YO.id)) return;
    l.push({p,c,med});
  }); });
  return l.sort((a,b)=>b.c.fecha.localeCompare(a.c.fecha));
}
function filaCita(x, conFecha){
  const m=FULL.medicos[x.med||x.c.medicoId||x.p.medicoId];
  return `<div class="hoy-f${x.c.estado!=='pend'?' hoy-ya':''}" onclick="${!esRecep()?`$id('hoyModal').classList.add('hidden');abrirDetalle('${x.p.id}')`:''}">
    <b class="hoy-h">${conFecha? esc(fmtDate(x.c.fecha))+'<br>' : ''}${x.c.hora?esc(horaBonita(x.c.hora)):'Sin hora'}</b>
    <span><b>${esc(x.p.nombre)}</b><small>${(esRecep()||YO.admin)&&m?'con '+esc(m.nombre):esc(x.c.motivo||'')}</small></span>
    ${botonesVino(x.p,x.c)}</div>`;
}
function abrirHoy(){
  const l=citasDeHoy(), hoy=hoyLocal(), atr=sinCerrar();
  modalArriba('hoyModal', `<h2 style="margin:2px 0 2px">📋 ${esRecep()?'Pacientes de hoy':'Mis pacientes de hoy'}</h2>
    <div class="sub">${esc(diaSemana(hoy))} ${esc(fechaLarga(hoy))} · ${l.length} ${l.length===1?'cita':'citas'} · marcá si cada paciente vino</div>
    ${l.map(x=>filaCita(x,false)).join('') || '<div class="muted" style="padding:10px 0">No hay citas para hoy.</div>'}
    ${atr.length? `<h3 class="sup-t">⚠️ Citas pasadas sin marcar (${atr.length})</h3><div class="sub">Ya pasaron y no se ha puesto si el paciente vino.</div>${atr.map(x=>filaCita(x,true)).join('')}` : ''}`);
}
function abrirSinCerrar(medId){
  const m=FULL.medicos[medId], l=sinCerrar(medId);
  modalArriba('hoyModal', `<h2 style="margin:2px 0 2px">⚠️ Citas sin marcar</h2><div class="sub">${esc(m?m.nombre:'')} · ${l.length} cita(s) que ya pasaron sin poner si el paciente vino.</div>
    ${l.map(x=>filaCita(x,true)).join('') || '<div class="alert alert-info" style="font-size:13px">✅ Ya no hay citas sin marcar.</div>'}`);
  $id('hoyModal').dataset.med=medId;
}
function marcarCita(pid,cid,est){
  const {p}=findCita(pid,cid); if(!p) return;
  cambiarEstadoCita(pid,cid,est);
  registrar(est==='hecha'? 'Marcó que vino a su cita' : 'Marcó que NO vino a su cita', p.nombre);
  try{ sincronizarPronto(); }catch(e){}
  const mo=$id('hoyModal');
  if(mo && !mo.classList.contains('hidden')){ if(mo.dataset.med) abrirSinCerrar(mo.dataset.med); else abrirHoy(); }
  pintarBotonesHoy(); pintarCitasDetalle();
  if($id('view-actividad') && $id('view-actividad').classList.contains('active')) try{ pintarResumen(); }catch(e){}
}
/* dentro del expediente: las citas del paciente, con Vino / No vino en las que ya llegaron */
function pintarCitasDetalle(){
  const res=$id('detalleResumen'); if(!res || !YO) return;
  let box=$id('detalleCitas'); if(!box){ box=document.createElement('div'); box.id='detalleCitas'; res.insertAdjacentElement('afterend', box); }
  const p=currentPatientId && getPatient(currentPatientId); if(!p){ box.innerHTML=''; return; }
  const hoy=hoyLocal();
  const l=(p.citas||[]).filter(c=>c.estado==='pend').sort((a,b)=>(a.fecha+(a.hora||'')).localeCompare(b.fecha+(b.hora||'')));
  if(!l.length){ box.innerHTML=''; return; }
  box.innerHTML=`<div class="card"><h2 style="margin:0 0 6px">📅 Citas</h2>${l.map(c=>{ const m=FULL.medicos[c.medicoId||p.medicoId];
    return `<div class="hoy-f" style="cursor:default"><b class="hoy-h">${esc(fmtDate(c.fecha))}<br>${c.hora?esc(horaBonita(c.hora)):'Sin hora'}</b>
      <span><b>${c.fecha<hoy?'⚠️ Ya pasó — ¿vino?':c.fecha===hoy?'Hoy':esc(diaSemana(c.fecha))}</b><small>${m?'con '+esc(m.nombre):''}${c.motivo?' · '+esc(c.motivo):''}</small></span>
      ${c.fecha<=hoy? botonesVino(p,c) : ''}</div>`; }).join('')}</div>`;
}
const _abrirDetalleRec=abrirDetalle; abrirDetalle=function(){ const mo=$id('hoyModal'); if(mo) delete mo.dataset.med; const r=_abrirDetalleRec.apply(this, arguments); try{ pintarCitasDetalle(); }catch(e){} return r; };
function infoAviso(a){ if(!a) return null; if(typeof a==='string') return {t:a, por:'', via:''}; return a; }
function supervision(){
  const hoy=hoyLocal(), lim=isoMenos(hoy,14), env=[], pasados=[];
  (DB.patients||[]).forEach(p=>{ if(p.borrado) return; (p.citas||[]).forEach(c=>{
    if(c.estado==='borrar' || !c.fecha) return;
    [7,1].forEach(off=>{
      const dia=diaAviso(c.fecha,off); if(dia>hoy || dia<lim) return;
      const a=infoAviso(c.avisoMano&&c.avisoMano[off]);
      if(a){ env.push({p,c,off,dia,a}); return; }
      if(off===1 && c.fecha<hoy && creadaEl(c)<=dia) pasados.push({p,c,off,dia,a:null});   // la cita pasó y el de 1 día nunca se mandó
    });
  }); });
  const ord=(a,b)=>b.dia.localeCompare(a.dia)||(a.c.hora||'').localeCompare(b.c.hora||'');
  const pend=porRecordar();
  return {hoy:pend.filter(x=>!x.atraso), atr:pend.filter(x=>x.atraso), pasados:pasados.sort(ord), env:env.sort(ord)};
}
function filaSup(x, tipo){
  const m=FULL.medicos[x.c.medicoId||x.p.medicoId];
  const cita=`cita ${esc(fmtDate(x.c.fecha))}${x.c.hora?' '+esc(horaBonita(x.c.hora)):''}${m?' con '+esc(m.nombre):''} · aviso de ${x.off===7?'7 días':'1 día'}`;
  const est= tipo==='ok'? 'Enviado por '+esc(x.a.via||'WhatsApp')+(x.a.por?' · '+esc(x.a.por):'')+(x.a.t?' · '+esc(new Date(x.a.t).toLocaleString('es-NI',{day:'2-digit',month:'2-digit',hour:'numeric',minute:'2-digit'})):'')
    : tipo==='hoy'? 'Toca hoy — todavía no se ha mandado'
    : tipo==='atr'? `NO ENVIADO — atrasado ${x.atraso} ${x.atraso===1?'día':'días'}`
    : 'NO ENVIADO — la cita ya pasó';
  return `<div class="sup-f ${tipo==='ok'?'sup-ok':tipo==='hoy'?'sup-hoy':'sup-no'}"><span class="sup-i">${tipo==='ok'?'✅':tipo==='hoy'?'⏳':'⛔'}</span><span>
    <b>${esc(x.p.nombre)}</b> <small>· ${cita}</small><small class="sup-e">${est}${!x.p.telefono&&tipo!=='ok'?' (no tiene teléfono)':''}</small></span></div>`;
}
function abrirRecordar(){
  const l=porRecordar();
  modalArriba('recModal', `<h2 style="margin:2px 0 2px">⏰ Recordatorios para mandar hoy</h2>
    <div class="sub">Tocá <b>WhatsApp</b>: el mensaje sale escrito, solo le das enviar.</div>
    ${l.map(itemRecordar).join('') || '<div class="muted" style="padding:10px 0">No hay recordatorios pendientes hoy. ✓</div>'}
    ${YO.admin? (()=>{ const s=supervision(), hoy=hoyLocal(), envHoy=s.env.filter(x=>x.a && String(x.a.t||'').slice(0,10)===hoy || x.dia===hoy).length;
      return `<h3 class="sup-t">👁️ Supervisión</h3>
        <div class="sup-res"><span>⏳ Tocan hoy: <b>${s.hoy.length}</b></span><span>⛔ Atrasados: <b>${s.atr.length}</b></span><span>✅ Enviados hoy: <b>${s.env.filter(x=>x.dia===hoy).length}</b></span></div>
        ${s.atr.length? '<div class="sup-sub">Atrasados (no se mandaron en su día)</div>'+s.atr.map(x=>filaSup(x,'atr')).join('') : ''}
        ${s.hoy.length? '<div class="sup-sub">Tocan hoy</div>'+s.hoy.map(x=>filaSup(x,'hoy')).join('') : ''}
        ${s.pasados.length? '<div class="sup-sub">No se mandaron y la cita ya pasó (últimos 14 días)</div>'+s.pasados.map(x=>filaSup(x,'pas')).join('') : ''}
        ${s.env.length? '<div class="sup-sub">Enviados (últimos 14 días)</div>'+s.env.slice(0,40).map(x=>filaSup(x,'ok')).join('') : ''}
        ${!s.atr.length && !s.hoy.length && !s.pasados.length? '<div class="alert alert-info" style="font-size:13px">✅ Todo al día: no hay recordatorios sin mandar.</div>':''}`; })() : ''}`);
}
const _modalHoyRec=modalArriba; modalArriba=function(id,html){ const el=$id(id); if(el && id==='hoyModal' && !/Citas sin marcar/.test(html)) delete el.dataset.med; return _modalHoyRec(id,html); };
const _waRec2=enviarWhatsApp; enviarWhatsApp=function(){ const r=_waRec2.apply(this, arguments); setTimeout(()=>{ if($id('recModal') && !$id('recModal').classList.contains('hidden')) abrirRecordar(); },500); return r; };
const _yaAviseRec=yaAvise; yaAvise=function(){ const r=_yaAviseRec.apply(this, arguments); if($id('recModal') && !$id('recModal').classList.contains('hidden')) abrirRecordar(); return r; };
const _empezarHoy=empezarSesion; empezarSesion=function(){ const r=_empezarHoy.apply(this, arguments); setTimeout(pintarBotonesHoy, 300); return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.btn-arriba{position:relative;white-space:nowrap}.btn-arriba .campana-n{margin-left:4px}.btn-pulso{animation:pulsoRec 1.6s infinite}@keyframes pulsoRec{0%{box-shadow:0 0 0 0 rgba(255,90,90,.7)}70%{box-shadow:0 0 0 9px rgba(255,90,90,0)}100%{box-shadow:0 0 0 0 rgba(255,90,90,0)}}@media(max-width:600px){.btn-arriba .act-txt{display:none}}@media(max-width:480px){.topbar .salir,.topbar .btn-act-arriba{padding:4px 6px!important;margin-left:3px!important;font-size:12px!important}.topbar .btn-perfil{margin-left:3px!important;padding:2px 7px 2px 2px!important;gap:3px!important;font-size:11px!important}.topbar .btn-perfil .av-mini{width:24px!important;height:24px!important}.topbar .logo img{height:24px!important}.topbar{padding-left:6px!important;padding-right:6px!important}}.sup-t{margin:18px 0 6px;font-size:16px}.sup-res{display:flex;gap:16px;flex-wrap:wrap;font-size:13.5px;margin-bottom:6px}.sup-sub{font-weight:800;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#667;margin:10px 0 2px}.sup-f{display:flex;gap:10px;padding:8px 0;border-top:1px solid #eef1f5;font-family:"Helvetica Neue",Arial,sans-serif;font-size:13.5px}.sup-f small{display:block;color:#667;font-size:12px}.sup-no .sup-e{color:#c0392b;font-weight:800}.sup-ok .sup-e{color:#1f7a45}.sup-hoy .sup-e{color:#8a5a00;font-weight:700}.hoy-f{display:flex;gap:12px;align-items:center;padding:10px 4px;border-top:1px solid #eef1f5;cursor:pointer;font-family:"Helvetica Neue",Arial,sans-serif}.hoy-f small{display:block;color:#667;font-size:12.5px}.hoy-h{min-width:78px;color:#0d4d8f}.hoy-ya{opacity:.55}.hoy-ok{margin-left:auto;font-size:12px;color:#1f9d55;font-weight:700}.hoy-no{margin-left:auto;font-size:12px;color:#b42318;font-weight:700}.vino-b{margin-left:auto;display:flex;gap:6px;flex:none}.res-link{color:#b42318;text-decoration:underline}';
  document.head.appendChild(st); })();

/* ================= SUPERVISIÓN DE TODO EL EQUIPO (administradores, en Actividad) ================= */
function pendientesDe(m){
  const hoy=hoyLocal(), lim=new Date(); lim.setDate(lim.getDate()-60); const desde=isoLocal(lim);
  const vivos=(DB.patients||[]).filter(p=>!p.borrado), al=[], ok=[];
  if(m.rol==='recepcion'){
    const sv=supervision();
    if(sv.atr.length) al.push(sv.atr.length+' recordatorio(s) de WhatsApp atrasados (no se mandaron en su día)');
    if(sv.pasados.length) al.push(sv.pasados.length+' recordatorio(s) que nunca se mandaron y la cita ya pasó (14 días)');
    const web=(FULL.pedidosWeb||[]).length; if(web) al.push(web+' pedido(s) de cita de la página web sin atender');
    try{ const ia=icPorAgendar().length; if(ia) al.push(ia+' interconsulta(s) por agendar'); }catch(e){}
    return {al, ok};
  }
  let hoyT=0, hoyV=0, nSin=0;
  vivos.forEach(p=>(p.citas||[]).forEach(c=>{
    if((c.medicoId||p.medicoId)!==m.id || c.estado==='borrar') return;
    if(c.fecha===hoy){ hoyT++; if(c.estado==='hecha') hoyV++; }
    if(c.fecha<hoy && c.fecha>=desde && c.estado==='pend') nSin++;
  }));
  if(hoyT) ok.push('Hoy: '+hoyV+' de '+hoyT+' cita(s) atendidas');
  if(nSin) al.push({t:nSin+' cita(s) pasadas sin marcar si el paciente vino — tocá aquí para marcarlas', click:`abrirSinCerrar('${m.id}')`});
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
      (s.al.length? `<div class="res-al">${s.al.map(x=>typeof x==='string'? '⚠️ '+esc(x) : `<a href="#" class="res-link" onclick="event.stopPropagation();${x.click};return false">⚠️ ${esc(x.t)}</a>`).join('<br>')}</div>` : `<div class="res-ok">✅ Nada pendiente</div>`));
    if(s.al.length) card.classList.add('res-pend');
  });
  const box=$id('supResumen');
  if(box) box.innerHTML = conPend? `<div class="alert alert-warn" style="font-size:13px;margin:6px 0 10px">⚠️ <b>${conPend}</b> persona(s) del equipo tienen cosas pendientes. Están marcadas en rojo abajo.</div>` : `<div class="alert alert-info" style="font-size:13px;margin:6px 0 10px">✅ Todo el equipo está al día.</div>`;
  return r;
};
(function(){ const st=document.createElement('style');
  st.textContent='.res-al{margin-top:8px;font-size:12.5px;color:#b42318;font-weight:700;line-height:1.5}.res-ok{margin-top:6px;font-size:12.5px;color:#1f7a45;line-height:1.5}.res-pend{border-color:#e5a3a3!important;box-shadow:inset 4px 0 0 #d23c3c}';
  document.head.appendChild(st); })();
