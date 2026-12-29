// Only session credentials, never RPH, are held by the browser after online activation.
export const API_URL = import.meta.env?.VITE_AZAM_API_URL || 'https://script.google.com/macros/s/AKfycbzTOqnVsnB2n-4oSfOV4ycBCo-Hg9KKM3QNPOdz8Z-b3bBHAvCvkgvI4iEE0i4BTG37CQ/exec'; // Dedicated Azam deployment.
const SESSION_KEY='rph-azam-cloud-session-v1';
export function session(){try{return localStorage.getItem(SESSION_KEY)||''}catch{return ''}}
export function setSession(token){try{if(token)localStorage.setItem(SESSION_KEY,token);else localStorage.removeItem(SESSION_KEY)}catch{}}
export async function request(action,payload={},token=session()){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),65000);
 try{
  const response=await fetch(API_URL,{method:'POST',body:JSON.stringify({app:'rph-azam',action,token,...payload}),signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'follow'});
  const result=await response.json();
  if(!response.ok||result.ok!==true){const err=new Error(result.error||'Server tidak dapat dihubungi.');err.code=result.code;throw err}
  return result;
 }catch(e){if(e.name==='AbortError')throw Error('Sambungan server tamat. Cuba lagi.');throw e}
 finally{clearTimeout(timer)}
}
export class SaveQueue {
 constructor(call,notify){this.call=call;this.notify=notify;this.revision=0;this.pending=null;this.flight=null;this.timer=null;this.error=null}
 get busy(){return !!(this.pending||this.flight)}
 setRevision(revision){if(this.busy)throw Error('Perubahan belum disimpan.');this.revision=revision}
 enqueue(state){
  this.pending=JSON.stringify(state);
  if(!this.error){this.notify('saving');clearTimeout(this.timer);this.timer=setTimeout(()=>void this.flush(),500)}
 }
 async flush(){
  clearTimeout(this.timer);if(this.running||this.error)return;
  if(!this.flight&&this.pending){this.flight={state:JSON.parse(this.pending),revision:this.revision,requestId:crypto.randomUUID()};this.pending=null}
  if(!this.flight)return;
  this.running=true;this.notify('saving');
  try{const result=await this.call('state.save',this.flight);this.revision=result.revision;this.flight=null;this.notify(this.pending?'saving':'saved')}
  catch(e){this.error=e;this.notify(e.code==='CONFLICT'?'conflict':e.code==='AUTH'?'auth':'error',e)}
  finally{this.running=false;if(!this.error&&this.pending)void this.flush()}
 }
 retry(){if(this.error?.code==='CONFLICT')return;this.error=null;void this.flush()}
}
