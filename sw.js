// Le jeu et les illustrations évoluent séparément. Changer ART si un WebP change.
const V='linkfort-bf7acdfc0438', ART='linkfort-terrains-v1';
const PRE=['./','index.html','transfert.html','manifest.webmanifest','fonts/lilita-one.woff2',
  'fonts/nunito.woff2','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png',
  'icons/apple-touch-icon.png','icons/favicon-64.png'];
const terrains=Array.from({length:90},(_,i)=>'terrains/'+String(i+1).padStart(2,'0')+'.webp');

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const old=(await caches.keys()).filter(k=>k.startsWith('linkfort-')&&k!==V&&k!==ART);
    await Promise.all(old.map(k=>caches.delete(k)));
    await self.clients.claim();
    // Ne pas retarder la prise de contrôle. Les requêtes suivantes reprennent le travail.
    warmTerrains();
  })());
});

function limited(){
  const c=self.navigator?.connection;
  return self.navigator?.onLine===false || c?.saveData || c?.type==='cellular' ||
    ['slow-2g','2g','3g'].includes(c?.effectiveType);
}
let warming, retryAfter=0, complete=false;
function warmTerrains(){
  if(warming)return warming;
  if(complete||limited()||Date.now()<retryAfter)return;
  warming=(async()=>{
    const cache=await caches.open(ART);
    // Une seule requête en arrière-plan pour laisser la priorité à la partie.
    for(const path of terrains){
      if(limited())return;
      if(await cache.match(path))continue;
      const response=await fetch(path,{priority:'low',cache:'no-cache'});
      if(!response.ok||!response.headers.get('content-type')?.startsWith('image/webp'))return;
      await cache.put(path,response);
    }
    complete=true;
  })().catch(()=>{}).finally(()=>{
    warming=null;
    retryAfter=Date.now()+30000;
  });
  return warming;
}

async function serve(r,key,bucket,navigation){
  const cached=()=>caches.match(key,{cacheName:bucket}).catch(()=>undefined);
  if(!navigation){
    const hit=await cached();
    if(hit)return hit;
  }
  try{
    const response=await fetch(r);
    if(!response.ok&&navigation)return (await cached())||response;
    if(response.ok&&(bucket!==ART||response.headers.get('content-type')?.startsWith('image/webp'))){
      // Un quota plein ne doit jamais empêcher le jeu en ligne.
      try{await (await caches.open(bucket)).put(key,response.clone())}catch{}
    }
    return response;
  }catch(error){
    if(navigation){
      const hit=await cached();
      if(hit)return hit;
    }
    throw error; // Le jeu garde son décor de secours si l'illustration manque.
  }
}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const path=new URL(r.url).pathname;
  const navigation=r.mode==='navigate';
  const art=!navigation&&/\/terrains\/(?:0[1-9]|[1-8][0-9]|90)\.webp$/.test(path);
  const key=navigation?(path.endsWith('/transfert.html')?'transfert.html':'index.html'):r;
  const response=serve(r,key,art?ART:V,navigation);
  e.respondWith(response);
  if(art||navigation)e.waitUntil?.(response.then(x=>x.ok&&warmTerrains(),()=>{}));
});
