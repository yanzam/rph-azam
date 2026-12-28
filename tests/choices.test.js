import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {standardCatalog,standardGroups,applyCatalogStandards,activityGroups,appendActivity,activityPreset} from '../src/choices.js';
const rpt=JSON.parse(readFileSync(new URL('../src/data/rpt.json',import.meta.url),'utf8'));
test('catalog includes every original SP and keeps continuation entries',()=>{
 for(const subject of rpt){
  const catalog=standardCatalog(subject);
  assert.equal(catalog.length,subject.weeks.reduce((n,r)=>n+r.standards.length,0));
  for(const mode of ['sk','topic','week'])assert.equal(standardGroups(catalog,mode).flatMap(g=>g.items).length,catalog.length);
 }
 const s=standardCatalog(rpt.find(x=>x.id==='sains3'));
 assert.ok(s.some(x=>x.code==='1.2.1'&&x.week===2));
 assert.ok(s.some(x=>x.code==='1.2.1'&&x.week===3));
});
test('SK group spans weeks; choosing another week preserves date and reference week',()=>{
 const catalog=standardCatalog(rpt[0]),g=standardGroups(catalog,'sk').find(g=>g.key==='1.2');
 assert.ok(new Set(g.items.map(s=>s.week)).size>1);
 const ids=[g.items[0].id,g.items.at(-1).id];
 const r=applyCatalogStandards({subject:'sains1',rptWeek:2,date:'2027-01-10',activity:'Manual'},catalog,ids);
 assert.deepEqual(r.selected,ids);assert.equal(r.rptWeek,2);assert.equal(r.date,'2027-01-10');
 assert.ok(r.topic.includes('SK 1.2'));assert.equal(r.objective.split('\n').length,2);assert.equal(r.activity,'Manual');
});
test('history topic browsing keeps genuine SK codes separate from book topic',()=>{
 const c=standardCatalog(rpt.find(s=>s.id==='sejarah2')),g=standardGroups(c,'topic').find(g=>g.key.startsWith('1.2 '));
 const r=applyCatalogStandards({subject:'sejarah2'},c,[g.items[0].id]);
 assert.match(r.topic,/1\.2 Kewujudan kerajaan/);assert.match(r.topic,/SK 5\.1/);assert.doesNotMatch(r.topic,/SK 1\.2/);
});
test('activity options use subject context and preserve editable text',()=>{
 assert.ok(activityGroups('sains1')['Aktiviti khusus subjek'].some(s=>s.includes('Eksperimen')));
 assert.ok(activityGroups('matematik1')['Aktiviti khusus subjek'].some(s=>s.includes('pengiraan')));
 assert.ok(activityGroups('sejarah2')['Aktiviti khusus subjek'].some(s=>s.includes('sejarah')));
 assert.equal(appendActivity('', 'Kuiz ringkas.'),'1. Kuiz ringkas.');
 assert.equal(appendActivity('1. Kuiz ringkas.', 'Rumusan.'),'1. Kuiz ringkas.\n2. Rumusan.');
 assert.equal(appendActivity('1. Kuiz ringkas.', 'Kuiz ringkas.'),'1. Kuiz ringkas.');
 assert.equal(appendActivity('Aktiviti sendiri', 'Rumusan.'),'Aktiviti sendiri\nRumusan.');
 assert.equal(activityPreset('matematik1').split('\n').length,3);
});
