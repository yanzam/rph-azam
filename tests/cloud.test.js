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
