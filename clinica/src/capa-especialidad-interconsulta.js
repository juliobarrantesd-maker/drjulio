/* ================= ESPECIALIDAD EN LA CONSULTA, FORMULARIO DE MÉDICOS E INTERCONSULTAS ================= */

/* ---------- formulario de Médicos: título, especialidad y subespecialidad ---------- */
function espFormInit(){
  const t=$id('m_tit'); if(!t || t.options.length) return;
  t.innerHTML='<option value="">—</option>'+TITULOS.map(x=>`<option>${x}</option>`).join('');
  $id('m_espSel').innerHTML='<option value="">— Elegí la especialidad —</option>'+ESPECIALIDADES.map(e=>`<option>${esc(e.n)}</option>`).join('')+'<option value="Otra">Otra…</option>';
}
function espSubOpciones(valor){
  const e=ESPECIALIDADES.find(x=>x.n===$id('m_espSel').value);
  $id('m_espOtra').classList.toggle('hidden', $id('m_espSel').value!=='Otra');
  $id('m_subSel').innerHTML='<option value="">Ninguna</option>'+((e&&e.sub)||[]).map(s=>`<option>${esc(s)}</option>`).join('')+'<option value="Otra">Otra…</option>';
  if(valor!==undefined){
    if(!valor) $id('m_subSel').value='';
    else if([...$id('m_subSel').options].some(o=>o.value===valor)) $id('m_subSel').value=valor;
    else { $id('m_subSel').value='Otra'; $id('m_subOtra').value=valor; }
  }
  espSubOtra();
}
function espSubOtra(){ $id('m_subOtra').classList.toggle('hidden', $id('m_subSel').value!=='Otra'); espComponer(); }
function espComponer(){
  const s=$id('m_espSel').value, u=$id('m_subSel').value;
  $id('m_esp').value = s==='Otra'? $id('m_espOtra').value.trim() : s;
  $id('m_sub').value = u==='Otra'? $id('m_subOtra').value.trim() : u;
}
function espFormCargar(m){
  espFormInit();
  m=m||{};
  let esp=m.especialidad||'', sub=m.subespecialidad||'';
  let e=ESPECIALIDADES.find(x=>x.n===esp);
  if(!e && esp){   // ej. "Medicina Interna y Geriatría" → Medicina Interna + Geriatría
    e=ESPECIALIDADES.find(x=>norm(esp).indexOf(norm(x.n))===0) || ESPECIALIDADES.find(x=>norm(esp).indexOf(norm(x.n))>=0);
    if(e && !sub){ const resto=norm(esp).replace(norm(e.n),''); sub=(e.sub.find(s=>resto.indexOf(norm(s))>=0))||''; }
  }
  $id('m_espSel').value = e? e.n : (esp? 'Otra' : ''); $id('m_espOtra').value = e? '' : esp;
  $id('m_subOtra').value='';
  espSubOpciones(sub);
  const tit=(String(m.nombre||'').match(/^(Dr|Dra|Lic|MSc|Enf|Téc)\./)||[])[0]||m.titulo||'';
  $id('m_tit').value=tit;
  espComponer();
}
const _guardarMedicoOrig=guardarMedico;
guardarMedico=async function(){
  espComponer();
  const t=$id('m_tit').value, n=$id('m_nombre').value.trim();
  if(t && $id('m_rol').value!=='recepcion' && n && !/^(Dr|Dra|Lic|MSc|Enf|Téc)\.\s/.test(n)) $id('m_nombre').value=t+' '+n;
  return _guardarMedicoOrig();
};
const _limpiarMedicoOrig=limpiarMedico;
limpiarMedico=function(){ const r=_limpiarMedicoOrig(); try{ espFormCargar({}); }catch(e){} return r; };
const _editarMedicoOrig=editarMedico;
editarMedico=function(id){ const r=_editarMedicoOrig(id); const m=FULL.medicos[id]; if(m) espFormCargar(m); return r; };
function espDe(m){ return [m.especialidad, m.subespecialidad].filter(Boolean).join(' · '); }

