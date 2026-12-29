import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {freshState} from '../src/store.js';
import {newRecord,SUBJECT_NAMES} from '../src/core.js';
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const url=process.env.AZAM_TEST_URL||'http://127.0.0.1:4188/';
try{
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,acceptDownloads:true});
 let remote=freshState(),revision=1;
 remote.records=Object.keys(SUBJECT_NAMES).map((subject,i)=>({...newRecord({id:null,date:'2027-01-04',className:['1A','3B','1B','2A','2B'][i],subject,start:'09:30',end:'10:30',week:1,kind:'lesson'},remote.settings),topic:i===1?'SK 1.1 Sistem saraf manusia\nSK 1.2 Rangsangan dan gerak balas dalam manusia':'SK 1.1 Topik pengajaran',objective:'Menerangkan isi pelajaran.',activity:'Perbincangan dan latihan.',impact:'31 daripada 31 pelajar dapat mencapai objektif.',status:'complete'}));
 const before=structuredClone(remote);
 await ctx.route('https://azam-test.invalid/exec',async route=>{
  const req=route.request().postDataJSON();let result;
  if(req.action==='masuk')result={ok:true,token:'test-token'};
  else if(req.action==='state.load')result={ok:true,state:remote,revision};
  else if(req.action==='state.save'){remote=req.state;result={ok:true,revision:++revision}}
  else result={ok:true};
  await route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(result)});
 });
 const p=await ctx.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url+'#records');await p.locator('[name=pin]').fill('test');await p.locator('#cloud-login-form button').click();
 await p.locator('.records-table tbody tr').first().waitFor();
 for(const width of [320,360,390,430]){
  await p.setViewportSize({width,height:844});
  const result=await p.locator('.records-wrap').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth,rows:[...el.querySelectorAll('tbody tr')].map(r=>{const rect=r.getBoundingClientRect(),topic=r.querySelector('.record-topic').getBoundingClientRect(),status=r.querySelector('.record-status').getBoundingClientRect(),actions=r.querySelector('.record-controls').getBoundingClientRect();return {statusBelow:status.top>=topic.bottom,actionsBelow:actions.top>=topic.bottom,buttonsFit:[...r.querySelectorAll('.record-controls button')].every(x=>x.getBoundingClientRect().right<=rect.right&&x.getBoundingClientRect().left>=rect.left)}})}));
  assert.ok(result.scroll<=result.width+1&&!result.overflow,JSON.stringify(result));assert.ok(result.rows.every(r=>r.statusBelow&&r.actionsBelow&&r.buttonsFit),JSON.stringify(result));
 }
 await p.setViewportSize({width:390,height:844});
 await p.locator('#search-records').fill('Sistem saraf');assert.equal(await p.locator('.records-table tbody tr').count(),1);
 await p.locator('.select-record').check();assert.match(await p.locator('.selection-bar').innerText(),/1 dipilih/);
 await p.screenshot({path:'tmp/mobile-record-cards.png'});
 await p.locator('[data-action=copy]').click();assert.ok(await p.locator('#manual-form').isVisible());await p.locator('[data-action=close-modal]').click();
 await p.locator('[data-action=delete]').click();assert.ok(await p.locator('[data-action=confirm-delete]').isVisible());await p.locator('[data-action=close-modal]').click();
 await p.locator('#search-records').fill('');
 await p.locator('#select-all').check();assert.equal(await p.locator('.select-record:checked').count(),5);
 await p.locator('[data-action=preview-selected]').click();await p.locator('.preview-list .rph-header-text').first().waitFor();
 const svgResult=await p.locator('.preview-list svg.rph-card').evaluateAll(cards=>cards.map(card=>{
  const texts=[...card.querySelectorAll('.rph-header-text')].map(t=>({x:+t.getAttribute('x'),w:+t.getAttribute('textLength'),size:+t.getAttribute('font-size'),box:t.getBBox()}));
  return {texts:texts.map(t=>({x:t.x,w:t.w,size:t.size,y:t.box.y,bottom:t.box.y+t.box.height})),fit:texts.every((t,i)=>t.x>=0&&t.x+t.w<=77&&(i===0||t.x>=texts[i-1].x+texts[i-1].w+1)&&t.box.y>=0&&t.box.y+t.box.height<=5.05)}
 }));
 assert.ok(svgResult.every(r=>r.fit&&r.texts.every(t=>t.size>=8*25.4/72)),JSON.stringify(svgResult));
 await p.screenshot({path:'tmp/mobile-print-header.png'});
 const dl=p.waitForEvent('download');await p.locator('#modal [data-action=pdf-selected]').click();const pdf=await dl;
 await pdf.saveAs('tmp/pdfs/rph-header-updated.pdf');
 await p.locator('[data-action=close-modal]').click();
 for(const width of [768,1280]){await p.setViewportSize({width,height:900});assert.equal(await p.locator('.records-table thead').isVisible(),true);assert.equal(await p.locator('.records-table tbody tr').first().evaluate(el=>getComputedStyle(el).display),'table-row')}
 await p.setViewportSize({width:390,height:844});
 await p.goto(url+'#rpt');await p.locator('#source-subject').selectOption('tatarakyat2');await p.locator('#source-week').selectOption('1');
 assert.doesNotMatch(await p.locator('#source-list').innerText(),/Buku teks ms\.|RPT asal minggu|\(ruj\.\)/);
 await p.locator('[data-action=rpt-preview]').click();await p.locator('#rpt-download:not([disabled])').waitFor();
 assert.doesNotMatch(await p.locator('#rpt-preview-pages').innerText(),/Buku teks ms\.|RPT asal minggu|\(ruj\.\)/);await p.locator('[data-action=close-modal]').click();
 assert.deepEqual(remote,before);assert.deepEqual(errors,[]);
 console.log('PASS: mobile record cards no horizontal scrolling, functioning selection/copy/delete dialogs, tablet/desktop table, 8.2 pt non-overlapping header on all five subjects, PDF, Tatarakyat note removed');
}finally{await b.close()}
