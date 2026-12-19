const VER='mibiblia-v20';
const BIBLIAS='mibiblia-biblias';   // las Biblias guardadas: NO se borran al mejorar la app
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','logo.png','../shared/instrucciones.js','../shared/actualizar.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('mibiblia-')===0&&k!==VER&&k!==BIBLIAS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.pathname.includes('/data/')){
    // las Biblias: primero lo guardado; si no está, se baja y se guarda para siempre
    const key=u.origin+u.pathname.toLowerCase();
    e.respondWith(caches.open(BIBLIAS).then(c=>c.match(key).then(hit=>hit||fetch(key).then(res=>{if(res.ok)c.put(key,res.clone());return res}))));
    return;
  }
  // la app: se intenta internet (para recibir mejoras) pero si tarda más de 3 s o no hay, se abre lo guardado
  e.respondWith(new Promise(resolve=>{
    let listo=false;
    const guardado=()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html'));
    const t=setTimeout(()=>guardado().then(h=>{if(h&&!listo){listo=true;resolve(h)}}),3000);
    fetch(r).then(res=>{
      if(res.ok){const cp=res.clone();caches.open(VER).then(c=>c.put(r,cp))}
      if(!listo){listo=true;clearTimeout(t);resolve(res)}
    }).catch(()=>guardado().then(h=>{if(!listo){listo=true;clearTimeout(t);resolve(h||Response.error())}}));
  }));
});
