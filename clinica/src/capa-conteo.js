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
  const docs=doctores().map(m=>[m.nombre, por[m.id]||0]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const con=docs.filter(d=>d[1]>0), sinPac=docs.filter(d=>!d[1]);
  const sin=pac.filter(p=>!doctores().some(m=>m.id===p.medicoId)).length;
  const fila=([n,c])=>`<div class="conteo-f"><span>${esc(n)}</span><b>${c}</b></div>`;
  box.innerHTML=`<details class="conteo"><summary><b>👥 Pacientes: ${pac.length} en total</b><span class="conteo-ver">por doctor ▾</span></summary>
    <div class="conteo-l">${con.map(fila).join('')}${sin?fila(['Sin doctor asignado',sin]):''}
    ${sinPac.length?`<div class="conteo-cero">Sin pacientes todavía: ${sinPac.map(d=>esc(d[0])).join(', ')}</div>`:''}</div></details>`;
}
const _showViewConteo=showView; showView=function(v){ const r=_showViewConteo(v); if(v==='pacientes'||v==='citas') pintarConteo(); return r; };
const _refrescarConteo=refrescarPantalla; refrescarPantalla=function(){ const r=_refrescarConteo.apply(this, arguments); try{ pintarConteo(); }catch(e){} return r; };
const _empezarConteo=empezarSesion; empezarSesion=function(){ const r=_empezarConteo.apply(this, arguments); try{ pintarConteo(); }catch(e){} return r; };
(function(){ const st=document.createElement('style');
  st.textContent='.conteo{background:#fff;border:1.5px solid var(--line,#e2e6ec);border-radius:14px;padding:10px 14px;margin:0 0 12px;font:14px "Helvetica Neue",Arial,sans-serif}.conteo summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px}.conteo summary::-webkit-details-marker{display:none}.conteo-ver{font-size:12.5px;color:#1d5fa8;font-weight:700}.conteo[open] .conteo-ver{opacity:.6}.conteo-l{margin-top:8px;font-size:13.5px;color:#334}.conteo-f{display:flex;justify-content:space-between;padding:5px 0;border-top:1px solid #eef1f5}.conteo-cero{margin-top:8px;font-size:12px;color:#778;line-height:1.4}';
  document.head.appendChild(st); })();
