import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarEvents,migrateOpeningHoliday,schoolWeekNumber,schoolWeekForSlot,schoolWeekLabel,SCHOOL_BREAKS,SCHOOL_WEEK_COUNT,isSchoolBreakDate} from '../src/calendar.js';
import {activeEvents,addDays,weekStart} from '../src/core.js';
import {freshState} from '../src/store.js';
import {mergeSnapshots,SaveQueue} from '../src/cloud.js';
import {holidayPosterEvents,posterFileName} from '../src/poster.js';

test('opening holiday is only 3 January and poster uses one date',()=>{
 const holiday=calendarEvents.find(e=>e.id==='newyear');
 assert.equal(holiday.start,'2027-01-03');
 assert.equal(holiday.end,'2027-01-03');
 assert.equal(activeEvents('2027-01-01',calendarEvents).length,0);
 assert.equal(activeEvents('2027-01-02',calendarEvents).length,0);
 assert.equal(activeEvents('2027-01-03',calendarEvents)[0].id,'newyear');
 assert.equal(posterFileName(holidayPosterEvents(calendarEvents).find(e=>e.id==='newyear')),'Cuti awal persekolahan 2027-01-03.png');
});
test('KPM group A counts 44 numbered weeks; full term-break rows retain their original internal indices',()=>{
 assert.equal(SCHOOL_WEEK_COUNT,44);
 assert.equal(schoolWeekNumber('2027-01-01'),null);
 assert.equal(schoolWeekNumber('2027-01-02'),null);
 assert.equal(schoolWeekNumber('2027-01-03'),1);
 const numbers=Array.from({length:48},(_,i)=>schoolWeekForSlot(i+1));
 assert.deepEqual(numbers.filter(n=>n!==null),Array.from({length:44},(_,i)=>i+1));
 assert.deepEqual(numbers.flatMap((n,i)=>n===null?[i+1]:[]),[10,21,22,35]);
 for(let w=1;w<=48;w++)for(let d=0;d<7;d++){
  const date=addDays(weekStart(w),d);
  assert.equal(schoolWeekNumber(date),isSchoolBreakDate(date)?null:numbers[w-1],date);
 }
 for(const [start,end] of SCHOOL_BREAKS){
  for(let date=start;date<=end;date=addDays(date,1))assert.equal(schoolWeekNumber(date),null,date);
 }
 for(const [date,number] of [['2027-01-31',5],['2027-02-01',5],['2027-03-04',9],['2027-03-14',10],['2027-05-20',19],['2027-06-06',20],['2027-08-26',31],['2027-09-05',32],['2027-12-02',44]])assert.equal(schoolWeekNumber(date),number,date);
 // Additional festival holidays (even those covering a whole school week)
 // and exam weeks remain in the KPM academic week count.
 assert.equal(schoolWeekNumber('2027-02-07'),6);
 assert.equal(schoolWeekNumber('2027-05-16'),19);
 assert.equal(schoolWeekLabel(10),'Cuti persekolahan');
 assert.equal(schoolWeekLabel(11,true),'M10');
 assert.equal(schoolWeekLabel(48,true),'M44');
});
test('one-time correction changes only the original holiday, preserves custom or deleted events',()=>{
 const state=freshState();state.records.push({id:'retained',topic:'Rekod asal'});
 state.events.find(e=>e.id==='newyear').start='2027-01-01';
 const old=structuredClone(state);
 assert.equal(migrateOpeningHoliday(state),true);
 assert.deepEqual(state,freshStateWithRecords(old));
 assert.equal(migrateOpeningHoliday(state),false);
 const custom=structuredClone(old);custom.events.find(e=>e.id==='newyear').source='Tetapan sekolah';
 assert.equal(migrateOpeningHoliday(custom),false);assert.equal(custom.events.find(e=>e.id==='newyear').start,'2027-01-01');
 const deleted=structuredClone(old);deleted.events=deleted.events.filter(e=>e.id!=='newyear');
 assert.equal(migrateOpeningHoliday(deleted),false);
});
function freshStateWithRecords(old){const expected=structuredClone(old);expected.events.find(e=>e.id==='newyear').start='2027-01-03';return expected}
test('correction can be queued offline and safely merged with other server changes',async()=>{
 const base=freshState();base.events.find(e=>e.id==='newyear').start='2027-01-01';
 const local=structuredClone(base),remote=structuredClone(base);
 remote.records.push({id:'server-record'});migrateOpeningHoliday(local);
 const merged=mergeSnapshots(base,local,remote);
 assert.equal(merged.events.find(e=>e.id==='newyear').start,'2027-01-03');
 assert.deepEqual(merged.records,remote.records);
 const both=structuredClone(remote);migrateOpeningHoliday(both);
 assert.deepEqual(mergeSnapshots(base,local,both),both);
 let connected=false,uploaded;
 const q=new SaveQueue(async(_,p)=>{uploaded=p.state;return {revision:2}},()=>{},{isOnline:()=>connected});
 await q.setBase(base,1);q.enqueue(local);
 assert.equal(q.working.events.find(e=>e.id==='newyear').start,'2027-01-03');
 connected=true;await q.flush();assert.equal(uploaded.events.find(e=>e.id==='newyear').start,'2027-01-03');assert.equal(q.busy,false);
});
