export const DAYS = ['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
export const SUBJECT_NAMES = {sains1:'Sains Tingkatan 1',sains3:'Sains Tingkatan 3',matematik1:'Matematik Tingkatan 1',sejarah2:'Sejarah Tingkatan 2',tatarakyat2:'Tatarakyat Tingkatan 2'};
export const TIMETABLE_SUBJECT_NAMES={...SUBJECT_NAMES,psu2:'Public Speaking & Usrah'};
export const LEGACY_SLOTS = [
  {id:'sj2a',day:0,start:'10:00',end:'10:30',className:'2A',subject:'sejarah2'},
  {id:'ss1a',day:0,start:'12:00',end:'13:00',className:'1A',subject:'sains1'},
  {id:'ss3b',day:1,start:'09:30',end:'10:30',className:'3B',subject:'sains3'},
  {id:'ss1b',day:1,start:'13:30',end:'14:30',className:'1B',subject:'sains1'},
  {id:'mm1a',day:2,start:'12:30',end:'13:30',className:'1A',subject:'matematik1'},
  {id:'mm1b',day:3,start:'09:00',end:'10:00',className:'1B',subject:'matematik1'},
  {id:'sj2b',day:4,start:'10:00',end:'10:30',className:'2B',subject:'sejarah2'},
  {id:'ss3a',day:4,start:'13:30',end:'14:30',className:'3A',subject:'sains3'},
];
// Official teacher timetable supplied by the owner for MTAQ 2027.
// Adjacent 30-minute periods for the same class and subject form one session.
export const DEFAULT_SLOTS=[
 {id:'ss3b-2027',day:0,start:'09:00',end:'10:00',className:'3B',subject:'sains3'},
 {id:'mm1a-2027',day:0,start:'13:00',end:'14:00',className:'1A',subject:'matematik1'},
 {id:'sj2a-2027',day:1,start:'09:00',end:'09:30',className:'2A',subject:'sejarah2'},
 {id:'ss1a-2027',day:1,start:'13:00',end:'14:00',className:'1A',subject:'sains1'},
 {id:'ss1b-2027',day:2,start:'12:00',end:'13:00',className:'1B',subject:'sains1'},
 {id:'mm1b-2027',day:3,start:'09:00',end:'10:00',className:'1B',subject:'matematik1'},
 {id:'sj2b-2027',day:3,start:'13:30',end:'14:00',className:'2B',subject:'sejarah2'},
 {id:'psu2a-2027',day:3,start:'14:00',end:'14:30',className:'2A',subject:'psu2'},
 {id:'tr2b-2027',day:4,start:'12:00',end:'12:30',className:'2B',subject:'tatarakyat2'},
 {id:'ss3a-2027',day:4,start:'13:30',end:'14:30',className:'3A',subject:'sains3'}
];
export const isRphSubject=subject=>Object.hasOwn(SUBJECT_NAMES,subject);
export function migrateTimetable2027(state){
 if(state.settings.timetable2027Applied)return false;
 const old=state.slots;
 const used=new Set(),reserved=new Set(DEFAULT_SLOTS.map(s=>s.id));
 // Keep IDs only for exact unchanged sessions; never relink an existing
 // record to a different time or class. Other records stay untouched.
 state.slots=DEFAULT_SLOTS.map(slot=>{
  const match=old.find(s=>!used.has(s.id)&&(!reserved.has(s.id)||s.id===slot.id)&&['day','start','end','className','subject'].every(k=>s[k]===slot[k]));
  const id=match?.id||slot.id;used.add(id);return {...slot,id};
 });
 for(const {className} of state.slots)if(!Object.hasOwn(state.settings.classCounts,className))state.settings.classCounts[className]=state.settings.students||31;
 state.settings.timetable2027Applied=true;state.settings.tatarakyatSlotSeeded=true;
 return true;
}
export const DEFAULT_SETTINGS = {teacher:'Nik Muhammad Azamuddin',school:'Maahad Tahfiz Al-Quran Wal Qiraat',students:31,classCounts:{'1A':31,'1B':31,'2A':31,'2B':31,'3A':31,'3B':31},fontSize:8};
export function isoDate(d) {return d.toISOString().slice(0,10)}
// Calendar date in Malaysia, independent of the device/host timezone.
export function malaysiaDate(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const value=type=>parts.find(part=>part.type===type).value;
 return `${value('year')}-${value('month')}-${value('day')}`;
}
export function addDays(date,n) {return isoDate(new Date(new Date(date+'T12:00:00Z').getTime()+n*86400000))}
export function weekStart(week) {return addDays('2027-01-03',(week-1)*7)}
export function weekOf(date) {return Math.floor((new Date(date+'T12:00:00Z')-new Date('2027-01-03T12:00:00Z'))/604800000)+1}
export function dateLabel(date,short=false) {return new Intl.DateTimeFormat('ms-MY',{day:'numeric',month:short?'short':'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))}
export function dayName(date) {return DAYS[new Date(date+'T12:00:00Z').getUTCDay()]}
export function activeEvents(date,events) {return events.filter(e=>e.start<=date&&e.end>=date)}
export const teachingLevel=slot=>Number(String(slot.subject).match(/(\d+)$/)?.[1]||String(slot.className).match(/^(?:Tingkatan\s*)?(\d+)/i)?.[1]||0);
export function teachingEvents(date,events,level){return activeEvents(date,events).filter(e=>e.targetLevel==null||e.targetLevel===level)}
export function validateSlot(slot,slots) {
  if(!Object.hasOwn(TIMETABLE_SUBJECT_NAMES,slot.subject)||!slot.className.trim()||slot.className.length>12||!/^\d\d:\d\d$/.test(slot.start)||!/^\d\d:\d\d$/.test(slot.end)||slot.end<=slot.start||slot.start>'23:59'||slot.end>'23:59'||slot.day<0||slot.day>6) return 'Lengkapkan kelas dan masa yang sah. Masa tamat mesti selepas masa mula.';
  if(slots.some(s=>s.id!==slot.id&&s.day===slot.day&&s.start<slot.end&&s.end>slot.start)) return 'Masa ini bertindih dengan slot lain pada hari yang sama.';
  return '';
}
// Add the requested 30-minute Tatarakyat session once to an existing timetable.
 // Never overwrite, move or duplicate an existing session; respect later deletion.
export function seedTatarakyatSlot(state){
 if(state.settings.tatarakyatSlotSeeded)return {changed:false};
 if(state.slots.some(s=>s.subject==='tatarakyat2')){
  state.settings.tatarakyatSlotSeeded=true;return {changed:true};
 }
 const classes=Object.keys(state.settings.classCounts);
 const className=classes.includes('2A')?'2A':classes.includes('2B')?'2B':classes.find(c=>/^(?:Tingkatan\s*)?2(?:\D|$)/i.test(c));
 if(!className)return {changed:false,reason:'Tiada kelas Tingkatan 2; tambah slot Tatarakyat melalui Jadual Kelas.'};
 const starts=['10:00','09:30','10:30','09:00','11:00','11:30','12:00','12:30','13:00','13:30','14:00'];
 for(const day of [2,1,0,3,4])for(const start of starts){
  const [hh,mm]=start.split(':').map(Number),total=hh*60+mm+30,end=String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
  const slot={id:'tatarakyat2-default-v1',day,start,end,className,subject:'tatarakyat2'};
  if(state.slots.some(s=>s.id===slot.id)||validateSlot(slot,state.slots))continue;
  state.slots.push(slot);state.settings.tatarakyatSlotSeeded=true;
  return {changed:true,slot};
 }
 return {changed:false,reason:'Tiada slot 30 minit kosong; tambah Tatarakyat melalui Jadual Kelas.'};
}
export function defaultImpact(n=31) {return `__ daripada ${n} pelajar dapat mencapai objektif pembelajaran.`}
export function saveClass(state,oldName,name,students){
 name=String(name).trim();
 if(!name||name.length>12||['__proto__','constructor','prototype'].includes(name)||!Number.isInteger(students)||students<1||students>100)throw Error('Isi nama kelas (maksimum 12 aksara) dan bilangan pelajar 1–100.');
 const duplicate=Object.keys(state.settings.classCounts).find(c=>c.toLowerCase()===name.toLowerCase()&&c!==oldName);
 if(duplicate)throw Error('Nama kelas ini sudah digunakan.');
 if(oldName&&oldName!==name){delete state.settings.classCounts[oldName];state.slots.forEach(s=>{if(s.className===oldName)s.className=name});}
 state.settings.classCounts[name]=students;
}
export function removeClass(state,name){
 if(state.slots.some(s=>s.className===name))throw Error('Kelas masih digunakan dalam jadual.');
 delete state.settings.classCounts[name];
}
export function getWeeklySlots(week,slots,events,rpt) {
 return [...slots].sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start)).map(s=>{
  const date=addDays(weekStart(week),s.day),ev=teachingEvents(date,events,teachingLevel(s));
  const row=rpt.find(r=>r.id===s.subject)?.weeks.find(w=>w.week===week);
  const holiday=ev.find(e=>e.type==='holiday');
  const exam=ev.find(e=>e.type==='exam');
  // A dated calendar exam takes precedence; 31 October is revision, not PAT.
  const scheduleOnly=!isRphSubject(s.subject);
  const kind=holiday?'holiday':exam?'exam':scheduleOnly?'schedule':row?.kind==='exam'?'activity':row?.kind||'activity';
  return {...s,date,week,events:ev,rpt:row,kind,scheduleOnly,label:holiday?.title||exam?.title||(scheduleOnly?'Jadual sahaja · Tiada RPT':row?.kind==='exam'?'Ulang kaji / persediaan peperiksaan':row?.topics[0]||'Di luar RPT 2027')};
 });
}
// The dashboard always reflects the real current week, not the selected RPT week.
// Never instantiate teaching sessions outside the 48-week RPT calendar.
export function dashboardWeek(today,slots,events,rpt){
 const index=weekOf(today),start=addDays(today,-new Date(today+'T12:00:00Z').getUTCDay()),end=addDays(start,6);
 const week=index>=1&&index<=48?index:null;
 const available=week===null?[]:getWeeklySlots(week,slots,events,rpt).filter(s=>s.kind!=='holiday');
 const remaining=available.filter(s=>s.date>=today);
 const days=[...new Set(remaining.map(s=>s.date))].map(date=>({date,sessions:remaining.filter(s=>s.date===date)}));
 return {week,start,end,available,remaining,days};
}
export function newRecord(slot,settings) {
 const students=settings.classCounts[slot.className]||settings.students||31;
 return {id:crypto.randomUUID(),slotId:slot.id,subject:slot.subject,className:slot.className,date:slot.date,start:slot.start,end:slot.end,week:slot.week,rptWeek:slot.week,kind:slot.kind,status:'draft',students,fontSize:settings.fontSize||8,selected:[],topic:'',objective:'',activity:'',impact:defaultImpact(students),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
}
export function applyStandards(record,row,ids) {
 const standards=row.standards.filter(s=>ids.includes(s.id));
 const history=record.subject==='sejarah2';
 let topic;
 if(history) {
  // The RPT gives textbook subtopics; preserve their labels, append numeric SK from explicit SP.
  const sk=[...new Set(standards.map(s=>s.skCode))];
  topic=[...new Set(standards.map(s=>s.sourceTopic||row.topics.at(-1))),sk.length?'SK '+sk.join(', '):''].filter(Boolean).join('\n');
 } else {
  const sk=[...new Map(standards.map(s=>[s.skCode,`SK ${s.skCode}${record.subject==='tatarakyat2'?' (ruj.)':''}${s.skText?' '+s.skText:''}`])).values()];
  topic=sk.join('\n')||row.topics.join('\n');
 }
 return {...record,selected:standards.map(s=>s.id),topic,objective:standards.map(s=>`SP ${s.code}${record.subject==='tatarakyat2'?' (ruj.)':''} ${s.text}`).join('\n'),activity:record.activity||'1. Soal jawab dan penerangan.\n2. Aktiviti berpandu.\n3. Latihan dan rumusan.'};
}
export function validateBackup(data) {
 if(!data||data.app!=='rph-azam'||data.version!==1||!data.state||!Array.isArray(data.state.records)||!Array.isArray(data.state.slots)||!Array.isArray(data.state.events)||!data.state.settings) throw Error('Fail ini bukan sandaran RPH Azam versi 1.');
 const s=data.state;
 if(s.records.length>20000||s.slots.length>500||s.events.length>1000) throw Error('Sandaran terlalu besar.');
 const date=/^\d{4}-\d{2}-\d{2}$/, time=/^([01]\d|2[0-3]):[0-5]\d$/;
 const realDate=v=>date.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 const ids=new Set();
 for(const r of s.records) {
  if(!r||typeof r.id!=='string'||ids.has(r.id)||!SUBJECT_NAMES[r.subject]||!realDate(r.date)||!time.test(r.start)||!time.test(r.end)||r.start>=r.end||!['draft','complete'].includes(r.status)||!Array.isArray(r.selected)||!r.selected.every(x=>typeof x==='string')||!Number.isInteger(r.students)||r.students<1||r.students>100||![7,7.5,8,8.5,9].includes(r.fontSize)||!Number.isInteger(r.rptWeek)||r.rptWeek<1||r.rptWeek>48) throw Error('Terdapat rekod tidak sah dalam sandaran.');
  for(const k of ['className','topic','objective','activity','impact']) if(typeof r[k]!=='string'||r[k].length>20000) throw Error('Medan rekod tidak sah.');
  ids.add(r.id);
 }
 for(const sl of s.slots) if(!sl||typeof sl.id!=='string'||typeof sl.className!=='string'||!Number.isInteger(sl.day)||validateSlot(sl,[])||!time.test(sl.start)||!time.test(sl.end)) throw Error('Jadual dalam sandaran tidak sah.');
 for(const e of s.events) if(!e||typeof e.id!=='string'||typeof e.title!=='string'||e.title.length>1000||!realDate(e.start)||!realDate(e.end)||e.start>e.end||!['holiday','exam','note'].includes(e.type)||(e.targetLevel!=null&&(!Number.isInteger(e.targetLevel)||e.targetLevel<1||e.targetLevel>6))) throw Error('Takwim dalam sandaran tidak sah.');
 if(typeof s.settings.teacher!=='string'||typeof s.settings.school!=='string'||!Number.isInteger(s.settings.students)||s.settings.students<1||s.settings.students>100||!s.settings.classCounts||typeof s.settings.classCounts!=='object') throw Error('Tetapan dalam sandaran tidak sah.');
 for(const n of Object.values(s.settings.classCounts)) if(!Number.isInteger(n)||n<1||n>100) throw Error('Bilangan pelajar dalam sandaran tidak sah.');
 return structuredClone(s);
}
