/* ================= CUÁNTOS PACIENTES =================
   Administradores y recepción: total y por doctor. Los demás doctores: solo cuántos tienen ellos. */
function pintarConteo(){
  if(!YO) return;
  const ver = YO.admin || esRecep();
  const vista = $id(esRecep()? 'view-citas' : 'view-pacientes'); if(!vista) return;
  let box=$id('conteoPac'); if(!box || box.parentNode!==vista){ if(box) box.remove(); box=document.createElement('div'); box.id='conteoPac'; vista.insertBefore(box, vista.firstChild); }
  const pac=(FULL.patients||[]).filter(p=>!p.borrado);
  if(!ver){ const n=pac.filter(p=>p.medicoId===YO.id).length; box.innerHTML=`<div class="conteo-btn" style="cursor:default">👥 Tus pacientes: <b>${n}</b></div>`; return; }
  const por={}; pac.forEach(p=>{ por[p.medicoId]=(por[p.medicoId]||0)+1; });
  box.innerHTML=`<button type="button" class="conteo-btn" onclick="abrirConteo()">👥 Pacientes: <b>${pac.length}</b> <span>· ver por doctor ›</span></button>`;
}
function abrirConteo(){
  const pac=(FULL.patients||[]).filter(p=>!p.borrado), por={}; pac.forEach(p=>{ por[p.medicoId]=(por[p.medicoId]||0)+1; });
  const docs=doctores().map(m=>[m.nombre, por[m.id]||0]).filter(d=>d[1]>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const sin=pac.filter(p=>!doctores().some(m=>m.id===p.medicoId)).length; if(sin) docs.push(['Sin doctor asignado', sin]);
  let el=$id('conteoModal'); if(!el){ el=document.createElement('div'); el.id='conteoModal'; el.className='eq-modal'; el.onclick=e=>{ if(e.target===el) el.classList.add('hidden'); }; document.body.appendChild(el); }
  el.innerHTML=`<div class="eq-caja"><button type="button" class="eq-x" onclick="$id('conteoModal').classList.add('hidden')">✕</button>
    <h2 style="margin:2px 0 4px">👥 Pacientes por doctor</h2><div class="sub">Total: <b>${pac.length}</b></div>
    <div class="conteo-l">${docs.map(([n,c])=>`<div class="conteo-f"><span>${esc(n)}</span><b>${c}</b></div>`).join('')||'<div class="muted">Todavía no hay pacientes.</div>'}</div></div>`;
  el.classList.remove('hidden');
}
const _showViewConteo=showView; showView=function(v){ const r=_showViewConteo(v); if(v==='pacientes'||v==='citas') pintarConteo(); return r; };
const _refrescarConteo=refrescarPantalla; refrescarPantalla=function(){ const r=_refrescarConteo.apply(this, arguments); try{ pintarConteo(); }catch(e){} return r; };
const _empezarConteo=empezarSesion; empezarSesion=function(){ const r=_empezarConteo.apply(this, arguments); try{ pintarConteo(); }catch(e){} return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.conteo{background:#fff;border:1.5px solid var(--line,#e2e6ec);border-radius:14px;padding:10px 14px;margin:0 0 12px;font:14px "Helvetica Neue",Arial,sans-serif}.conteo-btn{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid var(--line,#e2e6ec);border-radius:999px;padding:7px 14px;margin:0 0 12px;font:14px "Helvetica Neue",Arial,sans-serif;color:#223;cursor:pointer}.conteo-btn span{color:#1d5fa8;font-weight:700;font-size:13px}.conteo summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px}.conteo summary::-webkit-details-marker{display:none}.conteo-ver{font-size:12.5px;color:#1d5fa8;font-weight:700}.conteo[open] .conteo-ver{opacity:.6}.conteo-l{margin-top:8px;font-size:13.5px;color:#334}.conteo-f{display:flex;justify-content:space-between;padding:5px 0;border-top:1px solid #eef1f5}.conteo-cero{margin-top:8px;font-size:12px;color:#778;line-height:1.4}';
  document.head.appendChild(st); })();
