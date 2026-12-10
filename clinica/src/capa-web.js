/* ================= PEDIDOS DE CITA DESDE LA PÁGINA WEB =================
   La página pública (clinicaseniors.github.io/sitio) guarda el pedido en el Google de la clínica.
   Aquí la recepción y los administradores los ven en Citas, los agendan y el paciente recibe el aviso por texto. */
FULL.pedidosWeb = FULL.pedidosWeb || [];
FULL.webHechas = FULL.webHechas || {};
let WEB_AGENDANDO = null, WEB_AGENDANDO_LOCK = false;
function veWeb(){ return !!(YO && (YO.admin || esRecep()) && modoGoogle()); }
const _llamarWeb = llamar;
llamar = async function(d){
  const hechas = (d && d.accion==='sync' && Object.keys(FULL.webHechas).length) ? Object.assign({}, FULL.webHechas) : null;
  if(hechas) d.webHechas = hechas;
  const r = await _llamarWeb(d);
  if(d && d.accion==='sync' && r && r.ok){
    if(hechas) Object.keys(hechas).forEach(id=>{ if(FULL.webHechas[id]===hechas[id]) delete FULL.webHechas[id]; });
    if(r.pedidosWeb){ FULL.pedidosWeb = r.pedidosWeb; FULL.webServidor = true; }
    setTimeout(()=>{ pintarPedidosWeb(); try{ renderCitasBanner(); }catch(e){} }, 0);
  }
  return r;
};
function pedidosVisibles(){ return (FULL.pedidosWeb||[]).filter(x=>!FULL.webHechas[x.id]).sort((a,b)=>a.recibida-b.recibida); }
function telWeb(t){ return String(t||'').replace(/\D/g,'').slice(-8); }
function hace(t){
  const m=Math.round((Date.now()-t)/60000);
  if(m<1) return 'hace un momento'; if(m<60) return 'hace '+m+' min';
  const h=Math.round(m/60); if(h<24) return 'hace '+h+' h';
  const d=Math.round(h/24); return 'hace '+d+(d===1?' día':' días');
}
function pintarPedidosWeb(){
  let box=$id('pedidosWeb');
  const vista=$id('view-citas'); if(!vista) return;
  if(!box){ box=document.createElement('div'); box.id='pedidosWeb'; vista.insertBefore(box, vista.firstChild); }
  const l=pedidosVisibles();
  if(!veWeb() || !l.length){ box.innerHTML=''; return; }
  box.innerHTML=`<div class="card web-card"><h2>🌐 Pedidos desde la página web <span class="web-n">${l.length}</span></h2>
    <div class="sub">Pacientes que pidieron cita en la página de la clínica. Tocá <b>📅 Agendar</b>, poné día, hora y doctor, y guardá: al paciente le llega el aviso.</div>
    ${l.map(x=>{ const ya=FULL.patients.find(p=>!p.borrado && p.telefono && telWeb(p.telefono)===telWeb(x.telefono));
      return `<div class="web-item">
      <div class="cita-top"><span class="cita-nom">${esc(x.nombre)}${x.edad?` <small class="muted">· ${esc(x.edad)} años</small>`:''}</span><span class="muted" style="font-size:12px">${esc(hace(x.recibida))}</span></div>
      <div class="cita-meta">📞 ${esc(x.telefono)} · 🩺 ${esc(x.especialidad||'Sin especialidad')} · 🕐 ${esc(x.cuando||'—')}</div>
      ${x.motivo?`<div class="cita-meta">📝 ${esc(x.motivo)}</div>`:''}
      ${ya?`<div class="cita-meta">✅ Ya tiene expediente: <b>${esc(ya.nombre)}</b> (Exp. ${esc(ya.expediente)})</div>`:'<div class="cita-meta">🆕 Paciente nuevo: se le abre el expediente al agendar</div>'}
      <div class="cita-btns">
        <button class="btn btn-primary btn-sm" onclick="agendarWeb('${x.id}')">📅 Agendar</button>
        <a class="btn btn-wa btn-sm" href="https://wa.me/${'505'+telWeb(x.telefono)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn btn-secondary btn-sm" href="tel:${esc(String(x.telefono).replace(/[^\d+]/g,''))}">Llamar</a>
        <button class="btn btn-ghost btn-sm" onclick="descartarWeb('${x.id}')">✕ Descartar</button>
      </div></div>`; }).join('')}</div>`;
}
function marcarWeb(id, estado){
  FULL.webHechas[id]=estado; FULL.pedidosWeb=(FULL.pedidosWeb||[]).filter(x=>x.id!==id);
  guardarFull(); pintarPedidosWeb(); try{ renderCitasBanner(); }catch(e){} sincronizarPronto();
}
function descartarWeb(id){
  const x=(FULL.pedidosWeb||[]).find(y=>y.id===id); if(!x) return;
  if(!confirm('¿Quitar el pedido de '+x.nombre+'? (por ejemplo, si ya se le atendió por teléfono o era una prueba)')) return;
  registrar('Descartó un pedido de cita de la página web', x.nombre); marcarWeb(id,'descartada');
}
function agendarWeb(id){
  const x=(FULL.pedidosWeb||[]).find(y=>y.id===id); if(!x) return;
  WEB_AGENDANDO=id;
  showView('citas'); limpiarFormCita();
  const esp=norm(x.especialidad||'');
  const doc=esp && doctores().find(m=>norm(m.especialidad||'')===esp || norm(m.subespecialidad||'')===esp);
  if(doc && $id('cita_medico')) $id('cita_medico').value=doc.id;
  $id('cita_motivo').value=[x.especialidad && !/^no se/i.test(norm(x.especialidad))?x.especialidad:'', x.motivo].filter(Boolean).join(' — ').slice(0,200);
  const ya=FULL.patients.find(p=>!p.borrado && p.telefono && telWeb(p.telefono)===telWeb(x.telefono));
  if(ya){ elegirPacienteCita(ya.id); toast('Paciente encontrado. Poné la fecha, la hora y el doctor.'); $id('cita_fecha').focus(); }
  else {
    $id('cpForm').classList.remove('hidden');
    $id('cp_nombre').value=x.nombre; $id('cp_tel').value=x.telefono;
    toast('Paciente nuevo: revisá sus datos, elegí el doctor y tocá guardar.');
  }
  window.scrollTo(0,0);
  pintarAvisoWeb();
}
function pintarAvisoWeb(){
  let a=$id('webAgendando'); const t=$id('citaFormTitle'); if(!t) return;
  if(!a){ a=document.createElement('div'); a.id='webAgendando'; t.parentNode.insertBefore(a, t.nextSibling); }
  const x=WEB_AGENDANDO && (FULL.pedidosWeb||[]).find(y=>y.id===WEB_AGENDANDO);
  a.innerHTML = x? `<div class="alert alert-info" style="font-size:13px;margin:6px 0">🌐 Agendando el pedido de la página web de <b>${esc(x.nombre)}</b> (prefiere: ${esc(x.cuando||'—')}). <a href="#" onclick="WEB_AGENDANDO=null;pintarAvisoWeb();return false">Cancelar</a></div>` : '';
}
const _guardarCitaWeb = guardarCita;
guardarCita = function(){
  const pid=citaPacienteId, p=pid && getPatient(pid), antes=p? (p.citas||[]).length : -1, wid=WEB_AGENDANDO;
  WEB_AGENDANDO_LOCK=true; let r; try{ r=_guardarCitaWeb.apply(this, arguments); } finally{ WEB_AGENDANDO_LOCK=false; }
  const p2=pid && getPatient(pid);
  if(wid && p2 && (p2.citas||[]).length>antes){
    const x=(FULL.pedidosWeb||[]).find(y=>y.id===wid);
    if(x && !p2.telefono){ p2.telefono=x.telefono; saveDB(DB); }
    registrar('Agendó un pedido de cita de la página web', x? x.nombre : '');
    marcarWeb(wid,'agendada'); WEB_AGENDANDO=null; pintarAvisoWeb();
  }
  return r;
};
const _limpiarFormCitaWeb = limpiarFormCita;
limpiarFormCita = function(){ const r=_limpiarFormCitaWeb.apply(this, arguments); if(!WEB_AGENDANDO_LOCK) { WEB_AGENDANDO=null; pintarAvisoWeb(); } return r; };
// agendarWeb limpia el formulario antes de llenar: que eso no borre el pedido que se está agendando
const _agendarWeb = agendarWeb;
agendarWeb = function(id){ WEB_AGENDANDO_LOCK=true; try{ return _agendarWeb(id); } finally{ WEB_AGENDANDO_LOCK=false; } };
const _bannerWeb = renderCitasBanner;
renderCitasBanner = function(){
  const r=_bannerWeb.apply(this, arguments);
  const el=$id('citasBanner'); const n=veWeb()? pedidosVisibles().length : 0;
  if(el && n) el.insertAdjacentHTML('afterbegin', `<button class="cita-banner web-banner" onclick="showView('citas');renderCitas()">🌐 ${n} ${n===1?'pedido':'pedidos'} de cita desde la página web ›</button>`);
  return r;
};
const _renderCitasWeb = renderCitas;
renderCitas = function(){ const r=_renderCitasWeb.apply(this, arguments); pintarPedidosWeb(); pintarAvisoWeb(); return r; };
(function(){
  const st=document.createElement('style');
  st.textContent=`.web-card{border:2px solid #2fc1d3;background:linear-gradient(180deg,#f0fbfd,#fff)}
  .web-n{display:inline-block;min-width:24px;padding:1px 8px;border-radius:999px;background:#e0457b;color:#fff;font-size:13px;vertical-align:middle;text-align:center}
  .web-item{border-top:1px solid #dbe7f0;padding:10px 0}
  .web-banner{background:#e6f8fb!important;border-color:#2fc1d3!important;margin-bottom:6px}`;
  document.head.appendChild(st);
})();

