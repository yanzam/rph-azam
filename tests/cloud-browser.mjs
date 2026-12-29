import {chromium} from '@playwright/test';
import {freshState} from '../src/store.js';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 let remote=null,revision=0;
 async function configure(page,legacy=false){
  await page.route('https://azam-test.invalid/exec',async route=>{
   const d=route.request().postDataJSON();
   let r;
   if(d.action==='masuk')r={ok:true,token:'test-token'};
   else if(d.action==='state.load')r={ok:true,revision,state:remote};
   else if(d.action==='state.save'){
    if(d.revision!==revision)r={ok:false,code:'CONFLICT',error:'Conflict'};
    else{remote=d.state;revision++;r={ok:true,revision}}
   }else r={ok:true};
   await route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(r)});
  });
  if(legacy)await page.addInitScript(s=>{if(!localStorage.getItem('rph-azam-v1'))localStorage.setItem('rph-azam-v1',JSON.stringify(s))},freshState());
  await page.goto('http://127.0.0.1:4188');
  await page.locator('[name=pin]').fill('test-password');
  await page.locator('#cloud-login-form button').click();
 }
 const page=await b.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await configure(page,true);await page.locator('#cloud-migrate').click();
 await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disimpan online');
 assert.equal(revision,1);
 await page.locator('a[href="#generate"]').first().click();
 await page.locator('[data-action="generate-week"]').click();
 await page.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disimpan online');
 assert.ok(remote.records.length>0);
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('rph-azam-v1'))).records.length,0);
 const second=await b.newPage({viewport:{width:390,height:844}});
 await configure(second);await second.locator('a[href="#records"]').first().click();
 await second.locator('tbody tr').first().waitFor();
 assert.equal(await second.locator('tbody tr').count(),remote.records.length);
 assert.equal(await second.evaluate(()=>localStorage.getItem('rph-azam-v1')),null);
 assert.deepEqual(errors,[]);console.log('Cloud login, migrate, save, cross-device reload and no new local RPH: PASS');
}finally{await b.close()}
