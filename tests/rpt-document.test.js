import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildRptDocument,filterRptWeeks,rptNotes,rptExtraNotes} from '../src/rpt-document.js';
import {buildTatarakyatRPT} from '../src/tatarakyat.js';
import {alignPmruRPT} from '../src/pmru.js';
const data=[...JSON.parse(fs.readFileSync('src/data/rpt.json','utf8')).map(alignPmruRPT),buildTatarakyatRPT(4)];
const b64=p=>fs.readFileSync(p).toString('base64');
const assets={regular:b64('public/fonts/RptSerif-Regular.ttf'),bold:b64('public/fonts/RptSerif-Bold.ttf'),banner:'data:image/png;base64,'+b64('public/brand/mtaq-banner.png')};
test('all five full RPTs and selected week PDFs have A4 portrait cover, complete week rows and same preview',()=>{
 for(const subject of data){
  const r=buildRptDocument(subject,0,assets);
  assert.equal(r.pages.length,r.doc.getNumberOfPages());
  assert.deepEqual(r.pages.flatMap(p=>p.weeks),Array.from({length:48},(_,i)=>i+1));
  assert.equal(r.doc.internal.pageSize.getWidth().toFixed(0),'210');
  assert.equal(r.doc.internal.pageSize.getHeight().toFixed(0),'297');
  assert.match(r.pages[0].svg,/RANCANGAN PENGAJARAN TAHUNAN/);
  assert.match(r.pages[0].svg,/Pengesahan/);
  const one=buildRptDocument(subject,8,assets);
  assert.equal(one.doc.getNumberOfPages(),2);assert.deepEqual(one.pages.flatMap(p=>p.weeks),[8]);
  assert.match(one.filename,/M08\.pdf$/);assert.match(one.pages[1].svg,/CATATAN/);
  assert.ok(r.doc.output('arraybuffer').byteLength>1000);
 }
});
test('week and search filters support week numbers, SK/SP and topics; preserve source notes',()=>{
 const subject=data[1];
 assert.equal(filterRptWeeks(subject).length,48);
 assert.equal(filterRptWeeks(subject,0,'minggu 8')[0].week,8);
 assert.equal(filterRptWeeks(subject,0,'M09')[0].week,9);
 assert.equal(filterRptWeeks(subject,0,'sistem saraf manusia')[0].week,1);
 assert.equal(filterRptWeeks(subject,1,'1.1.1').length,1);
 assert.ok(rptExtraNotes(subject,subject.weeks[7]).includes('Pengukuhan sebelum UP1.'));
 assert.match(rptNotes(data[4],data[4].weeks[0])[0],/^1\.1\.1 /);
 assert.doesNotMatch(JSON.stringify(data[4].weeks.map(r=>r.notes)),/Buku teks ms\.|RPT asal minggu|\(ruj\.\)/);
 assert.doesNotMatch(buildRptDocument(data[4],1,assets).pages[1].svg,/Buku teks ms\.|RPT asal minggu|\(ruj\.\)/);
});

test('RPT search and PDF show numbered academic weeks, but preserve every dated source row',()=>{
 const subject=data[1];
 const w10=filterRptWeeks(subject,0,'Minggu 10');
 assert.deepEqual(w10.map(r=>[r.week,r.start]),[[11,'2027-03-14']]);
 assert.equal(filterRptWeeks(subject,0,'Minggu 20')[0].week,23);
 assert.equal(filterRptWeeks(subject,0,'M32')[0].week,36);
 assert.equal(filterRptWeeks(subject,0,'M44')[0].week,48);
 assert.equal(filterRptWeeks(subject,0,'M48').length,0);
 const doc=buildRptDocument(subject,11,assets);
 assert.deepEqual(doc.pages.flatMap(p=>p.weeks),[11]);
 assert.match(doc.filename,/M10\.pdf$/);
 assert.match(doc.pages[0].svg,/MINGGU 10/);
 assert.match(doc.pages[1].svg,/>M10<\/text>/);
 const holiday=buildRptDocument(subject,10,assets);
 assert.match(holiday.filename,/Cuti-2027-03-07\.pdf$/);
 assert.match(holiday.pages[0].svg,/CUTI PERSEKOLAHAN/);
 assert.match(holiday.pages[1].svg,/>Cuti<\/text>/);
 assert.doesNotMatch(holiday.pages[1].svg,/>M10<\/text>/);
});