/* ================= SINCRONIZAR DE VERDAD =================
   Botón en la barra de estado: sube lo pendiente de este aparato y vuelve a bajar TODO de la base de datos. */
async function sincronizarTodo(){
  if(!YO || !modoGoogle()) return toast('Este aparato no está conectado a la base de datos de la clínica');
  if(sincronizando){ toast('Ya está sincronizando…'); return; }
  FULL.since[YO.id]=0; FULL.medVer=-1; FULL._revisarFoto=true; guardarFull();
  toast('🔄 Sincronizando…');
  const ok=await sincronizar();
  if(ok && FULL._subirFoto){ delete FULL._subirFoto; await sincronizar(); }
  const n=FULL.patients.filter(p=>!p.borrado).length, pend=Object.keys(FULL.pend).length+Object.keys(FULL.medPend||{}).length;
  alert(ok && !pend ? '✅ Sincronizado.\n\nTodo lo de este aparato ya está en la base de datos de la clínica, y aquí ya tenés lo último de todos los aparatos ('+n+' pacientes).'
    : '❌ No se pudo sincronizar.\n\n'+(errorSync||'Revisá el internet')+(pend?'\n\nHay '+pend+' cambio(s) de este aparato guardados aquí: se suben solos cuando haya conexión.':''));
}
// si el servidor no tiene mi foto pero este aparato sí, se vuelve a subir
const _llamarFoto = llamar;
llamar = async function(d){
  const r = await _llamarFoto(d);
  if(d && d.accion==='sync' && r && r.ok && r.medicos && YO){
    const srv=r.medicos.find(m=>m.id===YO.id), mio=FULL.medicos[YO.id];
    if(srv && mio && mio.foto && !srv.foto && !(FULL.medPend||{})[YO.id]){ FULL.medPend=FULL.medPend||{}; FULL.medPend[YO.id]=Date.now(); FULL._subirFoto=true; setTimeout(()=>{ guardarFull(); sincronizarPronto(); },0); }
  }
  return r;
};
const _pintarEstadoWeb = pintarEstado;
pintarEstado = function(subiendo){
  const r=_pintarEstadoWeb.apply(this, arguments);
  const el=$id('estadoBar');
  if(el && YO && modoGoogle() && !subiendo){
    const b=document.createElement('button'); b.type='button'; b.className='btn-sinc'; b.textContent='🔄 Sincronizar'; b.onclick=sincronizarTodo;
    el.appendChild(document.createTextNode(' ')); el.appendChild(b);
  }
  return r;
};
(function(){ const st=document.createElement('style'); st.textContent='.btn-sinc{margin-left:8px;border:1.5px solid currentColor;background:#fff;color:inherit;border-radius:999px;padding:3px 12px;font:700 13px inherit;cursor:pointer}'; document.head.appendChild(st); })();
