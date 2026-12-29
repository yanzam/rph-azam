import {jsPDF} from 'jspdf';
import {SUBJECT_NAMES} from './core.js';
import {schoolWeekForSlot,schoolWeekLabel} from './calendar.js';

// A4 portrait layout adapted from the four supplied MTAQ RPT documents.
// One page model controls PDF, responsive preview and paper printing.
const W=210,H=297,M=13.5,CW=183,TEAL='#144955',INK='#171717',GRID='#a6bdc2';
const WIDTHS=[21.5,38,86.5,37],TOP=28,BOTTOM=284,HEAD=11.3;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const base64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const url=path=>new URL(path,document.baseURI).href;
let assetsPromise;
export function loadRptAssets(){
 if(!assetsPromise)assetsPromise=(async()=>{
  const files=['fonts/RptSerif-Regular.ttf','fonts/RptSerif-Bold.ttf','brand/mtaq-banner.png'];
  const data=await Promise.all(files.map(async f=>{const r=await fetch(url(f));if(!r.ok)throw Error('Fail template RPT tidak dapat dimuatkan.');return new Uint8Array(await r.arrayBuffer())}));
  await Promise.all([['400',files[0]],['700',files[1]]].map(async ([weight,file])=>{
   const face=new FontFace('RptSerif',`url(${url(file)})`,{weight});document.fonts.add(await face.load());
  }));
  return {regular:base64(data[0]),bold:base64(data[1]),banner:'data:image/png;base64,'+base64(data[2])};
 })().catch(e=>{assetsPromise=null;throw e});
 return assetsPromise;
}
function makeDoc(assets){
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 for(const [style,b64] of [['normal',assets.regular],['bold',assets.bold]]){
  const name='RptSerif-'+style+'.ttf';doc.addFileToVFS(name,b64);doc.addFont(name,'RptSerif',style);
 }
 return doc;
}
export function rptNotes(subject,row){
 if(subject.id!=='tatarakyat2')return row.notes;
 return [...row.standards.map(s=>`${s.code} ${s.text}`),...row.notes.filter(n=>!row.standards.some(s=>s.text===n))];
}
export function rptExtraNotes(subject,row){
 if(subject.id==='tatarakyat2')return row.notes.filter(n=>!row.standards.some(s=>s.text===n));
 const norm=s=>String(s).trim().replace(/\s+/g,' ');
 return row.notes.filter(n=>!row.standards.some(s=>norm(n.replace(/^\s*[\d.]+\s+/,'').replace(/^\s*\(\s*([IVX]+)\s*\)\s*/, '($1) '))===norm(s.text)||norm(n)===norm(s.code+' '+s.text)));
}
export function filterRptWeeks(subject,week=0,query=''){
 const q=query.trim().toLocaleLowerCase('ms-MY'),num=q.match(/^(?:minggu\s*|m\s*)(\d{1,2})$/);
 return subject.weeks.filter(r=>(!week||r.week===+week)&&(!q||(num?+num[1]===schoolWeekForSlot(r.week):[schoolWeekLabel(r.week),schoolWeekLabel(r.week,true),r.dateLabel,...r.topics,...r.notes,r.calendarNote,...r.standards.flatMap(s=>[s.skCode,s.skText,s.code,s.text])].join(' ').toLocaleLowerCase('ms-MY').includes(q))));
}
export function buildRptDocument(subject,week,assets){
 const doc=makeDoc(assets),rows=filterRptWeeks(subject,week),name=SUBJECT_NAMES[subject.id],pages=[];
 if(!rows.length)throw Error('Minggu RPT tidak ditemui.');
 let page;
 const newPage=()=>{page={ops:[],weeks:[]};pages.push(page)};
 const rect=(x,y,w,h,fill,stroke)=>page.ops.push({type:'rect',x,y,w,h,fill,stroke});
 const line=(x,y,x2,y2,color=GRID,width=.18)=>page.ops.push({type:'line',x,y,x2,y2,color,width});
 const font=(size,bold=false,family='RptSerif')=>{doc.setFont(family,bold?'bold':'normal');doc.setFontSize(size)};
 const txt=(text,x,y,size=10,bold=false,color=INK,align='left',family='RptSerif')=>{
  if(!text)return;font(size,bold,family);page.ops.push({type:'text',text,x,y,size,bold,color,align,family,length:doc.getTextWidth(text)});
 };
 const wrap=(value,width,size=10,bold=false,family='RptSerif')=>{
  font(size,bold,family);return String(value??'').split('\n').flatMap(v=>v?doc.splitTextToSize(v,width):['']);
 };
 const banner=()=>{
  // Existing school banner image belongs to the supplied project.
  page.ops.push({type:'image',x:51,y:3.8,w:108,h:27,src:assets.banner});line(M,31.6,W-M,31.6,TEAL,.22);
 };
 const footer=()=>txt(`RPT ${name} 2027  —  MTAQ  —  Halaman ${pages.length}`,W/2,291.7,8,false,'#657480','center');
 const cover=()=>{
  newPage();banner();
  txt('RPT',105,74,72,true,TEAL,'center','helvetica');
  txt('RANCANGAN PENGAJARAN TAHUNAN',105,89,20,true,TEAL,'center','helvetica');
  txt(name.toUpperCase(),105,110,28,true,'#173a40','center');
  const curriculum=subject.curriculum==='KP2027'?'KURIKULUM PERSEKOLAHAN 2027 (KP2027)':subject.curriculum==='KSSM'?'KURIKULUM STANDARD SEKOLAH MENENGAH (KSSM)':'SUKATAN TATARAKYAT TINGKATAN 2';
  txt(curriculum,105,123,13,true,TEAL,'center');txt('MAAHAD TAHFIZ AL-QURAN WAL QIRAAT PULAI CHONDONG',105,131,11,true,INK,'center');
  txt('SESI AKADEMIK 2027',105,145,20,true,'#c55400','center');
  if(week)txt(`${schoolWeekLabel(week).toUpperCase()}  ·  ${rows[0].dateLabel}`,105,154,12,true,TEAL,'center');
  if(subject.codeNote){txt(`Jadual: ${subject.scheduleDay} (30 minit seminggu)`,105,164,10,true,TEAL,'center');wrap(subject.codeNote,170,9).forEach((t,i)=>txt(t,105,169+i*4,9,false,'#657480','center'));txt('PPT: Bab 1–6 (ms. 1–35)  ·  PAT: Bab 7–12 (ms. 36–139)',105,181,9,false,INK,'center')}
  txt('Pengesahan',105,188,11,true,TEAL,'center');
  ['Disediakan oleh','Disemak oleh','Disahkan oleh'].forEach((role,i)=>{
   const x=44+61*i;txt(role,x,196,10,true,INK,'center');line(x-26,224,x+26,224,INK,.14);txt(['Guru mata pelajaran','Ketua panitia','Pengetua / pentadbir'][i],x,228,10,false,INK,'center');
  });footer();
 };
 let y;
 const tablePage=()=>{newPage();
  // Compact repeating school header so more complete weekly rows fit on each A4 page.
  page.ops.push({type:'image',x:51,y:3.8,w:108,h:24,src:assets.banner});line(M,28,W-M,28,TEAL,.22);
  txt(week?`RANCANGAN MINGGUAN 2027 · ${schoolWeekLabel(week).toUpperCase()}`:'RANCANGAN MINGGUAN 2027',M,34,15,true,TEAL,'left','helvetica');
  y=38;let x=M;const headings=[['MINGGU /','TARIKH'],['KANDUNGAN','PEMBELAJARAN'],['STANDARD PEMBELAJARAN (RINGKASAN)'],['CATATAN','TAKWIM YIK']];
  headings.forEach((t,i)=>{rect(x,y,WIDTHS[i],HEAD,TEAL,GRID);t.forEach((v,j)=>txt(v,x+WIDTHS[i]/2,y+(t.length===1?6.9:4.4+j*4),9.2,true,'#ffffff','center'));x+=WIDTHS[i]});y+=HEAD;
  footer();
 };
 const size=10,leading=3.75,pad=1.45;
 const cellLines=(values,w,bold)=>values.flatMap(value=>wrap(value,w-pad*2,size,bold));
 cover();tablePage();
 for(const row of rows){
  const dateParts=row.dateLabel.split(/\s+[–—-]\s+/);
  const dates=dateParts.length===2?[dateParts[0]+' –',dateParts[1]]:[row.dateLabel];
  const ordered=[cellLines([schoolWeekLabel(row.week,true),...dates],WIDTHS[0],true),cellLines(row.topics,WIDTHS[1],true),cellLines(rptNotes(subject,row),WIDTHS[2],false),cellLines([row.calendarNote||'—',...(row.teachingDate&&row.kind!=='holiday'&&row.kind!=='exam'?[`PdP: ${row.teachingDate.split('-').reverse().join('/')}`]:[])],WIDTHS[3],false)];
  const rowH=Math.max(...ordered.map(l=>l.length))*leading+pad*2;
  if(rowH>BOTTOM-(38+HEAD))throw Error('Kandungan minggu terlalu panjang untuk satu halaman.');
  if(y+rowH>BOTTOM)tablePage();
  page.weeks.push(row.week);
  let x=M;ordered.forEach((lines,i)=>{
   const fill=row.kind==='holiday'?'#fdf0d3':row.kind==='exam'?'#deebef':row.kind==='orientation'?'#edf1ee':row.review?'#e5f1ec':i===0?'#f1f6f5':'#ffffff';
   rect(x,y,WIDTHS[i],rowH,fill,GRID);
   lines.forEach((t,j)=>txt(t,x+pad,y+pad+2.9+j*leading,size,i<2,INK));x+=WIDTHS[i];
  });
  y+=rowH;
 }
 // Render the exact same measured primitives into PDF and SVG. No native PDF
 // iframe dependency, so iPhone users can scroll the complete preview.
 doc.setProperties({title:`RPT ${name} 2027${week?' - '+schoolWeekLabel(week):''}`,subject:'Rancangan Pengajaran Tahunan MTAQ'});
 pages.forEach((p,i)=>{
  if(i)doc.addPage();
  for(const o of p.ops){
   if(o.type==='rect'){doc.setFillColor(...rgb(o.fill));doc.setDrawColor(...rgb(o.stroke));doc.setLineWidth(.16);doc.rect(o.x,o.y,o.w,o.h,'FD')}
   if(o.type==='line'){doc.setDrawColor(...rgb(o.color));doc.setLineWidth(o.width);doc.line(o.x,o.y,o.x2,o.y2)}
   if(o.type==='text'){font(o.size,o.bold,o.family);doc.setTextColor(...rgb(o.color));doc.text(o.text,o.x,o.y,{align:o.align})}
   if(o.type==='image')doc.addImage(o.src,'PNG',o.x,o.y,o.w,o.h,'rpt-banner');
  }
 });
 const svg=p=>`<svg class="rpt-paper" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" role="img" aria-label="Halaman ${pages.indexOf(p)+1}"><rect width="210" height="297" fill="white"/>${p.ops.map(o=>{
  if(o.type==='rect')return `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="${o.fill}" stroke="${o.stroke}" stroke-width=".16"/>`;
  if(o.type==='line')return `<line x1="${o.x}" y1="${o.y}" x2="${o.x2}" y2="${o.y2}" stroke="${o.color}" stroke-width="${o.width}"/>`;
  if(o.type==='image')return `<image href="${o.src}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="none"/>`;
  return `<text x="${o.x}" y="${o.y}" font-family="${o.family==='helvetica'?'Arial, sans-serif':'RptSerif, Georgia, serif'}" font-size="${o.size*25.4/72}" font-weight="${o.bold?'700':'400'}" fill="${o.color}" text-anchor="${o.align==='center'?'middle':'start'}" textLength="${o.length}" lengthAdjust="spacingAndGlyphs">${esc(o.text)}</text>`;
 }).join('')}</svg>`;
 return {doc,pages:pages.map(p=>({weeks:p.weeks,svg:svg(p)})),filename:`RPT-${name.replace(/\s+/g,'-')}-2027${week?'-'+(schoolWeekForSlot(week)===null?'Cuti-'+rows[0].start:schoolWeekLabel(week,true)):''}.pdf`};
}
