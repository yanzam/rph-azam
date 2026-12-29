import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {freshState} from '../src/store.js';
import {DEFAULT_SLOTS,DEFAULT_SETTINGS} from '../src/core.js';
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const url=process.env.AZAM_TEST_URL||'http://127.0.0.1:4188/';
try {
 const ctx=await b.newContext({viewport:{width:390,height:844}});
 let remote=freshState();remote.slots=structuredClone(DEFAULT_SLOTS);remote.settings=structuredClone(DEFAULT_SETTINGS);
 let revision=1;const original=structuredClone(remote.slots);
 await ctx.route('https://azam-test.invalid/exec',async route=>{
  const req=route.request().postDataJSON();let result;
  if(req.action==='masuk')result={ok:true,token:'test-token'};
  else if(req.action==='state.load')result={ok:true,state:remote,revision};
  else if(req.action==='state.save'){
   if(req.revision!==revision)result={ok:false,code:'CONFLICT',error:'Conflict'};
   else{remote=req.state;result={ok:true,revision:++revision}}
  } else result={ok:true};
  await route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(result)});
 });
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await p.locator('[name=pin]').fill('test-password');await p.locator('#cloud-login-form button').click();await p.locator('.greeting').waitFor();
 await p.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung');
 assert.equal(remote.slots.length,original.length+1);assert.deepEqual(remote.slots.slice(0,-1),original);
 await p.locator('a[href="#schedule"]').first().click();
 assert.equal(await p.locator('.schedule-slot.tatarakyat2').count(),1);
 assert.match(await p.locator('.schedule-slot.tatarakyat2').innerText(),/10:00–10:30.*2A.*Tatarakyat/s);
 // Direct RPT selector shows actual weeks and source scope.
 await p.goto(url+'#rpt');await p.locator('#source-subject').selectOption('tatarakyat2');await p.locator('#source-week').selectOption('16');
 assert.match(await p.locator('.rpt-heading').innerText(),/Ulang kaji Peperiksaan Pertengahan Tahun/);
 assert.match(await p.locator('.rpt-heading').innerText(),/Bab 1–6/);
 await p.locator('#source-week').selectOption('43');assert.match(await p.locator('.rpt-heading').innerText(),/Ulang kaji Peperiksaan Akhir Tahun.*Bab 7–12/s);
 await p.locator('#source-week').selectOption('4');assert.equal(await p.locator('.rpt-standard').count(),2);
 assert.match(await p.locator('main').innerText(),/Kod di sini ialah rujukan dalaman/);
 await p.screenshot({path:'tmp/tatarakyat-rpt-mobile.png'});
 await p.locator('a[href="#generate"]').first().click();await p.locator('#week').selectOption('2');
 await p.locator('[data-action="generate-one"][data-id="tatarakyat2-default-v1"]').click();
 await p.locator('#live-preview svg').waitFor();
 assert.equal(await p.locator('[data-field="subject"]').inputValue(),'tatarakyat2');
 assert.match(await p.locator('#live-preview').innerText(),/M\/pelajaran: Tatarakyat/);
 assert.ok((await p.locator('[data-field="objective"]').inputValue()).includes('SP 2.1.1 (ruj.)'));
 await p.locator('[data-action="standard-mode"][data-mode="topic"]').click();
 assert.ok(await p.locator('#standard-group option').count()>10);
 await p.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung');
 assert.ok(remote.records.some(r=>r.subject==='tatarakyat2'));
 // Revision generates an actual editable RPH, not a regular curriculum lesson.
 await p.locator('a[href="#generate"]').first().click();await p.locator('#week').selectOption('8');
 await p.locator('[data-action="generate-one"][data-id="tatarakyat2-default-v1"]').click();
 assert.match(await p.locator('[data-field="topic"]').inputValue(),/Ulang kaji Ujian Pengesanan 1\nBab 1–4/);
 assert.match(await p.locator('[data-field="activity"]').inputValue(),/Kuiz/);
 await p.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung');
 // Change slot to Wednesday, where 24 Feb is a holiday; revision moves to M7.
 await p.locator('a[href="#schedule"]').first().click();await p.locator('.schedule-slot.tatarakyat2').click();
 await p.locator('#slot-form [name="day"]').selectOption('3');await p.locator('#slot-form button[type="submit"]').click();
 await p.locator('a.nav-item[href="#home"]').click();await p.goto(url+'#rpt');await p.locator('#source-subject').selectOption('tatarakyat2');await p.locator('#source-week').selectOption('7');
 assert.match(await p.locator('.rpt-heading').innerText(),/Ulang kaji Ujian Pengesanan 1/);
 await p.locator('#source-week').selectOption('8');assert.match(await p.locator('.rpt-heading').innerText(),/Nuzul al-Quran/);
 await p.waitForFunction(()=>document.querySelector('#cloud-sync-label')?.textContent==='Disambung');
 assert.equal(remote.slots.filter(s=>s.subject==='tatarakyat2').length,1);assert.equal(remote.slots.find(s=>s.subject==='tatarakyat2').day,3);assert.equal(remote.records.filter(r=>r.subject==='tatarakyat2').length,2);
 assert.deepEqual(errors,[]);
 console.log('PASS: existing server timetable safely seeds one slot, subject and SK/SP controls, aligned RPT, editable revision RPH, unchanged print template with subject, auto-sync and rescheduling.');
} finally {await b.close()}
