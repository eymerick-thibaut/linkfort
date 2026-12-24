// Linkfort! : page toujours fraîche si en ligne, jeu jouable hors ligne
const V='linkfort-d7b2d4e9437b-android1',PRE=["./", "index.html", "transfert.html", "manifest.webmanifest", "fonts/lilita-one.woff2", "fonts/nunito.woff2", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-64.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('linkfort-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate'){
   const page=new URL(r.url).pathname.endsWith('/transfert.html')?'transfert.html':'index.html';
   e.respondWith(fetch(r).then(x=>{if(!x.ok)throw Error('offline');const y=x.clone();caches.open(V).then(c=>c.put(page,y));return x}).catch(()=>caches.match(page)));return
 }
 e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x})))});
