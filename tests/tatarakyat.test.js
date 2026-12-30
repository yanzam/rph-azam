import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTatarakyatRPT} from '../src/tatarakyat.js';
import {activeEvents,DEFAULT_SETTINGS,LEGACY_SLOTS as DEFAULT_SLOTS,seedTatarakyatSlot,getWeeklySlots,validateBackup,validateSlot,applyStandards,newRecord} from '../src/core.js';
import {calendarEvents} from '../src/calendar.js';
import {standardCatalog,standardGroups,applyCatalogStandards,activityGroups} from '../src/choices.js';
import {freshState} from '../src/store.js';
import {mergeSnapshots} from '../src/cloud.js';
const makeOld=()=>({settings:structuredClone(DEFAULT_SETTINGS),slots:structuredClone(DEFAULT_SLOTS),events:structuredClone(calendarEvents),records:[],lastBackup:null});
test('Tatarakyat covers all 12 source chapters before the respective examinations and reserves revision before all four tests on each school day',()=>{
 const reference=buildTatarakyatRPT(2);const ids=standardCatalog(reference).map(s=>s.id).sort();assert.equal(ids.length,27);assert.equal(new Set(ids).size,27);
 for(let day=0;day<5;day++){
  const r=buildTatarakyatRPT(day);assert.equal(r.weeks.length,48);assert.deepEqual(standardCatalog(r).map(s=>s.id).sort(),ids);
  const completed=r.weeks.filter(w=>w.kind==='lesson');assert.deepEqual([...new Set(completed.map(w=>w.chapter))],Array.from({length:12},(_,i)=>i+1));
  for(const row of completed){assert.equal(activeEvents(row.teachingDate,calendarEvents).some(e=>e.type==='holiday'||e.type==='exam'),false);assert.ok(row.chapter<=6?row.teachingDate<'2027-04-25':row.teachingDate>='2027-06-06'&&row.teachingDate<'2027-11-01');}
  for(const id of ['up1','ppt','up2','pat']){
   const e=calendarEvents.find(x=>x.id===id),last=r.weeks.filter(w=>w.teachingDate<e.start&&!['holiday','exam'].includes(w.kind)).at(-1);
   assert.equal(last.review,true);assert.ok(last.topics[0].includes(e.title));assert.equal(last.standards.length,0);
  }
 }
 assert.deepEqual(reference.weeks.filter(w=>w.review&&/Pengesanan|Peperiksaan/.test(w.topics[0])).map(w=>w.week),[8,16,34,43]);
});
test('New timetable introduces exactly one 30-minute session, retains original slots, uses another free time if necessary and does not recreate a deleted session',()=>{
 const old=makeOld(),before=structuredClone(old.slots);const {slot}=seedTatarakyatSlot(old);
 assert.deepEqual(slot,{id:'tatarakyat2-default-v1',day:2,start:'10:00',end:'10:30',className:'2A',subject:'tatarakyat2'});
 assert.deepEqual(old.slots.slice(0,-1),before);assert.equal(seedTatarakyatSlot(old).changed,false);assert.equal(old.slots.length,before.length+1);
 old.slots=old.slots.filter(s=>s.subject!=='tatarakyat2');assert.equal(seedTatarakyatSlot(old).changed,false);
 const busy=makeOld();busy.slots.push({id:'other',day:2,start:'10:00',end:'10:30',subject:'sejarah2',className:'2B'});
 const added=seedTatarakyatSlot(busy).slot;assert.notEqual(added.start,'10:00');assert.equal(validateSlot(added,busy.slots),'');assert.equal(freshState().slots.filter(s=>s.subject==='tatarakyat2').length,1);
});
test('Tatarakyat standards, subject-specific activities, revision and backup validation work',()=>{
 const s=freshState(),rpt=buildTatarakyatRPT(4),slots=s.slots.filter(x=>x.subject==='tatarakyat2');
 const lesson=getWeeklySlots(4,slots,s.events,[rpt])[0];assert.equal(lesson.rpt.standards.length,2);
 const r=applyStandards(newRecord(lesson,s.settings),lesson.rpt,[lesson.rpt.standards[0].id]);assert.match(r.topic,/SK 3\.1 \(ruj\.\)/);assert.match(r.objective,/SP 3\.1\.1 \(ruj\.\)/);
 const cat=standardCatalog(rpt);assert.ok(standardGroups(cat,'topic').some(g=>g.key.includes('Bab 12')));
 assert.match(applyCatalogStandards(r,cat,[cat.at(-1).id]).topic,/SK 12\.3 \(ruj\.\)/);
 assert.ok(activityGroups('tatarakyat2')['Aktiviti khusus subjek'].some(s=>s.includes('Tatarakyat')));
 const review=getWeeklySlots(8,slots,s.events,[rpt])[0];assert.equal(review.kind,'activity');assert.match(review.label,/Ulang kaji Ujian Pengesanan 1/);
 s.records.push(r);assert.equal(validateBackup({app:'rph-azam',version:1,state:s}).records[0].subject,'tatarakyat2');
});
test('simultaneous one-time timetable migration does not duplicate the slot',()=>{
 const base=makeOld(),a=structuredClone(base),b=structuredClone(base);seedTatarakyatSlot(a);seedTatarakyatSlot(b);const m=mergeSnapshots(base,a,b);assert.equal(m.slots.filter(s=>s.subject==='tatarakyat2').length,1);
});

test('first-time automatic slot refuses overlap with concurrent remote timetable edit',()=>{
 const base=makeOld(),a=structuredClone(base),b=structuredClone(base);const {slot}=seedTatarakyatSlot(a);
 b.slots.push({...slot,id:'remote-new',subject:'sejarah2'});
 assert.throws(()=>mergeSnapshots(base,a,b),e=>e.code==='CONFLICT');
});
