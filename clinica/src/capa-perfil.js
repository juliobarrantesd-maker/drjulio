/* ================= MI PERFIL: cada usuario cambia sus datos, su foto, su firma y su contraseña ================= */
function partirNombre(m){
  if(m && (m.primerNombre || m.primerApellido)) return {tit:m.titulo||'', pn:m.primerNombre||'', sn:m.segundoNombre||'', pa:m.primerApellido||'', sa:m.segundoApellido||''};
  let n=String((m&&m.nombre)||'').trim(), tit='';
  const t=n.match(/^(Dr|Dra|Lic|MSc|Enf|Téc)\.\s*/); if(t){ tit=t[1]+'.'; n=n.slice(t[0].length); }
  const w=n.split(/\s+/).filter(Boolean);
  if(w.length<=1) return {tit, pn:w[0]||'', sn:'', pa:'', sa:''};
  if(w.length===2) return {tit, pn:w[0], sn:'', pa:w[1], sa:''};
  if(w.length===3) return {tit, pn:w[0], sn:'', pa:w[1], sa:w[2]};
  return {tit, pn:w[0], sn:w[1], pa:w[2], sa:w.slice(3).join(' ')};
}
function unirNombre(x){ return [x.tit, x.pn, x.sn, x.pa, x.sa].map(s=>String(s||'').trim()).filter(Boolean).join(' '); }
function avatarHTML(m, cls){
  const ini=String((m&&m.nombre)||'?').replace(/^(Dr|Dra|Lic|MSc|Enf|Téc)\.\s*/,'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  return m && m.foto? `<img class="${cls||'av-foto'}" src="${m.foto}" alt="">` : `<span class="${cls||'av-foto'} av-ini">${esc(ini)}</span>`;
}
function pintarBotonPerfil(){ const b=$id('btnPerfil'); if(!b) return; b.classList.toggle('hidden', !YO); if(YO) b.innerHTML=avatarHTML(YO,'av-mini'); }

function pintarPerfil(){
  if(!YO) return;
  const x=partirNombre(YO);
  const t=$id('pf_tit'); if(!t.options.length) t.innerHTML='<option value="">—</option>'+TITULOS.map(v=>`<option>${v}</option>`).join('');
  t.value=x.tit; $id('pf_pn').value=x.pn; $id('pf_sn').value=x.sn; $id('pf_pa').value=x.pa; $id('pf_sa').value=x.sa;
  $id('pf_esp').value=YO.especialidad||''; $id('pf_sub').value=YO.subespecialidad||''; $id('pf_cod').value=YO.codigo||'';
  $id('pf_tel').value=YO.tel||''; $id('pf_correo').value=YO.correo||'';
  $id('pf_fotoVer').innerHTML=avatarHTML(YO,'av-grande');
  $id('pf_quitarFoto').classList.toggle('hidden', !YO.foto);
  $id('perfilRol').textContent = esRecep()? 'Recepción' : (YO.admin? 'Administrador' : 'Médico');
  document.querySelectorAll('.pf-medico').forEach(e=>e.classList.toggle('hidden', esRecep()));
  const f=firmaMed();
  $id('pf_firmaVer').innerHTML = f? '<img src="'+(String(f.src).startsWith('data:')? f.src : 'data:image/png;base64,'+f.src)+'" style="max-width:220px;max-height:80px;border:1px solid var(--line);border-radius:8px;background:#fff;padding:4px">' : '<span class="muted">Sin firma todavía.</span>';
  pintarBotonPerfil();
}
function guardarPerfil(extra){
  const m=Object.assign({}, FULL.medicos[YO.id]||YO, extra||{});
  if(modoGoogle()) delete m.pinHash;
  if(extra && extra.pinHash) m.pinHash=extra.pinHash;
  FULL.medicos[YO.id]=m; FULL.medPend[YO.id]=Date.now();
  const ph=YO.pinHash;
  YO=Object.assign({}, m, {pinHash: (!modoGoogle() && m.pinHash)? m.pinHash : ph});
  guardarSesion(); actualizarMED(); pintarCabecera(); guardarFull(); if(modoGoogle()) sincronizar();
  pintarPerfil();
}
function guardarMisDatos(){
  const c=$id('pf_correo').value.trim().toLowerCase();
  const x={tit:$id('pf_tit').value, pn:$id('pf_pn').value.trim(), sn:$id('pf_sn').value.trim(), pa:$id('pf_pa').value.trim(), sa:$id('pf_sa').value.trim()};
  if(!x.pn || !x.pa) return alert('Escribí al menos tu primer nombre y tu primer apellido.');
  if(!correoValido(c)) return alert('Escribí bien tu correo (ej. nombre@gmail.com).');
  if(!correoLibre(c, YO.id)) return alert('Ese correo ya lo tiene otro usuario.');
  const antes=YO.nombre;
  guardarPerfil({nombre:unirNombre(esRecep()? Object.assign({},x,{tit:''}) : x), titulo:esRecep()?'':x.tit, primerNombre:x.pn, segundoNombre:x.sn, primerApellido:x.pa, segundoApellido:x.sa,
    especialidad:esRecep()? (YO.especialidad||'') : $id('pf_esp').value.trim(), subespecialidad:esRecep()? '' : $id('pf_sub').value.trim(),
    codigo:esRecep()? '' : $id('pf_cod').value.trim(), tel:$id('pf_tel').value.trim(), correo:c});
  registrar('Cambió su perfil', antes!==YO.nombre? antes+' → '+YO.nombre : '');
  toast('Información guardada ✓');
}
function subirFotoPerfil(ev){
  const f=ev.target.files && ev.target.files[0]; ev.target.value=''; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{ const img=new Image(); img.onload=()=>{
    const s=Math.min(img.width,img.height), c=document.createElement('canvas'); c.width=c.height=200;
    c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,200,200);   // recorte cuadrado al centro
    let foto=c.toDataURL('image/jpeg',0.75); if(foto.length>30000) foto=c.toDataURL('image/jpeg',0.55);
    guardarPerfil({foto}); toast('Foto de perfil guardada ✓');
  }; img.src=r.result; };
  r.readAsDataURL(f);
}
function quitarFotoPerfil(){ if(!confirm('¿Quitar tu foto de perfil?')) return; guardarPerfil({foto:null}); }
const _pintarCabeceraPf=pintarCabecera;
pintarCabecera=function(){ const r=_pintarCabeceraPf.apply(this, arguments); pintarBotonPerfil(); return r; };
const _showViewPf=showView;
showView=function(v){ _showViewPf(v); if(v==='perfil') pintarPerfil(); };

