// Transcribed from the supplied Takwim Persekolahan dan Peperiksaan YIK 2027.
// Candidate-only examinations stay as notes; they do not cancel every class.
import {weekOf,weekStart,addDays} from './core.js';
const event = (id, start, end, title, type = 'holiday', targetLevel) => ({id, start:`2027-${start}`, end:`2027-${end}`, title, type, source:'Takwim YIK 2027',...(targetLevel?{targetLevel}:{})});
export const calendarEvents = [
  event('newyear','01-03','01-03','Cuti awal persekolahan'),
  event('cny','02-06','02-11','Tahun Baru Cina / cuti perayaan'),
  event('nuzul','02-24','02-24','Nuzul al-Quran'),
  event('up1','02-28','03-04','Ujian Pengesanan 1','exam'),
  event('term1','03-05','03-14','Cuti penggal 1 / Hari Raya / cuti perayaan'),
  event('tahfiz1','04-14','04-15','Cuti khas tahfiz'),
  event('ppt','04-25','05-13','Peperiksaan Pertengahan Tahun','exam'),
  event('labour','05-01','05-01','Hari Pekerja'),
  event('aidiladha','05-16','05-20','Arafah / Aidiladha / cuti perayaan / Wesak'),
  event('midyear','05-21','06-05','Cuti pertengahan tahun'),
  event('muharam','06-06','06-07','Awal Muharam / Keputeraan YDPA'),
  event('tahfiz2','07-01','07-01','Hari YIK / cuti khas tahfiz'),
  event('tahfiz3','07-04','07-05','Cuti khas tahfiz'),
  event('maulid','08-15','08-15','Maulidur Rasul'),
  event('term2','08-27','09-04','Cuti penggal 2 / Hari Kebangsaan'),
  event('up2','09-05','09-09','Ujian Pengesanan 2','exam'),
  event('malaysia','09-16','09-16','Hari Malaysia'),
  event('sultan','09-29','09-30','Keputeraan KDYMM Sultan Muhammad V'),
  event('deepavali','10-27','10-28','Cuti perayaan / Deepavali'),
  event('pat','11-01','11-18','Peperiksaan Akhir Tahun','exam'),
  event('yearend','12-03','12-31','Cuti akhir persekolahan'),
  event('mesma','02-01','02-02','MESMA Negeri — murid terlibat','note'),
  event('pesko','03-24','03-24','PESKO sekolah','note'),
  event('ilmi','03-29','03-31','Mahrajan Ilmi Zon','note'),
  event('riadhi','04-05','04-07','Mahrajan Riadhi Zon','note'),
  event('ilminegeri','04-12','04-15','Mahrajan Ilmi Negeri','note'),
  event('tarbawi','06-23','06-26','Mukhayyam Tarbawi','note'),
  event('pmru1','07-19','07-22','Percubaan PMRU — Tingkatan 2','exam',2),
  event('pmru2','07-25','07-28','Percubaan PMRU — Tingkatan 2','exam',2),
  event('kessuma','08-17','08-18','KESSUMA — murid terlibat','note'),
  event('pmru3','09-13','09-15','Peperiksaan PMRU — Tingkatan 2','exam',2),
  event('ubq-smtq','09-13','09-15','UBQ SMTQ — calon terlibat','note'),
  event('pmru4','09-19','09-23','Peperiksaan bertulis PMRU — Tingkatan 2','exam',2),
  event('miismam','09-26','09-27','MIISMAM — murid terlibat','note'),
];

// Only migrate the exact previously supplied default. A teacher's edited or
// deleted events, other holidays and all lesson records remain untouched.
export function migrateOpeningHoliday(state){
 const legacy=state.events.find(e=>e.id==='newyear'&&e.title==='Cuti awal persekolahan'&&e.type==='holiday'&&e.source==='Takwim YIK 2027'&&e.start==='2027-01-01'&&e.end==='2027-01-03');
 if(!legacy)return false;
 legacy.start='2027-01-03';
 return true;
}
// Correct the four original PMRU notes without restoring deleted events or
// overwriting the teacher's other calendar changes.
export function migratePmruCalendar(state){
 const oldTitles={pmru1:'Percubaan PMRU — calon terlibat',pmru2:'Percubaan PMRU — calon terlibat',pmru3:'Peperiksaan PMRU / UBQ SMTQ — calon terlibat',pmru4:'Peperiksaan bertulis PMRU — calon terlibat'};
 let changed=false;
 for(const [id,title] of Object.entries(oldTitles)){
  const e=state.events.find(x=>x.id===id&&x.type==='note'&&x.title===title);
  if(!e)continue;
  const official=calendarEvents.find(x=>x.id===id);
  e.title=official.title;e.type='exam';e.targetLevel=2;changed=true;
  if(id==='pmru3'&&!state.events.some(x=>x.id==='ubq-smtq'))state.events.push({...calendarEvents.find(x=>x.id==='ubq-smtq'),start:e.start,end:e.end});
 }
 return changed;
}
// KPM Kumpulan A, Lampiran A of Kalendar Akademik Tahun 2027:
// https://www.moe.gov.my/kalendar-akademik-semasa
// https://www.kabinet.gov.my/storage/2026/12/Kalendar-Akademik-Tahun-2027.pdf
// Keep formal term breaks distinct from YIK's additional festival holidays.
// The 48 dated source RPT rows remain stable for all stored records; only
// their user-facing academic numbering skips the four full term-break rows.
export const SCHOOL_BREAKS=Object.freeze([
 ['2027-03-05','2027-03-13'],
 ['2027-05-21','2027-06-05'],
 ['2027-08-27','2027-09-04'],
 ['2027-12-03','2027-12-31']
].map(Object.freeze));
export const isSchoolBreakDate=date=>SCHOOL_BREAKS.some(([start,end])=>date>=start&&date<=end);
let academic=0;
const academicBySlot=Array.from({length:48},(_,i)=>{
 const start=weekStart(i+1);
 return Array.from({length:5},(_,d)=>addDays(start,d)).every(isSchoolBreakDate)?null:++academic;
});
export const SCHOOL_WEEK_COUNT=academic;
export function schoolWeekForSlot(index){return academicBySlot[index-1]??null}
export function schoolWeekLabel(index,compact=false){
 const week=schoolWeekForSlot(index);
 return week===null?(compact?'Cuti':'Cuti persekolahan'):(compact?'M'+String(week).padStart(2,'0'):'Minggu '+week);
}
export function schoolWeekNumber(date){
 return isSchoolBreakDate(date)?null:schoolWeekForSlot(weekOf(date));
}
