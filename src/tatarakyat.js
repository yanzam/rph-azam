// RPT Tatarakyat Tingkatan 2 — transcribed from the owner-supplied PDF.
// The PDF has no numeric SK/SP codes. Codes below are internal references, not official codes.
import {weekStart,addDays,dateLabel,activeEvents,teachingEvents,DAYS,weekOf} from './core.js';
import {calendarEvents} from './calendar.js';
const chapters=[
 ['Kelantan sebelum Perjanjian Persekutuan Tanah Melayu','1–3'],
 ['Perkembangan sebelum Perjanjian 1948','4–8'],
 ['Perjanjian Persekutuan Tanah Melayu 1948','9–12'],
 ['Perhubungan Kerajaan Negeri dengan Persekutuan','13–21'],
 ['Badan Perundangan Negeri Kelantan','22–28'],
 ['Jentera Pentadbiran Negeri Kelantan','29–35'],
 ['Perkhidmatan Awam Negeri Kelantan','36–38'],
 ['Institusi Pentadbiran Islam Negeri Kelantan','39–54'],
 ['Pejabat Mufti Kerajaan Kelantan','55–65'],
 ['Perkembangan Pendidikan Islam di Kelantan','66–78'],
 ['Lima Orang Ulama Mutakhir Negeri Kelantan','79–103'],
 ['Lima Orang Tokoh Bukan Ulama Negeri Kelantan','104–139']
];
const chapterName=n=>`Bab ${n}: ${chapters[n-1][0]}`;
const unit=(chapter,part,key,skText,sp,originalWeeks,topic=null)=>({
 chapter, key, topic:topic||skText, originalWeeks, standards:sp.map((text,i)=>({
  id:`tatarakyat2-${key}-${i+1}`,code:`${chapter}.${part}.${i+1}`,skCode:`${chapter}.${part}`,skText,text,skDerived:true
 }))
});
const ulama='Mengenali tokoh-tokoh ulama yang membantu Kelantan dari segi agama Islam.';
const tokoh='Mengenali tokoh-tokoh yang membantu Kelantan luar daripada bidang agama.';
const pendidikan='Memahami sejarah dan perkembangan pendidikan di negeri Kelantan.';
const semesters=[
 [
  unit(1,1,'01','Kelantan sebelum Perjanjian Persekutuan Tanah Melayu',['Mengetahui secara ringkas mengenai negeri Kelantan sebelum terjadinya Perjanjian Persekutuan Tanah Melayu.'],[1]),
  unit(2,1,'02','Pendudukan Jepun; Kelantan diserahkan kembali kepada Siam',['Mengetahui faktor-faktor yang menyebabkan negeri Kelantan termasuk dalam perjanjian.','Mengetahui sejarah negeri Kelantan sebelum Perjanjian 1948.'],[2]),
  unit(2,2,'03','Kelantan di bawah pentadbiran British; penubuhan Malayan Union',['Memahami perkara yang berlaku di Kelantan di bawah pentadbiran baharu British serta bagaimana terbentuknya Malayan Union.'],[3]),
  unit(3,1,'04','Penyatuan negeri Melayu di bawah Persekutuan Tanah Melayu',['Mengetahui proses penyatuan semua negeri di bawah Persekutuan Tanah Melayu.'],[4]),
  unit(3,2,'05','Ciri-ciri penting Perlembagaan Persekutuan Tanah Melayu',['Memahami tujuan penubuhan serta kepentingan perlembagaan.'],[5]),
  unit(4,1,'06','Perbezaan negeri dan negara; pembahagian kuasa negeri dan pusat',['Mengenal pasti perbezaan antara negeri dan negara serta pembahagian kuasa antara negeri dan pusat.'],[6]),
  unit(4,2,'07','Kerjasama kerajaan negeri dengan persekutuan; pemberian wang kepada negeri',['Memahami kerjasama yang terjalin dan kelebihan yang didapati oleh setiap negeri daripada persekutuan.'],[7]),
  unit(5,1,'08','Dewan Undangan Negeri; Raja atau Yang Dipertua Negeri',['Mengetahui corak sistem perundangan di negeri Kelantan dan pihak yang terlibat secara langsung dengan sistem perundangan.'],[8]),
  unit(5,2,'09','Bidang kuasa badan perundangan negeri',['Menyatakan senarai bidang kuasa sistem perundangan negeri.'],[9]),
  unit(6,1,'12','Menteri Besar; Majlis Mesyuarat Kerajaan',['Mengenali tugas-tugas dalam sistem pentadbiran negeri.'],[12]),
  unit(6,2,'13','Agensi pentadbiran kerajaan negeri: Pejabat Setiausaha, Kewangan dan Penasihat Undang-undang',['Memahami tugas-tugas agensi dan penubuhan setiap pejabat di bawah pentadbiran negeri.'],[13]),
  unit(6,3,'14','Pentadbiran jajahan, daerah dan agensi persekutuan peringkat negeri',['Mengetahui corak dan sistem pentadbiran yang dijalankan di peringkat jajahan dan daerah serta agensi persekutuan.'],[14])
 ],
 [
  unit(7,1,'15','Perkhidmatan awam negeri Kelantan',['Mengetahui dan memahami secara langsung tentang perkhidmatan awam di negeri Kelantan.'],[15]),
  unit(8,1,'18','Sultan sebagai Ketua Agama Negeri; Majlis Agama Islam dan Adat Istiadat Melayu',['Memahami sistem dan institusi pentadbiran yang terlibat dalam kerajaan negeri.'],[18]),
  unit(8,2,'19','Bidang kuasa Majlis; Jabatan Hal Ehwal Agama Islam; Yayasan Islam Kelantan',['Mengenal pasti bidang kuasa Majlis dan penubuhan agensi agama yang terlibat dalam pentadbiran Islam negeri Kelantan.'],[19]),
  unit(9,1,'20','Tanggungjawab dan bidang tugas mufti',['Mengenali semua mufti-mufti yang bertugas di negeri Kelantan dan pembaharuan yang dilakukan setiap mufti.'],[20]),
  unit(9,2,'21','Mufti-mufti Kerajaan Kelantan',['Mengenali semua mufti-mufti yang bertugas di negeri Kelantan dan pembaharuan yang dilakukan setiap mufti.'],[21]),
  unit(10,1,'22a','Sekolah Majlis 1940–1960; sekolah agama rakyat',[pendidikan],[22]),
  unit(10,2,'22b','YPTIK 1965',[pendidikan],[22]),
  unit(10,3,'23','Perkembangan mutakhir: lembaga peperiksaan 1968, sistem persekolahan agama 1971 dan pengambilalihan sekolah agama 1976',['Menyatakan perkembangan dan pelaksanaan baharu dalam sistem pendidikan Kelantan.'],[23]),
  unit(11,1,'26','Lima orang ulama mutakhir (tokoh 1–2)',[ulama],[26]),
  unit(11,2,'27','Lima orang ulama mutakhir (tokoh 3–4)',[ulama],[27]),
  unit(11,3,'27b','Lima orang ulama mutakhir (tokoh 5)',[ulama],[27]),
  unit(12,1,'28','Lima orang tokoh bukan ulama (tokoh 1–2)',[tokoh],[28]),
  unit(12,2,'29','Lima orang tokoh bukan ulama (tokoh 3–4)',[tokoh],[29]),
  unit(12,3,'29b','Lima orang tokoh bukan ulama (tokoh 5)',[tokoh],[29])
 ]
];
// Group only adjacent subtopics within the same chapter if the actual teaching
// day leaves fewer weeks. This preserves all original SPs and chapter order.
function pack(units,capacity,preferred){
 const groups=units.map(u=>[u]);
 for(const ch of preferred){
  while(groups.length>capacity){
   const i=groups.findIndex((g,j)=>j+1<groups.length&&g[0].chapter===ch&&groups[j+1][0].chapter===ch);
   if(i<0)break;groups.splice(i,2,[...groups[i],...groups[i+1]]);
  }
 }
 return groups;
}
const review=(title,range,extra='')=>({kind:'activity',topics:[`Ulang kaji ${title}`,`Bab ${range}`],standards:[],notes:[`Mengukuhkan kefahaman Bab ${range} melalui latihan dan perbincangan jawapan.`,extra||'Kuiz dan latihan pengukuhan.'],review:true,reviewRange:range});
const lesson=g=>{
 const ch=g[0].chapter;
 return {kind:'lesson',topics:[chapterName(ch),...g.map(u=>u.topic)],standards:g.flatMap(u=>u.standards),notes:g.flatMap(u=>u.standards.map(s=>s.text)),chapter:ch,pages:chapters[ch-1][1],originalWeeks:[...new Set(g.flatMap(u=>u.originalWeeks))]};
};
export function buildTatarakyatRPT(day=2){
 if(!Number.isInteger(day)||day<0||day>4)day=2;
 const all=Array.from({length:48},(_,i)=>{
  const week=i+1,start=weekStart(week),end=addDays(start,4),date=addDays(start,day),events=teachingEvents(date,calendarEvents,2),holiday=events.find(e=>e.type==='holiday'),exam=events.find(e=>e.type==='exam');
  const calendarNote=[...new Set(Array.from({length:5},(_,j)=>activeEvents(addDays(start,j),calendarEvents)).flat().map(e=>e.title))].join('; ')||'—';
  let content=holiday?{kind:'holiday',topics:[holiday.title],standards:[],notes:['Tiada PdP pada hari jadual subjek.']}:exam?{kind:'exam',topics:[exam.title],standards:[],notes:[exam.id==='ppt'?'Sukatan: Bab 1–6 (ms. 1–35).':exam.id==='pat'?'Sukatan: Bab 7–12 (ms. 36–139).':exam.id.startsWith('pmru')?'Peperiksaan Tingkatan 2; sukatan dan jadual kertas PMRU tidak diberikan.':'Skop berdasarkan bab yang telah diajar; sukatan ujian khusus tidak diberikan.']}:null;
  return {week,start,end,dateLabel:`${dateLabel(start,true).replace(' 2027','')} – ${dateLabel(end,true).replace(' 2027','')}`,calendarNote,teachingDate:date,content};
 });
 const emptyWeeks=(lo,hi)=>all.filter(w=>w.week>=lo&&w.week<=hi&&!w.content);
 const reviewBefore=(examId,afterWeek)=>{
  const event=calendarEvents.find(e=>e.id===examId);
  return all.filter(w=>w.week>afterWeek&&!w.content&&w.teachingDate<event.start).at(-1);
 };
 const up1=reviewBefore('up1',0),ppt=reviewBefore('ppt',weekOf(calendarEvents.find(e=>e.id==='up1').end));
 const up2=reviewBefore('up2',weekOf(calendarEvents.find(e=>e.id==='ppt').end)),pat=reviewBefore('pat',weekOf(calendarEvents.find(e=>e.id==='up2').end));
 // Reserve the last real teaching session before each assessment (including after/around holidays).
 for(const w of [up1,ppt,up2,pat])if(w)w.content={reserved:true};
 const first=emptyWeeks(1,16),second=emptyWeeks(23,44);
 const g1=pack(semesters[0],first.length,[3,5,6,2,4]),g2=pack(semesters[1],second.length,[11,12,10,8,9]);
 if(g1.length>first.length||g2.length>second.length)throw Error('Minggu PdP Tatarakyat tidak mencukupi.');
 first.forEach((w,i)=>w.content=g1[i]?lesson(g1[i]):review('pengukuhan','1–6'));
 second.forEach((w,i)=>w.content=g2[i]?lesson(g2[i]):review('pengukuhan semester II','7–12','Latihan berdasarkan sukatan semester II.'));
 const taughtBefore=(w,minimum)=>Math.max(minimum,...all.filter(r=>r.week<w.week&&r.content?.chapter>=minimum).map(r=>r.content.chapter));
 if(up1)up1.content=review('Ujian Pengesanan 1',`1–${taughtBefore(up1,1)}`,'Skop UP1: cadangan berdasarkan bab yang telah diajar.');
 if(ppt)ppt.content=review('Peperiksaan Pertengahan Tahun','1–6','Sukatan PPT: Bab 1–6 (ms. 1–35).');
 if(up2)up2.content=review('Ujian Pengesanan 2',`7–${taughtBefore(up2,7)}`,'Skop UP2: cadangan berdasarkan bab yang telah diajar.');
 if(pat)pat.content=review('Peperiksaan Akhir Tahun','7–12','Sukatan PAT: Bab 7–12 (ms. 36–139).');
 for(const w of all)if(!w.content)w.content=review('pengukuhan dan pemulihan',w.week<23?'1–6':'7–12',w.week>=47?'Perbincangan jawapan selepas peperiksaan akhir tahun.':'Latihan pengukuhan.');
 return {id:'tatarakyat2',name:'Tatarakyat',level:2,curriculum:'RPT Tatarakyat · Kod rujukan dalaman',source:'RPT TATARAKYAT T2.pdf + pembahagian sukatan semester daripada pemilik',codeNote:'RPT asal tidak mempunyai kod bernombor SK/SP. Kod di sini ialah rujukan dalaman, bukan kod rasmi.',scheduleDay:DAYS[day],weeks:all.map(({content,...row})=>({...row,...content}))};
}
