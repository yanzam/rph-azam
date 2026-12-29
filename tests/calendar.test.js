import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarEvents,migrateOpeningHoliday,schoolWeekNumber} from '../src/calendar.js';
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
test('date chips use the exact 48 RPT weeks, including weekends and month boundaries',()=>{
 assert.equal(schoolWeekNumber('2027-01-01'),null);
 assert.equal(schoolWeekNumber('2027-01-02'),null);
 for(let w=1;w<=48;w++)for(let d=0;d<7;d++)assert.equal(schoolWeekNumber(addDays(weekStart(w),d)),w);
 assert.equal(schoolWeekNumber('2027-01-31'),5);
 assert.equal(schoolWeekNumber('2027-02-01'),5);
 assert.equal(schoolWeekNumber('2027-12-04'),48);
 assert.equal(schoolWeekNumber('2027-12-05'),null);
 assert.equal(schoolWeekNumber('2027-12-31'),null);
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
