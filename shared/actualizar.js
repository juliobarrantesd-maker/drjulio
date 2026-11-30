/* Botón «🔄 Actualizar app» — normal (no flotante), al final de la página.
   Uso: <script src="../shared/actualizar.js" data-cache="prefijo-" data-en="#selector"></script>
   - data-cache: prefijo de los cachés de ESTA app (se borran solo esos; los datos guardados no se tocan).
   - data-en:    dónde poner el botón (por defecto, al final de la página).
   Si la app está dentro del Consultorio (iframe), recarga el Consultorio entero. */
(function(){
  var me=document.currentScript||{getAttribute:function(){return null}};
  var prefijo=me.getAttribute('data-cache')||'';
  var donde=me.getAttribute('data-en')||'';

  function recargar(){
    var w=window;
    try{if(window.top!==window&&window.top.location.origin===location.origin)w=window.top}catch(e){}
    w.location.replace(w.location.pathname+'?actualizado='+Date.now()+w.location.hash);
  }
  function forzarActualizar(){
    try{if(typeof outputOpen==='function'&&outputOpen()){alert('Estás proyectando. Primero quitá la proyección y después tocá Actualizar.');return}}catch(e){}
    if(!confirm('Se va a descargar la versión más reciente de la app.\n\nTus datos guardados NO se borran. ¿Continuar?'))return;
    var ps=[];
    try{
      if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)
        ps.push(navigator.serviceWorker.getRegistration().then(function(r){return r&&r.unregister()}));
    }catch(e){}
    try{
      if(prefijo&&window.caches)
        ps.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf(prefijo)===0}).map(function(k){return caches.delete(k)}))}));
    }catch(e){}
    var hecho=false,fin=function(){if(!hecho){hecho=true;recargar()}};
    Promise.all(ps).then(fin,fin);
    setTimeout(fin,4000);
  }
  window.forzarActualizar=forzarActualizar;

  function poner(){
    if(document.getElementById('btnActualizarApp'))return;
    var cont=(donde&&document.querySelector(donde))||document.body;
    var d=document.createElement('div');
    d.style.cssText='text-align:center;padding:22px 12px calc(22px + env(safe-area-inset-bottom));clear:both;';
    var b=document.createElement('button');
    b.id='btnActualizarApp';b.type='button';b.textContent='🔄 Actualizar app';
    b.style.cssText='display:inline-block;padding:10px 18px;border-radius:12px;border:1.5px solid currentColor;background:transparent;color:inherit;opacity:.75;font:600 14px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;cursor:pointer;';
    b.onclick=forzarActualizar;
    d.appendChild(b);cont.appendChild(d);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poner);else poner();
})();
