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
function marcarAvisoMano(pid,cid){
  const {p,c}=findCita(pid,cid); if(!c) return;
  const off= c.fecha===isoMas(7)? 7 : c.fecha===isoMas(1)? 1 : 0; if(!off) return;
  c.avisoMano=Object.assign({}, c.avisoMano||{}, {[off]:new Date().toISOString()}); c.mod=new Date().toISOString(); p.modificado=c.mod;
}
function yaAvise(pid,cid){ marcarAvisoMano(pid,cid); saveDB(DB); registrar('Marcó recordatorio enviado', (findCita(pid,cid).p||{}).nombre||''); pintarRecordar(); actualizarCampana(); }
const _waRec=enviarWhatsApp; enviarWhatsApp=function(pid,cid){ marcarAvisoMano(pid,cid); const r=_waRec.apply(this, arguments); setTimeout(()=>{ pintarRecordar(); actualizarCampana(); },450); return r; };
const _smsRec=enviarSMS; enviarSMS=function(pid,cid){ marcarAvisoMano(pid,cid); const r=_smsRec.apply(this, arguments); setTimeout(()=>{ pintarRecordar(); actualizarCampana(); },450); return r; };
const _renderCitasRec=renderCitas; renderCitas=function(){ const r=_renderCitasRec.apply(this, arguments); pintarRecordar(); return r; };
// 🔔: también cuenta los recordatorios pendientes
const _icNuevasRec=icNuevas; icNuevas=function(){ return _icNuevasRec() + porRecordar().length; };
const _pintarAvisosRec=pintarAvisos;
pintarAvisos=function(){
  const r=_pintarAvisosRec.apply(this, arguments);
  const box=$id('listaAvisos'); const l=porRecordar();
  if(box && veRecordar()) box.insertAdjacentHTML('afterbegin', `<h2>📲 Recordatorios para mandar hoy</h2><div class="sub">Pacientes a los que hay que mandarles el recordatorio de su cita (7 días antes y 1 día antes).</div>${l.map(itemRecordar).join('')||'<div class="muted">No hay recordatorios pendientes hoy. ✓</div>'}<div style="height:14px"></div>`);
  return r;
};
const _refrescarRec=refrescarPantalla;
refrescarPantalla=function(){ const r=_refrescarRec.apply(this, arguments); try{ actualizarCampana(); if($id('view-citas').classList.contains('active')) pintarRecordar(); }catch(e){} return r; };
const _empezarRec=empezarSesion;
empezarSesion=function(){ const r=_empezarRec.apply(this, arguments); setTimeout(()=>{ const n=porRecordar().length; if(n) toast('📲 Hoy hay '+n+' recordatorio(s) de cita para mandar por WhatsApp (en Citas)'); actualizarCampana(); }, 1500); return r; };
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
