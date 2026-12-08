/* ================= ESTUDIOS E IMÁGENES DEL PACIENTE (radiografías, ultrasonidos, PDF de resultados) =================
   El archivo se guarda en el Google Drive de la clínica (carpeta propia); en el expediente queda la ficha
   (qué estudio es, fecha, médico) y se abre desde ahí. Solo lo ven los médicos que pueden ver ese expediente. */
function adjuntosDelPaciente(p){
  if(esRecep()) return '';
  const l=(p.adjuntos||[]).slice().sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));
  return `<div class="adj-box"><div class="adj-cab"><b>📎 Estudios e imágenes${l.length?' ('+l.length+')':''}</b>
    <label class="btn btn-secondary btn-sm" style="cursor:pointer;margin:0">📎 Subir foto o PDF<input type="file" accept="image/*,application/pdf" onchange="subirAdjunto(event,'${p.id}')" style="display:none"></label></div>
    ${l.map(a=>`<div class="adj-item"><span class="adj-ico">${/pdf/.test(a.tipo)?'📄':'🩻'}</span><span class="adj-txt"><b>${esc(a.desc||a.nombre)}</b><br><small class="muted">${esc(fmtDateTime(a.fecha))} · ${esc(a.medicoNombre||'')}</small></span>
      <button class="btn btn-ghost btn-sm" onclick="verAdjunto('${p.id}','${a.id}')">Ver</button></div>`).join('') || '<div class="muted" style="font-size:13px">Todavía no hay estudios subidos.</div>'}</div>`;
}
const _resumenHTMLAdj=resumenHTML;
resumenHTML=function(p){ return _resumenHTMLAdj(p) + escalasDelPaciente(p) + adjuntosDelPaciente(p); };

function leerArchivo(f){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsDataURL(f); }); }
function achicarImagen(dataUrl, max){
  return new Promise(res=>{ const img=new Image(); img.onload=()=>{ const k=Math.min(1, max/Math.max(img.width,img.height)); const c=document.createElement('canvas');
    c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
    res(c.toDataURL('image/jpeg',0.85)); }; img.onerror=()=>res(dataUrl); img.src=dataUrl; });
}
async function subirAdjunto(ev, pid){
  const f=ev.target.files && ev.target.files[0]; ev.target.value=''; if(!f) return;
  const p=getPatient(pid); if(!p) return;
  if(!modoGoogle()) return alert('Para subir estudios la clínica tiene que estar conectada a su base de datos.');
  if(f.size>15*1024*1024) return alert('El archivo es muy grande (más de 15 MB).');
  const desc=prompt('¿Qué estudio es?\n(Ej: Rx de tórax PA, USG abdominal, Mamografía, Resultado de laboratorio)', f.name.replace(/\.[^.]+$/,'')); if(desc===null) return;
  toast('Subiendo…');
  try{
    if(FULL.pend[p.id]){ clearTimeout(_syncT); await sincronizar(); }   // el paciente nuevo tiene que estar primero en la base de datos
    let data=await leerArchivo(f), tipo=f.type||'application/octet-stream';
    if(/^image\//.test(tipo)){ data=await achicarImagen(data, 2200); tipo='image/jpeg'; }
    const r=await llamar({accion:'adjunto', medico:YO.id, pin:YO.pinHash, pacienteId:p.id, nombre:f.name, tipo, desc, datos:data.split(',')[1]});
    if(!r.ok) return alert(r.error==='accion'? 'Para subir estudios hay que actualizar el servidor de la clínica (una sola vez, con Claude).' : 'No se pudo subir: '+r.error);
    const now=new Date().toISOString();
    p.adjuntos=p.adjuntos||[]; p.adjuntos.push({id:'ad'+Date.now().toString(36), fileId:r.fileId, nombre:f.name, desc, tipo, fecha:now, medicoId:YO.id, medicoNombre:YO.nombre, mod:now});
    p.modificado=now; saveDB(DB); registrar('Subió un estudio ('+desc+') al expediente de', p.nombre);
    toast('Estudio guardado en el expediente ✓'); abrirDetalle(p.id);
  }catch(e){ alert('No se pudo subir. Revisá el internet e intentá otra vez.'); }
}
async function verAdjunto(pid, id){
  const p=getPatient(pid), a=p && (p.adjuntos||[]).find(x=>x.id===id); if(!a) return;
  const w=window.open('', '_blank'); if(w) w.document.write('<p style="font-family:sans-serif;padding:20px">Abriendo '+esc(a.desc||a.nombre)+'…</p>');
  try{
    const r=await llamar({accion:'verAdjunto', medico:YO.id, pin:YO.pinHash, pacienteId:pid, fileId:a.fileId});
    if(!r.ok){ if(w) w.close(); return alert('No se pudo abrir: '+r.error); }
    const bin=atob(r.datos), arr=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([arr],{type:r.tipo||a.tipo}));
    if(w) w.location.href=url; else location.href=url;
    registrar('Abrió el estudio ('+(a.desc||a.nombre)+') de', p.nombre);
  }catch(e){ if(w) w.close(); alert('No se pudo abrir. Revisá el internet.'); }
}
