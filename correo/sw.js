// Mi Correo — red primero (los correos siempre frescos), copia guardada si no hay internet. Solo borra su propio caché.
const V='mi-correo-v2';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('mi-correo-')===0&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));}return r;})
    .catch(()=>caches.match(e.request,{ignoreSearch:true})));
});

// ---- Avisos de correo nuevo (Google manda un "toque" y aquí se muestra quién escribió) ----
function nombreDe(f){ const m=String(f||'').match(/^\s*"?([^"<]*?)"?\s*<[^>]+>/); return (m&&m[1].trim())||String(f||'').replace(/[<>]/g,''); }
async function avisoNuevo(){
  let title='📬 Correo nuevo', body='Tocá para verlo', hilo='';
  try{
    const c=await caches.open('correo-llave'); const r=await c.match('llave');
    if(r){ const k=await r.json();
      if(!k.discreto){
        const res=await fetch(k.url,{method:'POST',body:JSON.stringify({clave:k.clave,accion:'bandeja',q:'in:inbox is:unread',max:1}),redirect:'follow'});
        const d=await res.json(); const m=d.ok&&d.lista&&d.lista[0];
        if(m){ title=nombreDe(m.de)||title; body=(m.asunto||'')+(m.extracto?'\n'+m.extracto.slice(0,100):''); hilo=m.id; }
      }
    }
  }catch(e){}
  return self.registration.showNotification(title,{body,tag:hilo||'correo',data:{hilo},icon:'icon-192.png'});
}
self.addEventListener('push',e=>e.waitUntil(avisoNuevo()));
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=self.registration.scope+(e.notification.data&&e.notification.data.hilo?'#hilo='+e.notification.data.hilo:'');
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){ if(c.url.startsWith(self.registration.scope)){ return c.focus().then(w=>(w||c).navigate?(w||c).navigate(url):null).catch(()=>{}); } }
    return self.clients.openWindow(url);
  }));
});
