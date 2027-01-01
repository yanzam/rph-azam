// Align the school-provided RPT with the corrected PMRU scope.
// Source IDs and standard text remain unchanged, including continuation SPs.
import {calendarEvents} from './calendar.js';
const examWeeks={29:'pmru1',30:'pmru2',37:'pmru3',38:'pmru4'};
function correctedNote(note){
 return String(note||'').replace(/(Percubaan PMRU|Peperiksaan bertulis PMRU) \((?:bukan T\d+|calon terlibat)\)/gi,'$1 (Tingkatan 2)')
 .replace(/peperiksaan PMRU\/UBQ SMTQ \((?:bukan T\d+|calon terlibat)\)/gi,'Peperiksaan PMRU (Tingkatan 2) / UBQ SMTQ (calon terlibat)');
}
export function alignPmruRPT(subject){
 const weeks=subject.weeks.map(w=>({...w,calendarNote:correctedNote(w.calendarNote)}));
 if(subject.id!=='sejarah2')return {...subject,weeks};
 const source=new Map(weeks.map(r=>[r.week,structuredClone(r)]));
 const replace=(week,content)=>Object.assign(weeks[week-1],content);
 function combine(week,from,extra=[]){
  const items=from.map(n=>source.get(n));
  replace(week,{
   kind:'lesson',topics:[...new Set(items.flatMap(w=>w.topics))],
   standards:items.flatMap(w=>w.standards.map(s=>({...s,sourceTopic:w.topics.at(-1)}))),
   notes:[...new Set([...items.flatMap(w=>w.notes),...extra])]
  });
 }
 for(const [w,id] of Object.entries(examWeeks)){
  const e=calendarEvents.find(x=>x.id===id);
  replace(+w,{kind:'exam',topics:[e.title],standards:[],notes:['Peperiksaan Tingkatan 2. Topik PdP diselaraskan ke minggu lain.']});
 }
 combine(31,[29,30,31],['Topik dipadatkan selepas Percubaan PMRU.']);
 replace(39,{kind:'activity',topics:['Pengukuhan dan persediaan Bab 10','Pengenalan Sarawak dan Sabah'],standards:[],notes:['Persediaan selepas PMRU; SK/SP Bab 10 diteruskan pada sesi PdP seterusnya.']});
 combine(40,[37,38],['Topik diselaraskan selepas peperiksaan PMRU.']);
 combine(41,[39,40],['Kajian Kes — Fasa 1: Perancangan',...source.get(41).notes]);
 return {...subject,weeks};
}