/* ---------- valoración de la especialidad + EKG al final del examen físico ---------- */
let ESP_ACTIVAS=[];
function espCampo(k,c,v){
  const id=`esp_${k}_${c.k}`, val=esc(v||'');
  // lista para elegir, pero siempre se puede escribir libre
  const sug=(c.t==='txt'||c.t==='sel')? sugerenciasDe(k,c) : null;
  if(sug) return `<div class="esp-f"><label>${esc(c.n)}</label><input id="${id}" list="dl_${id}" class="con-lista" placeholder="${esc(c.ph||'Elegí de la lista o escribí')}" value="${val}" autocomplete="off"><datalist id="dl_${id}">${sug.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>`;
  if(c.t==='sel') return `<div class="esp-f"><label>${esc(c.n)}</label><select id="${id}"><option value="">—</option>${c.o.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
  if(c.t==='area') return `<div class="esp-f esp-ancho"><label>${esc(c.n)}</label><textarea id="${id}" placeholder="${esc(c.ph||'')}">${val}</textarea></div>`;
  return `<div class="esp-f"><label>${esc(c.n)}</label><input id="${id}" ${c.t==='num'?'inputmode="decimal"':''} placeholder="${esc(c.ph||'')}" value="${val}"></div>`;
}
function espRender(keys, datos){
  const box=$id('espSeccion'); if(!box) return;
  datos=datos||{}; ESP_ACTIVAS=keys.slice();
  let h='';
  ESP_ACTIVAS.forEach(k=>{
    const P=PLANTILLAS[k]; if(!P) return;
    const d=datos[k]||{}, lleno=Object.keys(d).length>0;
    h+=`<details class="esp-card" ${(k!=='ekg'||lleno)?'open':''}><summary>${P.i} ${k==='ekg'?esc(P.n):'Valoración de '+esc(P.n)}${lleno?' <span class="esp-lleno">con datos</span>':''}</summary>
      <div class="esp-grid">${P.c.map(c=>espCampo(k,c,d[c.k])).join('')}</div></details>`;
  });
  const otras=Object.keys(PLANTILLAS).filter(k=>ESP_ACTIVAS.indexOf(k)<0);
  h+=`<div class="esp-mas"><select onchange="espAgregar(this.value)"><option value="">➕ Agregar valoración de otra especialidad…</option>${otras.map(k=>`<option value="${k}">${esc(PLANTILLAS[k].n)}</option>`).join('')}</select></div>`;
  box.innerHTML=h;
}
function espAgregar(k){ if(!k) return; const d=espLeer(); ESP_ACTIVAS.splice(ESP_ACTIVAS.length-1,0,k); espRender(ESP_ACTIVAS, d); }
function espLeer(){
  const o={};
  ESP_ACTIVAS.forEach(k=>{ const v={}; (PLANTILLAS[k]||{c:[]}).c.forEach(c=>{ const el=$id(`esp_${k}_${c.k}`); if(el && el.value.trim()) v[c.k]=el.value.trim(); }); if(Object.keys(v).length) o[k]=v; });
  return o;
}
function espBloques(e){
  const out=[]; const esp=(e&&e.esp)||{};
  Object.keys(esp).forEach(k=>{ const P=PLANTILLAS[k]; if(!P) return;
    const t=P.c.filter(c=>esp[k][c.k]).map(c=>c.n+': '+esp[k][c.k]).join('\n');
    if(t) out.push([(k==='ekg'?'LECTURA DE EKG':'VALORACIÓN DE '+P.n.toUpperCase()), t]); });
  return out;
}
function espTexto(e){ return espBloques(e).map(([t,x])=>t+'\n'+x).join('\n\n'); }
const _nuevoEncOrig=nuevoEncuentro;
nuevoEncuentro=function(){ const r=_nuevoEncOrig.apply(this, arguments); try{ espRender(plantillasDe(YO), {}); }catch(e){} return r; };
const _editarEncOrig2=editarEncuentro;
editarEncuentro=function(id){
  const r=_editarEncOrig2(id);
  const p=getPatient(currentPatientId), e=p && (p.encuentros||[]).find(x=>x.id===id);
  if(e && editingEncId===id){ const keys=plantillasDe(YO); Object.keys(e.esp||{}).forEach(k=>{ if(keys.indexOf(k)<0) keys.splice(keys.length-1,0,k); }); espRender(keys, e.esp||{}); }
  return r;
};
const _readEncOrig=readEncounter;
readEncounter=function(){ const e=_readEncOrig(); e.esp=espLeer(); return e; };
const _notaTextoOrig=notaTexto;
notaTexto=function(p,e){
  let t=_notaTextoOrig(p,e); const x=espTexto(e); if(!x) return t;
  const i=t.search(/\n\n?(Análisis:|Impresión diagnóstica:)/);
  return i>=0? t.slice(0,i)+'\n'+x+'\n'+t.slice(i) : t+'\n'+x+'\n';
};

/* ---------- INTERCONSULTAS ---------- */
function icTodas(){ const out=[]; DB.patients.forEach(p=>(p.interconsultas||[]).forEach(ic=>out.push({p, ic}))); return out.sort((a,b)=>(b.ic.fecha||'').localeCompare(a.ic.fecha||'')); }
function icCita(p, ic){ return (p.citas||[]).find(c=>(c.medicoId||p.medicoId)===ic.para && c.estado!=='borrar' && (c.mod||'')>=(ic.fecha||'')); }
function icRecibidas(){ return icTodas().filter(x=>x.ic.para===YO.id); }
function icPedidas(){ return icTodas().filter(x=>x.ic.de===YO.id); }
function icPorAgendar(){ return icTodas().filter(x=>x.ic.agendar && x.ic.estado!=='rechazada' && !icCita(x.p, x.ic)); }
function icNuevas(){ return esRecep()? icPorAgendar().length : icRecibidas().filter(x=>x.ic.estado==='pendiente').length + icPedidas().filter(x=>x.ic.estado==='respondida' && !x.ic.vista).length; }
function actualizarCampana(){
  const b=$id('btnAvisos'); if(!b) return;
  if(!YO){ b.classList.add('hidden'); return; }
  const n=icNuevas(); b.classList.remove('hidden');
  b.innerHTML='🔔'+(n?`<span class="campana-n">${n}</span>`:'');
  b.title=n? n+' aviso(s) de interconsulta' : 'Interconsultas';
}
function urgTag(u){ return `<span class="ic-urg ic-${u==='Urgente'?'alta':u==='Prioritaria'?'media':'baja'}">${esc(u||'Rutina')}</span>`; }
function estTag(ic){ const m={pendiente:'⏳ Pendiente',aceptada:'✅ Aceptada',respondida:'📝 Respondida',rechazada:'✖ Rechazada'}; return `<span class="ic-est">${m[ic.estado]||ic.estado}</span>`; }

function generarEpicrisis(p, motivo){
  const enc=(p.encuentros||[]).slice().sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));
  const u=enc[enc.length-1]; const L=[];
  L.push('EPICRISIS — RESUMEN DEL EXPEDIENTE CLÍNICO');
  L.push(`Paciente: ${p.nombre}${p.edad?' · '+p.edad+' años':''}${p.sexo?' · '+p.sexo:''} · Exp. ${p.expediente||''}${p.cedula?' · Cédula '+p.cedula:''}`);
  L.push(`Médico tratante: ${nombreMedico(p.medicoId)}`);
  if(motivo) L.push(`\nMOTIVO DE LA INTERCONSULTA\n${motivo}`);
  const ant=[p.app&&'Personales patológicos: '+p.app, p.apnp&&'No patológicos: '+p.apnp, p.aqx&&'Quirúrgicos: '+p.aqx, p.afam&&'Familiares: '+p.afam, agoTexto(p)&&'Gineco-obstétricos: '+agoTexto(p), vacTexto(p)&&'Vacunas: '+vacTexto(p)].filter(Boolean);
  if(ant.length) L.push('\nANTECEDENTES\n'+ant.join('\n'));
  L.push('Alergias: '+(p.alergias||'No registradas'));
  const dx={}; enc.forEach(e=>{ String(e.dx||'').split('\n').map(x=>x.trim()).filter(Boolean).forEach(d=>{ if(!dx[d]) dx[d]=e.fecha; }); });
  if(Object.keys(dx).length) L.push('\nDIAGNÓSTICOS REGISTRADOS\n'+Object.keys(dx).map(d=>`• ${d} (desde ${fmtDate(String(dx[d]).slice(0,10))})`).join('\n'));
  if(u){
    if(u.meds&&u.meds.length) L.push('\nMEDICAMENTOS ACTUALES\n'+u.meds.map(m=>`• ${m.nombre} ${m.dosis||''} — ${m.indicacion||''}`).join('\n'));
    L.push(`\nÚLTIMA CONSULTA (${fmtDateTime(u.fecha)}${u.medicoNombre?' · '+u.medicoNombre:''})`);
    if(u.mc) L.push('Motivo: '+u.mc);
    const sv=[u.pa&&'PA '+u.pa,u.fc&&'FC '+u.fc,u.fr&&'FR '+u.fr,u.temp&&'T° '+u.temp,u.peso&&'Peso '+u.peso+' kg',u.imc&&'IMC '+u.imc].filter(Boolean).join(' · ');
    if(sv) L.push('Signos vitales: '+sv);
    if(u.examen) L.push('Examen físico:\n'+u.examen);
    const x=espTexto(u); if(x) L.push(x);
    if(u.analisis) L.push('Análisis: '+u.analisis);
    if(u.dx) L.push('Impresión diagnóstica: '+u.dx);
    if(u.plan) L.push('Plan: '+u.plan);
    if(u.lab) L.push('Exámenes indicados: '+u.lab);
  }
  const es=(p.escalas||[]).slice(-8); if(es.length) L.push('\nESCALAS APLICADAS\n'+es.map(x=>`• ${x.nombre}: ${x.resultado} (${fmtDate(String(x.fecha).slice(0,10))})`).join('\n'));
  const ad=(p.adjuntos||[]); if(ad.length) L.push('\nESTUDIOS E IMÁGENES EN EL EXPEDIENTE\n'+ad.map(x=>`• ${x.desc||x.nombre} (${fmtDate(String(x.fecha).slice(0,10))})`).join('\n'));
  L.push(`\nTotal de consultas registradas: ${enc.length}`);
  return L.join('\n');
}
let IC_PACIENTE=null;
function abrirInterconsulta(){
  const p=getPatient(currentPatientId); if(!p) return; IC_PACIENTE=p.id;
  const docs=doctores().filter(m=>m.id!==YO.id);
  if(!docs.length) return alert('Todavía no hay otros médicos en la clínica. Agregalos en Médicos.');
  const esps=[...new Set(docs.map(m=>m.especialidad).filter(Boolean))].sort();
  $id('ic_esp').innerHTML='<option value="">Todas las especialidades</option>'+esps.map(e=>`<option>${esc(e)}</option>`).join('');
  icFiltrarMedicos();
  $id('ic_paciente').textContent=p.nombre+' · Exp. '+(p.expediente||'');
  $id('ic_motivo').value=''; $id('ic_urg').value='Rutina'; $id('ic_agendar').checked=true;
  $id('ic_epi').value=generarEpicrisis(p,'');
  showView('interconsulta');
}
function icFiltrarMedicos(){
  const e=$id('ic_esp').value;
  const docs=doctores().filter(m=>m.id!==YO.id && (!e || m.especialidad===e));
  $id('ic_med').innerHTML='<option value="">— Elegí el doctor —</option>'+docs.map(m=>`<option value="${esc(m.id)}">${esc(m.nombre)}${espDe(m)?' · '+esc(espDe(m)):''}</option>`).join('');
  if(docs.length===1) $id('ic_med').value=docs[0].id;
  icPintarCompartir();
}
function icPintarCompartir(){
  const m=FULL.medicos[$id('ic_med').value], p=getPatient(IC_PACIENTE);
  const ya=m && p && (m.id===p.medicoId || (p.compartidos||[]).indexOf(m.id)>=0);
  $id('ic_compartirTxt').textContent = m? (ya? 'El expediente ya está compartido con '+m.nombre : 'Compartir el expediente con '+m.nombre) : 'Compartir el expediente con el doctor elegido';
  $id('ic_compartir').checked=!!ya;
}
function icActualizarEpi(){
  const p=getPatient(IC_PACIENTE); if(!p) return;
  const t=$id('ic_epi').value; if(!t || /^EPICRISIS — RESUMEN DEL EXPEDIENTE CLÍNICO/.test(t)) $id('ic_epi').value=generarEpicrisis(p, $id('ic_motivo').value.trim());
}
function enviarInterconsulta(){
  const p=getPatient(IC_PACIENTE); if(!p) return;
  const para=$id('ic_med').value, motivo=$id('ic_motivo').value.trim();
  if(!para) return alert('Elegí el doctor al que le pedís la interconsulta.');
  if(!motivo) return alert('Escribí el motivo: qué necesitás que valore el especialista.');
  if(!$id('ic_compartir').checked) return alert('Primero marcá "Compartir el expediente con '+(FULL.medicos[para]||{}).nombre+'".\n\nSi no se lo compartís, no va a poder ver el expediente del paciente. Después le podés quitar el permiso en Editar datos del paciente → Compartir.');
  icActualizarEpi();
  const m=FULL.medicos[para], now=new Date().toISOString();
  p.interconsultas=p.interconsultas||[];
  p.interconsultas.push({id:'ic'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), de:YO.id, deNombre:YO.nombre, para, paraNombre:m.nombre,
    motivo, urgencia:$id('ic_urg').value, epicrisis:$id('ic_epi').value, agendar:$id('ic_agendar').checked, fecha:now, estado:'pendiente', mod:now});
  p.compartidos=p.compartidos||[]; if(para!==p.medicoId && p.compartidos.indexOf(para)<0) p.compartidos.push(para);
  p.modificado=now;
  saveDB(DB);
  registrar('Solicitó interconsulta a', m.nombre+' para '+p.nombre+' — '+motivo.slice(0,80));
  toast('Expediente compartido e interconsulta enviada a '+m.nombre+' ✓');
  abrirDetalle(p.id);
}
function icBuscar(pid, id){ const p=getPatient(pid); return {p, ic:p && (p.interconsultas||[]).find(x=>x.id===id)}; }
function icCambiar(pid, id, cambios, accion){
  const {p,ic}=icBuscar(pid,id); if(!ic) return;
  Object.assign(ic, cambios, {mod:new Date().toISOString()}); p.modificado=ic.mod;
  saveDB(DB); if(accion) registrar(accion, p.nombre); pintarAvisos(); actualizarCampana();
}
function icAceptar(pid,id){ icCambiar(pid,id,{estado:'aceptada', fechaAcepta:new Date().toISOString()}, 'Aceptó la interconsulta de'); toast('Interconsulta aceptada ✓'); }
function icRechazar(pid,id){ const r=prompt('¿Por qué no podés atender esta interconsulta? (se le avisa al médico que la pidió)'); if(r===null) return; icCambiar(pid,id,{estado:'rechazada', respuesta:r, fechaResp:new Date().toISOString(), respondidoPor:YO.id}, 'Rechazó la interconsulta de'); }
function icResponder(pid,id){
  const t=($id('icr_'+id)||{}).value||''; if(!t.trim()) return alert('Escribí tu respuesta / recomendaciones para el médico que la pidió.');
  icCambiar(pid,id,{estado:'respondida', respuesta:t.trim(), fechaResp:new Date().toISOString(), respondidoPor:YO.id}, 'Respondió la interconsulta de');
  toast('Respuesta enviada ✓');
}
function icVista(pid,id){ icCambiar(pid,id,{vista:true}); }
function icAgendar(pid,id){
  const {ic}=icBuscar(pid,id); if(!ic) return;
  agendarPara(pid); setTimeout(()=>{ const s=$id('cita_medico'); if(s) s.value=ic.para; const mo=$id('cita_motivo'); if(mo && !mo.value) mo.value='Interconsulta'+(ic.motivo? ': '+ic.motivo.slice(0,60) : ' con '+(ic.paraNombre||nombreMedico(ic.para))); }, 50);
}
function icItem(x, modo){
  const {p,ic}=x, cita=icCita(p,ic);
  const citaTxt=cita? `📅 Cita: <b>${esc(diaSemana(cita.fecha))} ${esc(fmtDate(cita.fecha))}${cita.hora?' '+esc(horaBonita(cita.hora)):''}</b>` : (ic.agendar? '📅 <b>Falta agendar la cita</b> (recepción ya fue avisada)' : '📅 Sin cita todavía');
  let h=`<div class="ic-item ${ic.estado==='pendiente'&&modo==='rec'?'ic-nueva':''}">
    <div class="ic-top"><b>${esc(p.nombre)}</b> ${urgTag(ic.urgencia)} ${modo!=='recep'?estTag(ic):''}</div>
    <div class="ic-meta">${modo==='env'? 'Para <b>'+esc(ic.paraNombre||nombreMedico(ic.para))+'</b>' : 'De <b>'+esc(ic.deNombre||nombreMedico(ic.de))+'</b>'} · ${esc(fmtDateTime(ic.fecha))}</div>`;
  if(modo==='recep'){
    h+=`<div class="ic-meta">Con <b>${esc(ic.paraNombre||nombreMedico(ic.para))}</b>${p.telefono?' · 📞 '+esc(p.telefono):''}</div>
      <div class="cita-btns"><button class="btn btn-primary btn-sm" onclick="icAgendar('${p.id}','${ic.id}')">📅 Agendar cita</button></div></div>`;
    return h;
  }
  h+=`<div class="ic-motivo"><b>Motivo:</b> ${esc(ic.motivo)}</div><div class="ic-meta">${citaTxt}</div>
    <details><summary>Ver epicrisis</summary><pre class="ic-epi">${esc(ic.epicrisis||'')}</pre></details>`;
  if(ic.respuesta) h+=`<div class="ic-resp"><b>${ic.estado==='rechazada'?'Motivo del rechazo':'Respuesta'}:</b> ${esc(ic.respuesta)}</div>`;
  h+='<div class="cita-btns">';
  if(modo==='rec'){
    if(ic.estado==='pendiente') h+=`<button class="btn btn-primary btn-sm" onclick="icAceptar('${p.id}','${ic.id}')">✅ Aceptar</button>`;
    h+=`<button class="btn btn-secondary btn-sm" onclick="abrirDetalle('${p.id}')">📂 Abrir expediente</button>`;
    if(!cita) h+=`<button class="btn btn-secondary btn-sm" onclick="icAgendar('${p.id}','${ic.id}')">📅 Agendar cita</button>`;
    if(ic.estado!=='respondida' && ic.estado!=='rechazada') h+=`<button class="btn btn-ghost btn-sm" onclick="icRechazar('${p.id}','${ic.id}')">No puedo atenderla</button>`;
  } else {
    h+=`<button class="btn btn-secondary btn-sm" onclick="abrirDetalle('${p.id}')">📂 Abrir expediente</button>`;
    if(ic.estado==='respondida' && !ic.vista) h+=`<button class="btn btn-ghost btn-sm" onclick="icVista('${p.id}','${ic.id}')">✓ Ya la leí</button>`;
  }
  h+='</div>';
  if(modo==='rec' && (ic.estado==='pendiente'||ic.estado==='aceptada')) h+=`<label>Responder / recomendaciones</label><textarea id="icr_${ic.id}" placeholder="Valoración, diagnóstico y recomendaciones para el médico tratante"></textarea>
    <button class="btn btn-primary btn-sm" style="margin-top:6px" onclick="icResponder('${p.id}','${ic.id}')">📨 Enviar respuesta</button>`;
  return h+'</div>';
}
function pintarAvisos(){
  const box=$id('listaAvisos'); if(!box || !YO) return;
  if(esRecep()){
    const l=icPorAgendar();
    box.innerHTML='<h2>📅 Interconsultas por agendar</h2><div class="sub">Los médicos pidieron que se agende cita con el especialista.</div>'+(l.map(x=>icItem(x,'recep')).join('')||'<div class="muted">No hay citas pendientes por agendar. ✓</div>');
    return;
  }
  const r=icRecibidas(), e=icPedidas();
  box.innerHTML=`<h2>📥 Me pidieron interconsulta</h2>${r.map(x=>icItem(x,'rec')).join('')||'<div class="muted">No tenés interconsultas.</div>'}
    <h2 style="margin-top:18px">📤 Interconsultas que pedí</h2>${e.map(x=>icItem(x,'env')).join('')||'<div class="muted">No has pedido interconsultas.</div>'}`;
}
/* en el expediente: interconsultas de este paciente */
const _lineaMedicosOrig=lineaMedicos;
lineaMedicos=function(p){
  let h=_lineaMedicosOrig(p);
  const l=(p.interconsultas||[]).filter(ic=>!esRecep());
  if(l.length) h+=`<div class="kv">🤝 Interconsultas: ${l.map(ic=>esc((ic.paraNombre||nombreMedico(ic.para)))+' ('+({pendiente:'pendiente',aceptada:'aceptada',respondida:'respondida',rechazada:'rechazada'}[ic.estado]||ic.estado)+')').join(', ')} · <a href="#" onclick="showView('avisos');return false">ver</a></div>`;
  return h;
};
/* vistas y aviso al entrar */
const _showViewIC=showView;
showView=function(v){
  if(esRecep() && v==='avisos'){ _showViewOrig(v); pintarAvisos(); return; }
  _showViewIC(v);
  if(v==='avisos') pintarAvisos();
};
const _refreshStatsIC=refreshStats;
refreshStats=function(){ const r=_refreshStatsIC.apply(this, arguments); try{ actualizarCampana(); }catch(e){} return r; };
const _avisosAlEntrarIC=avisosAlEntrar;
avisosAlEntrar=function(){
  _avisosAlEntrarIC();
  const n=icNuevas();
  if(n) setTimeout(()=>toast(esRecep()? `🔔 ${n} interconsulta(s) por agendar` : `🔔 Tenés ${n} aviso(s) de interconsulta`), 1200);
};
