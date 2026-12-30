// Generated from the production RPH Azam build. No user data/API responses are cached.
const CACHE='azam-app-shell-fa802b82d985a523';
const FILES=["./assets/html2canvas.esm-QH1iLAAe.js","./assets/index-BxaupmEY.css","./assets/index-C80fU3a_.js","./assets/index.es-DniwhC6q.js","./assets/purify.es-BC5_sZzG.js","./azam-180.png","./azam-192.png","./azam-512.png","./azam-64.png","./azam-maskable-512.png","./azam.png","./brand/hero-scene.webp","./brand/mtaq-banner.png","./brand/sidebar-decor.webp","./favicon.svg","./fonts/NotoSans-Regular.ttf","./fonts/OFL.txt","./fonts/RptSerif-Bold.ttf","./fonts/RptSerif-LICENSE.txt","./fonts/RptSerif-Regular.ttf","./fonts/dancing-script-OFL.txt","./fonts/dancing-script.woff2","./fonts/fredoka-OFL.txt","./fonts/fredoka.woff2","./fonts/plus-jakarta-sans-OFL.txt","./fonts/plus-jakarta-sans.woff2","./index.html","./manifest.webmanifest"];
const ROOT=self.registration.scope;
const PAGE=new URL('./index.html',ROOT).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.addAll(FILES.map(file=>new Request(new URL(file,ROOT),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('azam-app-shell-')&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin||!r.url.startsWith(ROOT))return;
 if(r.mode==='navigate'){
  event.respondWith((async()=>{try{
   const response=await fetch(r);if(response.ok)return response;
   return (await caches.match(PAGE))||response;
  }catch{return (await caches.match(PAGE))||Response.error()}})());return
 }
 // Only static app files; no API calls or private RPH records.
 const target=new URL(u.pathname,self.location.origin).href;
 if(!FILES.some(file=>new URL(file,ROOT).href===target))return;
 event.respondWith((async()=>{const saved=await caches.match(target);if(saved)return saved;return fetch(r)})());
});