/* ---------- formulario de Médicos: nombre por partes, también para los nuevos ---------- */
function mNombreCargar(m){ const x=partirNombre(m||{}); $id('m_pn').value=x.pn; $id('m_sn').value=x.sn; $id('m_pa').value=x.pa; $id('m_sa').value=x.sa; }
const _editarMedicoPf=editarMedico;
editarMedico=function(id){ const r=_editarMedicoPf(id); mNombreCargar(FULL.medicos[id]); return r; };
const _limpiarMedicoPf=limpiarMedico;
limpiarMedico=function(){ const r=_limpiarMedicoPf(); try{ mNombreCargar({}); }catch(e){} return r; };
const _guardarMedicoPf=guardarMedico;
guardarMedico=async function(){
  const x={tit:'', pn:$id('m_pn').value.trim(), sn:$id('m_sn').value.trim(), pa:$id('m_pa').value.trim(), sa:$id('m_sa').value.trim()};
  if(!x.pn || !x.pa) return alert('Escribí al menos el primer nombre y el primer apellido.');
  $id('m_nombre').value=unirNombre(x);   // el título se agrega al guardar
  const correo=$id('m_correo').value.trim().toLowerCase(), id0=editMed;
  const r=await _guardarMedicoPf();
  const m=id0? FULL.medicos[id0] : medicosLista().find(z=>correoDe(z)===correo);
  if(m){ Object.assign(m, {primerNombre:x.pn, segundoNombre:x.sn, primerApellido:x.pa, segundoApellido:x.sa}); FULL.medPend[m.id]=Date.now(); guardarFull(); }
  return r;
};
