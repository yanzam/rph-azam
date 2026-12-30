import {jsPDF} from 'jspdf';
import {dateLabel, SUBJECT_NAMES} from './core.js';

export const CARD = Object.freeze({width:76,height:56,header:4.3,body:51.7,rows:Object.freeze([3,4,3,2])});
export const CARD_ROWS=CARD.rows.reduce((a,b)=>a+b,0);
export const PAGE=Object.freeze({perPage:8,columns:2,x:23,y:23,xStep:86,yStep:67});
const ROW=CARD.body/CARD_ROWS,BODY_BOTTOM=1.1,STROKE=.13;
const HEADER_MAX=8.2,HEADER_MIN=6.3,HEADER_PAD=1.3,HEADER_GAP=1.3,HEADER_BASELINE=3.05;
let measureDoc;
export function configurePrintFont(bytes) {
 if(measureDoc)return;
 let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 const base64=btoa(binary);
 jsPDF.API.events.push(['addFonts',function(){this.addFileToVFS('NotoSans.ttf',base64);this.addFont('NotoSans.ttf','NotoSans','normal')}]);
 measureDoc=new jsPDF({unit:'mm'});measureDoc.setFont('NotoSans');
}
export async function initPrint() {
 const url=new URL('fonts/NotoSans-Regular.ttf',document.baseURI).href;
 const response=await fetch(url);
 if(!response.ok)throw Error('Fon cetakan gagal dimuatkan. Muat semula halaman.');
 configurePrintFont(new Uint8Array(await response.arrayBuffer()));
 const face=new FontFace('RphPrint',`url(${url})`);
 document.fonts.add(await face.load());
}
export const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function wrapText(text,size=8,width=CARD.width-4) {
 if(!measureDoc) return ['Fon sedang dimuatkan…'];
 measureDoc.setFontSize(size);
 return String(text).replace(/\r/g,'').split('\n').flatMap(line=>line.trim()?measureDoc.splitTextToSize(line,width):['']);
}
export function layout(record) {
 const size=record.fontSize||8;
 const fields=['topic','objective','activity','impact'];
 const labels=['Topik / SK','Objektif / SP','Aktiviti / strategi','Impak / penilaian'];
 const sections=fields.map((field,i)=>({field,label:labels[i],limit:CARD.rows[i],lines:wrapText(record[field],size),start:CARD.rows.slice(0,i).reduce((a,b)=>a+b,0)}));
 const errors=sections.filter(s=>s.lines.length>s.limit).map(s=>`${s.label}: ${s.lines.length} baris, ruang ${s.limit} baris.`);
 const short={sains1:'Sains',sains3:'Sains',matematik1:'Matematik',sejarah2:'Sejarah',tatarakyat2:'Tatarakyat'}[record.subject]||'';
 const header=[`Kelas: ${record.className}`,`M/pelajaran: ${short}`,`Masa: ${record.start}–${record.end}`];
 // Use the new 4.3 mm header and distribute the three fields by their
 // measured widths. A typical class now prints at 8.2 pt instead of 6.3 pt;
 // longer custom class names scale down only when needed, with a minimum
 // readable size enforced on final print.
 let headerSize=HEADER_MIN,headerX=[1,18,49],headerWidths=[];
 if(measureDoc){
  measureDoc.setFontSize(HEADER_MAX);
  const widths=header.map(v=>measureDoc.getTextWidth(v));
  const total=widths.reduce((a,b)=>a+b,0),available=CARD.width-2*HEADER_PAD-2*HEADER_GAP;
  headerSize=Math.min(HEADER_MAX,Math.floor((available/Math.max(total,1))*HEADER_MAX*10)/10);
  if(headerSize<HEADER_MIN)errors.push('Butiran kepala terlalu panjang. Pendekkan nama kelas.');
  measureDoc.setFontSize(headerSize);
  headerWidths=header.map(v=>measureDoc.getTextWidth(v));
  const gap=(CARD.width-2*HEADER_PAD-headerWidths.reduce((a,b)=>a+b,0))/2;
  headerX=[HEADER_PAD,HEADER_PAD+headerWidths[0]+gap,HEADER_PAD+headerWidths[0]+headerWidths[1]+2*gap];
 }
 return {size,sections,errors,header,headerSize,headerX,headerWidths};
}
export function cardSvg(record,{labels=false}={}) {
 const l=layout(record),offset=labels?27:0,total=CARD.width+offset, row=ROW;
 const texts=[];
 const text=(x,y,s,size)=>`<text x="${x}" y="${y}" font-family="RphPrint, Arial, sans-serif" font-size="${size*25.4/72}">${esc(s)}</text>`;
 l.header.forEach((s,i)=>texts.push(`<text class="rph-header-text" x="${offset+l.headerX[i]}" y="${HEADER_BASELINE}" font-family="RphPrint, Arial, sans-serif" font-size="${l.headerSize*25.4/72}"${l.headerWidths.length?` textLength="${l.headerWidths[i]}" lengthAdjust="spacingAndGlyphs"`:''}>${esc(s)}</text>`));
 for(const s of l.sections) s.lines.slice(0,s.limit).forEach((line,i)=>texts.push(text(offset+2,CARD.header+(s.start+i+1)*row-BODY_BOTTOM,line,l.size)));
 let lines='';
 for(let i=0;i<=CARD_ROWS;i++) lines+=`<line x1="${offset}" y1="${CARD.header+i*row}" x2="${total}" y2="${CARD.header+i*row}"/>`;
 if(labels) {
  const groups=[['Topik/Sub-topik/','Standard','kandungan'],['Objektif/Standard','pembelajaran'],['Aktiviti/strategi'],['Impak/penilaian']];
  let start=0;
  groups.forEach((g,i)=>{
   const middle=CARD.header+(start+CARD.rows[i]/2)*row;
   g.forEach((s,j)=>texts.push(text(1,middle-(g.length-1)*1.6+j*3.2+.8,s,6.9)));
   lines+=`<line x1="0" y1="${CARD.header+start*row}" x2="27" y2="${CARD.header+start*row}"/>`;start+=CARD.rows[i];
  });
  lines+=`<line x1="27" y1="0" x2="27" y2="${CARD.height}"/>`;
 }
 return `<svg class="rph-card" xmlns="http://www.w3.org/2000/svg" width="${total}mm" height="${CARD.height}mm" viewBox="0 0 ${total} ${CARD.height}" role="img" aria-label="RPH ${esc(record.className)}: ${esc(record.topic)}"><rect width="${total}" height="${CARD.height}" fill="white"/><rect x="${offset}" y="0" width="${CARD.width}" height="${CARD.header}" fill="#e8e8e8"/><g stroke="#111" stroke-width="0.13" fill="none"><rect x=".065" y=".065" width="${total-.13}" height="${CARD.height-STROKE}"/>${lines}</g><g fill="#111">${texts.join('')}</g></svg>`;
}
export function printValidation(records) {
 if(!measureDoc) return 'Fon cetakan belum siap. Tunggu sebentar dan cuba semula.';
 if(!records.length) return 'Pilih sekurang-kurangnya satu RPH.';
 for(const r of records) {
  if(r.status!=='complete') return `${r.className} (${dateLabel(r.date,true)}) masih draf. Semak dan tandakan lengkap dahulu.`;
  const errors=layout(r).errors;
  if(errors.length) return `${r.className}: ${errors.join(' ')}`;
 }
 return '';
}
export function showPrint(records) {
 const error=printValidation(records);if(error)throw Error(error);
 const pages=[];
 for(let i=0;i<records.length;i+=PAGE.perPage) pages.push(`<section class="print-page">${records.slice(i,i+PAGE.perPage).map(r=>`<div class="print-item"><div class="cut-caption">${esc(dateLabel(r.date,true))} · ${esc(r.className)} · ${esc(SUBJECT_NAMES[r.subject])}</div>${cardSvg(r)}</div>`).join('')}</section>`);
 document.getElementById('print-root').innerHTML=pages.join('');
 window.print();
}
export function buildPrintPdf(records) {
 const error=printValidation(records);if(error)throw Error(error);
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 doc.setFont('NotoSans');
 doc.setProperties({title:'RPH Azam — cetakan 7.6 × 5.6 cm',subject:'Cetak A4 pada skala 100% / Actual size'});
 records.forEach((r,i)=>{
  if(i&&i%PAGE.perPage===0)doc.addPage();
  const cell=i%PAGE.perPage,x=PAGE.x+(cell%PAGE.columns)*PAGE.xStep,y=PAGE.y+Math.floor(cell/PAGE.columns)*PAGE.yStep;
  const l=layout(r),rh=ROW;
  doc.setTextColor(90);doc.setFontSize(7);
  doc.text(`${dateLabel(r.date,true)} · ${r.className} · ${SUBJECT_NAMES[r.subject]}`,x,y-2.5);
  doc.setFillColor(232,232,232);doc.rect(x,y,CARD.width,CARD.header,'F');
  doc.setDrawColor(17);doc.setLineWidth(.13);doc.rect(x+.065,y+.065,CARD.width-STROKE,CARD.height-STROKE);
  for(let n=0;n<CARD_ROWS;n++) doc.line(x,y+CARD.header+n*rh,x+CARD.width,y+CARD.header+n*rh);
  doc.setTextColor(17);doc.setFontSize(l.headerSize);
  l.header.forEach((s,j)=>doc.text(s,x+l.headerX[j],y+HEADER_BASELINE));
  doc.setFontSize(l.size);
  l.sections.forEach(s=>s.lines.forEach((t,j)=>doc.text(t,x+2,y+CARD.header+(s.start+j+1)*rh-BODY_BOTTOM)));
 });
 return doc;
}
export function downloadPdf(records){const doc=buildPrintPdf(records);doc.save(`RPH-Azam-${records[0].date}-${records.length}-petak.pdf`);return doc}
