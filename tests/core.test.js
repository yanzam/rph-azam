import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getWeeklySlots,LEGACY_SLOTS as DEFAULT_SLOTS,DEFAULT_SETTINGS,defaultImpact,applyStandards,validateSlot,weekStart,weekOf,malaysiaDate,dashboardWeek,newRecord,validateBackup} from '../src/core.js';
import {calendarEvents} from '../src/calendar.js';
const rpt=JSON.parse(readFileSync(new URL('../src/data/rpt.json',import.meta.url),'utf8'));
test('all four original RPTs have 48 weeks and explicit valid SP codes',()=>{
 assert.equal(rpt.length,4);let n=0;
 for(const s of rpt){assert.equal(s.weeks.length,48);for(const w of s.weeks){assert.equal(w.start,weekStart(w.week));for(const sp of w.standards){assert.match(sp.code,/^K?\d+\.\d+\.\d+/);assert.match(sp.skCode,/^\d+\.\d+$/);assert.ok(sp.text);n++}}}assert.equal(n,327);
});
test('History retains textbook topic but uses SP parent as SK',()=>{
 const row=rpt.find(s=>s.id==='sejarah2').weeks[1];const r=applyStandards({subject:'sejarah2'},row,[row.standards[0].id]);
 assert.ok(r.topic.includes('SK 5.1'));assert.ok(r.objective.includes('SP 5.1.2'));assert.ok(!r.topic.includes('SK 1.2'));
});
test('combined SP range is kept intact',()=>{
 const row=rpt[0].weeks[2],s=row.standards.find(s=>s.code.includes('–'));
 assert.equal(s.code,'1.2.7–1.2.8');assert.equal(s.skCode,'1.2');
});
test('school days, combined periods and holiday exclusions',()=>{
 const w=getWeeklySlots(2,DEFAULT_SLOTS,calendarEvents,rpt);assert.equal(w.length,8);assert.ok(w.every(s=>s.kind==='lesson'));
 assert.equal(w.find(s=>s.id==='mm1b').start,'09:00');assert.equal(w.find(s=>s.id==='mm1b').end,'10:00');
 assert.ok(getWeeklySlots(6,DEFAULT_SLOTS,calendarEvents,rpt).every(s=>s.kind==='holiday'));
 assert.equal(getWeeklySlots(1,DEFAULT_SLOTS,calendarEvents,rpt).find(s=>s.id==='ss1a').kind,'holiday');
 assert.equal(getWeeklySlots(44,DEFAULT_SLOTS,calendarEvents,rpt).find(s=>s.id==='ss1a').kind,'activity');
 assert.equal(getWeeklySlots(44,DEFAULT_SLOTS,calendarEvents,rpt).find(s=>s.id==='ss1b').kind,'exam');
 assert.equal(getWeeklySlots(29,DEFAULT_SLOTS,calendarEvents,rpt).find(s=>s.id==='ss3b').kind,'lesson');
});
test('overlap rejected, adjacent sessions allowed',()=>{
 const base={id:'test',day:1,start:'10:00',end:'11:00',subject:'sains1',className:'1C'};
 assert.ok(validateSlot(base,DEFAULT_SLOTS));assert.equal(validateSlot({...base,start:'10:30'},DEFAULT_SLOTS),'');
});
test('impact follows exact requested text and class count',()=>{
 assert.equal(defaultImpact(31),'__ daripada 31 pelajar dapat mencapai objektif pembelajaran.');
 const r=newRecord(getWeeklySlots(2,DEFAULT_SLOTS,calendarEvents,rpt)[0],DEFAULT_SETTINGS);assert.equal(r.impact,defaultImpact(31));assert.equal(r.status,'draft');
});
test('valid backup round-trips, malformed or duplicate records are rejected',()=>{
 const r=newRecord(getWeeklySlots(2,DEFAULT_SLOTS,calendarEvents,rpt)[0],DEFAULT_SETTINGS);
 const b={app:'rph-azam',version:1,state:{records:[r],slots:DEFAULT_SLOTS,events:calendarEvents,settings:DEFAULT_SETTINGS}};
 assert.deepEqual(validateBackup(b),b.state);
 assert.throws(()=>validateBackup({app:'other'}));
 assert.throws(()=>validateBackup({...b,state:{...b.state,records:[r,r]}}));
 assert.throws(()=>validateBackup({...b,state:{...b.state,records:[{...r,date:'2027-02-31'}]}}));
});
test('weeks remain correct across year boundaries',()=>{assert.equal(weekOf('2027-01-03'),1);assert.equal(weekOf('2027-12-02'),48);assert.equal(weekOf('2026-12-31'),0)});


test('Malaysia calendar date switches at midnight in MYT, not UTC',()=>{
 assert.equal(malaysiaDate(new Date('2027-01-10T15:59:59Z')),'2027-01-10');
 assert.equal(malaysiaDate(new Date('2027-01-10T16:00:00Z')),'2027-01-11');
});
test('dashboard has no teaching sessions before or after the supported RPT dates',()=>{
 for(const date of ['2026-12-29','2027-01-01','2027-12-05','2028-01-02']){
  const current=dashboardWeek(date,DEFAULT_SLOTS,calendarEvents,rpt);
  assert.equal(current.week,null);assert.deepEqual(current.days,[]);assert.deepEqual(current.available,[]);
 }
 const december=dashboardWeek('2026-12-29',DEFAULT_SLOTS,calendarEvents,rpt);
 assert.equal(december.start,'2026-12-27');assert.equal(december.end,'2027-01-02');
});
test('dashboard groups the remaining actual days, without limiting to four sessions',()=>{
 const current=dashboardWeek('2027-01-11',DEFAULT_SLOTS,calendarEvents,rpt);
 assert.equal(current.week,2);assert.equal(current.available.length,8);assert.equal(current.remaining.length,6);
 assert.deepEqual(current.days.map(d=>d.date),['2027-01-11','2027-01-12','2027-01-13','2027-01-14']);
 assert.deepEqual(current.days[0].sessions.map(s=>s.id),['ss3b','ss1b']);
 assert.deepEqual(dashboardWeek('2027-01-15',DEFAULT_SLOTS,calendarEvents,rpt).days,[]);
 assert.equal(dashboardWeek('2027-01-10',DEFAULT_SLOTS,calendarEvents,rpt).remaining.length,8);
});
test('dashboard excludes holiday periods but preserves later teaching days and exams',()=>{
 assert.deepEqual(dashboardWeek('2027-02-08',DEFAULT_SLOTS,calendarEvents,rpt).days,[]);
 const first=dashboardWeek('2027-01-03',DEFAULT_SLOTS,calendarEvents,rpt);
 assert.equal(first.days[0].date,'2027-01-04');
 const exam=dashboardWeek('2027-03-01',DEFAULT_SLOTS,calendarEvents,rpt);
 assert.ok(exam.remaining.some(s=>s.kind==='exam'));
});
