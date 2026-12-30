import {migrateTimetable2027} from './core.js';
// The server is authoritative. An authenticated device keeps an offline cache
// and a durable outbox so edits can survive connectivity loss and reloads.
export const API_URL = import.meta.env?.VITE_AZAM_API_URL || 'https://script.google.com/macros/s/AKfycbzTOqnVsnB2n-4oSfOV4ycBCo-Hg9KKM3QNPOdz8Z-b3bBHAvCvkgvI4iEE0i4BTG37CQ/exec';
const SESSION_KEY='rph-azam-cloud-session-v1';
export function session(){try{return localStorage.getItem(SESSION_KEY)||''}catch{return ''}}
export function setSession(token){try{if(token)localStorage.setItem(SESSION_KEY,token);else localStorage.removeItem(SESSION_KEY)}catch{}}
export const connectedBrowser=()=>typeof navigator==='undefined'||navigator.onLine!==false;
export async function request(action,payload={},token=session()){
 if(!connectedBrowser()){const e=Error('Tiada sambungan internet.');e.code='OFFLINE';throw e}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),35000);
 try{
  const response=await fetch(API_URL,{method:'POST',body:JSON.stringify({app:'rph-azam',action,token,...payload}),signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'follow'});
  const result=await response.json();
  if(!response.ok||result.ok!==true){const err=new Error(result.error||'Server tidak dapat dihubungi.');err.code=result.code;throw err}
  return result;
 }catch(e){if(e.name==='AbortError')throw Error('Sambungan server tamat. Cuba lagi.');if(e instanceof SyntaxError||e instanceof TypeError)throw Error('Server tidak dapat dihubungi.');throw e}
 finally{clearTimeout(timer)}
}
const copy=v=>v===undefined?undefined:structuredClone(v);
function same(a,b){
 if(a===b)return true;
 if(a===undefined||b===undefined||a===null||b===null||typeof a!==typeof b||typeof a!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
function conflict(path){const e=Error('Perubahan pada data yang sama di peranti lain: '+path);e.code='CONFLICT';return e}
function mergeValue(base,local,remote,path){
 if(same(local,base))return copy(remote);
 if(same(remote,base)||same(local,remote))return copy(local);
 // Only settings are merged by field; a record, slot or event edited on
 // both devices is a genuine conflict (never silently overwrite it).
 if(base&&local&&remote&&[base,local,remote].every(x=>typeof x==='object'&&!Array.isArray(x))&&path.startsWith('Tetapan')){
  const out={};for(const k of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
   const val=mergeValue(Object.hasOwn(base,k)?base[k]:undefined,Object.hasOwn(local,k)?local[k]:undefined,Object.hasOwn(remote,k)?remote[k]:undefined,path+' / '+k);
   if(val!==undefined)Object.defineProperty(out,k,{value:val,writable:true,enumerable:true,configurable:true});
  }return out;
 }
 throw conflict(path);
}
function mergeList(base,local,remote,label){
 const m=a=>new Map(a.map(x=>[x.id,x])),b=m(base),l=m(local),r=m(remote);
 const out=[];for(const id of new Set([...r.keys(),...l.keys(),...b.keys()])){
  const v=mergeValue(b.get(id),l.get(id),r.get(id),label+' '+id);
  if(v!==undefined)out.push(v);
 }
 return out;
}
export function mergeSnapshots(base,local,remote){
 if(same(local,remote))return copy(local);
 if(!base||!remote)throw conflict('Penyediaan pangkalan data');
 // The year-2027 timetable is a single deliberate replacement. Refuse
 // a concurrent, different schedule edit rather than combining old/new slots.
 let migratedSlots;
 if(!base.settings.timetable2027Applied&&(local.settings.timetable2027Applied||remote.settings.timetable2027Applied)){
  const l=local.settings.timetable2027Applied,r=remote.settings.timetable2027Applied;
  const expected=copy(base);migrateTimetable2027(expected);
  if(l&&r){
   if(same(local.slots,remote.slots)||same(remote.slots,expected.slots))migratedSlots=local.slots;
   else if(same(local.slots,expected.slots))migratedSlots=remote.slots;
   else throw conflict('Jadual 2027 telah diubah pada peranti lain');
  }else if(l&&!r&&same(remote.slots,base.slots))migratedSlots=local.slots;
  else if(r&&!l&&same(local.slots,base.slots))migratedSlots=remote.slots;
  else throw conflict('Jadual 2027 telah diubah pada peranti lain');
 }
 const out={...remote,settings:mergeValue(base.settings,local.settings,remote.settings,'Tetapan')};
 for(const [key,label] of [['records','RPH'],['slots','Jadual'],['events','Takwim']])out[key]=key==='slots'&&migratedSlots?copy(migratedSlots):mergeList(base[key],local[key],remote[key],label);
 // An automatic first-time slot must not overlap a concurrently added lesson or duplicate a manually added Tatarakyat slot.
 const automatic=out.slots.find(s=>s.id==='tatarakyat2-default-v1');
 if(automatic&&!base.slots.some(s=>s.id===automatic.id)){
  if(out.slots.some(s=>s.id!==automatic.id&&(s.subject==='tatarakyat2'||(s.day===automatic.day&&s.start<automatic.end&&automatic.start<s.end))))throw conflict('Slot baharu Tatarakyat bertindih atau berganda');
 }
 // A lesson from the same timetable session must not silently become two RPH.
 const known=new Set();for(const r of out.records){if(!r.slotId)continue;const k=r.date+'|'+r.slotId;if(known.has(k))throw conflict('RPH sesi yang sama');known.add(k)}
 out.lastBackup=[local.lastBackup,remote.lastBackup].filter(Boolean).sort().at(-1)||null;
 return out;
}
export class SaveQueue {
 constructor(call,notify,{checkpoint=null,onMerge=()=>{},onCacheError=()=>{},isOnline=connectedBrowser}={}){
  this.call=call;this.notify=notify;this.checkpointFn=checkpoint;this.onMerge=onMerge;this.onCacheError=onCacheError;this.isOnline=isOnline;
  this.base=null;this.revision=0;this.pending=null;this.flight=null;this.timer=null;this.error=null;this.running=false;this.cachePending=0;this.cacheError=null;this.paused=false;
 }
 get busy(){return !!(this.pending||this.flight)}
 get working(){return this.pending?JSON.parse(this.pending):copy(this.flight?.state??this.base)}
 snapshot(){return {version:1,revision:this.revision,base:copy(this.base),pending:this.pending,flight:copy(this.flight)}}
 checkpoint(){
  if(!this.checkpointFn)return Promise.resolve();
  this.cachePending++;
  return Promise.resolve().then(()=>this.checkpointFn(this.snapshot())).then(()=>{this.cacheError=null}).catch(e=>{this.cacheError=e;this.onCacheError(e)}).finally(()=>{this.cachePending--})
 }
 restore(s){this.revision=s.revision;this.base=copy(s.base);this.pending=s.pending||null;this.flight=copy(s.flight)||null}
 setRevision(revision){if(this.busy)throw Error('Perubahan belum disimpan.');this.revision=revision}
 setBase(state,revision){this.setRevision(revision);this.base=copy(state);return this.checkpoint()}
 enqueue(state){
  this.pending=JSON.stringify(state);void this.checkpoint();
  if(!this.isOnline()){this.notify('offline');return}
  if(!this.error){this.notify('saving');clearTimeout(this.timer);this.timer=setTimeout(()=>void this.flush(),500)}
 }
 async flush(){
  clearTimeout(this.timer);if(this.running||this.error||this.paused)return;
  if(!this.isOnline()){if(this.busy)this.notify('offline');return}
  if(!this.flight&&this.pending){this.flight={state:JSON.parse(this.pending),revision:this.revision,requestId:crypto.randomUUID()};this.pending=null}
  if(!this.flight)return;
  this.running=true;this.notify('saving');await this.checkpoint();
  try{
   const result=await this.call('state.save',this.flight);
   this.revision=result.revision;this.base=copy(this.flight.state);this.flight=null;await this.checkpoint();this.notify(this.pending?'saving':'saved');
  }catch(e){
   if(e.code==='CONFLICT'){
    try{
     const latest=await this.call('state.load',{});
     const merged=mergeSnapshots(this.base,this.working,latest.state);
     this.base=copy(latest.state);this.revision=latest.revision;this.flight=null;this.pending=same(merged,latest.state)?null:JSON.stringify(merged);
     this.onMerge(copy(merged));await this.checkpoint();this.notify(this.pending?'saving':'saved');
    }catch(mergeError){this.error=mergeError;this.notify(mergeError.code==='CONFLICT'?'conflict':mergeError.code==='AUTH'?'auth':'offline',mergeError)}
   }else{this.error=e;this.notify(e.code==='AUTH'?'auth':['INPUT','LIMIT','SETUP'].includes(e.code)?'error':'offline',e)}
  }finally{this.running=false;if(!this.error&&this.pending&&!this.paused)void this.flush()}
 }
 retry(){if(this.error?.code==='CONFLICT'||this.paused)return;this.error=null;void this.flush()}
 stop(){this.paused=true;clearTimeout(this.timer)}
}
