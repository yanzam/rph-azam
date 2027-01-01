import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {alignPmruRPT} from '../src/pmru.js';
import {calendarEvents,migratePmruCalendar} from '../src/calendar.js';
import {DEFAULT_SLOTS,getWeeklySlots,validateBackup,applyStandards} from '../src/core.js';
import {freshState} from '../src/store.js';
import {buildTatarakyatRPT} from '../src/tatarakyat.js';
import {standardCatalog} from '../src/choices.js';
import {mergeSnapshots} from '../src/cloud.js';
const source=JSON.parse(readFileSync(new URL('../src/data/rpt.json',import.meta.url)));
const aligned=source.map(alignPmruRPT),history=aligned.find(s=>s.id==='sejarah2'),rawHistory=source.find(s=>s.id==='sejarah2');
const rpt=[...aligned,buildTatarakyatRPT(4)];
test('PMRU and trial dates only mark form 2 classes as exam and keep other classes teaching',()=>{
 for(const w of [29,30,37,38]){
  const slots=getWeeklySlots(w,DEFAULT_SLOTS,calendarEvents,rpt);
  const exams=slots.filter(s=>s.kind==='exam');
  assert.ok(exams.length>=3);
  assert.ok(exams.every(s=>s.className.startsWith('2')&&s.label.includes('PMRU')));
  assert.ok(slots.filter(s=>!s.className.startsWith('2')).every(s=>s.kind!=='exam'&&!s.events.some(e=>e.id.startsWith('pmru'))));
  assert.equal(exams.find(s=>s.subject==='psu2').scheduleOnly,true);
 }
 const tr=getWeeklySlots(30,DEFAULT_SLOTS,calendarEvents,rpt).find(s=>s.subject==='tatarakyat2');
 assert.equal(tr.kind,'lesson');assert.equal(tr.date,'2027-07-29');
 assert.equal(getWeeklySlots(36,DEFAULT_SLOTS,calendarEvents,rpt).filter(s=>s.kind==='exam').length,10,'UP2 still applies to all forms');
});
test('all original history SPs, accurate topic selections, corrected labels and case study planning retained',()=>{
 const ids=r=>standardCatalog(r).map(s=>s.id).sort();
 assert.deepEqual(ids(history),ids(rawHistory));
 for(const week of [29,30,37,38]){const row=history.weeks[week-1];assert.equal(row.kind,'exam');assert.equal(row.standards.length,0);assert.doesNotMatch(row.calendarNote,/PMRU.*bukan T2/i)}
 const row=history.weeks[30],first=row.standards[0];assert.equal(first.id,'sejarah2-29-0');
 assert.match(applyStandards({subject:'sejarah2'},row,[first.id]).topic,/Pengasasan kerajaan Kedah dan Kelantan/);
 assert.ok(history.weeks[40].notes.some(n=>n.includes('Fasa 1')));
 for(let d=0;d<5;d++)assert.equal(standardCatalog(buildTatarakyatRPT(d)).length,27);
});
test('old server PMRU notes are corrected once, retaining records, edited dates and separate UBQ SMTQ note',()=>{
 const s=freshState(),oldTitles={pmru1:'Percubaan PMRU — calon terlibat',pmru2:'Percubaan PMRU — calon terlibat',pmru3:'Peperiksaan PMRU / UBQ SMTQ — calon terlibat',pmru4:'Peperiksaan bertulis PMRU — calon terlibat'};
 s.events=s.events.filter(e=>e.id!=='ubq-smtq');
 for(const e of s.events){if(!oldTitles[e.id])continue;e.title=oldTitles[e.id];e.type='note';delete e.targetLevel}
 s.events.find(e=>e.id==='pmru1').start='2027-07-20';
 const before=structuredClone(s);
 assert.equal(migratePmruCalendar(s),true);assert.equal(migratePmruCalendar(s),false);
 assert.equal(s.events.find(e=>e.id==='pmru1').start,'2027-07-20');
 assert.equal(s.events.find(e=>e.id==='ubq-smtq').type,'note');
 assert.equal(s.events.filter(e=>e.targetLevel===2&&e.type==='exam').length,4);
 assert.deepEqual(validateBackup({app:'rph-azam',version:1,state:s}),s);
 const other=structuredClone(before);other.records.push({id:'untouched'});
 assert.deepEqual(mergeSnapshots(before,s,other).records,other.records);
});
