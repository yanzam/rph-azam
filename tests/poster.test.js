import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarEvents} from '../src/calendar.js';
import {holidayPosterEvents,posterFileName,POSTER_SIZE} from '../src/poster.js';
test('poster filters all holidays only in chronological order',()=>{
 const events=holidayPosterEvents(calendarEvents);
 assert.equal(events.length,calendarEvents.filter(e=>e.type==='holiday').length);
 assert.ok(events.every((event,i)=>i===0||event.start>=events[i-1].start));
 assert.ok(events.some(e=>e.id==='midyear'&&e.start==='2027-05-21'&&e.end==='2027-06-05'));
 assert.deepEqual(POSTER_SIZE,{width:1080,height:1350});
});
test('PNG name keeps both dates and sanitizes filesystem characters',()=>{
 assert.equal(posterFileName({title:'Cuti A / B',start:'2027-03-05',end:'2027-03-14'}),'Cuti A B 2027-03-05 - 2027-03-14.png');
 assert.equal(posterFileName({title:'Nuzul al-Quran',start:'2027-02-24',end:'2027-02-24'}),'Nuzul al-Quran 2027-02-24.png');
});
