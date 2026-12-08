/* ================= HERRAMIENTAS DEL MÉDICO (como en el consultorio) + MODO PSICOLOGÍA ================= */
const HERR_ABIERTAS={};
/* las herramientas (en su marco) preguntan por el médico y el paciente abiertos */
function clinYo(){ return YO; }
function clinPacienteActual(){ return currentPatientId? getPatient(currentPatientId) : null; }
function abrirHerramienta(archivo, titulo){
  if(!YO || esRecep()) return;
  const cont=$id('toolFrames');
  Object.keys(HERR_ABIERTAS).forEach(k=>HERR_ABIERTAS[k].classList.toggle('hidden', k!==archivo));
  let fr=HERR_ABIERTAS[archivo];
  if(!fr){
    fr=document.createElement('iframe'); fr.className='tool-frame'; fr.src=archivo+'?v='+Date.now();
    fr.onload=()=>{ try{ fr.contentWindow.cmPrefill && fr.contentWindow.cmPrefill(); }catch(e){} };
    cont.appendChild(fr); HERR_ABIERTAS[archivo]=fr;
  } else { try{ fr.contentWindow.cmPrefill && fr.contentWindow.cmPrefill(); }catch(e){} }
  $id('toolTitulo').textContent=titulo; pintarToolPac();
  $id('toolOverlay').classList.remove('hidden'); document.body.classList.add('con-herramienta');
  registrar('Abrió la herramienta', titulo+(currentPatientId&&getPatient(currentPatientId)?' — '+getPatient(currentPatientId).nombre:''));
}
/* ---------- en la herramienta: buscar al paciente y guardar el PDF en su expediente ---------- */
function pintarToolPac(){
  const p=currentPatientId && getPatient(currentPatientId);
  $id('toolPacNom').innerHTML = p? `Paciente: <b>${esc(p.nombre)}</b>` : '<span class="muted">Sin paciente elegido</span>';
}
function toolBuscarPac(q){
  const box=$id('toolRes'), f=norm(q);
  if(!f){ box.innerHTML=''; return; }
  const l=DB.patients.filter(p=>norm(p.nombre).includes(f)||norm(p.cedula).includes(f)||norm(p.expediente).includes(f)).slice(0,8);
  box.innerHTML=l.length? l.map(p=>`<div class="opt" onclick="toolElegirPac('${p.id}')">${esc(p.nombre)}<small>Exp. ${esc(p.expediente||'')}</small></div>`).join('') : '<div class="muted" style="font-size:12.5px;padding:6px">No se encontró.</div>';
}
function toolElegirPac(id){
  currentPatientId=id; $id('toolBuscar').value=''; $id('toolRes').innerHTML=''; pintarToolPac();
  Object.values(HERR_ABIERTAS).forEach(fr=>{ try{ fr.contentWindow.cmPrefill && fr.contentWindow.cmPrefill(true); }catch(e){} });
}
/* las herramientas llaman esto cuando generan un PDF */
async function clinGuardarDocumento(dataUri, nombre, herramienta){
  if(!$id('toolGuardar').checked || !YO) return;
  const p=currentPatientId && getPatient(currentPatientId);
  if(!p){ toast('Para guardarlo en un expediente, elegí el paciente arriba'); return; }
  const fecha=new Date().toLocaleDateString('es-NI',{day:'2-digit',month:'2-digit',year:'numeric'});
  const ok=await subirDatos(p, String(dataUri).split(',')[1], 'application/pdf', nombre, (herramienta||'Documento')+' · '+fecha);
  toast(ok? '📄 PDF guardado en el expediente de '+p.nombre+' ✓' : '📄 Guardado en el expediente de '+p.nombre+' (el archivo se sube cuando el servidor esté actualizado)');
}
function cerrarHerramienta(){ $id('toolOverlay').classList.add('hidden'); document.body.classList.remove('con-herramienta'); }

/* ---------- psicología: nota de sesión en lugar de SOAP ---------- */
function esPsicologo(){ const k=plantillasDe(YO); return k.indexOf('psicologia')>=0 && k.indexOf('psiquiatria')<0; }
const ETIQ_PSICO={e_mc:'Motivo / objetivo de esta sesión', e_hea:'Desarrollo de la sesión (temas trabajados, técnicas aplicadas, respuesta del paciente)',
  e_analisis:'Análisis clínico y avances respecto a los objetivos', e_dx:'Impresión diagnóstica (DSM-5 / CIE)', e_plan:'Plan terapéutico, tareas para la casa y foco de la próxima sesión',
  e_educ:'Psicoeducación brindada'};
const ETIQ_ORIG={};
function modoPsico(activo){
  document.body.classList.toggle('modo-psico', !!activo);
  Object.keys(ETIQ_PSICO).forEach(id=>{
    const el=$id(id); if(!el) return; let lb=el.previousElementSibling;
    while(lb && lb.tagName!=='LABEL' && !(lb.classList && lb.classList.contains('sub-title'))){ if(lb.tagName==='TEXTAREA'||lb.id==='bloqueMedLab'){ lb=null; break; } lb=lb.previousElementSibling; }
    if(!lb) return;
    if(!(id in ETIQ_ORIG)) ETIQ_ORIG[id]=lb.textContent;
    lb.textContent = activo? ETIQ_PSICO[id] : ETIQ_ORIG[id];
  });
  const t=$id('encSub'); if(t && activo) t.textContent='Nota de sesión psicológica: motivo, desarrollo, examen mental, pruebas, análisis y plan terapéutico.';
}
const _nuevoEncPsico=nuevoEncuentro;
nuevoEncuentro=function(){ const r=_nuevoEncPsico.apply(this, arguments); modoPsico(esPsicologo()); if(esPsicologo()){ const t=$id('encTitle'); if(t && !editingEncId) t.textContent='Nota de sesión psicológica'; } return r; };

/* ---------- barra de herramientas visible solo para médicos ---------- */
const _empezarSesionH=empezarSesion;
empezarSesion=function(s){ const r=_empezarSesionH(s); const b=$id('barraHerr'); if(b) b.classList.toggle('hidden', !YO || esRecep()); return r; };
const _showViewH=showView;
showView=function(v){ if(v==='escalas' && esRecep()) v='citas'; cerrarHerramienta(); _showViewH(v); if(v==='escalas') pintarEscalas(); };
