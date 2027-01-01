import {schoolWeekLabel} from './calendar.js';
// Every choice comes from the existing RPT, including continuation SP entries.
export function standardCatalog(subject) {
 return (subject?.weeks || []).flatMap(row => row.standards.map(standard => {
  const topics = row.topics || [];
  const topic = subject.id === 'sejarah2'
   ? standard.sourceTopic || topics.at(-1) || 'Topik RPT'
   : subject.id==='tatarakyat2' ? (topics[0]+' · '+standard.skText)
   : topics.find(t => t.startsWith(standard.skCode + ' ')) || [standard.skCode, standard.skText].filter(Boolean).join(' ');
  return {...standard, week:row.week, topic};
 }));
}

export function standardGroups(catalog, mode) {
 const groups = new Map();
 for (const item of catalog) {
  const key = mode === 'sk' ? item.skCode : mode === 'topic' ? item.topic : String(item.week);
  if (!groups.has(key)) groups.set(key, {
   key,
   label: mode === 'sk' ? 'SK ' + item.skCode + (item.skText ? ' · ' + item.skText.replace(/\s*\(samb\.\)$/i,'') : '') : mode === 'topic' ? item.topic : schoolWeekLabel(item.week),
   items:[]
  });
  groups.get(key).items.push(item);
 }
 return [...groups.values()];
}

export function applyCatalogStandards(record, catalog, ids) {
 const standards = catalog.filter(s => ids.includes(s.id));
 const sk = [...new Map(standards.map(s => [s.skCode, s])).values()];
 const topic = record.subject === 'sejarah2'
  ? [...new Set(standards.map(s=>s.topic)), sk.length ? 'SK ' + sk.map(s=>s.skCode).join(', ') : ''].filter(Boolean).join('\n')
  : sk.map(s => 'SK ' + s.skCode + (record.subject==='tatarakyat2'?' (ruj.)':'') + (s.skText ? ' ' + s.skText : '')).join('\n');
 return {...record, selected:standards.map(s=>s.id), topic, objective:standards.map(s=>'SP '+s.code+(record.subject==='tatarakyat2'?' (ruj.)':'')+' '+s.text).join('\n')};
}

const common = {
 'Set induksi':['Soal jawab pengetahuan sedia ada.','Tayangan gambar dan perbincangan.','Kaitkan topik dengan kehidupan harian.'],
 'Perkembangan':['Penerangan guru dan soal jawab.','Perbincangan secara berpasangan.','Aktiviti kumpulan dan pembentangan.','Bacaan berpandu buku teks.','Peta minda / peta i-Think.','Pembelajaran stesen.'],
 'Pengukuhan & penilaian':['Latihan individu dan semak jawapan.','Kuiz ringkas secara lisan / bertulis.','Latihan pengukuhan secara berpasangan.','Pembentangan hasil kerja pelajar.'],
 'Penutup':['Rumusan isi pelajaran dan refleksi.','Tiket keluar: satu perkara dipelajari.','Soal jawab dan rumusan.']
};
const science=['Pemerhatian dan catat dapatan.','Demonstrasi guru dan perbincangan.','Eksperimen berpandu dan rekod dapatan.','Lakaran dan label rajah.','Analisis data dan buat kesimpulan.'];
export function activityGroups(subject) {
 const specific=subject.startsWith('sains')?science:subject==='matematik1'?['Contoh pengiraan langkah demi langkah.','Penyelesaian masalah secara kolaboratif.','Latihan pengiraan berpandu.','Bandingkan kaedah penyelesaian.']:subject==='tatarakyat2'?['Bacaan berpandu buku teks Tatarakyat.','Peta minda institusi pentadbiran Kelantan.','Padankan institusi kerajaan dengan peranannya.','Susun garis masa peristiwa negeri Kelantan.','Perbincangan sumbangan tokoh dan ulama.','Kuiz dan latihan pengukuhan Tatarakyat.']:['Analisis sumber sejarah dan peta.','Bina garis masa peristiwa.','Perbincangan sebab dan kesan.','Lakonan ringkas / simulasi sejarah.'];
 return {...common,'Aktiviti khusus subjek':specific};
}
export function appendActivity(current, activity) {
 const lines=current.trim()?current.trim().split('\n'):[];
 if(lines.some(l=>l.replace(/^\s*\d+[.)]\s*/,'').trim()===activity))return current;
 const numbered=lines.length===0||lines.every(l=>/^\s*\d+[.)]\s*/.test(l));
 const next=numbered?Math.max(0,...lines.map(l=>Number(l.match(/^\s*(\d+)/)?.[1])||0))+1:null;
 return [...lines,(numbered?next+'. ':'')+activity].join('\n');
}
export function activityPreset(subject) {
 const specific=subject.startsWith('sains')?'Pemerhatian dan catat dapatan.':subject==='matematik1'?'Latihan pengiraan berpandu.':subject==='tatarakyat2'?'Bincang peranan institusi atau tokoh.':'Analisis sumber sejarah dan peta.';
 return ['Soal jawab pengetahuan sedia ada.',specific,'Latihan dan rumusan.'].map((s,i)=>(i+1)+'. '+s).join('\n');
}
