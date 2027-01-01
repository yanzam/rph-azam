import './style.css';
import './theme.css';
import './polish.css';
import './emerald.css';
import './rpt-view.css';
import {loadRptAssets,buildRptDocument,filterRptWeeks,rptExtraNotes} from './rpt-document.js';
import {holidayPosterEvents,generateHolidayPoster,posterBlob,posterFileName} from './poster.js';
import {standardCatalog,standardGroups,applyCatalogStandards,activityGroups,appendActivity,activityPreset} from './choices.js';
import originalRPT from './data/rpt.json';
import {buildTatarakyatRPT} from './tatarakyat.js';
import {alignPmruRPT} from './pmru.js';
const alignedRPT=originalRPT.map(alignPmruRPT);
let tatarakyatDay=4,rpt=[...alignedRPT,buildTatarakyatRPT(tatarakyatDay)];
import {DAYS,SUBJECT_NAMES,TIMETABLE_SUBJECT_NAMES,isRphSubject,migrateTimetable2027,DEFAULT_SETTINGS,addDays,weekStart,weekOf,dateLabel,dayName,activeEvents,validateSlot,newRecord,applyStandards,defaultImpact,getWeeklySlots,malaysiaDate,dashboardWeek,validateBackup,saveClass,removeClass} from './core.js';
import {loadState,saveState,downloadJson,KEY,freshState} from './store.js';
import {migrateOpeningHoliday,migratePmruCalendar,schoolWeekNumber,schoolWeekForSlot,schoolWeekLabel,SCHOOL_WEEK_COUNT,isSchoolBreakDate} from './calendar.js';
import {API_URL,session,setSession,request,SaveQueue,connectedBrowser} from './cloud.js';
import {OfflineJournal} from './offline.js';
import {CARD,PAGE,initPrint,cardSvg,layout,downloadPdf,showPrint,esc} from './print.js';

