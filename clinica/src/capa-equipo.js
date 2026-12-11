/* ================= EQUIPO: ver el perfil de los demás (solo mirar) ================= */
function nombreLimpio(m){ return String((m&&m.nombre)||'').trim(); }
function rolTexto(m){ return m.rol==='recepcion'? 'Recepción' : (m.admin? 'Médico · administrador del expediente' : 'Médico'); }
function equipoLista(){
  return medicosLista().filter(m=>m.activo!==false && !m.pendiente)
    .sort((a,b)=> (a.rol==='recepcion')-(b.rol==='recepcion') || nombreLimpio(a).replace(/^(Dr|Dra|Lic)\.\s*/,'').localeCompare(nombreLimpio(b).replace(/^(Dr|Dra|Lic)\.\s*/,'')));
}
function pintarEquipo(){
  const box=$id('equipoLista'); if(!box || !YO) return;
  const q=norm(($id('eq_buscar')||{}).value||'');
  const l=equipoLista().filter(m=>!q || norm([m.nombre,m.especialidad,m.subespecialidad,rolTexto(m)].join(' ')).includes(q));
  const tarjeta=m=>`<button type="button" class="eq-tar" onclick="verFichaEquipo('${esc(m.id)}')">
      ${avatarHTML(m,'av-eq')}
      <span class="eq-txt"><b>${esc(nombreLimpio(m))}${m.id===YO.id?' <small class="eq-yo">(vos)</small>':''}</b>
      <small>${esc(m.rol==='recepcion'?'Recepción':[m.especialidad,m.subespecialidad].filter(Boolean).join(' · ')||'Médico')}</small></span></button>`;
  const doc=l.filter(m=>m.rol!=='recepcion'), rec=l.filter(m=>m.rol==='recepcion');
  box.innerHTML = (!l.length? '<div class="empty">No se encontró a nadie.</div>' : '')
    + (doc.length? `<div class="cita-grupo">Doctores (${doc.length})</div><div class="eq-grid">${doc.map(tarjeta).join('')}</div>` : '')
    + (rec.length? `<div class="cita-grupo">Recepción (${rec.length})</div><div class="eq-grid">${rec.map(tarjeta).join('')}</div>` : '');
}
function verFichaEquipo(id){
  const m=FULL.medicos[id]; if(!m) return;
  const fila=(ic,t,v)=> v? `<div class="eq-fila"><span>${ic}</span><div><small>${t}</small><b>${v}</b></div></div>` : '';
  const tel=String(m.tel||'').trim(), correo=String(m.correo||'').trim();
  const el=$id('equipoFicha');
  el.innerHTML=`<div class="eq-caja" role="dialog" aria-label="Perfil de ${esc(nombreLimpio(m))}">
    <button type="button" class="eq-x" onclick="cerrarFichaEquipo()" aria-label="Cerrar">✕</button>
    <div class="eq-cab">${avatarHTML(m,'av-ficha')}<h2>${esc(nombreLimpio(m))}</h2><div class="sub">${esc(rolTexto(m))}</div></div>
    ${m.rol==='recepcion'? '' : fila('🩺','Especialidad',esc(m.especialidad||'')) + fila('🔬','Subespecialidad',esc(m.subespecialidad||'')) + fila('🪪','Código MINSA',esc(m.codigo||''))}
    ${fila('📞','Teléfono', tel? `<a href="tel:${esc(tel.replace(/[^\d+]/g,''))}">${esc(tel)}</a>` : '')}
    ${fila('✉️','Correo', correo? `<a href="mailto:${esc(correo)}">${esc(correo)}</a>` : '')}
    <div class="actions" style="margin-top:14px">
      ${m.id===YO.id? `<button class="btn btn-primary btn-sm" onclick="cerrarFichaEquipo();showView('perfil')">✏️ Editar mi perfil</button>`
        : YO.admin? `<button class="btn btn-secondary btn-sm" onclick="cerrarFichaEquipo();showView('medicos');editarMedico('${esc(m.id)}')">✏️ Cambiar sus datos (administrador)</button>` : ''}
      <button class="btn btn-ghost btn-sm" onclick="cerrarFichaEquipo()">Cerrar</button>
    </div></div>`;
  el.classList.remove('hidden');
}
function cerrarFichaEquipo(){ const el=$id('equipoFicha'); if(el){ el.classList.add('hidden'); el.innerHTML=''; } }
document.addEventListener('keydown', e=>{ if(e.key==='Escape') cerrarFichaEquipo(); });
// arriba: foto + "Mi perfil"
pintarBotonPerfil=function(){ const b=$id('btnPerfil'); if(!b) return; b.classList.toggle('hidden', !YO); if(YO) b.innerHTML=avatarHTML(YO,'av-mini')+'<span class="pf-txt">Mi perfil</span>'; };
const _showViewEq=showView;
showView=function(v){ _showViewEq(v); if(v==='equipo' && YO) pintarEquipo(); };
// si llegan fotos nuevas de otros aparatos mientras se mira el equipo, se ven
const _refrescarEq = typeof refrescarPantalla==='function'? refrescarPantalla : null;
if(_refrescarEq) refrescarPantalla=function(){ const r=_refrescarEq.apply(this, arguments); try{ pintarBotonPerfil(); if($id('view-equipo').classList.contains('active')) pintarEquipo(); }catch(e){} return r; };
(function(){
  const st=document.createElement('style');
  st.textContent=`.btn-perfil{display:inline-flex;align-items:center;gap:7px;color:#fff;font:700 13px 'Helvetica Neue',Arial,sans-serif;white-space:nowrap;flex:none;border:1.5px solid rgba(255,255,255,.35)!important;border-radius:999px!important;padding:3px 12px 3px 3px!important}
  .btn-perfil:hover{background:rgba(255,255,255,.12)!important}
  @media(max-width:480px){ .btn-perfil{padding:2px 9px 2px 2px!important;gap:5px;font-size:11.5px} .btn-perfil .av-mini{width:28px;height:28px} .topbar .brand{display:none} }
  .eq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;margin:8px 0 14px}
  .eq-tar,.eq-caja{font-family:'Helvetica Neue',Arial,sans-serif}
  .eq-tar{display:flex;gap:12px;align-items:center;text-align:left;background:#fff;border:1.5px solid var(--line);border-radius:16px;padding:10px;cursor:pointer;font:inherit;color:inherit}
  .eq-tar:hover{border-color:var(--teal,#1d5fa8)}
  .av-eq{width:56px;height:56px;border-radius:50%;object-fit:cover;flex:none;display:inline-flex;align-items:center;justify-content:center}
  .av-eq.av-ini,.av-ficha.av-ini{background:#dbe8f6;color:#0d4d8f;font-weight:800}
  .av-eq.av-ini{font-size:19px}
  .eq-txt b{display:block;font-size:14.5px} .eq-txt small{color:var(--muted,#667);font-size:12.5px} .eq-yo{font-weight:600}
  .eq-modal{position:fixed;inset:0;background:rgba(10,25,45,.55);z-index:900;display:flex;align-items:center;justify-content:center;padding:16px}
  .eq-modal.hidden{display:none}
  .eq-caja{background:#fff;border-radius:22px;max-width:420px;width:100%;padding:22px;position:relative;max-height:90vh;overflow:auto}
  .eq-x{position:absolute;top:10px;right:10px;border:0;background:#eef2f7;border-radius:50%;width:34px;height:34px;cursor:pointer;font-size:15px}
  .eq-cab{text-align:center;margin-bottom:10px} .eq-cab h2{margin:10px 0 2px}
  .av-ficha{width:120px;height:120px;border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;font-size:40px;border:4px solid #e6eef8}
  .eq-fila{display:flex;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--line,#e5e9ef)}
  .eq-fila span{font-size:20px;width:28px;text-align:center} .eq-fila small{display:block;color:var(--muted,#667);font-size:12px} .eq-fila a{color:inherit}`;
  document.head.appendChild(st);
})();
