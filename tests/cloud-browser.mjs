import {chromium} from '@playwright/test';
import {freshState} from '../src/store.js';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const URL=process.env.AZAM_TEST_URL||'http://127.0.0.1:4188/';
try{
 let remote=null,revision=0,requests=0,failed=false;
 async function configure(ctx,legacy=false){
  await ctx.route('https://azam-test.invalid/exec',async route=>{
   if(failed)return route.abort('failed');
   requests++;const d=route.request().postDataJSON();let r;
   if(d.action==='masuk')r={ok:true,token:'test-token'};
   else if(d.action==='state.load')r={ok:true,revision,state:remote};
   else if(d.action==='state.save'){
    if(d.revision!==revision)r={ok:false,code:'CONFLICT',error:'Conflict'};
    else{remote=d.state;revision++;r={ok:true,revision}}
   }else r={ok:true};
   await route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(r)});
  });
  if(legacy)await ctx.addInitScript(s=>{if(!localStorage.getItem('rph-azam-v1'))localStorage.setItem('rph-azam-v1',JSON.stringify(s))},freshState());
 }
 async function login(page){await page.goto(URL);await page.locator('[name=pin]').fill('test-password');await page.locator('#cloud-login-form button').click();await page.locator('.greeting h1').waitFor();}
 const ctx=await b.newContext({viewport:{width:390,height:844}});await configure(ctx,true);
 let page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await login(page);
 await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung ke server');
 assert.equal(revision,1);
 assert.equal(await page.locator('#cloud-start').count(),0);
 // Verify each greeting segment occupies one line and the single status indicator is at bottom.
 const geom=await page.locator('.greeting h1').evaluate(h=>({wrap:getComputedStyle(h).whiteSpace,width:h.clientWidth,scroll:h.scrollWidth,span:h.querySelector('span').getBoundingClientRect().height,spanLine:parseFloat(getComputedStyle(h.querySelector('span')).lineHeight)}));
 assert.equal(geom.wrap,'nowrap');assert.ok(geom.scroll<=geom.width+2);assert.ok(geom.span<geom.spanLine*1.5);
 const status=await page.locator('.cloud-strip').boundingBox();assert.ok(status.y>650);assert.equal(await page.locator('.cloud-strip').count(),1);
 await page.screenshot({path:'tmp/azam-offline-home.png'});
 // First cached shell must be installed before going offline.
 if(process.env.AZAM_TEST_SW==='1')await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
 await ctx.setOffline(true);
 await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent.includes('Tidak disambung'));
 await page.locator('a[href="#generate"]').first().click();await page.locator('[data-action="generate-week"]').click();
 await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent.includes('Menunggu segerak'));
 await page.waitForFunction(async()=>{const db=await new Promise((res,rej)=>{let r=indexedDB.open('rph-azam-offline-v1',1);r.onsuccess=()=>res(r.result);r.onerror=rej});const s=await new Promise(res=>{const r=db.transaction('workspace','readonly').objectStore('workspace').get('current');r.onsuccess=()=>res(r.result)});db.close();return !!(s?.snapshot?.pending&&JSON.parse(s.snapshot.pending).records.length)});
 assert.equal(remote.records.length,0);
 if(process.env.AZAM_TEST_SW==='1'){
  await page.reload();await page.locator('a[href="#records"]').first().click();
  await page.locator('tbody tr').first().waitFor();
  assert.ok((await page.locator('#cloud-sync-label').innerText()).includes('Tidak disambung'));
 }
 await ctx.setOffline(false);
 await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung ke server',{},{timeout:20000});
 assert.ok(remote.records.length>0);
 const count=remote.records.length;
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('rph-azam-v1'))).records.length,0);
 const second=await b.newContext({viewport:{width:390,height:844}});await configure(second);
 const p2=await second.newPage();await login(p2);await p2.locator('a[href="#records"]').first().click();await p2.locator('tbody tr').first().waitFor();assert.equal(await p2.locator('tbody tr').count(),count);
 // Concurrent unrelated update from a second device while device one is offline.
 await ctx.setOffline(true);await page.locator('a[href="#records"]').first().click();await page.locator('[data-action="edit"]').first().click();await page.locator('[data-field="topic"]').fill('UJIAN OFFLINE SENDIRI');
 const changed=remote.records.find(r=>r.topic!=='UJIAN OFFLINE SENDIRI'&&r.id!==remote.records[0].id);
 // Change server settings independently as a simulated other device.
 remote.settings.school='Sekolah dari peranti 2';revision++;
 await ctx.setOffline(false);await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung ke server',{},{timeout:20000});
 assert.ok(remote.records.some(r=>r.topic==='UJIAN OFFLINE SENDIRI'));assert.equal(remote.settings.school,'Sekolah dari peranti 2');
 assert.deepEqual(errors,[]);
 console.log('PASS: direct login, mobile layout, one footer status, offline draft, offline reload, automatic upload, cross-device merge and sync.');
}finally{await b.close()}
