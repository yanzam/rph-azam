import {jsPDF} from 'jspdf';
import {dateLabel, SUBJECT_NAMES} from './core.js';

export const CARD = {width:77,height:72,header:5,body:67,rows:[3,5,4,2]};
const HEADER_MAX=8.2,HEADER_MIN=6.3,HEADER_PAD=1.3,HEADER_GAP=1.3,HEADER_BASELINE=3.45;
let measureDoc;
const FONT_URL = new URL('fonts/NotoSans-Regular.ttf', document.baseURI).href;
export async function initPrint() {
 const response=await fetch(FONT_URL);
 if(!response.ok) throw Error('Fon cetakan gagal dimuatkan. Muat semula halaman.');
 const bytes=new Uint8Array(await response.arrayBuffer());
 let binary=''; for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 const base64=btoa(binary);
 jsPDF.API.events.push(['addFonts',function(){this.addFileToVFS('NotoSans.ttf',base64);this.addFont('NotoSans.ttf','NotoSans','normal')}]);
 measureDoc=new jsPDF({unit:'mm'}); measureDoc.setFont('NotoSans');
 const face=new FontFace('RphPrint',`url(${FONT_URL})`);
 document.fonts.add(await face.load());
}
export const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function wrapText(text,size=8,width=73) {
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
 // Keep the original 5 mm header and distribute the three fields by their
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
 const l=layout(record),offset=labels?27:0,total=77+offset, row=67/14;
 const texts=[];
 const text=(x,y,s,size)=>`<text x="${x}" y="${y}" font-family="RphPrint, Arial, sans-serif" font-size="${size*25.4/72}">${esc(s)}</text>`;
 l.header.forEach((s,i)=>texts.push(`<text class="rph-header-text" x="${offset+l.headerX[i]}" y="${HEADER_BASELINE}" font-family="RphPrint, Arial, sans-serif" font-size="${l.headerSize*25.4/72}"${l.headerWidths.length?` textLength="${l.headerWidths[i]}" lengthAdjust="spacingAndGlyphs"`:''}>${esc(s)}</text>`));
 for(const s of l.sections) s.lines.slice(0,s.limit).forEach((line,i)=>texts.push(text(offset+2,5+(s.start+i+1)*row-1.25,line,l.size)));
 let lines='';
 for(let i=0;i<=14;i++) lines+=`<line x1="${offset}" y1="${5+i*row}" x2="${total}" y2="${5+i*row}"/>`;
 if(labels) {
  const groups=[['Topik/Sub-topik/','Standard','kandungan'],['Objektif/Standard','pembelajaran'],['Aktiviti/strategi'],['Impak/penilaian']];
  let start=0;
  groups.forEach((g,i)=>{
   const middle=5+(start+CARD.rows[i]/2)*row;
   g.forEach((s,j)=>texts.push(text(1,middle-(g.length-1)*1.6+j*3.2+.8,s,6.9)));
   lines+=`<line x1="0" y1="${5+start*row}" x2="27" y2="${5+start*row}"/>`;start+=CARD.rows[i];
  });
  lines+='<line x1="27" y1="0" x2="27" y2="72"/>';
 }
 return `<svg class="rph-card" xmlns="http://www.w3.org/2000/svg" width="${total}mm" height="72mm" viewBox="0 0 ${total} 72" role="img" aria-label="RPH ${esc(record.className)}: ${esc(record.topic)}"><rect width="${total}" height="72" fill="white"/><rect x="${offset}" y="0" width="77" height="5" fill="#e8e8e8"/><g stroke="#111" stroke-width="0.13" fill="none"><rect x=".065" y=".065" width="${total-.13}" height="71.87"/>${lines}</g><g fill="#111">${texts.join('')}</g></svg>`;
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
 for(let i=0;i<records.length;i+=6) pages.push(`<section class="print-page">${records.slice(i,i+6).map(r=>`<div class="print-item"><div class="cut-caption">${esc(dateLabel(r.date,true))} · ${esc(r.className)} · ${esc(SUBJECT_NAMES[r.subject])}</div>${cardSvg(r)}</div>`).join('')}</section>`);
 document.getElementById('print-root').innerHTML=pages.join('');
 window.print();
}
export function downloadPdf(records) {
 const error=printValidation(records);if(error)throw Error(error);
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 doc.setFont('NotoSans');
 doc.setProperties({title:'RPH Azam — cetakan 7.7 × 7.2 cm',subject:'Cetak A4 pada skala 100% / Actual size'});
 records.forEach((r,i)=>{
  if(i&&i%6===0)doc.addPage();
  const cell=i%6,x=23+(cell%2)*87,y=23+Math.floor(cell/2)*83;
  const l=layout(r),rh=67/14;
  doc.setTextColor(90);doc.setFontSize(7);
  doc.text(`${dateLabel(r.date,true)} · ${r.className} · ${SUBJECT_NAMES[r.subject]}`,x,y-2.5);
  doc.setFillColor(232,232,232);doc.rect(x,y,77,5,'F');
  doc.setDrawColor(17);doc.setLineWidth(.13);doc.rect(x+.065,y+.065,76.87,71.87);
  for(let n=0;n<14;n++) doc.line(x,y+5+n*rh,x+77,y+5+n*rh);
  doc.setTextColor(17);doc.setFontSize(l.headerSize);
  l.header.forEach((s,j)=>doc.text(s,x+l.headerX[j],y+HEADER_BASELINE));
  doc.setFontSize(l.size);
  l.sections.forEach(s=>s.lines.forEach((t,j)=>doc.text(t,x+2,y+5+(s.start+j+1)*rh-1.25)));
 });
 doc.save(`RPH-Azam-${records[0].date}-${records.length}-petak.pdf`);
 return doc;
}
