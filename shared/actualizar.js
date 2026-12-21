/* «🔄 Actualizar» + aviso de versión nueva.
   Uso: <script src="../shared/actualizar.js" data-cache="prefijo-" data-arriba="#selector"></script>
   - data-cache:  prefijo de los cachés de ESTA app (se borran solo esos; los datos guardados no se tocan).
   - data-arriba: dónde va el botón 🔄 Actualizar, ARRIBA (se agrega al final de ese elemento).
                  "fijo"    = queda fijo arriba a la derecha (Consultorio).
                  "cinta"   = una franja arriba de todo, con el botón a la derecha.
                  "ninguno" = la app ya tiene su propio botón arriba, que llama a forzarActualizar().
                  Con data-arriba, además la app avisa sola cuando hay una versión nueva publicada.
   - data-arriba-clase: clase del botón, para que se vea como los demás botones de la app (opcional).
   - data-arriba-texto: texto del botón (opcional; por defecto «🔄 Actualizar»).
   - data-arriba-corto="1": en pantallas angostas el botón muestra solo 🔄 (cuando no cabe la palabra).
   - data-vigilar: otros archivos de la app que también cuentan como «versión nueva» (separados por coma).
   - data-guardada="1": la app abre primero lo guardado (proyector, multimedia).
   SIN data-arriba (expediente, apps dentro del Consultorio, clínica): queda como siempre,
   un botón normal al final de la página (data-en = dónde) y sin avisos. */
