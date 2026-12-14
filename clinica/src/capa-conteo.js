/* ================= CUÁNTOS PACIENTES =================
   Administradores y recepción: total y por doctor. Los demás doctores: solo cuántos tienen ellos. */
function pintarConteo(){
  if(!YO) return;
  const ver = YO.admin || esRecep();
  const vista = $id(esRecep()? 'view-citas' : 'view-pacientes'); if(!vista) return;
  let box=$id('conteoPac'); if(!box || box.parentNode!==vista){ if(box) box.remove(); box=document.createElement('div'); box.id='conteoPac'; vista.insertBefore(box, vista.firstChild); }
  const pac=(FULL.patients||[]).filter(p=>!p.borrado);
  if(!ver){ const n=pac.filter(p=>p.medicoId===YO.id).length; box.innerHTML=`<div class="conteo"><b>👥 Tus pacientes: ${n}</b></div>`; return; }
  const por={}; pac.forEach(p=>{ por[p.medicoId]=(por[p.medicoId]||0)+1; });
  const docs=doctores().map(m=>[m.nombre, por[m.id]||0]);
  const sin=pac.filter(p=>!doctores().some(m=>m.id===p.medicoId)).length;
  if(sin) docs.push(['Sin doctor asignado', sin]);
  box.innerHTML=`<div class="conteo"><b>👥 Pacientes: ${pac.length} en total</b>
    <div class="conteo-l">${docs.sort((a,b)=>b[1]-a[1]).map(([n,c])=>`<span>${esc(n)}: <b>${c}</b></span>`).join('')}</div></div>`;
}
const _showViewConteo=showView; showView=function(v){ const r=_showViewConteo(v); if(v==='pacientes'||v==='citas') pintarConteo(); return r; };
const _refrescarConteo=refrescarPantalla; refrescarPantalla=function(){ const r=_refrescarConteo.apply(this, arguments); try{ pintarConteo(); }catch(e){} return r; };
const _empezarConteo=empezarSesion; empezarSesion=function(){ const r=_empezarConteo.apply(this, arguments); try{ pintarConteo(); }catch(e){} return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.conteo{background:#fff;border:1.5px solid var(--line,#e2e6ec);border-radius:14px;padding:10px 14px;margin:0 0 12px;font:14px "Helvetica Neue",Arial,sans-serif}.conteo-l{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px;font-size:13px;color:#445}';
  document.head.appendChild(st); })();
