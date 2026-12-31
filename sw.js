// com internet busca a versão nova; sem internet usa a salva
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const copia=r.clone();caches.open('charada').then(c=>c.put(e.request,copia))}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