(function(){
  var me=document.currentScript||{getAttribute:function(){return null}};
  var prefijo=me.getAttribute('data-cache')||'';
  var donde=me.getAttribute('data-en')||'';
  var arriba=me.getAttribute('data-arriba')||'';
  var claseArriba=me.getAttribute('data-arriba-clase')||'';
  var textoArriba=me.getAttribute('data-arriba-texto')||'🔄 Actualizar';
  var corto=me.getAttribute('data-arriba-corto')==='1';
  var vigilar=(me.getAttribute('data-vigilar')||'').split(',').map(function(s){return s.trim()}).filter(Boolean);
  var guardada=me.getAttribute('data-guardada')==='1';
  var enMarco=false; try{enMarco=window.top!==window}catch(e){enMarco=true}
  var nuevo=!!arriba&&!enMarco;
  var CLAVE='actualizar-version:'+location.pathname;
  var versionRed=null;

  function recargar(){
    var w=window;
    try{if(window.top!==window&&window.top.location.origin===location.origin)w=window.top}catch(e){}
    w.location.replace(w.location.pathname+'?actualizado='+Date.now()+w.location.hash);
  }
  function forzarActualizar(sinPreguntar){
    try{if(typeof outputOpen==='function'&&outputOpen()){alert('Estás proyectando. Primero quitá la proyección y después tocá Actualizar.');return}}catch(e){}
    if(sinPreguntar!==true&&!confirm('Se va a descargar la versión más reciente de la app.\n\nTus datos guardados NO se borran. ¿Continuar?'))return;
    try{if(versionRed)localStorage.setItem(CLAVE,versionRed)}catch(e){}
    try{if(nuevo)sessionStorage.setItem('actualizar-recien','1')}catch(e){}
    var b=document.getElementById('btnActualizarArriba');if(b){b.disabled=true;b.textContent='⏳ Actualizando…'}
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

  /* ---------- como siempre: botón al final de la página ---------- */
  function ponerAbajo(){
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
  if(!nuevo){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ponerAbajo);else ponerAbajo();
    return;
  }

  /* ---------- nuevo: botón ARRIBA + aviso de versión nueva ---------- */
  var st=document.createElement('style');
  st.textContent='\
.act-arriba{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;border:1.5px solid currentColor;background:transparent;color:inherit;font:700 13px/1.2 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;cursor:pointer;white-space:nowrap;flex:none;opacity:.92}\
.act-arriba:disabled{opacity:.6}\
@media(max-width:480px){#btnActualizarArriba .act-txt{display:none}#btnActualizarArriba{padding-left:9px;padding-right:9px}}\
.act-arriba.fijo{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:10px;z-index:20;background:rgba(15,76,76,.9);color:#fff;border:none;padding:6px 13px;font-size:12.5px;box-shadow:0 2px 8px rgba(0,0,0,.2)}\
.act-cinta{display:flex;justify-content:flex-end;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 0}\
.act-aviso{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483500;background:#0d4d8f;color:#fff;padding:10px 12px 10px 14px;border-radius:14px;box-shadow:0 10px 30px -8px rgba(0,0,0,.5);font:600 14px/1.35 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;width:max-content;max-width:92vw;display:flex;gap:10px;align-items:center;flex-wrap:wrap;text-align:left}\
.act-aviso button{border:0;border-radius:10px;padding:7px 11px;font:700 13.5px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;cursor:pointer}\
.act-aviso .si{background:#fff;color:#0d4d8f}\
.act-aviso .no{background:transparent;color:#fff;opacity:.8;padding:7px 6px}\
.act-toast{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483500;background:#1d6b45;color:#fff;padding:10px 16px;border-radius:14px;font:700 14px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;box-shadow:0 10px 30px -8px rgba(0,0,0,.5);transition:opacity .5s}';
  document.head.appendChild(st);

  function ponerArriba(){
    var viejo=document.getElementById('btnActualizarApp');if(viejo&&viejo.parentNode)viejo.parentNode.remove();
    if(arriba==='ninguno'||document.getElementById('btnActualizarArriba'))return;
    var b=document.createElement('button');
    b.id='btnActualizarArriba';b.type='button';b.title='Actualizar la app';b.setAttribute('aria-label','Actualizar la app');
    b.className=claseArriba||'act-arriba';
    if(corto&&textoArriba.indexOf(' ')>0){var i=textoArriba.indexOf(' ');b.innerHTML='';b.appendChild(document.createTextNode(textoArriba.slice(0,i)));var sp=document.createElement('span');sp.className='act-txt';sp.textContent=textoArriba.slice(i);b.appendChild(sp)}
    else b.textContent=textoArriba;
    b.onclick=forzarActualizar;
    if(arriba==='fijo'){b.className='act-arriba fijo';document.body.appendChild(b);return}
    var cont=arriba!=='cinta'&&document.querySelector(arriba);
    if(cont){cont.appendChild(b);return}
    var c=document.createElement('div');c.className='act-cinta';c.appendChild(b);
    document.body.insertBefore(c,document.body.firstChild);
  }

  // huella de la versión publicada (el archivo de la app y los que se vigilan)
  function huella(texto){var h=2166136261;for(var i=0;i<texto.length;i++){h^=texto.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+'-'+texto.length.toString(36)}
  function bajar(modo){
    var arch=[location.pathname].concat(vigilar.map(function(f){return new URL(f,location.href).pathname}));
    return Promise.all(arch.map(function(p){
      var url=modo==='red'?p+'?chequeo-version='+Date.now():p;
      return fetch(url,{cache:modo==='red'?'no-store':'force-cache',credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()});
    })).then(function(ts){return huella(ts.join('\n'))});
  }
  var base=null,avisada=null,buscando=false,ultima=0;
  function buscar(){
    if(buscando||(navigator.onLine===false)||Date.now()-ultima<30000)return;
    buscando=true;ultima=Date.now();
    bajar('red').then(function(v){
      versionRed=v;
      if(!base)base=v;
      if(v!==base&&v!==avisada)avisar(v);
    }).catch(function(){}).then(function(){buscando=false});
  }
  function arrancar(){
    // la versión que está abierta ahora
    var p;
    if(guardada){
      var g=null;try{g=localStorage.getItem(CLAVE)}catch(e){}
      p=g?Promise.resolve(g):bajar('red').then(function(v){try{localStorage.setItem(CLAVE,v)}catch(e){}return v});
    }else p=bajar('abierta');
    p.then(function(v){base=v;ultima=0;buscar()}).catch(function(){});
  }
  function avisar(v){
    avisada=v;
    var a=document.getElementById('avisoActualizar');if(a)a.remove();
    a=document.createElement('div');a.id='avisoActualizar';a.className='act-aviso';a.setAttribute('role','status');
    var t=document.createElement('span');t.textContent='✨ Hay una actualización nueva de la app.';
    var si=document.createElement('button');si.type='button';si.className='si';si.textContent='Actualizar ahora';
    si.onclick=function(){forzarActualizar(true)};
    var no=document.createElement('button');no.type='button';no.className='no';no.textContent='Después';no.setAttribute('aria-label','Cerrar el aviso');
    no.onclick=function(){a.remove()};
    a.appendChild(t);a.appendChild(si);a.appendChild(no);document.body.appendChild(a);
  }
  function listo(){
    ponerArriba();
    try{if(sessionStorage.getItem('actualizar-recien')){sessionStorage.removeItem('actualizar-recien');
      var t=document.createElement('div');t.className='act-toast';t.textContent='✨ App actualizada';document.body.appendChild(t);
      setTimeout(function(){t.style.opacity='0'},2600);setTimeout(function(){t.remove()},3200)}}catch(e){}
    setTimeout(arrancar,4000);
    setInterval(buscar,3*60000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)buscar()});
    window.addEventListener('online',function(){ultima=0;buscar()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',listo);else listo();
})();