const icons={image:'M3 3h18v18H3ZM3 17l5-5 4 4 3-4 6 7M9 8a1 1 0 1 1 0-.01',share:'M12 16V3m-5 5 5-5 5 5M5 11v10h14V11',home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',pen:'m15 4 5 5M4 20l4-1L21 6l-5-5L3 14Z',book:'M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3ZM12 6v16',calendar:'M4 5h16v16H4ZM7 2v6M17 2v6M4 10h16',print:'M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v8H6Z',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',arrow:'M4 12h16m-6-6 6 6-6 6',check:'m5 12 4 4L19 6',plus:'M12 4v16M4 12h16',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',clock:'M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',file:'M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8M8 16h8',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',copy:'M9 9h12v12H9ZM15 9V3H3v12h6'};
const icon=(name)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${(icons[name]||icons.file).split('~').map(d=>`<path d="${d}"/>`).join('')}</svg>`;
const $=(q)=>document.querySelector(q);
let state,screen='home',week=Math.min(48,Math.max(1,weekOf(malaysiaDate()))),editId=null,selected=new Set(),recordFilter={query:'',subject:'',status:''},sourceSubject='sains1',sourceWeek=0,sourceQuery='',calendarMonth=0,editingSlot=null,editingEvent=null,editingClass=null,backupPending=null,fontsReady=false;
let homeRenderedDate='';
let toastTimer, standardsMode='sk', standardsGroup='', mobileMenuOpen=false, calendarFilter='all', posterResult=null, rptResult=null;
function toast(message,error=false){const el=$('#toast');el.textContent=message;el.className=error?'visible error':'visible';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',error?9000:4000)}
const online=Boolean(API_URL);
let cloudQueue=null,cloudJournal=null,cloudStatus='connecting',cloudError='',cloudCacheIssue='',cloudLoading=false,cloudToken='',cloudReady=false;
const cloudLabel=()=>cloudStatus==='saved'?'Disambung':['connecting','saving'].includes(cloudStatus)?'Menyambung…':'X disambung';
function cloudDetail(){
 const texts={connecting:'Sedang menyambung ke server.',saving:'Perubahan sedang disegerakkan ke server.',saved:'Disambung ke server. Data telah disegerakkan.',offline:cloudQueue?.busy?'Tidak disambung. Perubahan offline menunggu penghantaran automatik apabila sambungan kembali.':'Tidak disambung. Anda masih boleh bekerja secara offline.',error:'Penyegerakan tertangguh. Cuba semula atau eksport perubahan.',conflict:'Rekod sama telah diubah pada peranti lain. Semakan diperlukan supaya data tidak ditimpa.',auth:'Sesi tamat. Log masuk semula untuk menyegerakkan perubahan.'};
 return (texts[cloudStatus]||texts.connecting)+(cloudCacheIssue?' Storan offline gagal: '+cloudCacheIssue:'')+(cloudError?' '+cloudError:'')
}
function statusMarkup(){return online?`<button type="button" class="cloud-status ${cloudStatus}${cloudCacheIssue?' cache-warning':''}" data-action="cloud-details" aria-label="Status sambungan: ${esc(cloudLabel())}. Tekan untuk butiran." title="${esc(cloudDetail())}"><i class="cloud-dot" aria-hidden="true"></i><span id="cloud-sync-label" role="status" aria-live="polite">${esc(cloudLabel())}</span></button>`:''}
function cloudActions(){
 const warning=['error','conflict','auth','offline'].includes(cloudStatus)||cloudCacheIssue;
 return warning?button('cloud-retry',cloudStatus==='conflict'?'Semak':cloudStatus==='auth'?'Log masuk':'Cuba lagi','outline')+button('cloud-backup','Eksport','text-btn'):'';
}
function notifyCloud(status,error){
 cloudStatus=status;cloudError=error?.message||'';
 const badge=$('.cloud-status');if(badge){badge.className='cloud-status '+status+(cloudCacheIssue?' cache-warning':'');$('#cloud-sync-label').textContent=cloudLabel();badge.title=cloudDetail();badge.setAttribute('aria-label','Status sambungan: '+cloudLabel()+'. Tekan untuk butiran.')}
 const detail=$('#cloud-detail-text');if(detail){detail.textContent=cloudDetail();$('#cloud-detail-actions').innerHTML=cloudActions();bindActions($('#cloud-detail-actions'))}
}
function showCloudDetails(){
 modal(`<div class="modal-body stack"><p id="cloud-detail-text">${esc(cloudDetail())}</p><div class="actions" id="cloud-detail-actions">${cloudActions()}</div></div>`,'Status sambungan')
}
function setCacheIssue(e){cloudCacheIssue=e?.message||'';notifyCloud(cloudStatus,cloudError?Error(cloudError):undefined)}
function validCachedState(s){return !!(s&&s.settings&&s.settings.classCounts&&Array.isArray(s.records)&&Array.isArray(s.slots)&&Array.isArray(s.events))}
function makeQueue(){
 return new SaveQueue((action,payload)=>request(action,payload,cloudToken),notifyCloud,{
  checkpoint:cloudJournal?.loaded?async snapshot=>{await cloudJournal.write(snapshot);if(cloudCacheIssue)setCacheIssue(null)}:null,
  onCacheError:setCacheIssue,
  onMerge:merged=>{const active=document.activeElement,field=active?.dataset?.field,caret=field&&typeof active.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null;state=merged;selected.clear();if(screen==='editor'&&!state.records.some(r=>r.id===editId)){screen='records';editId=null}if(!$('#modal')?.open&&(screen==='editor'||!['INPUT','TEXTAREA','SELECT'].includes(active?.tagName))){render();if(field){const next=document.querySelector(`[data-field=${CSS.escape(field)}]`);next?.focus({preventScroll:true});if(caret)try{next?.setSelectionRange(...caret)}catch{}}}toast('Perubahan dari peranti lain turut disegerakkan.')}
 });
}
function persist(){try{if(online){cloudQueue.enqueue(state);return true}saveState(state);return true}catch(e){toast(e.message,true);return false}}
function safeLegacy(){try{return localStorage.getItem(KEY)?loadState():null}catch{return null}}
function hasLegacy(){try{return localStorage.getItem(KEY)!==null}catch{return false}}
function cloudBackup(){downloadJson({app:'rph-azam',version:1,exportedAt:new Date().toISOString(),state},'RPH-Azam-sandaran-online-'+malaysiaDate()+'.json')}
function loginView(message='',pending=false){
 cloudReady=false;
 $('#app').innerHTML=`<main class="cloud-login"><section class="panel cloud-login-card"><img src="./azam-180.png" alt="RPH Azam"><h1>RPH Azam</h1><p>Log masuk untuk membuka rekod dan jadual dalam talian.</p><form id="cloud-login-form" class="stack"><label>Kata laluan<input type="password" name="pin" autocomplete="current-password" required maxlength="128" ${pending?'disabled':''}></label><button class="btn primary" ${pending?'disabled':''}>${pending?'Menyambung…':'Log masuk'}</button></form><p id="cloud-login-error" role="alert">${esc(message)}</p>${cloudToken&&!pending?'<button class="btn outline full" id="cloud-reconnect">Cuba sambung semula</button>':''}</section></main>`;
 $('#cloud-reconnect')?.addEventListener('click',()=>void connectCloud());
 $('#cloud-login-form').addEventListener('submit',async e=>{e.preventDefault();const pin=new FormData(e.target).get('pin');loginView('',true);
  try{const ans=await request('masuk',{pin},'');cloudToken=ans.token;setSession(cloudToken);await connectCloud()}catch(error){loginView(error.message)}
 });
}
function applyDataUpdates(){
 const schedule=migrateTimetable2027(state),calendar=migrateOpeningHoliday(state),pmru=migratePmruCalendar(state);
 if(schedule||calendar||pmru)persist();
 return schedule||calendar||pmru;
}
function startApp(){
 applyDataUpdates();
 cloudReady=true;screen=pageFor(location.hash.slice(1)||'home');if(screen==='editor')screen='records';render();
 initPrint().then(()=>{fontsReady=true;if(cloudReady&&screen==='editor')updatePreview();else if(cloudReady&&screen==='home')render()}).catch(e=>toast(e.message,true));
}
async function connectCloud(){
 if(cloudLoading)return;cloudLoading=true;
 try{
  // A logged-in device already has a verified server snapshot. Reopen it
  // immediately, even offline, then reconcile with the server in the background.
  cloudJournal=new OfflineJournal();let cached=null;
  try{cached=await cloudJournal.load();cloudCacheIssue=''}catch(e){cloudCacheIssue=e.message}
  cloudQueue=makeQueue();
  if(cached){
   cloudQueue.restore(cached);const working=cloudQueue.working;
   if(validCachedState(working)){
    state=working;cloudStatus=connectedBrowser()?'connecting':'offline';cloudError='';startApp();cloudLoading=false;void syncCloud();return;
   }
  }
  loginView('',true);
  const result=await request('state.load',{},cloudToken);
  cloudStatus='saved';cloudError='';
  if(result.state){
   state=result.state;void cloudQueue.setBase(state,result.revision);startApp();return
  }
  // No additional setup screen: initialize once after successful login.
  // Keep any legacy data intact and migrate it automatically only if server is empty.
  const old=safeLegacy();
  state=old||freshState();
  cloudQueue.setRevision(result.revision);cloudQueue.base=null;
  startApp();persist();
  if(hasLegacy()&&!old)toast('Data lama tidak dapat dibaca. Salinan asal masih tersedia dalam Tetapan.',true);
  else if(old?.records?.length)toast('Rekod peranti lama sedang dipindahkan ke server.');
 }catch(e){if(e.code==='AUTH'){setSession('');cloudToken=''}loginView(e.message)}
 finally{cloudLoading=false}
}
function startOnline(){cloudToken=session();if(cloudToken)void connectCloud();else loginView()}
const transientError=e=>!e||!['CONFLICT','AUTH','INPUT','LIMIT','SETUP','LOCAL_CONFLICT'].includes(e.code);
async function syncCloud(force=false){
 if(!online||!cloudReady||!cloudQueue||cloudLoading)return;
 if(!connectedBrowser()){
  if(!['conflict','auth','error'].includes(cloudStatus))notifyCloud('offline');
  return
 }
 if(cloudQueue.busy){
  if(!cloudQueue.running&&(force||transientError(cloudQueue.error)))cloudQueue.retry();
  return
 }
 if(cloudStatus==='auth'&&!force)return;
 await refreshCloud();
}
async function refreshCloud(){
 if(!online||!cloudReady||cloudQueue.busy||cloudLoading)return;
 if(!connectedBrowser()){notifyCloud('offline');return}
 const rev=cloudQueue.revision;cloudLoading=true;
 if(cloudStatus==='offline')notifyCloud('connecting');
 try{
  const result=await request('state.load',{},cloudToken);
  if(!cloudReady||cloudQueue.busy||cloudQueue.revision!==rev)return;
  if(result.revision>rev&&result.state){
   // Keep the current editor stable; a subsequent save uses server revision
   // checking and merges only non-overlapping changes.
   if(screen!=='editor'&&!$('#modal')?.open&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){
    state=result.state;void cloudQueue.setBase(state,result.revision);selected.clear();editingSlot=editingEvent=editingClass=null;render()
   }
  }
  notifyCloud('saved');
  if(result.state&&cloudQueue.revision===result.revision&&!cloudQueue.busy&&screen!=='editor'&&!$('#modal')?.open&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){
   if(applyDataUpdates())render();
  }
 }catch(e){notifyCloud(e.code==='AUTH'?'auth':'offline',e)}
 finally{cloudLoading=false}
}
function reauthCloud(){
 modal(`<form id="cloud-reauth-form" class="modal-body stack"><p>Perubahan masih tersedia pada peranti ini. Log masuk semula untuk menyegerakkan data ke server.</p><label>Kata laluan<input type="password" name="pin" autocomplete="current-password" required maxlength="128"></label><button class="btn primary">Log masuk</button><p id="cloud-reauth-error" role="alert"></p></form>`,'Sesi tamat');
 $('#cloud-reauth-form').addEventListener('submit',async e=>{e.preventDefault();const pin=new FormData(e.target).get('pin'),btn=e.target.querySelector('button');btn.disabled=true;try{const a=await request('masuk',{pin},'');cloudToken=a.token;setSession(cloudToken);$('#modal').close();notifyCloud('connecting');if(cloudQueue.busy)cloudQueue.retry();else void refreshCloud()}catch(error){$('#cloud-reauth-error').textContent=error.message;btn.disabled=false}});
}
async function cloudReload(){
 if(cloudQueue.running)return;
 if(cloudQueue.busy){
  modal(`<div class="modal-body stack"><p>Rekod yang sama telah diubah pada peranti lain. Perubahan offline masih disimpan pada peranti ini. Eksport salinan sebelum mengambil data server; kemudian import atau salin semula perubahan yang dikehendaki.</p>${button('cloud-backup','Eksport perubahan JSON','outline')}${button('cloud-discard','Sandar dan muat semula server','danger-btn')}</div>`,'Konflik penyegerakan');return;
 }
 await refreshCloud();
}
async function discardCloud(){
 try{
  const result=await request('state.load',{},cloudToken);if(!result.state)throw Error('Data server tidak ditemui.');
  cloudBackup();cloudQueue.stop();state=result.state;cloudQueue=makeQueue();await cloudQueue.setBase(state,result.revision);cloudStatus='saved';selected.clear();editId=null;go('records');notifyCloud('saved');if(applyDataUpdates())render();toast('Data server dimuat semula. Salinan perubahan telah dieksport.')
 }catch(e){toast(e.message,true)}
}
function mergeLegacy(){
 const old=safeLegacy();if(!old){toast('Data lama tidak dapat dibaca.',true);return}
 const local=old.records.filter(r=>!state.records.some(x=>x.id===r.id||r.slotId&&x.slotId===r.slotId&&x.date===r.date));
 if(!local.length){toast('Tiada rekod lama baharu untuk diimport.');return}
 modal(`<div class="modal-body"><p>Gabungkan ${local.length} rekod lama yang belum ada dalam server? Rekod server sedia ada, jadual dan tetapan tidak akan ditimpa.</p>${button('cloud-merge-confirm','Gabungkan rekod','primary')}</div>`,'Import rekod peranti');
}
async function logoutCloud(){
 if(cloudQueue.busy||cloudQueue.cachePending){toast('Tunggu sehingga semua perubahan disegerakkan dahulu.',true);return}
 try{await request('keluar',{},cloudToken)}catch(e){if(e.code!=='AUTH'){toast('Tidak dapat log keluar. Cuba lagi.',true);return}}
 await cloudJournal?.clear().catch(()=>{});cloudQueue?.stop();setSession('');cloudToken='';state=null;cloudReady=false;loginView()
}
function subjectOptions(value,all=false,scheduleOnly=false){return (all?'<option value="">Semua subjek</option>':'')+Object.entries(scheduleOnly?TIMETABLE_SUBJECT_NAMES:SUBJECT_NAMES).map(([id,name])=>`<option value="${id}" ${id===value?'selected':''}>${name}</option>`).join('')}
function weekOptions(value){return Array.from({length:48},(_,i)=>`<option value="${i+1}" ${i+1===+value?'selected':''}>${schoolWeekLabel(i+1,true)} · ${dateLabel(weekStart(i+1),true)}${schoolWeekForSlot(i+1)!==null&&rpt[0].weeks[i].kind==='holiday'?' · Cuti':''}</option>`).join('')}
function badge(kind){const names={draft:'Draf',complete:'Lengkap',holiday:'Cuti',exam:'Peperiksaan',orientation:'Orientasi',activity:'Aktiviti',lesson:'PdP',schedule:'Jadual sahaja'};return `<span class="badge ${esc(kind)}">${names[kind]||esc(kind)}</span>`}
function button(action,text,style='',extra=''){return `<button class="btn ${style}" data-action="${action}" ${extra}>${text}</button>`}
function empty(title,description,action=''){return `<div class="empty">${icon('book')}<h3>${title}</h3><p>${description}</p>${action}</div>`}
function sourceRow(r){return rpt.find(s=>s.id===r.subject)?.weeks.find(w=>w.week===+r.rptWeek)}
function recordBySlot(slot){return state.records.find(r=>r.slotId===slot.id&&r.date===slot.date)||state.records.find(r=>r.slotId&&r.date===slot.date&&['subject','className','start','end'].every(k=>r[k]===slot[k]))}
function weekly(){return getWeeklySlots(week,state.slots,state.events,rpt)}
function head(kicker,title,description,actions=''){return `<div class="page-head"><div class="page-intro"><div class="page-kicker"><p class="eyebrow">${kicker}</p>${statusMarkup()}</div><h1>${title}</h1><p class="muted">${description}</p></div><div class="actions">${actions}</div></div>`}
function toolbar(){return `<div class="week-picker"><button class="icon-btn" data-action="prev-week" aria-label="Minggu sebelumnya" ${week===1?'disabled':''}>‹</button><label class="sr-only" for="week">Minggu RPT</label><select id="week">${weekOptions(week)}</select><button class="icon-btn" data-action="next-week" aria-label="Minggu seterusnya" ${week===48?'disabled':''}>›</button><span class="muted">hingga ${dateLabel(addDays(weekStart(week),4),true)}</span></div>`}
function shell(content){
 if(posterResult){URL.revokeObjectURL(posterResult.url);posterResult=null}
 rptResult=null;
 const primary=[['home','home','Utama','Utama'],['schedule','calendar','Jadual Kelas','Jadual Kelas'],['generate','pen','Jana RPH','Jana RPH'],['records','book','Rekod RPH','Rekod']];
 const secondary=[['calendar','calendar','Takwim 2027','Takwim'],['rpt','file','Rujukan RPT','RPT'],['settings','settings','Tetapan','Tetapan']];
 const active=id=>screen===id||(screen==='editor'&&id==='generate');
 const links=items=>items.map(([id,ic,label,short])=>`<a href="#${id}" class="nav-item ${active(id)?'active':''} ${id==='generate'?'nav-create':''}" ${active(id)?'aria-current="page"':''}><span class="nav-icon">${icon(ic)}</span><span class="nav-text">${label}</span><span class="nav-short">${short}</span></a>`).join('');
 $('#app').innerHTML=`<a class="skip" href="#main">Langkau ke kandungan</a><aside class="sidebar ${mobileMenuOpen?'menu-open':''}"><a href="#home" class="brand"><img class="azam-logo" src="./azam-180.png" alt=""><span class="brand-wordmark">RPH<b>Azam</b></span></a><nav aria-label="Menu utama"><div class="nav-label">Ruang kerja</div><div class="nav-primary">${links(primary)}</div><div class="nav-secondary" id="secondary-menu"><div class="nav-label">Pengurusan</div>${links(secondary)}</div><button class="mobile-more nav-item ${secondary.some(n=>active(n[0]))?'active':''}" data-action="toggle-menu" aria-expanded="${mobileMenuOpen}" aria-controls="secondary-menu"><span class="nav-icon">${icon('grid')}</span><span>Lagi</span></button></nav><div class="sidebar-decoration" aria-hidden="true"></div></aside><div class="workspace"><header class="topbar"><form class="global-search" id="global-search-form" role="search">${icon('search')}<label class="sr-only" for="global-search">Cari rekod RPH</label><input id="global-search" type="search" placeholder="Cari RPH, topik atau kelas..." value="${screen==='records'?esc(recordFilter.query):''}" enterkeyhint="search"><button type="submit" class="sr-only">Cari</button></form><a class="top-profile" href="#settings" title="${esc(state.settings.teacher)}"><img src="./azam-180.png" alt=""><span><strong>${esc(state.settings.teacher===DEFAULT_SETTINGS.teacher?"Cikgu Azam":state.settings.teacher)}</strong><small>MTAQ · Sesi 2027</small></span></a></header><main id="main" class="${screen==='home'?'home-page':''}" tabindex="-1">${content}</main><footer class="app-footer"><span>RPH Azam · MTAQ</span><span>${online?'':'Rekod disimpan pada pelayar ini · '}<a href="#settings">Sandaran</a></span></footer></div><datalist id="class-options">${Object.keys(state.settings.classCounts).sort().map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist><dialog id="modal"></dialog>`;
 bind();
}
const pageFor=page=>page==='classes'?'schedule':page;
function go(page){page=pageFor(page);mobileMenuOpen=false;location.hash=page;if(location.hash.slice(1)===page){screen=page;render()}}
function render(){
 const scheduledDay=state.slots.find(s=>s.subject==='tatarakyat2')?.day;
 const day=Number.isInteger(scheduledDay)&&scheduledDay>=0&&scheduledDay<=4?scheduledDay:4;
 if(day!==tatarakyatDay){tatarakyatDay=day;rpt=[...alignedRPT,buildTatarakyatRPT(day)]}
 const views={home:homeView,generate:generateView,records:recordsView,schedule:managementView,rpt:rptView,calendar:calendarView,settings:settingsView,editor:editorView};
 shell((views[screen]||homeView)());if(screen==='editor')updatePreview();
}
function homeCalendar(today,current){
 const year=+today.slice(0,4),month=+today.slice(5,7)-1,first=addDays(today,1-+today.slice(-2)),offset=new Date(first+'T12:00Z').getUTCDay(),last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 const calendarTarget=year===2027?month:year<2027?0:11;
 return `<section class="panel home-calendar"><div class="section-head"><h2>${icon('calendar')} ${new Intl.DateTimeFormat('ms-MY',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(first+'T12:00Z'))}</h2>${button('home-calendar',year===2027?'Takwim':'Takwim 2027','text-btn',`data-month="${calendarTarget}"`)}</div>
 <div class="mini-calendar" aria-label="Takwim bulan semasa">${['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'].map(d=>`<span class="mini-weekday">${d}</span>`).join('')}${'<span></span>'.repeat(offset)}${Array.from({length:last},(_,i)=>{const day=addDays(first,i),events=activeEvents(day,state.events),classes=`mini-date ${day>=current.start&&day<=current.end?'selected-week':''} ${day===today?'current-day':''} ${events.some(e=>e.type==='holiday')?'has-holiday':''}`,label=esc(dateLabel(day)),title=esc(events.map(e=>e.title).join('; ')||dateLabel(day));return year===2027&&weekOf(day)>=1&&weekOf(day)<=48?`<button class="${classes}" data-action="calendar-date" data-date="${day}" aria-label="${label}" title="${title}">${i+1}</button>`:`<span class="${classes} static-date" aria-label="${label}" title="${title}">${i+1}</span>`}).join('')}</div></section>`;
}
function homeView(){
 const today=malaysiaDate();homeRenderedDate=today;
 const current=dashboardWeek(today,state.slots,state.events,rpt),available=current.available,rphAvailable=available.filter(s=>!s.scheduleOnly),done=rphAvailable.filter(s=>recordBySlot(s)?.status==='complete').length,drafts=rphAvailable.filter(s=>recordBySlot(s)?.status==='draft').length;
 const recent=[...state.records].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,4);
 const holiday=holidayPosterEvents(state.events).find(e=>e.end>=today);
 const days=holiday?Math.round((new Date(holiday.end+'T12:00Z')-new Date(holiday.start+'T12:00Z'))/86400000)+1:0;
 const demo={subject:'sains1',className:'1A',start:'12:00',end:'13:00',fontSize:8,topic:'SK 1.1 Sains dalam kehidupan',objective:'SP 1.1.1 Huraikan makna sains melalui inkuiri.',activity:'1. Penerangan dan soal jawab.\n2. Pemerhatian secara berpasangan.\n3. Latihan pengukuhan.',impact:defaultImpact(31)};
 const shortcuts=[['#generate','pen','Jana RPH','Berdasarkan SK / Topik','green'],['#schedule','book','Jadual Kelas','Kelas, jadual mengajar','purple'],['#calendar','calendar','Takwim','Cuti & sesi persekolahan','peach'],['','image','Poster Takwim','Jana poster cuti sekolah','blue'],['#records','file','Rekod RPH','Senarai & carian RPH','pink'],['#rpt','book','RPT','Rancangan pengajaran tahunan','olive']];
 return `<section class="welcome">${statusMarkup()}<div class="welcome-art" aria-hidden="true"><div class="hero-scene"><div class="laptop-screen"><img src="./azam.png" alt="" fetchpriority="high"></div></div></div><div class="greeting">
 <h1><span>Selamat datang,</span>Cikgu Azam!</h1><p>Rancang, jana dan urus RPH dengan lebih mudah, teratur dan cepat.</p>${button('nav-generate',`${icon('plus')} Cipta RPH`,'primary')}</div></section>
 <div class="quick-grid">${shortcuts.map(([href,ic,name,description,color])=>{const body=`${icon(ic)}<span><b>${name}</b><small>${description}</small></span>`;return href?`<a class="quick q-${color}" href="${href}">${body}</a>`:`<button class="quick q-${color}" data-action="nav-posters">${body}</button>`}).join('')}</div>
 <div class="home-dashboard">
 <section class="panel home-schedule"><div class="section-head"><h2>${icon('calendar')} Jadual Mengajar Minggu Ini</h2></div><div class="home-week-range"><span>${dateLabel(current.start,true)} – ${dateLabel(current.end,true)}</span>${current.week!==null&&schoolWeekNumber(today)!==null?`<span class="home-week-number">${schoolWeekLabel(current.week,true)}</span>`:''}</div>
 <div class="compact-slots">${current.days.length?current.days.map(({date,sessions})=>`<section class="home-day-group" aria-label="${dayName(date)}, ${dateLabel(date)}"><div class="home-day-divider"><h3>${dayName(date)} <small>${dateLabel(date,true)}</small></h3>${date===today?'<span class="home-today">Hari ini</span>':''}</div>${sessions.map(s=>`<div class="compact-slot ${s.subject}"><span class="schedule-time">${s.start}–${s.end}</span><div class="schedule-info"><strong>${esc(s.className)} · ${esc(TIMETABLE_SUBJECT_NAMES[s.subject])}</strong><small>${esc(s.label)}</small>${badge(recordBySlot(s)?.status||s.kind)}</div></div>`).join('')}</section>`).join(''):empty(available.length?'Tiada kelas lagi minggu ini':'Tiada kelas minggu ini',current.week===null?(today<weekStart(1)?'Sesi 2027 belum bermula.':'Sesi 2027 telah tamat.'):available.length?'Semua sesi minggu ini telah berlalu.':'Tiada sesi PdP mengikut jadual dan takwim minggu ini.')}</div>
 ${current.week!==null?button('view-current-week',`Lihat semua sesi ${icon('arrow')}`,'text-btn home-list-link',`data-week="${current.week}"`):''}</section>
 <div class="home-stack"><section class="panel home-summary"><div class="section-head"><h2>${icon('grid')} Ringkasan</h2></div><div class="summary-cards">
 <a href="#records" class="sum-card">${icon('file')}<strong>${state.records.length}</strong><small>RPH Disimpan</small></a>
 <a href="#schedule" class="sum-card">${icon('book')}<strong>${Object.keys(state.settings.classCounts).length}</strong><small>Kelas</small></a>
 <a href="#schedule" class="sum-card">${icon('calendar')}<strong>${state.slots.length}</strong><small>Jadual Mingguan</small></a></div>
 <div class="summary-line"><span>${done} / ${rphAvailable.length} RPH lengkap</span><span>${drafts} draf</span></div><div class="summary-progress" role="progressbar" aria-label="RPH lengkap minggu ini" aria-valuemin="0" aria-valuemax="${Math.max(rphAvailable.length,1)}" aria-valuenow="${done}"><i style="width:${rphAvailable.length?Math.round(done/rphAvailable.length*100):0}%"></i></div></section>
 <section class="panel home-recent"><div class="section-head"><h2>${icon('file')} RPH Terkini</h2><a class="text-link" href="#records">Lihat semua</a></div>${recent.length?recent.map(r=>`<button class="recent-row" data-action="edit" data-id="${r.id}"><span class="subject-icon ${r.subject}">${icon('file')}</span><span><strong>${esc(r.className)} · ${esc(rpt.find(s=>s.id===r.subject)?.name||'')}</strong><small>${esc(r.topic.split('\n')[0]||'RPH baharu')} · ${dateLabel(r.date,true)}</small></span>${badge(r.status)}</button>`).join(''):empty('Belum ada RPH','Pilih minggu dan jana draf daripada jadual mengajar.',button('nav-generate','Jana RPH pertama','outline'))}</section></div>
 <div class="home-stack calendar-stack">${homeCalendar(today,current)}<section class="panel home-holiday"><div class="section-head"><h2>${icon('calendar')} Cuti Sekolah Akan Datang</h2></div>${holiday?`<div class="holiday-body"><strong>${esc(holiday.title)}</strong><small>${dateLabel(holiday.start,true)}${holiday.start===holiday.end?'':' – '+dateLabel(holiday.end,true)} (${days} hari)</small>${button('holiday-poster',`${icon('image')} Poster cuti`,'outline',`data-id="${esc(holiday.id)}"`)}</div>`:'<p class="muted">Tiada cuti seterusnya dalam takwim 2027.</p>'}</section></div></div>
 <details class="sample-card panel"><summary>Contoh cetakan buku rekod</summary><div class="paper-demo">${fontsReady?cardSvg(demo):"Memuatkan pratonton…"}</div></details><section class="tips-strip"><span class="tip-icon">${icon('print')}</span><div><strong>Cetakan tepat untuk buku rekod</strong><p>Petak 7.6 cm lebar × 5.6 cm tinggi, termasuk kepala. Pilih A4 dan skala 100% semasa mencetak.</p></div><span class="tag">8 PETAK / A4</span></section>`;
}
function generateView(){
 const slots=weekly();
 return head('DARI JADUAL KE BUKU','Jana RPH','Pilih sesi, semak standard pembelajaran dan sediakan cetakan.',button('manual',`${icon('plus')} RPH manual`,'outline')+button('generate-week',`${icon('pen')} Jana draf seminggu`,'primary'))+
 `<div class="panel toolbar-panel">${toolbar()}<span class="hint">Draf bermula dengan SP pertama sebagai cadangan. Pilih SP mengikut kemajuan kelas.</span></div>
 ${DAYS.slice(0,7).filter((_,d)=>slots.some(s=>s.day===d)).map(day=>{const list=slots.filter(s=>DAYS[s.day]===day);return `<section class="day-section"><div class="day-heading"><h2>${day} <span>${dateLabel(list[0].date,true)}</span></h2>${button('generate-day','Jana draf hari ini','text-btn',`data-day="${list[0].day}"`)}</div><div class="lesson-grid">${list.map(s=>{const r=recordBySlot(s);return `<article class="lesson-card ${s.subject} ${s.kind==='holiday'?'muted-card':''}"><div class="lesson-top"><span class="subject-chip">${esc(rpt.find(x=>x.id===s.subject)?.name||TIMETABLE_SUBJECT_NAMES[s.subject])}</span>${badge(r?.status||s.kind)}</div><h3>${esc(s.className)} <span>Tingkatan ${esc(rpt.find(x=>x.id===s.subject)?.level||s.className.charAt(0))}</span></h3><div class="time">${icon('clock')}${s.start} – ${s.end}</div><p class="lesson-topic">${esc(s.label)}</p>${s.events.length?`<p class="event-note">${esc(s.events.map(e=>e.title).join(' · '))}</p>`:''}<div class="lesson-bottom"><small>${s.scheduleOnly?'Tiada RPT untuk sesi ini':(s.rpt?.standards.length||0)+' SP dalam RPT minggu ini'}</small>${r?button('edit',`Buka RPH ${icon('arrow')}`,'outline',`data-id="${r.id}"`):button('generate-one',s.kind==='holiday'?'Tiada PdP':s.scheduleOnly?'Jadual sahaja':`Sediakan ${icon('arrow')}`,'outline',`data-id="${s.id}" ${s.kind==='holiday'||s.scheduleOnly?'disabled':''}`)}</div></article>`}).join('')}</div></section>`}).join('')||empty('Jadual masih kosong','Tambah kelas dan waktu mengajar dahulu.',`<a href="#schedule" class="btn primary">Jadual Kelas</a>`)}`;
}
function filteredRecords(){return state.records.filter(r=>(!recordFilter.subject||r.subject===recordFilter.subject)&&(!recordFilter.status||r.status===recordFilter.status)&&`${r.topic} ${r.className} ${r.date} ${r.objective}`.toLowerCase().includes(recordFilter.query.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date)||a.start.localeCompare(b.start))}
function recordsView(){
 const records=filteredRecords();
 return head('SEMUA PERANCANGAN ANDA','Rekod RPH','Cari, sunting, salin dan cetak rekod yang telah disimpan.',button('manual',`${icon('plus')} RPH baharu`,'primary'))+
 `<section class="panel records-panel"><div class="filters"><label class="search-field"><span class="sr-only">Cari rekod</span>${icon('search')}<input id="search-records" placeholder="Cari topik, kelas atau tarikh…" aria-label="Cari rekod" value="${esc(recordFilter.query)}"></label><select id="filter-subject" aria-label="Tapis subjek">${subjectOptions(recordFilter.subject,true)}</select><select id="filter-status" aria-label="Tapis status"><option value="">Semua status</option><option value="draft" ${recordFilter.status==='draft'?'selected':''}>Draf</option><option value="complete" ${recordFilter.status==='complete'?'selected':''}>Lengkap</option></select></div><div class="selection-bar"><label class="check-label"><input type="checkbox" id="select-all" ${records.length&&records.every(r=>selected.has(r.id))?'checked':''}> Pilih semua (${records.length})</label><span>${selected.size} dipilih</span><div class="actions">${button('preview-selected',`${icon('print')} Pratonton cetakan`,'outline')}${button('pdf-selected',`${icon('download')} Muat turun PDF`,'primary')}</div></div>
 ${records.length?`<div class="table-wrap records-wrap"><table class="records-table"><thead><tr><th><span class="sr-only">Pilih</span></th><th>Tarikh / masa</th><th>Kelas / subjek</th><th>Topik / SK</th><th>Status</th><th>Tindakan</th></tr></thead><tbody>${records.map(r=>`<tr><td><input type="checkbox" class="select-record" value="${r.id}" aria-label="Pilih RPH ${esc(r.className)} ${r.date}" ${selected.has(r.id)?'checked':''}></td><td><strong>${dateLabel(r.date,true)}</strong><small>${r.start}–${r.end}</small></td><td><strong>${esc(r.className)}</strong><small>${SUBJECT_NAMES[r.subject]}</small></td><td class="record-topic"><span class="record-mobile-label">Topik / SK</span><div class="topic-cell">${esc(r.topic||'Belum diisi')}</div></td><td class="record-status">${badge(r.status)}</td><td class="record-controls"><div class="actions">${button('edit','Sunting','text-btn',`data-id="${r.id}"`)}<button class="icon-btn" data-action="copy" data-id="${r.id}" aria-label="Salin RPH ${esc(r.className)}">${icon('copy')}</button><button class="icon-btn danger" data-action="delete" data-id="${r.id}" aria-label="Padam RPH ${esc(r.className)}">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table></div>`:empty(state.records.length?'Tiada padanan ditemui':'Belum ada rekod RPH',state.records.length?'Cuba kata carian atau penapis lain.':'Jana RPH daripada jadual atau tambah RPH secara manual.')}</section>`;
}
function standardsPicker(r,subject,row){
 const catalog=standardCatalog(subject), groups=standardGroups(catalog,standardsMode);
 const fallback=catalog.find(x=>r.selected.includes(x.id))||catalog.find(x=>x.week===r.rptWeek);
 const key=standardsMode==='sk'?fallback?.skCode:fallback?.topic;
 const group=groups.find(g=>g.key===standardsGroup)||groups.find(g=>g.key===key)||groups[0];
 if(standardsMode!=='week'&&group)standardsGroup=group.key;
 const entries=standardsMode==='week'?catalog.filter(x=>x.week===r.rptWeek):group?.items||[];
 const picked=catalog.filter(x=>r.selected.includes(x.id));
 return `<section class="panel picker-panel"><div class="section-head"><div><h2>Pilih SK & SP</h2><p class="hint">${subject.curriculum} · RPT MTAQ 2027</p></div><span class="badge complete">${picked.length} SP dipilih</span></div>
 <div class="choice-tabs" role="group" aria-label="Cara memilih standard">${[['sk','Ikut SK'],['topic','Ikut topik'],['week','Minggu RPT']].map(([id,label])=>`<button type="button" class="${standardsMode===id?'chosen':''}" aria-pressed="${standardsMode===id}" data-action="standard-mode" data-mode="${id}">${label}</button>`).join('')}</div>
 ${standardsMode==='week'?`<label>Minggu rujukan RPT<select data-field="rptWeek">${weekOptions(r.rptWeek)}</select></label><p class="source-topics">${esc(row?.topics.join(' · ')||'Tiada rujukan')}</p>`:`<label>${standardsMode==='sk'?'Standard Kandungan (SK)':'Topik / subtopik'}<select id="standard-group">${groups.map(g=>`<option value="${esc(g.key)}" ${g.key===group?.key?'selected':''}>${esc(g.label)}</option>`).join('')}</select></label><p class="hint">Pilih daripada seluruh RPT subjek ini, termasuk minggu lain.</p>`}
 ${subject.id==='sejarah2'?'<p class="hint">Kod SK ialah induk kod SP; nombor subtopik buku tidak disamakan dengan kod SK.</p>':subject.codeNote?'<p class="hint">'+esc(subject.codeNote)+'</p>':''}
 ${picked.length?`<div class="picked-box"><div class="section-head"><strong>SP dipilih</strong>${button('clear-standards','Kosongkan','text-btn')}</div><div class="picked-chips">${picked.map(x=>`<button type="button" class="picked-chip" data-action="remove-standard" data-id="${esc(x.id)}" aria-label="Buang SP ${esc(x.code)}, ${schoolWeekLabel(x.week)}">SP ${esc(x.code)} <small>${schoolWeekLabel(x.week,true)}</small> ×</button>`).join('')}</div></div>`:''}
 <div class="standards-list">${entries.length?entries.map(x=>`<label class="standard-option"><input type="checkbox" name="standard" value="${esc(x.id)}" ${r.selected.includes(x.id)?'checked':''}><span><b>SP ${esc(x.code)} <small>SK ${esc(x.skCode)} · ${schoolWeekLabel(x.week,true)}</small></b>${esc(x.text)}</span></label>`).join(''):`<p class="notice">${esc(row?.notes.join(' ')||'Tiada SP dalam pilihan ini.')}</p>`}</div>
 <p class="hint">Tandakan SP yang akan diajar. Topik/SK dan Objektif/SP diisi automatik; teks masih boleh disunting.</p></section>`;
}
function activityPicker(r){
 const groups=activityGroups(r.subject);
 return `<div class="activity-picker"><label>Tambah aktiviti daripada senarai<select id="activity-choice"><option value="">+ Pilih aktiviti</option>${Object.entries(groups).map(([name,items])=>`<optgroup label="${esc(name)}">${items.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</optgroup>`).join('')}</select></label><div class="actions">${button('activity-preset','Ganti dengan set cadangan','outline')}${button('clear-activity','Kosongkan','text-btn')}</div><p class="hint">Pilih beberapa aktiviti atau ubah sendiri. Pastikan semuanya muat dalam 3 baris cetakan.</p></div>`;
}
function editorView(){
 const r=state.records.find(r=>r.id===editId);if(!r)return empty('Rekod tidak ditemui','Kembali ke senarai rekod.',`<a href="#records" class="btn primary">Rekod RPH</a>`);
 const row=sourceRow(r),subject=rpt.find(s=>s.id===r.subject);
 return head('SEDIAKAN & SEMAK','Sunting RPH',`${dateLabel(r.date)} · ${dayName(r.date)}`,button('back-records','Kembali','outline')+button('complete',`${icon('check')} Tandakan lengkap`,'primary'))+
 `<div class="editor-layout"><div class="editor-fields"><section class="panel"><div class="section-head"><h2>Butiran pengajaran</h2><span id="save-indicator" class="save-indicator">${badge(r.status)}</span></div><div class="form-grid teaching-details"><label>Mata pelajaran<select data-field="subject">${subjectOptions(r.subject)}</select></label><label>Kelas<input data-field="className" list="class-options" maxlength="12" value="${esc(r.className)}" required></label><label>Tarikh<input type="date" data-field="date" value="${r.date}" required></label><label>Bilangan pelajar<input type="number" data-field="students" value="${r.students}" min="1" max="100" required></label><label>Masa mula<input type="time" data-field="start" value="${r.start}" required></label><label>Masa tamat<input type="time" data-field="end" value="${r.end}" required></label></div></section>
 ${standardsPicker(r,subject,row)}
 <section class="panel"><div class="section-head"><h2>Isi mengikut baris buku</h2><label class="font-control">Saiz teks<select data-field="fontSize">${[7,7.5,8,8.5,9].map(n=>`<option ${r.fontSize===n?'selected':''}>${n}</option>`).join('')}</select></label></div>${[['topic','Topik / Subtopik / Standard Kandungan',3],['objective','Objektif / Standard Pembelajaran',4],['activity','Aktiviti / strategi',3],['impact','Impak / penilaian',2]].map(([f,label,n])=>`<label class="textarea-label">${label}<span id="count-${f}" class="line-count"></span><textarea data-field="${f}" rows="${n}" spellcheck="false">${esc(r[f])}</textarea></label>${f==='activity'?activityPicker(r):''}`).join('')}<div class="actions">${button('reset-impact','Guna ayat impak lalai','text-btn')}${button('save-draft',`${icon('check')} Simpan draf`,'outline')}</div></section></div>
 <aside class="preview-sidebar"><div class="preview-panel"><div class="section-head"><div><p class="eyebrow">PRATONTON LANGSUNG</p><h2>Petak buku anda</h2></div>${icon('print')}</div><div class="measurement">← &nbsp; Lebar 7.6 cm &nbsp; →</div><div id="live-preview" class="preview-sheet"></div><p class="dimension-note">Tinggi 5.6 cm termasuk kepala atas</p><div id="overflow-errors" aria-live="polite"></div><div class="preview-key"><span>Topik / SK <b>3</b></span><span>Objektif / SP <b>4</b></span><span>Aktiviti <b>3</b></span><span>Impak <b>2</b></span></div><p class="hint">Angka menunjukkan ruang baris asal. Pendekkan teks atau kurangkan SP jika tidak muat.</p><div class="actions preview-actions">${button('pdf-one',`${icon('download')} PDF`,'primary')}${button('print-one',`${icon('print')} Cetak`,'outline')}</div><p class="hint">Semak dan tandakan lengkap sebelum mencetak. Cetak pada A4, skala 100%.</p></div></aside></div>`;
}
function updatePreview(){
 const r=state.records.find(r=>r.id===editId);if(!r||!$('#live-preview'))return;
 if(!fontsReady){$('#live-preview').innerHTML='<p>Memuatkan fon cetakan…</p>';return}
 $('#live-preview').innerHTML=cardSvg(r);
 const l=layout(r);l.sections.forEach(s=>{const el=$(`#count-${s.field}`);el.textContent=`${s.lines.length} / ${s.limit} baris`;el.className='line-count '+(s.lines.length>s.limit?'over':'')});
 $('#overflow-errors').innerHTML=l.errors.length?`<div class="notice warning"><strong>Teks melebihi ruang cetakan</strong>${l.errors.map(e=>`<p>${esc(e)}</p>`).join('')}Pratonton memaparkan baris yang muat sahaja. Ringkaskan teks sebelum cetak.</div>`:`<div class="fit-message">${icon('check')} Semua teks muat dalam petak.</div>`;
}
function scheduleView(){
 const minutes=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
 const periods=state.slots.reduce((n,s)=>n+(minutes(s.end)-minutes(s.start))/30,0);

 const s=state.slots.find(s=>s.id===editingSlot)||{id:'',day:0,subject:'sains1',className:'',start:'09:00',end:'10:00'};
 return `<section class="management-section" id="schedule-section"><div class="management-heading"><h2>Jadual mengajar</h2><span class="badge">${state.slots.length} sesi${Number.isInteger(periods)?' · '+periods+' waktu':''}</span></div><div class="schedule-layout"><section class="panel"><div class="schedule-grid">${DAYS.slice(0,5).map((day,i)=>`<div class="schedule-day"><h3>${day}</h3>${state.slots.filter(s=>s.day===i).sort((a,b)=>a.start.localeCompare(b.start)).map(s=>`<button class="schedule-slot ${s.subject}" data-action="edit-slot" data-id="${s.id}"><small>${s.start}–${s.end}</small><strong>${esc(s.className)}</strong><span>${esc(rpt.find(r=>r.id===s.subject)?.name||(s.subject==='psu2'?'PS&U':TIMETABLE_SUBJECT_NAMES[s.subject]))}</span></button>`).join('')||'<p class="muted">Tiada sesi</p>'}</div>`).join('')}</div>${state.slots.some(s=>s.day>4)?`<h3>Sesi tambahan</h3>${state.slots.filter(s=>s.day>4).map(s=>button('edit-slot',`${DAYS[s.day]} ${s.start} · ${esc(s.className)}`,'outline',`data-id="${s.id}"`)).join('')}`:''}<p class="hint">Klik sesi untuk menyunting. PS&amp;U dipaparkan dalam jadual sahaja kerana tiada RPT dibekalkan. Rekod RPH sedia ada tidak berubah.</p></section><section class="panel"><h2>${editingSlot?'Sunting sesi':'Tambah sesi'}</h2><form id="slot-form" class="stack"><label>Hari<select name="day">${DAYS.map((d,i)=>`<option value="${i}" ${s.day===i?'selected':''}>${d}</option>`).join('')}</select></label><label>Subjek<select name="subject">${subjectOptions(s.subject,false,true)}</select></label><label>Kelas<input name="className" list="class-options" maxlength="12" value="${esc(s.className)}" placeholder="Contoh: 1A" required></label><div class="form-grid"><label>Mula<input name="start" type="time" value="${s.start}" required></label><label>Tamat<input name="end" type="time" value="${s.end}" required></label></div><button class="btn primary" type="submit">${icon('check')} Simpan sesi</button>${editingSlot?button('cancel-slot','Batal sunting','outline',`type="button"`)+button('delete-slot','Padam sesi','text-btn danger',`type="button" data-id="${s.id}"`):''}</form></section></div></section>`;
}
function rptCards(subject){
 const rows=filterRptWeeks(subject,sourceWeek,sourceQuery),today=malaysiaDate(),current=weekOf(today);
 if(!rows.length)return empty('Tiada minggu sepadan','Cuba cari tajuk, kod SK/SP atau minggu lain.');
 return rows.map(row=>{
  const slots=getWeeklySlots(row.week,state.slots,state.events,rpt).filter(s=>s.subject===subject.id&&s.kind!=='holiday');
  const details=rptExtraNotes(subject,row);
  const standardRows=row.standards.map(s=>`<div class="rpt-standard"><span class="rpt-sp-code">SP ${esc(s.code)}</span><div><p>${esc(s.text)}</p><small>SK ${esc(s.skCode)}${s.skText?' · '+esc(s.skText):''}</small></div></div>`).join('');
  return `<article class="rpt-week-card ${row.week===current?'current':''} ${esc(row.kind)}" data-rpt-week="${row.week}"><div class="rpt-card-head"><div><h3>${schoolWeekLabel(row.week)}</h3><p>${esc(dateLabel(row.start,true))} – ${esc(dateLabel(row.end,true))}</p></div><div class="rpt-badges">${badge(row.kind)}${row.week===current?'<span class="badge complete">Minggu ini</span>':''}</div></div>
  <div class="rpt-heading"><div><h2>${esc(row.topics[0])}</h2>${row.topics.slice(1).map(t=>`<p>${esc(t)}</p>`).join('')}</div></div>
  ${standardRows?'<div class="rpt-standards">'+standardRows+'</div>':''}
  ${details.length?`<div class="rpt-notes">${details.map(n=>`<p>${esc(n)}</p>`).join('')}</div>`:''}
  ${row.calendarNote&&row.calendarNote!=='—'?`<p class="rpt-calendar-note">${icon('calendar')} <span>${esc(row.calendarNote)}</span></p>`:''}
  ${slots.length?`<div class="rpt-card-actions">${button('rpt-generate','Jana RPH '+icon('arrow'),'text-btn',`data-week="${row.week}"`)}</div>`:''}</article>`;
 }).join('');
}
function rptListSummary(rows){
 const weeks=rows.filter(row=>schoolWeekForSlot(row.week)!==null).length,breaks=rows.length-weeks;
 return [weeks||!breaks?weeks+' minggu':'',breaks?breaks+' minggu cuti':''].filter(Boolean).join(' · ');
}
function rptView(){
 const subject=rpt.find(s=>s.id===sourceSubject);
 const rows=filterRptWeeks(subject,sourceWeek,sourceQuery);
 return head('SUMBER PENGAJARAN','Rujukan RPT','Rancangan pengajaran tahunan sesi 2027.')+`<section class="panel rpt-browser">
 <div class="rpt-toolbar"><div class="rpt-toolbar-title"><div><h2>${esc(SUBJECT_NAMES[sourceSubject])}</h2><p class="hint">${esc(subject.curriculum)} · ${SCHOOL_WEEK_COUNT} minggu persekolahan</p></div>${button('rpt-preview',icon('file')+' PDF','primary rpt-pdf-button')}</div>
 <div class="rpt-filters"><label>Subjek<select id="source-subject">${subjectOptions(sourceSubject)}</select></label><label>Minggu<select id="source-week"><option value="0" ${sourceWeek===0?'selected':''}>Semua minggu</option>${weekOptions(sourceWeek)}</select></label></div>
 <label class="search-field rpt-search">${icon('search')}<input id="source-search" type="search" placeholder="Cari SK, SP, tajuk atau minggu…" value="${esc(sourceQuery)}" aria-label="Cari RPT"></label>
 <div class="rpt-result-bar"><span id="source-count" aria-live="polite">${rptListSummary(rows)}</span>${button('rpt-current','Minggu semasa','outline','id="rpt-current" '+(schoolWeekNumber(malaysiaDate())===null?'disabled':'') )}</div>
 </div>
 ${sourceSubject==='sejarah2'?'<p class="rpt-source-note">Kod SK ialah induk nombor SP; tajuk SK rasmi tidak direka atau disamakan dengan nombor bab.</p>':subject.codeNote?`<p class="rpt-source-note">${esc(subject.codeNote)}<br>Jadual: ${esc(subject.scheduleDay)} (30 minit). PPT Bab 1–6 · PAT Bab 7–12.</p>`:''}
 <div id="source-list" class="rpt-week-list">${rptCards(subject)}</div><p class="source-foot">Sumber: ${esc(subject.source)}</p></section>`;
}
function updateRptSearch(){
 const subject=rpt.find(s=>s.id===sourceSubject),list=$('#source-list');if(!list)return;
 list.innerHTML=rptCards(subject);$('#source-count').textContent=rptListSummary(filterRptWeeks(subject,sourceWeek,sourceQuery));bindActions(list);
}
async function previewRpt(scope=sourceWeek){
 const subject=rpt.find(s=>s.id===sourceSubject);
 const options=`<label>Skop PDF<select id="rpt-pdf-scope"><option value="0" ${!scope?'selected':''}>Semua minggu (${SCHOOL_WEEK_COUNT} + cuti)</option>${weekOptions(scope)}</select></label>`;
 if($('#modal')?.open)$('#modal').close();
 rptResult=null;
 modal(`<div class="rpt-preview-tools"><div><strong>${esc(SUBJECT_NAMES[sourceSubject])}</strong><small>A4 potret · Sesi 2027</small></div>${options}<div class="actions">${button('rpt-print',icon('print')+' Cetak','outline','id="rpt-print" disabled')}${button('rpt-download',icon('download')+' Muat turun PDF','primary','id="rpt-download" disabled')}</div></div><div id="rpt-preview-pages" class="rpt-preview-pages" aria-live="polite"><p>Menjana pratonton PDF…</p></div>`,'Pratonton RPT','rpt-preview-dialog');
 const dialog=$('#modal'),target=$('#rpt-preview-pages');
 $('#rpt-pdf-scope').addEventListener('change',e=>void previewRpt(+e.target.value));
 try{
  const assets=await loadRptAssets();if(!dialog.open||!target.isConnected)return;
  const result=buildRptDocument(subject,scope,assets);if(!dialog.open||!target.isConnected)return;
  rptResult=result;
  target.innerHTML=result.pages.map((p,i)=>`<div class="rpt-preview-page"><span>Halaman ${i+1} / ${result.pages.length}</span>${p.svg}</div>`).join('');
  $('#rpt-print').disabled=false;$('#rpt-download').disabled=false;
 }catch(e){if(dialog.open&&target.isConnected)target.innerHTML=`<p class="notice warning" role="alert">${esc(e.message||'Pratonton RPT tidak dapat dijana.')}</p>`}
}
function printRpt(){
 if(!rptResult)return;
 $('#print-root').innerHTML=rptResult.pages.map(p=>`<section class="rpt-print-page">${p.svg}</section>`).join('');
 const clear=()=>{$('#print-root').innerHTML=''};
 window.addEventListener('afterprint',clear,{once:true});window.print();
}
function rptGenerate(w){
 const slots=getWeeklySlots(w,state.slots,state.events,rpt).filter(s=>s.kind!=='holiday'&&s.subject===sourceSubject);
 if(!slots.length){toast('Tiada sesi subjek ini dalam jadual minggu tersebut.',true);return}
 modal(`<div class="modal-body rpt-slot-picker">${slots.map(s=>`<div class="rpt-slot-choice"><div><strong>${esc(s.className)} · ${esc(DAYS[s.day])}</strong><small>${esc(dateLabel(s.date,true))} · ${esc(s.start)}–${esc(s.end)}</small></div>${button('rpt-generate-slot',recordBySlot(s)?'Buka RPH':'Sediakan','outline',`data-week="${w}" data-id="${esc(s.id)}"`)}</div>`).join('')}</div>`,`Jana RPH · ${schoolWeekLabel(w)}`);
}
function calendarView(){
 const monthStart=`2027-${String(calendarMonth+1).padStart(2,'0')}-01`,last=new Date(Date.UTC(2027,calendarMonth+1,0)).getUTCDate(),offset=new Date(monthStart+'T12:00Z').getUTCDay();
 const events=state.events.filter(e=>e.start<=`2027-${String(calendarMonth+1).padStart(2,'0')}-${last}`&&e.end>=monthStart).sort((a,b)=>a.start.localeCompare(b.start));
 const e=state.events.find(e=>e.id===editingEvent)||{title:'',start:monthStart,end:monthStart,type:'note'};
 const listed=calendarFilter==='year-holidays'?holidayPosterEvents(state.events):calendarFilter==='holiday'?events.filter(x=>x.type==='holiday'):calendarFilter==='exam'?events.filter(x=>x.type==='exam'):events;
 return head('TAKWIM YIK','Takwim 2027','Cuti dan peperiksaan menentukan sesi yang dijana. PMRU hanya melibatkan Tingkatan 2.')+`<div class="calendar-layout"><section class="panel"><div class="section-head"><h2>${new Intl.DateTimeFormat('ms-MY',{month:'long',year:'numeric'}).format(new Date(2027,calendarMonth,1))}</h2><div class="actions"><button class="icon-btn" data-action="prev-month" aria-label="Bulan sebelumnya" ${calendarMonth===0?'disabled':''}>‹</button><button class="icon-btn" data-action="next-month" aria-label="Bulan seterusnya" ${calendarMonth===11?'disabled':''}>›</button></div></div><div class="calendar-grid">${DAYS.map(d=>`<div class="weekday">${d.slice(0,3)}</div>`).join('')}${'<div class="calendar-empty"></div>'.repeat(offset)}${Array.from({length:last},(_,i)=>{const date=addDays(monthStart,i),ev=activeEvents(date,state.events),type=ev.some(e=>e.type==='holiday')?'holiday':ev.some(e=>e.type==='exam')?'exam':ev.length?'note':'',w=schoolWeekNumber(date),label=[dateLabel(date),w?'Minggu '+w:isSchoolBreakDate(date)?'Cuti persekolahan':'Di luar sesi persekolahan',...ev.map(e=>e.title)].join(' · ');return `<button class="calendar-date ${type}" data-action="calendar-date" data-date="${date}" title="${esc(label)}" aria-label="${esc(label)}"><span class="calendar-date-top"><strong>${i+1}</strong>${w?`<span class="calendar-week-badge" aria-hidden="true">M${w}</span>`:''}</span>${ev.length?`<small>${esc(ev[0].title)}</small>`:''}</button>`}).join('')}</div><div class="legend"><span><i class="holiday"></i>Cuti</span><span><i class="exam"></i>Peperiksaan</span><span><i class="note"></i>Catatan</span><span class="calendar-week-legend"><b class="calendar-week-badge" aria-hidden="true">M1</b>Minggu persekolahan</span></div><p class="hint">${SCHOOL_WEEK_COUNT} minggu persekolahan (KPM Kumpulan A); cuti penggal, pertengahan dan akhir tahun tidak dikira. Tarikh acara mengikut takwim YIK. Jumaat dan Sabtu ialah hujung minggu.</p></section><section class="panel"><h2>${editingEvent?'Sunting acara':'Tambah acara'}</h2><form id="event-form" class="stack"><label>Acara<input name="title" maxlength="140" required value="${esc(e.title)}"></label><label>Jenis<select name="type"><option value="note" ${e.type==='note'?'selected':''}>Catatan / aktiviti</option><option value="holiday" ${e.type==='holiday'?'selected':''}>Cuti — tiada PdP</option><option value="exam" ${e.type==='exam'?'selected':''}>Peperiksaan</option></select></label><div class="form-grid"><label>Mula<input name="start" type="date" min="2027-01-01" max="2027-12-31" required value="${e.start}"></label><label>Tamat<input name="end" type="date" min="2027-01-01" max="2027-12-31" required value="${e.end}"></label></div><button class="btn primary">Simpan acara</button>${editingEvent?button('cancel-event','Batal','outline','type="button"')+button('delete-event','Padam acara','text-btn danger',`type="button" data-id="${editingEvent}"`):''}</form></section></div><section class="panel calendar-events"><div class="section-head"><div><h2>${calendarFilter==='year-holidays'?'Cuti sekolah 2027':'Acara bulan ini'}</h2><p class="hint">Buka poster bagi mana-mana acara cuti untuk pratonton dan muat turun PNG.</p></div></div><div class="choice-tabs calendar-filters" role="group" aria-label="Tapis acara">${[['all','Semua'],['holiday','Cuti bulan ini'],['exam','Peperiksaan'],['year-holidays','Cuti setahun']].map(([id,label])=>`<button type="button" data-action="calendar-filter" data-filter="${id}" aria-pressed="${calendarFilter===id}" class="${calendarFilter===id?'chosen':''}">${label}</button>`).join('')}</div>
 ${listed.map(e=>`<article class="event-row"><span class="event-type">${badge(e.type==='note'?'activity':e.type)}</span><div class="event-info"><strong>${esc(e.title)}</strong><small>${dateLabel(e.start,true)}${e.start===e.end?'':' – '+dateLabel(e.end,true)}</small></div><div class="event-tools">${e.type==='holiday'?button('holiday-poster',`${icon('image')} Poster`,'outline poster-button',`data-id="${esc(e.id)}"`):''}${button('edit-event','Sunting','text-btn',`data-id="${esc(e.id)}"`)}</div></article>`).join('')||'<p class="muted">Tiada acara dalam pilihan ini.</p>'}<p class="hint calendar-source">Sumber takwim awal: Takwim YIK 2027 yang diberikan. Perubahan tarikh dalam tetapan terus digunakan untuk poster.</p></section>`;
}
function classesView(){
 const names=Object.keys(state.settings.classCounts).sort(),name=editingClass||'';
 return `<section class="management-section" id="classes-section"><div class="management-heading"><h2>Kelas</h2><span class="badge">${names.length} kelas</span></div><div class="schedule-layout"><section class="panel"><div class="section-head"><h2>Senarai kelas</h2></div><div class="class-grid">${names.map(c=>`<article class="class-card"><span class="class-symbol">${icon('book')}</span><h3>${esc(c)}</h3><p>${state.settings.classCounts[c]} pelajar · ${state.slots.filter(s=>s.className===c).length} sesi seminggu</p><div class="actions">${button('edit-class','Sunting','outline',`data-name="${esc(c)}"`)}${button('delete-class','Padam','text-btn danger',`data-name="${esc(c)}"`)}</div></article>`).join('')||empty('Belum ada kelas','Tambah kelas pertama menggunakan borang ini.')}</div></section><section class="panel"><h2>${editingClass?'Sunting kelas':'Tambah kelas'}</h2><form id="class-form" class="stack"><label>Nama kelas<input name="name" maxlength="12" value="${esc(name)}" placeholder="Contoh: 1 Amanah" required></label><label>Bilangan pelajar<input name="students" type="number" min="1" max="100" value="${state.settings.classCounts[name]||state.settings.students}" required></label><p class="hint">Perubahan nama turut mengemas kini jadual. Rekod RPH terdahulu kekal seperti disimpan. Bilangan pelajar digunakan dalam ayat impak RPH baharu.</p><button class="btn primary">Simpan kelas</button>${editingClass?button('cancel-class','Batal sunting','outline','type="button"'):''}</form></section></div></section>`;
}
function managementView(){
 return head('PENGURUSAN PENGAJARAN','Jadual Kelas','Urus kelas dan sesi mengajar mingguan dalam satu halaman.',button('jump-schedule','Jadual mengajar','primary')+button('jump-classes','Senarai kelas','outline'))+scheduleView()+classesView();
}
function settingsView(){
 const s=state.settings,classes=Object.keys(s.classCounts).sort();
 return head('RUANG ANDA','Tetapan','Urus butiran guru, bilangan pelajar dan sandaran rekod.')+`<div class="settings-layout"><section class="panel"><h2>Profil pengajaran</h2><form id="settings-form" class="stack"><label>Nama guru<input name="teacher" maxlength="100" value="${esc(s.teacher)}" required></label><label>Sekolah<input name="school" maxlength="180" value="${esc(s.school)}" required></label><div class="form-grid"><label>Bilangan pelajar lalai<input type="number" name="students" min="1" max="100" value="${s.students}" required></label><label>Saiz teks cetakan lalai<select name="fontSize">${[7,7.5,8,8.5,9].map(n=>`<option ${s.fontSize===n?'selected':''}>${n}</option>`).join('')}</select></label></div><h3>Bilangan pelajar mengikut kelas</h3><a class="text-link" href="#schedule">Urus nama dan senarai kelas →</a><div class="form-grid">${classes.map((c,i)=>`<label>${esc(c)}<input type="number" data-class="${esc(c)}" name="class-${i}" min="1" max="100" value="${s.classCounts[c]||s.students}" required></label>`).join('')}</div><p class="hint">Ayat impak lalai: “__ daripada 31 pelajar dapat mencapai objektif pembelajaran.” Bilangan mengikut kelas digunakan pada RPH baharu.</p><button class="btn primary">Simpan tetapan</button></form></section><div><section class="panel backup-panel"><span class="large-icon">${icon('download')}</span><h2>Simpan salinan kerja anda</h2><p>${online?'Rekod, jadual, kelas dan takwim disegerakkan ke Google Sheets Azam. Salinan offline dalam peranti ini membolehkan kerja diteruskan tanpa internet. Eksport sandaran jika diperlukan.':'Rekod disimpan dalam pelayar pada peranti ini. Eksport sandaran sebelum bertukar peranti atau memadam data pelayar.'}</p><div class="backup-stats"><b>${state.records.length}</b><span>rekod RPH dalam simpanan</span></div>${button('export',`${icon('download')} Eksport sandaran JSON`,'primary full')}<label class="btn outline full import-label">${icon('file')} Import sandaran<input type="file" id="import-backup" accept=".json,application/json" hidden></label><p class="hint">Sandaran terakhir: ${state.lastBackup?new Date(state.lastBackup).toLocaleString('ms-MY'):'Belum dieksport'}</p></section><section class="panel"><h2>Format cetakan</h2><div class="format-spec"><span>Lebar petak</span><b>7.6 cm</b><span>Tinggi termasuk kepala</span><b>5.6 cm</b><span>Baris isi</span><b>3 + 4 + 3 + 2</b><span>Kertas / skala</span><b>A4 / 100%</b></div><p class="hint">Sandaran JSON boleh diimport semula.</p>${online?`<div class="stack"><h3>Akaun & storan online</h3>${button('cloud-retry','Segerakkan dari server','outline full')}${hasLegacy()?button('cloud-merge','Import rekod lama peranti','outline full')+button('cloud-legacy-export','Eksport data lama peranti','outline full')+button('cloud-legacy-clear','Padam salinan lama peranti','outline full'):''}${button('cloud-logout','Log keluar','outline full')}</div>`:''}</section></div></div>`;
}
function generate(slot,open=false){
 const existing=recordBySlot(slot);if(existing){if(open)openEditor(existing.id);return false}
 if(slot.kind==='holiday'||!isRphSubject(slot.subject))return false;
 let r=newRecord(slot,state.settings);
 if(slot.kind==='lesson'&&slot.rpt?.standards.length){r=applyStandards(r,slot.rpt,[slot.rpt.standards[0].id]);if(slot.subject==='tatarakyat2')r.activity=activityPreset(r.subject)}
 else if(slot.subject==='tatarakyat2'&&slot.kind==='activity'&&slot.rpt?.review){r.topic=slot.rpt.topics.join('\n');r.objective=slot.rpt.notes[0];r.activity='1. Kuiz imbas kembali.\n2. Latihan berpandu.\n3. Semak jawapan dan rumusan.'}
 else {r.topic=slot.label;r.objective=slot.kind==='exam'?'Pelajar menjawab soalan pentaksiran.':(slot.rpt?.notes[0]||'');r.activity=slot.kind==='exam'?'1. Edarkan kertas soalan.\n2. Pelajar menjawab soalan.\n3. Kumpul skrip jawapan.':'1. Penerangan dan aktiviti berpandu.\n2. Rumusan pembelajaran.'}
 state.records.push(r);persist();if(open)openEditor(r.id);return true;
}
function openEditor(id){editId=id;standardsMode=state.records.find(r=>r.id===id)?.subject==='tatarakyat2'?'week':'sk';standardsGroup='';go('editor');window.scrollTo(0,0)}
function modal(html,title='RPH Azam',className=''){const el=$('#modal');el.className=className;el.innerHTML=`<div class="modal-header"><h2>${esc(title)}</h2><button class="icon-btn" data-action="close-modal" aria-label="Tutup">×</button></div>${html}`;el.showModal();bindActions(el)}
async function openHolidayPoster(id){
 const event=state.events.find(x=>x.id===id&&x.type==='holiday');
 if(!event){toast('Acara cuti tidak ditemui.',true);return}
 modal(`<div class="poster-content"><div class="poster-actions"><div><strong>${esc(event.title)}</strong><small>1080 × 1350 px · PNG · Nisbah 4:5</small></div><div class="actions">${button('poster-share',`${icon('share')} Kongsi`,'outline','id="poster-share" hidden disabled')}${button('poster-download',`${icon('download')} Muat turun`,'primary','id="poster-download" disabled')}</div></div><div id="poster-preview" class="poster-preview" aria-live="polite"><p>Menjana poster…</p></div></div>`,'Pratonton poster cuti','poster-dialog');
 const dialog=$('#modal');
 dialog.addEventListener('close',()=>{if(posterResult){URL.revokeObjectURL(posterResult.url);posterResult=null}},{once:true});
 try{
  const canvas=await generateHolidayPoster(event,state.settings.school),blob=await posterBlob(canvas);
  if(!dialog.open||!dialog.isConnected)return;
  const url=URL.createObjectURL(blob),name=posterFileName(event);
  posterResult={blob,url,name,title:event.title};
  $('#poster-preview').innerHTML=`<img src="${url}" alt="Poster ${esc(event.title)}">`;
  $('#poster-download').disabled=false;
  const file=new File([blob],name,{type:'image/png'});
  if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){const share=$('#poster-share');share.hidden=false;share.disabled=false}
 }catch(e){if(dialog.open&&dialog.isConnected)$('#poster-preview').innerHTML=`<p class="notice warning" role="alert">${esc(e.message||'Poster tidak dapat dijana.')}</p>`}
}
function downloadHolidayPoster(){
 if(!posterResult)return;const a=document.createElement('a');a.href=posterResult.url;a.download=posterResult.name;document.body.append(a);a.click();a.remove();
}
async function shareHolidayPoster(){
 if(!posterResult)return;const file=new File([posterResult.blob],posterResult.name,{type:'image/png'});
 try{await navigator.share({title:posterResult.title,files:[file]})}catch(e){if(e.name!=='AbortError')toast('Tidak dapat berkongsi. Muat turun PNG dahulu.',true)}
}
function selectionRecords(){return state.records.filter(r=>selected.has(r.id)).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start))}
function previewRecords(records){
 if(!records.length){toast('Pilih sekurang-kurangnya satu RPH.',true);return}
 modal(`<div class="modal-body"><p>Setiap petak berukuran <b>7.6 × 5.6 cm</b>, termasuk kepala. Cetak A4 pada skala <b>100% / Actual size</b>.</p><div class="preview-list">${records.map(r=>`<div><p class="hint">${dateLabel(r.date,true)} · ${esc(r.className)} ${badge(r.status)}</p>${cardSvg(r)}</div>`).join('')}</div><div class="actions">${button('print-selected',`${icon('print')} Cetak`,'primary')}${button('pdf-selected',`${icon('download')} Muat turun PDF`,'outline')}</div></div>`);
}
function manualForm(source=null){
 const date=source?.date||weekStart(week),subject=source?.subject||'sains1';
 modal(`<form id="manual-form" class="modal-body stack"><h3>${source?'Salin RPH ke sesi lain':'RPH manual'}</h3><input type="hidden" name="source" value="${source?.id||''}"><label>Subjek<select name="subject" ${source?'disabled':''}>${subjectOptions(subject)}</select></label><div class="form-grid"><label>Kelas<input name="className" list="class-options" required maxlength="12" value="${esc(source?.className||'1A')}"></label><label>Tarikh<input name="date" type="date" required min="2027-01-01" max="2027-12-31" value="${date}"></label><label>Mula<input name="start" type="time" required value="${source?.start||'09:00'}"></label><label>Tamat<input name="end" type="time" required value="${source?.end||'10:00'}"></label></div><button class="btn primary" type="submit">${source?'Salin sebagai draf':'Cipta draf'}</button></form>`);
 $('#manual-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),date=f.get('date'),w=Math.min(48,Math.max(1,weekOf(date))),className=f.get('className').trim();if(!className||f.get('start')>=f.get('end')){toast('Semak kelas dan masa mula/tamat.',true);return}let r=newRecord({id:null,subject:source?.subject||f.get('subject'),className,date,start:f.get('start'),end:f.get('end'),week:w,kind:'lesson'},state.settings);if(source)r={...r,subject:source.subject,rptWeek:source.rptWeek,selected:[...source.selected],topic:source.topic,objective:source.objective,activity:source.activity,kind:source.kind};state.records.push(r);persist();$('#modal').close();openEditor(r.id)});
}
function completeRecord(r){
 if(!fontsReady)throw Error('Fon cetakan belum siap. Tunggu sebentar dan cuba semula.');
 if(!r.className.trim()||!r.date||r.start>=r.end||r.students<1||r.students>100||!r.topic.trim()||!r.objective.trim()||!r.activity.trim()||!r.impact.trim())throw Error('Lengkapkan butiran, topik, objektif/SP, aktiviti dan impak dahulu.');
 const issues=layout(r).errors;if(issues.length)throw Error(issues.join(' '));
 const row=sourceRow(r),standards=standardCatalog(rpt.find(s=>s.id===r.subject)).filter(s=>r.selected.includes(s.id));
 if(r.kind==='lesson'&&row?.standards.length&&!standards.length)throw Error('Pilih sekurang-kurangnya satu SP daripada RPT.');
 for(const s of standards){if(!r.topic.includes(s.skCode)||!r.objective.includes(s.code))throw Error(`Kekalkan nombor SK ${s.skCode} dan SP ${s.code} dalam isi cetakan.`)}
 r.status='complete';r.updatedAt=new Date().toISOString();if(persist()){render();toast('RPH lengkap dan sedia dicetak.');}
}
function saveEditorChange(r,field,value){
 r[field]=value;r.status='draft';r.updatedAt=new Date().toISOString();persist();
 const el=document.querySelector(`[data-field="${field}"]`);if(el)el.value=value;
 const indicator=$('#save-indicator');if(indicator)indicator.innerHTML=badge('draft');
 updatePreview();
}
function selectStandards(ids,focusId){
 const index=state.records.findIndex(x=>x.id===editId),r=state.records[index];
 const next=applyCatalogStandards(r,standardCatalog(rpt.find(s=>s.id===r.subject)),ids);
 next.kind='lesson';next.status='draft';next.updatedAt=new Date().toISOString();state.records[index]=next;
 const scroll=$('.standards-list')?.scrollTop||0;persist();render();
 if($('.standards-list'))$('.standards-list').scrollTop=scroll;
 if(focusId)document.querySelector(`[name="standard"][value="${CSS.escape(focusId)}"]`)?.focus({preventScroll:true});
}
function closeMobileMenu(){mobileMenuOpen=false;$('.sidebar')?.classList.remove('menu-open');$('.mobile-more')?.setAttribute('aria-expanded','false')}
function scrollToSection(id){document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'})}
function bindActions(root=document){root.querySelectorAll('[data-action]').forEach(btn=>{if(btn.dataset.bound)return;btn.dataset.bound='1';btn.addEventListener('click',()=>{try{action(btn.dataset.action,btn.dataset)}catch(e){toast(e.message,true)}})})}
function action(name,d){
 const r=state.records.find(r=>r.id===editId);
 switch(name){
  case 'cloud-details':showCloudDetails();break;
  case 'cloud-backup':cloudBackup();break;
  case 'cloud-retry':if($('#cloud-detail-text'))$('#modal').close();if(cloudStatus==='auth')reauthCloud();else if(cloudStatus==='conflict')void cloudReload();else void syncCloud(true);break;
  case 'cloud-discard':void discardCloud();break;
  case 'cloud-merge':mergeLegacy();break;
  case 'cloud-merge-confirm':{const old=safeLegacy();if(old){const add=old.records.filter(r=>!state.records.some(x=>x.id===r.id||r.slotId&&x.slotId===r.slotId&&x.date===r.date));state.records.push(...add);persist();render();toast(add.length+' rekod lama digabungkan.')}break}
  case 'cloud-legacy-export':{const old=safeLegacy();downloadJson(old?{app:'rph-azam',version:1,state:old}:{raw:localStorage.getItem(KEY)},'RPH-Azam-data-peranti-lama.json');break}
  case 'cloud-legacy-clear':if(cloudQueue.busy){toast('Tunggu sehingga data server disimpan.',true);break}modal(`<div class="modal-body"><p>Pastikan semua data lama telah dipindahkan. Eksport salinan sebelum memadam data peranti. Data server tidak akan dipadam.</p>${button('cloud-legacy-export','Eksport salinan lama','outline')}${button('cloud-legacy-clear-confirm','Padam salinan lama','danger-btn')}</div>`,'Padam salinan lama?');break;
  case 'cloud-legacy-clear-confirm':localStorage.removeItem(KEY);render();toast('Salinan lama peranti dipadam.');break;
  case 'cloud-logout':void logoutCloud();break;
  case 'toggle-menu':{mobileMenuOpen=!mobileMenuOpen;const menu=$('.sidebar');menu.classList.toggle('menu-open',mobileMenuOpen);$('.mobile-more').setAttribute('aria-expanded',String(mobileMenuOpen));break}
  case 'jump-classes':scrollToSection('classes-section');break;
  case 'jump-schedule':scrollToSection('schedule-section');break;
  case 'standard-mode':standardsMode=d.mode;standardsGroup='';render();break;
  case 'clear-standards':selectStandards([]);break;
  case 'remove-standard':selectStandards(r.selected.filter(id=>id!==d.id));break;
  case 'activity-preset':saveEditorChange(r,'activity',activityPreset(r.subject));break;
  case 'clear-activity':saveEditorChange(r,'activity','');break;
  case 'nav-generate':go('generate');break;
  case 'rpt-current':sourceWeek=weekOf(malaysiaDate());sourceQuery='';render();break;
  case 'rpt-preview':void previewRpt();break;
  case 'rpt-print':printRpt();break;
  case 'rpt-download':if(rptResult)rptResult.doc.save(rptResult.filename);break;
  case 'rpt-generate':rptGenerate(+d.week);break;
  case 'rpt-generate-slot':{const slot=getWeeklySlots(+d.week,state.slots,state.events,rpt).find(s=>s.id===d.id&&s.subject===sourceSubject&&s.kind!=='holiday');if(slot){$('#modal').close();generate(slot,true)}break}
  case 'view-current-week':week=+d.week;go('generate');break;
  case 'nav-posters':calendarFilter='year-holidays';go('calendar');break;
  case 'home-calendar':calendarMonth=+d.month;calendarFilter='all';go('calendar');break;
  case 'back-records':go('records');break;
  case 'prev-week':week=Math.max(1,week-1);render();break;
  case 'next-week':week=Math.min(48,week+1);render();break;
  case 'generate-one':generate(weekly().find(s=>s.id===d.id),true);break;
  case 'generate-day':case 'generate-week':{let n=0;for(const s of weekly().filter(s=>name==='generate-week'||s.day===+d.day))if(generate(s))n++;render();toast(n?`${n} draf disediakan. Semak SP dan isi sebelum cetak.`:'Tiada draf baharu. Sesi telah dijana atau merupakan cuti.');break}
  case 'manual':manualForm();break;
  case 'edit':openEditor(d.id);break;
  case 'copy':manualForm(state.records.find(r=>r.id===d.id));break;
  case 'delete':modal(`<div class="modal-body"><p>Padam rekod RPH ini? ${online?'Rekod turut dipadam pada server dan semua peranti selepas disegerakkan.':'Tindakan ini hanya memadam rekod pada peranti ini.'}</p>${button('confirm-delete','Padam rekod','danger-btn',`data-id="${d.id}"`)}</div>`);break;
  case 'confirm-delete':state.records=state.records.filter(r=>r.id!==d.id);selected.delete(d.id);persist();render();toast('Rekod dipadam.');break;
  case 'complete':completeRecord(r);break;
  case 'save-draft':r.status='draft';if(persist()){render();toast(online?'Draf dikemas kini. Semak status server.':'Draf disimpan.')}break;
  case 'reset-impact':r.impact=defaultImpact(r.students);r.status='draft';persist();render();break;
  case 'pdf-one':downloadPdf([r]);break;
  case 'print-one':showPrint([r]);break;
  case 'pdf-selected':downloadPdf(selectionRecords());break;
  case 'print-selected':$('#modal')?.close();showPrint(selectionRecords());break;
  case 'preview-selected':previewRecords(selectionRecords());break;
  case 'close-modal':$('#modal').close();break;
  case 'edit-slot':editingSlot=d.id;render();scrollToSection('slot-form');break;
  case 'cancel-slot':editingSlot=null;render();break;
  case 'delete-slot':modal(`<div class="modal-body"><p>Padam sesi jadual ini? RPH yang telah disimpan kekal dalam rekod.</p>${button('confirm-delete-slot','Padam sesi','danger-btn',`data-id="${d.id}"`)}</div>`);break;
  case 'confirm-delete-slot':state.slots=state.slots.filter(s=>s.id!==d.id);editingSlot=null;persist();render();break;
  case 'calendar-filter':calendarFilter=d.filter;render();break;
  case 'holiday-poster':void openHolidayPoster(d.id);break;
  case 'poster-download':downloadHolidayPoster();break;
  case 'poster-share':void shareHolidayPoster();break;
  case 'prev-month':calendarMonth=Math.max(0,calendarMonth-1);if(calendarFilter==='year-holidays')calendarFilter='all';render();break;
  case 'next-month':calendarMonth=Math.min(11,calendarMonth+1);if(calendarFilter==='year-holidays')calendarFilter='all';render();break;
  case 'calendar-date':{const w=weekOf(d.date);if(w<1||w>48){toast('Tarikh ini di luar sesi persekolahan 2027.');break}week=w;go('generate');break}
  case 'edit-class':editingClass=d.name;render();scrollToSection('class-form');break;
  case 'cancel-class':editingClass=null;render();break;
  case 'delete-class':if(state.slots.some(s=>s.className===d.name))throw Error('Kelas masih digunakan dalam jadual. Tukar atau padam sesi kelas tersebut dahulu.');modal(`<div class="modal-body"><p>Padam kelas <b>${esc(d.name)}</b> daripada senarai? Rekod RPH terdahulu dikekalkan.</p>${button('confirm-delete-class','Padam kelas','danger-btn',`data-name="${esc(d.name)}"`)}</div>`);break;
  case 'confirm-delete-class':removeClass(state,d.name);editingClass=null;persist();render();toast('Kelas dipadam daripada senarai.');break;
  case 'edit-event':editingEvent=d.id;render();scrollToSection('event-form');break;
  case 'cancel-event':editingEvent=null;render();break;
  case 'delete-event':modal(`<div class="modal-body"><p>Padam acara takwim ini? Penjanaan sesi akan menggunakan takwim yang dikemas kini.</p>${button('confirm-delete-event','Padam acara','danger-btn',`data-id="${d.id}"`)}</div>`);break;
  case 'confirm-delete-event':state.events=state.events.filter(e=>e.id!==d.id);editingEvent=null;persist();render();break;
  case 'export':state.lastBackup=new Date().toISOString();downloadJson({app:'rph-azam',version:1,exportedAt:state.lastBackup,state},`RPH-Azam-sandaran-${state.lastBackup.slice(0,10)}.json`);persist();render();toast('Sandaran dimuat turun.');break;
  case 'confirm-import':if(backupPending){downloadJson({app:'rph-azam',version:1,state},'RPH-Azam-sebelum-import.json');state=backupPending;backupPending=null;migrateOpeningHoliday(state);migratePmruCalendar(state);migrateTimetable2027(state);selected.clear();if(persist()){render();toast('Sandaran dipulihkan. Salinan sebelum import turut dimuat turun.')}}break;
 }
}
function bind(){
 bindActions();
 $('#global-search-form')?.addEventListener('submit',e=>{e.preventDefault();recordFilter={query:$('#global-search').value.trim(),subject:'',status:''};go('records');});
 document.querySelectorAll('.nav-item[href]').forEach(a=>a.addEventListener('click',closeMobileMenu));
 $('.workspace')?.addEventListener('click',()=>{if(mobileMenuOpen)closeMobileMenu()});
 $('#class-form')?.addEventListener('submit',e=>{e.preventDefault();try{const f=new FormData(e.target);saveClass(state,editingClass,f.get('name'),+f.get('students'));editingClass=null;persist();render();toast(online?'Kelas dikemas kini.':'Kelas disimpan.');}catch(error){toast(error.message,true)}});
 $('#week')?.addEventListener('change',e=>{week=+e.target.value;render()});
 $('#filter-subject')?.addEventListener('change',e=>{recordFilter.subject=e.target.value;render()});
 $('#filter-status')?.addEventListener('change',e=>{recordFilter.status=e.target.value;render()});
 $('#search-records')?.addEventListener('input',e=>{const at=e.target.selectionStart;recordFilter.query=e.target.value;render();$('#search-records').focus();$('#search-records').setSelectionRange(at,at)});
 document.querySelectorAll('.select-record').forEach(el=>el.addEventListener('change',()=>{el.checked?selected.add(el.value):selected.delete(el.value);render()}));
 $('#select-all')?.addEventListener('change',e=>{filteredRecords().forEach(r=>e.target.checked?selected.add(r.id):selected.delete(r.id));render()});
 $('#source-subject')?.addEventListener('change',e=>{sourceSubject=e.target.value;sourceQuery='';render()});
 $('#source-week')?.addEventListener('change',e=>{sourceWeek=+e.target.value;sourceQuery='';render()});
 $('#source-search')?.addEventListener('input',e=>{sourceQuery=e.target.value;updateRptSearch()});
 document.querySelectorAll('[data-field]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
  const r=state.records.find(r=>r.id===editId),f=el.dataset.field;
  r[f]=['students','rptWeek','fontSize'].includes(f)?+el.value:el.value;r.status='draft';r.updatedAt=new Date().toISOString();
  if(f==='className'&&Object.hasOwn(state.settings.classCounts,r.className)){const old=defaultImpact(r.students);r.students=state.settings.classCounts[r.className];document.querySelector('[data-field="students"]').value=r.students;if(r.impact===old){r.impact=defaultImpact(r.students);document.querySelector('[data-field="impact"]').value=r.impact}}
  if(f==='students'){r.impact=defaultImpact(r.students||31);document.querySelector('[data-field="impact"]').value=r.impact}
  if(f==='date'&&el.value)r.week=weekOf(el.value);
  if(f==='subject'){standardsGroup='';r.selected=[];r.topic='';r.objective='';r.kind=sourceRow(r)?.kind||'activity'}
  if(persist()&&$('#save-indicator'))$('#save-indicator').innerHTML=badge('draft');
  if(f==='subject'||f==='rptWeek')render();else updatePreview();
 }));
 $('#standard-group')?.addEventListener('change',e=>{standardsGroup=e.target.value;render();$('#standard-group')?.focus({preventScroll:true})});
 $('#activity-choice')?.addEventListener('change',e=>{const r=state.records.find(x=>x.id===editId);if(e.target.value){saveEditorChange(r,'activity',appendActivity(r.activity,e.target.value));e.target.value=''}});
 document.querySelectorAll('[name="standard"]').forEach(el=>el.addEventListener('change',()=>{
  const r=state.records.find(x=>x.id===editId),ids=new Set(r.selected);
  el.checked?ids.add(el.value):ids.delete(el.value);
  selectStandards([...ids],el.value);
 }));
 $('#slot-form')?.addEventListener('submit',e=>{
  e.preventDefault();const f=new FormData(e.target),s={id:editingSlot||crypto.randomUUID(),day:+f.get('day'),subject:f.get('subject'),className:f.get('className').trim(),start:f.get('start'),end:f.get('end')},error=validateSlot(s,state.slots);
  if(error){toast(error,true);return}state.slots=state.slots.filter(v=>v.id!==s.id);state.slots.push(s);if(!Object.hasOwn(state.settings.classCounts,s.className))Object.defineProperty(state.settings.classCounts,s.className,{value:state.settings.students,writable:true,enumerable:true,configurable:true});editingSlot=null;persist();render();toast(online?'Jadual dikemas kini.':'Jadual disimpan.');
 });
 $('#event-form')?.addEventListener('submit',e=>{
  e.preventDefault();const f=new FormData(e.target),v={id:editingEvent||crypto.randomUUID(),title:f.get('title').trim(),type:f.get('type'),start:f.get('start'),end:f.get('end'),source:'Tetapan sekolah'};
  const old=state.events.find(x=>x.id===v.id);if(v.type==='exam'&&old?.targetLevel)v.targetLevel=old.targetLevel;
  if(!v.title||v.end<v.start){toast('Semak tajuk dan julat tarikh.',true);return}state.events=state.events.filter(e=>e.id!==v.id);state.events.push(v);editingEvent=null;persist();render();toast(online?'Takwim dikemas kini.':'Takwim disimpan.');
 });
 $('#settings-form')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);state.settings={...state.settings,teacher:f.get('teacher').trim(),school:f.get('school').trim(),students:+f.get('students'),fontSize:+f.get('fontSize')};e.target.querySelectorAll('[data-class]').forEach(el=>state.settings.classCounts[el.dataset.class]=+el.value);persist();toast(online?'Tetapan dikemas kini. Rekod sedia ada dikekalkan.':'Tetapan disimpan. Rekod sedia ada dikekalkan.');render()});
 $('#import-backup')?.addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>20*1024*1024)throw Error('Fail melebihi 20 MB.');backupPending=validateBackup(JSON.parse(await file.text()));modal(`<div class="modal-body"><h3>Pulihkan sandaran?</h3><p>Fail mengandungi <b>${backupPending.records.length} RPH</b>, ${backupPending.slots.length} sesi dan ${backupPending.events.length} acara. Ia akan menggantikan ${online?'data dalam server Azam':'simpanan pada pelayar ini'}.</p><p>Salinan data semasa akan dimuat turun sebelum import.</p>${button('confirm-import','Pulihkan sandaran','primary')}</div>`)}catch(e){toast(e.message,true)}});
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobileMenuOpen)closeMobileMenu()});
window.addEventListener('hashchange',()=>{if(online&&!cloudReady)return;const next=location.hash.slice(1)||'home';screen=pageFor(next);mobileMenuOpen=false;render();window.scrollTo(0,0)});
// Refresh the dashboard when a new day starts, even if it stays open overnight.
function refreshDashboardDate(){
 if(state&&(!online||cloudReady)&&screen==='home'&&homeRenderedDate&&homeRenderedDate!==malaysiaDate()&&!$('#modal')?.open)render();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDashboardDate()});
