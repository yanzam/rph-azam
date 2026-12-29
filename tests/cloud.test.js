import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {freshState} from '../src/store.js';
import {SaveQueue} from '../src/cloud.js';
function mockBackend(){
 const values=new Map(), tables={};
 const props={getProperty:k=>values.get(k)||null,setProperty:(k,v)=>values.set(k,v),setProperties:o=>Object.entries(o).forEach(([k,v])=>values.set(k,v)),deleteProperty:k=>values.delete(k),getProperties:()=>Object.fromEntries(values)};
 const sheet=name=>{let rows=[];return {setName(n){tables[n]=this},getLastRow:()=>rows.length,getMaxRows:()=>1000,insertRowsAfter:()=>{},clearContents(){rows=[]},getRange(start,col,len){return {setNumberFormat(){return this},setValues(v){rows=v;return this},getValues(){return rows.slice(start-1,start-1+len)}}}}};
 const ss={getSheets:()=>[sheet('Sheet1')],insertSheet(n){tables[n]=sheet(n)},getSheetByName:n=>tables[n]};
 const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>props},SpreadsheetApp:{create:()=>({getId:()=> 'AZAM_ONLY',...ss}),openById:id=>{assert.equal(id,'AZAM_ONLY');return ss},flush(){}},Utilities:{getUuid:randomUUID,computeDigest:(_,s)=>[...createHash('sha256').update(s).digest()],DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1}},ContentService:{createTextOutput:s=>({setMimeType(){return JSON.parse(s)}}),MimeType:{JSON:1}},LockService:{getScriptLock:()=>({tryLock:()=>true,hasLock:()=>true,releaseLock(){}})}});
 vm.runInContext(readFileSync(new URL('../backend/Code.gs',import.meta.url),'utf8'),ctx);
 const post=(action,b={})=>ctx.doPost({postData:{contents:JSON.stringify({app:'rph-azam',action,...b})}});
 return {ctx,values,post,tables}
}
test('Azam backend provisions distinct Sheet; unauthenticated reads are blocked; saved data reloads and cannot be overwritten by stale device',()=>{
 const {ctx,values,post,tables}=mockBackend();ctx.sediakanPangkalanData();const id=values.get('SPREADSHEET_ID');ctx.sediakanPangkalanData();assert.equal(values.get('SPREADSHEET_ID'),id);
 assert.equal(ctx.doGet().configured,true);assert.equal(post('state.load').code,'AUTH');assert.equal(post('masuk',{pin:'wrong'}).code,'LOGIN');
 const token=post('masuk',{pin:values.get('PIN')}).token;
 assert.equal(post('state.load',{token}).state,null);
 const state=freshState();state.records.push({id:'test',topic:'🌱'.repeat(16000)});
 const requestId=randomUUID();assert.equal(post('state.save',{token,state,revision:0,requestId}).revision,1);
 assert.equal(post('state.save',{token,state,revision:0,requestId}).revision,1);
 assert.equal(post('state.save',{token,state,revision:0,requestId:randomUUID()}).code,'CONFLICT');
 assert.equal(post('state.load',{token}).state.records[0].topic,state.records[0].topic);
 assert.ok(tables.Data_B.getLastRow()>2);
 assert.equal(post('keluar',{token}).ok,true);assert.equal(post('state.load',{token}).code,'AUTH');
});
test('PIN lockout prevents brute force',()=>{const {ctx,values,post}=mockBackend();ctx.sediakanPangkalanData();for(let i=0;i<5;i++)post('masuk',{pin:'wrong'});assert.equal(post('masuk',{pin:values.get('PIN')}).code,'LOCKED')});
test('autosave coalesces updates and retries same request after failure',async()=>{
 let calls=[],fail=true;const q=new SaveQueue(async(_,p)=>{calls.push(p);if(fail)throw Error('network');return {revision:p.revision+1}},()=>{});
 q.enqueue({a:1});q.enqueue({a:2});await q.flush();assert.equal(q.busy,true);assert.equal(calls[0].state.a,2);const id=calls[0].requestId;
 fail=false;q.retry();await new Promise(r=>setTimeout(r,10));assert.equal(calls[1].requestId,id);assert.equal(q.revision,1);assert.equal(q.busy,false)
});

import {mergeSnapshots} from '../src/cloud.js';
test('offline changes merge with unrelated remote records, retaining deletions and settings',()=>{
 const base=freshState();
 base.records=[{id:'local',topic:'asal'},{id:'remote',topic:'asal'},{id:'hapus',topic:'buang'}];
 const local=structuredClone(base),remote=structuredClone(base);
 local.records[0].topic='offline';local.records=local.records.filter(x=>x.id!=='hapus');local.settings.teacher='Cikgu Azam';
 remote.records[1].topic='server';remote.settings.school='MTAQ baharu';
 const merged=mergeSnapshots(base,local,remote);
 assert.deepEqual(merged.records.map(r=>[r.id,r.topic]),[['local','offline'],['remote','server']]);
 assert.equal(merged.settings.teacher,'Cikgu Azam');assert.equal(merged.settings.school,'MTAQ baharu');
});
test('conflicting edits to same RPH are never overwritten',()=>{
 const base=freshState();base.records=[{id:'same',topic:'asal'}];
 const a=structuredClone(base),b=structuredClone(base);a.records[0].topic='offline';b.records[0].topic='server';
 assert.throws(()=>mergeSnapshots(base,a,b),{code:'CONFLICT'});
});
test('offline queued state is checkpointed, survives restore, and uploads when available',async()=>{
 let connected=false,saved,uploaded=null,rev=5;const base=freshState();
 const Q=()=>new SaveQueue(async(_,p)=>{uploaded=p.state;return {revision:++rev}},()=>{}, {isOnline:()=>connected,checkpoint:async s=>{saved=structuredClone(s)}});
 let q=Q();await q.setBase(base,rev);const local=structuredClone(base);local.records.push({id:'offline'});
 q.enqueue(local);await new Promise(r=>setTimeout(r,10));assert.ok(saved.pending);assert.equal(uploaded,null);
 q=Q();q.restore(saved);assert.equal(q.working.records[0].id,'offline');connected=true;q.retry();
 await new Promise(r=>setTimeout(r,30));assert.equal(uploaded.records[0].id,'offline');assert.equal(q.revision,6);assert.equal(saved.pending,null);assert.equal(saved.flight,null);
});
test('save queue auto-merges independent changes when server revision advances',async()=>{
 const base=freshState();base.records=[{id:'a',topic:'asal'},{id:'b',topic:'asal'}];let remote=structuredClone(base),revision=2;remote.records[1].topic='server';
 let local=structuredClone(base);local.records[0].topic='offline';let merged;
 const q=new SaveQueue(async(action,p)=>{
  if(action==='state.load')return {state:remote,revision};
  if(p.revision!==revision){const e=Error('conflict');e.code='CONFLICT';throw e}
  remote=p.state;return {revision:++revision};
 },()=>{}, {onMerge:v=>merged=v});
 await q.setBase(base,1);q.enqueue(local);await q.flush();await new Promise(r=>setTimeout(r,30));
 assert.equal(remote.records[0].topic,'offline');assert.equal(remote.records[1].topic,'server');assert.deepEqual(merged,remote);assert.equal(q.busy,false);
});
