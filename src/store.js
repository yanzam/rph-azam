import {DEFAULT_SETTINGS,DEFAULT_SLOTS,migrateTimetable2027} from './core.js';
import {calendarEvents} from './calendar.js';
export const KEY='rph-azam-v1';
export function freshState(){const s={settings:structuredClone(DEFAULT_SETTINGS),slots:structuredClone(DEFAULT_SLOTS),events:structuredClone(calendarEvents),records:[],lastBackup:null};migrateTimetable2027(s);return s}
export function loadState(){
 const raw=localStorage.getItem(KEY);
 if(!raw)return freshState();
 try{
  const parsed=JSON.parse(raw);
  if(!Array.isArray(parsed.records)||!Array.isArray(parsed.slots)||!Array.isArray(parsed.events)||!parsed.settings)throw Error('format');
  parsed.settings.classCounts={...parsed.settings.classCounts};
  for(const slot of parsed.slots)if(!Object.hasOwn(parsed.settings.classCounts,slot.className))Object.defineProperty(parsed.settings.classCounts,slot.className,{value:parsed.settings.students||31,writable:true,enumerable:true,configurable:true});
  return {...freshState(),...parsed};
 }catch{throw Error('Simpanan tidak dapat dibaca. Muat turun data asal sebelum memulihkan sandaran.');}
}
export function saveState(state){
 try{localStorage.setItem(KEY,JSON.stringify(state));}
 catch{throw Error('Rekod belum dapat disimpan. Ruang pelayar mungkin penuh atau simpanan disekat. Eksport sandaran sekarang.');}
}
export function downloadJson(value,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
