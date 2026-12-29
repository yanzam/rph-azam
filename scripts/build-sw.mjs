// Generate a versioned app-shell cache using the actual production build.
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const dir='docs';
async function walk(root=''){
 const files=[];
 for(const e of await readdir(path.join(dir,root),{withFileTypes:true})){
  const name=path.posix.join(root,e.name);
  if(e.isDirectory())files.push(...await walk(name));
  else if(name!=='sw.js'&&!e.name.startsWith('.'))files.push(name);
 }
 return files;
}
const files=(await walk()).sort();
const hash=createHash('sha256');
for(const f of files)hash.update(f).update(await readFile(path.join(dir,f)));
const version=hash.digest('hex').slice(0,16);
const sw=`// Generated from the production RPH Azam build. No user data/API responses are cached.
const CACHE='azam-app-shell-${version}';
const FILES=${JSON.stringify(files.map(f=>'./'+f))};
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
`;
await writeFile(path.join(dir,'sw.js'),sw);
console.log('Offline shell generated: '+files.length+' static files ('+version+')');
