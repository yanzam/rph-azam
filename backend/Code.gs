// RPH Azam only. Never point this project to Ustazah Azyan's spreadsheet.
// Run sediakanPangkalanData once as the owner and set PIN in Script Properties.
var AZAM = 'rph-azam';
var LIMIT = 20 * 1024 * 1024;
function props() { return PropertiesService.getScriptProperties(); }
function sediakanPangkalanData() {
  var p = props();
  if (!p.getProperty('SPREADSHEET_ID')) {
    var s = SpreadsheetApp.create('RPH Azam - Pangkalan Data');
    s.getSheets()[0].setName('Data_A');
    s.insertSheet('Data_B');
    p.setProperties({SPREADSHEET_ID:s.getId(), REVISION:'0', ACTIVE:'Data_A'});
  }
  if (!p.getProperty('PIN')) {
    // Initial owner-only password; change it privately in Project Settings.
    p.setProperty('PIN', Utilities.getUuid().replace(/-/g,'').slice(0,16));
  }
}
function json(v) {
  return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);
}
function fail(code, message) { return {ok:false,code:code,error:message}; }
function doGet() { return json({ok:true,app:AZAM,version:1,configured:!!(props().getProperty('SPREADSHEET_ID')&&props().getProperty('PIN'))}); }
function hash(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8)
    .map(function(n){return ('0'+((n+256)%256).toString(16)).slice(-2);}).join('');
}
function validState(s) {
  return s && typeof s === 'object' && !Array.isArray(s) &&
    s.settings && typeof s.settings === 'object' && !Array.isArray(s.settings) &&
    s.settings.classCounts && typeof s.settings.classCounts === 'object' &&
    typeof s.settings.teacher === 'string' && typeof s.settings.school === 'string' &&
    Array.isArray(s.records) && s.records.length <= 20000 &&
    Array.isArray(s.slots) && s.slots.length <= 500 &&
    Array.isArray(s.events) && s.events.length <= 1000 &&
    [s.records,s.slots,s.events].every(function(a){
      var ids={}; return a.every(function(x){if(!x||typeof x.id!=='string'||!x.id||Object.prototype.hasOwnProperty.call(ids,x.id))return false; Object.defineProperty(ids,x.id,{value:true,enumerable:true});return true;});
    });
}
function login(p, pin) {
  var configured=p.getProperty('PIN');
  if(!configured||!p.getProperty('SPREADSHEET_ID'))return fail('SETUP','Pangkalan data Azam belum disediakan.');
  var now=Date.now(), until=Number(p.getProperty('LOCKED_UNTIL')||0);
  if(until>now)return fail('LOCKED','Terlalu banyak percubaan. Cuba selepas 15 minit.');
  if(typeof pin!=='string'||pin.length>128||hash(pin)!==hash(configured)){
    var attempts=until&&until<=now?1:Number(p.getProperty('ATTEMPTS')||0)+1;
    p.setProperties({ATTEMPTS:String(attempts),LOCKED_UNTIL:attempts>=5?String(now+900000):'0'});
    return fail('LOGIN','Kata laluan tidak tepat.');
  }
  p.deleteProperty('ATTEMPTS');p.deleteProperty('LOCKED_UNTIL');
  var all=p.getProperties();
  Object.keys(all).forEach(function(k){if(k.indexOf('SESSION_')===0 && Number(all[k].split(':')[0])<=now)p.deleteProperty(k);});
  var active=Object.keys(p.getProperties()).filter(function(k){return k.indexOf('SESSION_')===0;});
  if(active.length>=50)return fail('SESSIONS','Terlalu banyak sesi aktif. Log keluar peranti lama.');
  var token=Utilities.getUuid()+Utilities.getUuid();
  p.setProperty('SESSION_'+hash(token),String(now+7*86400000)+':'+hash(configured));
  return {ok:true,token:token};
}
function authorised(p, token) {
  if(typeof token!=='string'||token.length!==72)return false;
  var value=p.getProperty('SESSION_'+hash(token)), pin=p.getProperty('PIN');
  return !!(value&&pin&&Number(value.split(':')[0])>Date.now()&&value.split(':')[1]===hash(pin));
}
function readState(p) {
  var rev=Number(p.getProperty('REVISION')||0);
  if(!rev)return {ok:true,revision:0,state:null};
  var sheet=SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID')).getSheetByName(p.getProperty('ACTIVE'));
  if(!sheet||sheet.getLastRow()<2)throw Error('Snapshot missing');
  var values=sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues();
  var raw=values.map(function(row){if(typeof row[0]!=='string'||row[0].slice(0,2)!=='j:')throw Error('Snapshot invalid');return row[0].slice(2);}).join('');
  var s=JSON.parse(raw);if(!validState(s))throw Error('Snapshot invalid');
  return {ok:true,revision:rev,state:s};
}
function save(p, b) {
  var previous=Number(p.getProperty('REVISION')||0);
  if(typeof b.requestId!=='string'||!/^[0-9a-f-]{36}$/i.test(b.requestId))return fail('INPUT','ID simpanan tidak sah.');
  if(b.requestId===p.getProperty('LAST_REQUEST'))return {ok:true,revision:previous};
  if(b.revision!==previous)return fail('CONFLICT','Data telah dikemas kini pada peranti lain. Eksport perubahan sebelum memuat semula.');
  if(!validState(b.state))return fail('INPUT','Format data tidak sah.');
  var raw=JSON.stringify(b.state);
  if(raw.length>LIMIT)return fail('LIMIT','Data terlalu besar. Eksport sandaran dan hubungi pembangun.');
  var dest=p.getProperty('ACTIVE')==='Data_A'?'Data_B':'Data_A';
  var s=SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID')).getSheetByName(dest);
  var rows=[['RPH Azam - snapshot '+(previous+1)+' | '+new Date().toISOString()]];
  // Prefix protects against Sheets formula parsing. Split by UTF-16 code units
  // but do not split surrogate pairs.
  for(var i=0;i<raw.length;){
    var end=Math.min(i+30000,raw.length);
    if(end<raw.length&&/^[\uD800-\uDBFF]$/.test(raw.charAt(end-1)))end--;
    rows.push(['j:'+raw.slice(i,end)]);i=end;
  }
  if(s.getMaxRows()<rows.length)s.insertRowsAfter(s.getMaxRows(),rows.length-s.getMaxRows());
  s.clearContents();
  s.getRange(1,1,rows.length,1).setNumberFormat('@').setValues(rows);
  SpreadsheetApp.flush();
  p.setProperties({REVISION:String(previous+1),ACTIVE:dest,LAST_REQUEST:b.requestId});
  return {ok:true,revision:previous+1};
}
function doPost(e) {
  var lock=LockService.getScriptLock();
  try {
    var raw=e&&e.postData&&e.postData.contents;
    if(!raw||raw.length>LIMIT+4096)return json(fail('INPUT','Permintaan tidak sah.'));
    var b=JSON.parse(raw);
    if(b.app!==AZAM)return json(fail('APP','Aplikasi tidak sah.'));
    if(!lock.tryLock(20000))return json(fail('BUSY','Server sibuk. Cuba lagi.'));
    var p=props();
    if(b.action==='masuk')return json(login(p,b.pin));
    if(!authorised(p,b.token))return json(fail('AUTH','Sesi tamat. Log masuk semula.'));
    if(b.action==='keluar'){p.deleteProperty('SESSION_'+hash(b.token));return json({ok:true});}
    if(b.action==='state.load')return json(readState(p));
    if(b.action==='state.save')return json(save(p,b));
    return json(fail('ACTION','Tindakan tidak sah.'));
  } catch(err) {
    return json(fail('SERVER','Server tidak dapat memproses permintaan. Cuba lagi.'));
  } finally { if(lock.hasLock())lock.releaseLock(); }
}
