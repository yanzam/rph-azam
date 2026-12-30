import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT_SLOTS,LEGACY_SLOTS,DEFAULT_SETTINGS,migrateTimetable2027,validateSlot,validateBackup,getWeeklySlots,newRecord,dashboardWeek} from '../src/core.js';
import {freshState} from '../src/store.js';
import {buildTatarakyatRPT} from '../src/tatarakyat.js';
import {calendarEvents} from '../src/calendar.js';
import {mergeSnapshots} from '../src/cloud.js';
const original=JSON.parse(readFileSync(new URL('../src/data/rpt.json',import.meta.url)));
const rpt=[...original,buildTatarakyatRPT(4)];
const legacy=()=>({settings:structuredClone(DEFAULT_SETTINGS),slots:structuredClone(LEGACY_SLOTS),events:structuredClone(calendarEvents),records:[],lastBackup:null});
test('official 2027 timetable: 10 sessions, 16 periods, no overlaps, complete class coverage',()=>{
 const s=freshState(),slots=s.slots;
 assert.deepEqual(slots.map(x=>[x.day,x.start,x.end,x.className,x.subject]),[
 [0,'09:00','10:00','3B','sains3'],[0,'13:00','14:00','1A','matematik1'],
 [1,'09:00','09:30','2A','sejarah2'],[1,'13:00','14:00','1A','sains1'],
 [2,'12:00','13:00','1B','sains1'],[3,'09:00','10:00','1B','matematik1'],
 [3,'13:30','14:00','2B','sejarah2'],[3,'14:00','14:30','2A','psu2'],
 [4,'12:00','12:30','2B','tatarakyat2'],[4,'13:30','14:30','3A','sains3']]);
 const minutes=t=>+t.slice(0,2)*60+ +t.slice(3);
 assert.equal(slots.reduce((n,t)=>n+(minutes(t.end)-minutes(t.start))/30,0),16);
 assert.equal(new Set(slots.map(x=>x.id)).size,10);
 assert.ok(slots.every(x=>validateSlot(x,slots)===''));
 assert.ok(s.settings.timetable2027Applied);
 assert.deepEqual(validateBackup({app:'rph-azam',version:1,state:s}),s);
 const week=getWeeklySlots(2,slots,s.events,rpt);
 assert.equal(week.filter(x=>!x.scheduleOnly).length,9);
 const psu=week.find(x=>x.subject==='psu2');assert.equal(psu.kind,'schedule');assert.equal(psu.scheduleOnly,true);
 const tr=week.find(x=>x.subject==='tatarakyat2');assert.equal(tr.date,'2027-01-14');assert.equal(tr.rpt.teachingDate,tr.date);
 assert.equal(dashboardWeek('2027-01-11',slots,s.events,rpt).remaining.length,8);
});
test('migration preserves all records, custom class counts, events and unchanged slot IDs; never runs twice',()=>{
 const s=legacy();s.settings.classCounts['1A']=27;
 s.records.push(newRecord({...s.slots[0],date:'2027-01-10',week:2,kind:'lesson'},s.settings));
 const records=structuredClone(s.records),events=structuredClone(s.events),counts=structuredClone(s.settings.classCounts);
 assert.equal(migrateTimetable2027(s),true);assert.equal(s.slots.length,10);
 assert.equal(s.slots.find(x=>x.subject==='sains3'&&x.className==='3A').id,'ss3a');
 assert.deepEqual(s.records,records);assert.deepEqual(s.events,events);assert.deepEqual(s.settings.classCounts,counts);
 s.slots.pop();assert.equal(migrateTimetable2027(s),false);assert.equal(s.slots.length,9);
});
test('migration merges independent cloud data, respects edits after migration, detects simultaneous timetable edits',()=>{
 const base=legacy(),a=structuredClone(base),b=structuredClone(base);migrateTimetable2027(a);
 b.settings.school='Sekolah dikemas kini';
 const result=mergeSnapshots(base,a,b);assert.deepEqual(result.slots,a.slots);assert.equal(result.settings.school,b.settings.school);
 b.slots[0].start='10:15';assert.throws(()=>mergeSnapshots(base,a,b),e=>e.code==='CONFLICT');
 const c=structuredClone(base);migrateTimetable2027(c);c.slots.pop();
 assert.deepEqual(mergeSnapshots(base,a,c).slots,c.slots);
 a.slots.shift();assert.throws(()=>mergeSnapshots(base,a,c),e=>e.code==='CONFLICT');
});
