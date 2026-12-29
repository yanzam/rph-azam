// Local cache/outbox for the authenticated Azam workspace. Server remains authoritative.
// IndexedDB avoids the small localStorage quota and stores a durable edit journal.
const DB='rph-azam-offline-v1', STORE='workspace', KEY='current';
function txDone(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Simpanan peranti diganggu.'));tx.onerror=()=>reject(tx.error||Error('Simpanan peranti gagal.'))})}
function reqDone(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Simpanan peranti gagal.'))})}
function openDB(){return new Promise((resolve,reject)=>{
 if(!globalThis.indexedDB){reject(Error('Storan offline tidak tersedia.'));return}
 const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storan offline sedang digunakan oleh tab lain.'));
})}
export class OfflineJournal{
 constructor(){this.db=null;this.stamp=null;this.chain=Promise.resolve();this.loaded=false}
 async load(){
  this.db=await openDB();const tx=this.db.transaction(STORE,'readonly'),done=txDone(tx);
  const row=await reqDone(tx.objectStore(STORE).get(KEY));await done;
  this.stamp=row?.stamp??null;this.loaded=true;
  return row?.snapshot?.version===1?row.snapshot:null;
 }
 write(snapshot){
  // Copy now rather than after an asynchronous write, as editing can continue.
  const data=structuredClone(snapshot);
  const run=async()=>{
   if(!this.loaded)throw Error('Storan offline tidak tersedia.');
   const tx=this.db.transaction(STORE,'readwrite'),done=txDone(tx),store=tx.objectStore(STORE);
   // Keep the read and write in a single active transaction, including on Safari.
   const stamp=crypto.randomUUID();let conflict=false;
   const req=store.get(KEY);req.onsuccess=()=>{
    if((req.result?.stamp??null)!==this.stamp){conflict=true;return}
    store.put({stamp,snapshot:data},KEY);
   };
   await done;
   if(conflict){const e=Error('Simpanan offline sedang berubah dalam tab lain. Eksport perubahan ini dahulu.');e.code='LOCAL_CONFLICT';throw e}
   this.stamp=stamp;
  };
  const task=this.chain.then(run);this.chain=task.catch(()=>{});return task;
 }
 async clear(){
  await this.chain;if(!this.loaded)return;
  const tx=this.db.transaction(STORE,'readwrite'),done=txDone(tx),store=tx.objectStore(STORE);
  let cleared=false;const req=store.get(KEY);req.onsuccess=()=>{
   if((req.result?.stamp??null)===this.stamp){store.delete(KEY);cleared=true}
  };
  await done;if(cleared)this.stamp=null;
 }
}
