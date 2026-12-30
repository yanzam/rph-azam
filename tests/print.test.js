import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CARD,CARD_ROWS,PAGE,configurePrintFont,cardSvg,layout,buildPrintPdf,printValidation} from '../src/print.js';
import {DEFAULT_SLOTS,DEFAULT_SETTINGS,newRecord} from '../src/core.js';
configurePrintFont(new Uint8Array(readFileSync(new URL('../public/fonts/NotoSans-Regular.ttf',import.meta.url))));
const records=DEFAULT_SLOTS.filter(x=>x.subject!=='psu2').map(s=>({...newRecord({...s,date:'2027-01-10',week:2,kind:'lesson'},DEFAULT_SETTINGS),topic:'SK 1.1 Topik',objective:'Objektif pelajaran.',activity:'1. Penerangan.\n2. Aktiviti.\n3. Rumusan.',status:'complete'}));
test('76 mm × 56 mm including header, 12 content rows and no header overlap for all timetable subjects',()=>{
 assert.deepEqual(CARD.rows,[3,4,3,2]);assert.equal(CARD_ROWS,12);
 for(const r of records){
  const l=layout(r);assert.deepEqual(l.errors,[]);assert.ok(l.headerSize>=8);
  assert.ok(l.headerX[2]+l.headerWidths[2]<=CARD.width);
  assert.match(cardSvg(r),/width="76mm" height="56mm" viewBox="0 0 76 56"/);
 }
 assert.equal(PAGE.perPage,8);assert.equal(buildPrintPdf(records.slice(0,8)).getNumberOfPages(),1);assert.equal(buildPrintPdf(records).getNumberOfPages(),2);
});
test('old long RPH content is retained but blocked from print until it fits',()=>{
 const r={...records[0],objective:'1\n2\n3\n4\n5',activity:'1\n2\n3\n4'};
 assert.match(printValidation([r]),/Objektif.*5 baris, ruang 4 baris.*Aktiviti.*4 baris, ruang 3 baris/);
 assert.throws(()=>buildPrintPdf([r]));assert.equal(r.activity,'1\n2\n3\n4');
});
