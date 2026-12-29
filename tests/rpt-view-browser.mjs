import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {freshState} from '../src/store.js';
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true,acceptDownloads:true}),url=process.env.AZAM_TEST_URL||'http://127.0.0.1:4188/';
 let remote=freshState(),revision=1;const pre=structuredClone(remote);
 await ctx.route('https://azam-test.invalid/exec',async route=>{
  const req=route.request().postDataJSON();let result;
  if(req.action==='masuk')result={ok:true,token:'test-token'};
  else if(req.action==='state.load')result={ok:true,state:remote,revision};
  else if(req.action==='state.save'){remote=req.state;result={ok:true,revision:++revision}}
  else result={ok:true};
  await route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(result)});
 });
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url+'#rpt');await p.locator('[name=pin]').fill('test');await p.locator('#cloud-login-form button').click();
 await p.locator('#source-subject').waitFor();
 assert.equal(await p.locator('.rpt-week-card').count(),48);
 assert.equal(await p.locator('#source-week').inputValue(),'0');
 await p.locator('#source-search').fill('Minggu 8');assert.equal(await p.locator('.rpt-week-card').count(),1);assert.equal(await p.locator('.rpt-week-card').getAttribute('data-rpt-week'),'8');
 await p.locator('#source-search').fill('');await p.locator('#source-subject').selectOption('sains3');await p.locator('#source-week').selectOption('1');
 assert.equal(await p.locator('.rpt-standard').count(),3);
 await p.screenshot({path:'tmp/rpt-phone.png'});
 await p.locator('[data-action=rpt-preview]').click();
 await p.locator('#rpt-download:not([disabled])').waitFor({timeout:30000});assert.equal(await p.locator('.rpt-preview-page').count(),2);
 await p.screenshot({path:'tmp/rpt-preview-phone.png'});
 let event=p.waitForEvent('download');await p.locator('#rpt-download').click();let download=await event;
 assert.match(download.suggestedFilename(),/RPT-Sains-Tingkatan-3-2027-M01\.pdf/);
 await download.saveAs('tmp/pdfs/browser-single.pdf');
 assert.equal((await fs.readFile('tmp/pdfs/browser-single.pdf')).subarray(0,4).toString(),'%PDF');
 await p.locator('#rpt-pdf-scope').selectOption('0');await p.locator('#rpt-download:not([disabled])').waitFor({timeout:30000});
 assert.equal(await p.locator('.rpt-preview-page').count(),6);
 await p.evaluate(()=>{window.print=()=>{window.__testPrinted=true}});
 await p.locator('#rpt-print').click();assert.equal(await p.evaluate(()=>window.__testPrinted),true);
 assert.equal(await p.locator('#print-root .rpt-print-page').count(),6);
 await p.emulateMedia({media:'print'});assert.equal(await p.locator('#print-root').isVisible(),true);
 await p.pdf({path:'tmp/pdfs/browser-print.pdf',preferCSSPageSize:true,printBackground:true});
 await p.emulateMedia({media:'screen'});await p.locator('[data-action=close-modal]').click();
 assert.deepEqual(remote,pre,'RPT browsing and PDF should not mutate records or schedule');
 await p.locator('[data-action=rpt-generate]').click();await p.locator('[data-action=rpt-generate-slot]').first().click();
 await p.locator('.teaching-details').waitFor();await p.locator('#live-preview svg').waitFor();
 assert.equal(await p.locator('[data-field=subject]').inputValue(),'sains3');
 const verifyBounds=async()=>{
  const a=await p.locator('.teaching-details').evaluate(el=>{
   const grid=el.getBoundingClientRect(),items=Array.from(el.querySelectorAll('label > input,label > select')).map(i=>{const r=i.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:r.width}});
   return {grid:{left:grid.left,right:grid.right},items,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
  });
  assert.ok(a.scrollWidth<=a.viewport+1,JSON.stringify(a));
  for(let i=0;i<a.items.length;i+=2){const [l,r]=a.items.slice(i,i+2);assert.ok(l.right+6<=r.left,JSON.stringify(a));assert.ok(l.left>=a.grid.left-1&&r.right<=a.grid.right+1,JSON.stringify(a));}
 };
 for(const width of [320,360,390,430,768,1280]){await p.setViewportSize({width,height:844});await verifyBounds()}
 await p.setViewportSize({width:390,height:844});await p.locator('.teaching-details').scrollIntoViewIfNeeded();await p.screenshot({path:'tmp/editor-phone-fixed.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: all weeks, search, week picker, PDF preview/scope/download, print 6 A4 pages, subject-specific RPH and non-overlap of date/time boxes at six screen widths');
}finally{await b.close()}
