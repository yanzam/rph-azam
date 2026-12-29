import {dateLabel} from './core.js';

export const POSTER_SIZE={width:1080,height:1350};
export function posterFileName(event){
 const clean=event.title.replace(/[\\/:*?"<>|]+/g,' ').trim().replace(/\s+/g,' ');
 return (clean.slice(0,100)+' '+event.start+(event.end!==event.start?' - '+event.end:'')).trim()+'.png';
}
export function holidayPosterEvents(events){return events.filter(e=>e.type==='holiday').sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title))}
function pathRound(c,x,y,w,h,r){
 c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
function box(c,x,y,w,h,r,fill){pathRound(c,x,y,w,h,r);c.fillStyle=fill;c.fill()}
function wrap(c,text,width){
 const lines=[];let line='';
 for(const word of String(text).trim().split(/\s+/)){
  const next=line?line+' '+word:word;
  if(line&&c.measureText(next).width>width){lines.push(line);line=word}else line=next;
 }
 if(line)lines.push(line);return lines;
}
function fit(c,text,width,max,min,weight,family,maxLines){
 for(let size=max;size>=min;size-=2){
  c.font=weight+' '+size+'px "'+family+'", sans-serif';
  const lines=wrap(c,text,width);
  if(lines.length<=maxLines&&lines.every(line=>c.measureText(line).width<=width))return {lines,size,font:c.font}
 }
 c.font=weight+' '+min+'px "'+family+'", sans-serif';
 const lines=wrap(c,text,width);
 return {lines,size:min,font:c.font};
}
function fetchImage(url){
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Logo MTAQ tidak dapat dimuatkan.'));img.src=url;});
}
function petal(c,x,y,size,angle,color){
 c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();c.ellipse(0,-size*.5,size*.22,size*.55,0,0,Math.PI*2);c.fill();c.restore();
}
function motif(c,x,y,size,color){
 for(let i=0;i<8;i++)petal(c,x,y,size,i*Math.PI/4,color);
 c.fillStyle=color;c.beginPath();c.arc(x,y,size*.16,0,Math.PI*2);c.fill()
}
function drawCrest(c,logo,sx,sy,sw,sh,x,y,h){
 const w=h*sw/sh;c.drawImage(logo,sx,sy,sw,sh,x-w/2,y,w,h);
}
export async function generateHolidayPoster(event,school){
 if(!event||event.type!=='holiday')throw Error('Pilih acara cuti sekolah dahulu.');
 const canvas=document.createElement('canvas');canvas.width=POSTER_SIZE.width;canvas.height=POSTER_SIZE.height;
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 if(!c)throw Error('Pelayar ini tidak menyokong penjanaan poster.');
 const schoolName=String(school||'Maahad Tahfiz Al-Quran Wal Qiraat');
 const mtaq=/maahad\s+tahfiz\s+al.?quran\s+wal\s+qiraat/i.test(schoolName)||/^MTAQ$/i.test(schoolName);
 await Promise.all(['700 36px "Plus Jakarta Sans"','600 82px Fredoka','700 58px "Dancing Script"'].map(font=>document.fonts.load(font)));
 const logo=mtaq?await fetchImage(new URL('brand/mtaq-banner.png',document.baseURI).href):null;
 const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#e2f3ed');bg.addColorStop(.55,'#b7e1d9');bg.addColorStop(1,'#8acbc9');c.fillStyle=bg;c.fillRect(0,0,W,H);
 for(let y=45;y<H;y+=175)for(let x=40;x<W;x+=175)motif(c,x+((Math.round(y/175)%2)*65),y,30,'#ffffff48');
 c.save();c.shadowColor='#185b5533';c.shadowBlur=40;c.shadowOffsetY=16;box(c,65,65,W-130,H-130,52,'#fffffc');c.restore();
 pathRound(c,85,85,W-170,H-170,40);c.strokeStyle='#98cfc5';c.lineWidth=3;c.setLineDash([3,11]);c.lineCap='round';c.stroke();c.setLineDash([]);
 c.save();pathRound(c,65,65,W-130,H-130,52);c.clip();
 motif(c,83,83,100,'#d8ede5');motif(c,970,1210,145,'#e0f2eb');motif(c,1010,90,75,'#e0f2eb');motif(c,70,1190,70,'#e0f2eb');c.restore();
 c.textAlign='center';c.textBaseline='alphabetic';
 let y=142;
 if(logo){
  // Crop the two official crests from the user-supplied MTAQ header without redrawing them.
  const h=134;drawCrest(c,logo,27,48,153,161,W/2-87,y,h);drawCrest(c,logo,990,47,112,165,W/2+87,y,h);y+=h+49;
 }
 const name=fit(c,schoolName.toUpperCase(),800,31,24,700,'Plus Jakarta Sans',2);
 c.font=name.font;c.fillStyle='#315a59';for(const line of name.lines){c.fillText(line,W/2,y,800);y+=name.size*1.32}
 if(mtaq){c.font='500 23px "Plus Jakarta Sans",sans-serif';c.fillStyle='#617e7b';c.fillText('PULAI CHONDONG',W/2,y+3);y+=40}
 y+=19;
 const label='MAKLUMAN CUTI SEKOLAH';c.font='700 29px "Plus Jakarta Sans",sans-serif';
 const pillW=c.measureText(label).width+72;box(c,(W-pillW)/2,y,pillW,64,32,'#dcf1e9');c.fillStyle='#136e70';c.fillText(label,W/2,y+42);
 const cardY=event.start===event.end?885:855;
 const dateH=event.start===event.end?168:209;
 const top=y+84,bottom=cardY-54;
 let actualTitle;
 for(let size=82;size>=26;size-=2){
  c.font='600 '+size+'px Fredoka,sans-serif';
  const lines=wrap(c,event.title.toUpperCase(),810);
  const height=size+(lines.length-1)*size*1.09;
  actualTitle={lines,size,font:c.font,height};
  if(height<=bottom-top&&lines.every(line=>c.measureText(line).width<=810))break;
 }
 c.font=actualTitle.font;c.fillStyle='#194f53';
 let ty=top+Math.max(0,(bottom-top-actualTitle.height)/2)+actualTitle.size*.84;
 for(const line of actualTitle.lines){c.fillText(line,W/2,ty,810);ty+=actualTitle.size*1.09}
 const separator=cardY-27;
 c.strokeStyle='#8cc6ba';c.lineWidth=3;c.beginPath();c.moveTo(W/2-95,separator);c.lineTo(W/2+95,separator);c.stroke();
 const start=dateLabel(event.start),end=dateLabel(event.end);
 box(c,170,cardY,740,dateH,29,'#eaf6f1');
 c.fillStyle='#40817e';c.font='700 25px "Plus Jakarta Sans",sans-serif';c.fillText(event.start===event.end?'TARIKH':'TARIKH CUTI',W/2,cardY+45);
 c.fillStyle='#1c6466';c.font='600 49px Fredoka,sans-serif';c.fillText(start,W/2,cardY+103,680);
 if(event.start!==event.end){c.fillStyle='#5c807c';c.font='500 23px "Plus Jakarta Sans",sans-serif';c.fillText('hingga',W/2,cardY+139);c.fillStyle='#1c6466';c.font='600 49px Fredoka,sans-serif';c.fillText(end,W/2,cardY+186,680)}
 c.font='700 58px "Dancing Script",cursive';c.fillStyle='#337e79';c.fillText('Selamat bercuti!',W/2,1129,780);
 c.font='500 23px "Plus Jakarta Sans",sans-serif';c.fillStyle='#6a8b85';c.fillText('Sila rujuk makluman sekolah dari semasa ke semasa.',W/2,1191,755);
 return canvas;
}
export function posterBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Poster tidak dapat disimpan.')),'image/png'))}