setInterval(refreshDashboardDate,60000);
window.addEventListener('storage',e=>{if(!online&&e.key===KEY){toast('Rekod berubah dalam tab lain. Muat semula halaman sebelum menyunting.',true)}});
window.addEventListener('beforeunload',e=>{if(online&&cloudQueue?.busy&&(cloudQueue.cachePending||cloudQueue.cacheError||!cloudJournal?.loaded)){e.preventDefault();e.returnValue='';}});
window.addEventListener('offline',()=>{if(online&&cloudReady&&!['auth','conflict','error'].includes(cloudStatus))notifyCloud('offline')});
window.addEventListener('online',()=>{if(online&&cloudReady)void syncCloud()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncCloud()});
window.addEventListener('focus',()=>{if(online&&cloudReady)void syncCloud()});
// Retry undelivered edits even when Wi-Fi is connected but the server is temporarily unreachable.
setInterval(()=>{if(!document.hidden&&cloudReady&&(cloudQueue?.busy||cloudStatus==='offline'))void syncCloud()},15000);
setInterval(()=>{if(!document.hidden&&cloudReady&&!cloudQueue?.busy)void syncCloud()},45000);
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline shell:',e.message));
if(online)startOnline();else try{
 state=loadState();applyDataUpdates();screen=pageFor(location.hash.slice(1)||'home');if(screen==='editor')screen='records';render();
 initPrint().then(()=>{fontsReady=true;if(screen==='editor')updatePreview();else if(screen==='home')render()}).catch(e=>toast(e.message,true));
}catch(e){$('#app').innerHTML=`<main class="recovery"><h1>Simpanan perlu dipulihkan</h1><p>${esc(e.message)}</p><button id="recover-download" class="btn primary">Muat turun data asal</button><p>Selepas menyimpan salinan, hubungi pembangun untuk pemulihan. Data asal tidak dipadam.</p></main>`;$('#recover-download').onclick=()=>downloadJson({raw:localStorage.getItem(KEY)},'RPH-Azam-data-asal.json')}

