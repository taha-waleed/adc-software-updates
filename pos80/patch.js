'use strict';
// MediLab X POS-80. Only the original and 10.4.25 receipt handlers can be upgraded.
// All other archive entries are kept byte-for-byte and a verified undo backup is made.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const cp=require('node:child_process');
const MODE=(process.argv[2]||'check').toLowerCase();
const ROOT=__dirname;
const REPORT=path.join(ROOT,'Print_Patch_Report.txt');
const STATE=path.join(ROOT,'last_print_patch.json');
const candidate=[path.join(process.env.ProgramFiles||'C:\\Program Files','MediLab X'),
 path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','MediLab X'),
 path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'AppData','Local'),'Programs','MediLab X')];
const location=process.argv[3]?path.resolve(process.argv[3]):candidate.find(folder=>fs.existsSync(path.join(folder,'MediLab X.exe')))||candidate[0];
const EXE=path.join(location,'MediLab X.exe');
const ASAR=path.join(location,'resources','app.asar');
const BACKUP_PARENT=path.join(os.homedir(),'Documents','MediLabX_Print_Patch_Backups');
const EXACT=fs.readFileSync(path.join(ROOT,'original-print-handler.txt'),'utf8').replace(/\r\n/g,'\n');
const REPLACEMENT=fs.readFileSync(path.join(ROOT,'native-print-handler.js'),'utf8').replace(/\r\n/g,'\n');
const PRELOAD=fs.readFileSync(path.join(ROOT,'receipt-print-preload.js'));
const MARKER='MLX_POS80_RECEIPTS_10428';
const PRIOR=fs.readFileSync(path.join(ROOT,'previous-print-handler.txt'),'utf8').replace(/\r\n/g,'\n');
const HELPER='MediLabX.Pos80.10.4.28.exe';
const HELPER_HASH='__POS80_DIGEST__';
const HELPER_PATH=path.join(location,'resources',HELPER);
function validateHelper(filename){
 check(fs.existsSync(filename)&&fs.lstatSync(filename).isFile()&&sha(fs.readFileSync(filename))===HELPER_HASH,'Missing or changed POS-80 helper. Extract the complete original ZIP.');
}
const log=[];
function say(...parts){const line=parts.join(' ');log.push(line);console.log(line)}
function flush(){try{fs.writeFileSync(REPORT,log.join('\r\n')+'\r\n','utf8')}catch(e){console.error('Report could not be written:',e.message)}}
function error(message,exitCode=1){const e=new Error(message);e.exitCode=exitCode;throw e}
function check(flag,what){if(!flag)error(what)}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function running(){
 if(process.platform!=='win32')return false;
 try{const out=cp.execFileSync('tasklist',['/FI','IMAGENAME eq MediLab X.exe','/FO','CSV','/NH'],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','ignore']});
  return out.split(/\r?\n/).some(x=>/^\s*"MediLab X\.exe"\s*,/i.test(x));
 }catch{return true}
}
function parse(bytes){
 check(Buffer.isBuffer(bytes)&&bytes.length>=64&&bytes.length<=300*1024*1024,'ASAR corrupt or unsupported file size');
 check(bytes.readUInt32LE(0)===4,'ASAR pickle header unrecognized');
 const n=bytes.readUInt32LE(4),inner=bytes.readUInt32LE(8),jsonLen=bytes.readUInt32LE(12);
 check(n>12&&n<32*1024*1024&&inner>=4&&inner<=n&&jsonLen>=24&&16+jsonLen<=8+n,'ASAR header invalid');
 let index;try{index=JSON.parse(bytes.subarray(16,16+jsonLen).toString('utf8'))}catch{error('ASAR JSON index invalid')}
 check(index&&index.files&&typeof index.files==='object','ASAR root does not contain files');
 const start=8+n;check(start<bytes.length,'ASAR payload missing');
 return {bytes,index,start};
}
function entry(a,name){let e=a.index;for(const part of name.split('/')){e=e?.files?.[part];if(!e)return null}return e}
function read(a,name){const e=entry(a,name);if(!e||e.unpacked||typeof e.offset!=='string'||!/^[0-9]+$/.test(e.offset)||!Number.isSafeInteger(e.size)||e.size<0)return null;
 const off=Number(e.offset);if(!Number.isSafeInteger(off))return null;const start=a.start+off,end=start+e.size;
 if(start<a.start||end>a.bytes.length)return null;return a.bytes.subarray(start,end);
}
function paths(a){const names=[];function walk(node,pre){for(const [n,e] of Object.entries(node.files||{})){const p=pre?pre+'/'+n:n;if(e.files)walk(e,p);else if(typeof e.offset==='string'&&!e.unpacked)names.push(p)}}walk(a.index,'');return names}
function integrity(data,previous){
 const n=previous?.blockSize||4194304;check(Number.isInteger(n)&&n>0&&n<=8*1024*1024,'Unexpected ASAR integrity block size');
 const encoding=/^[a-f0-9]{64}$/i.test(previous?.hash||'')?'hex':'base64';
 const encoded=b=>crypto.createHash('sha256').update(b).digest(encoding);
 const blocks=[];for(let i=0;i<data.length;i+=n)blocks.push(encoded(data.subarray(i,i+n)));
 return {algorithm:'SHA256',hash:encoded(data),blockSize:n,blocks};
}
function make(a,mainData){
 const index=JSON.parse(JSON.stringify(a.index));
 const item=index.files['main.js'];check(item&&!item.unpacked&&typeof item.offset==='string','main.js is not a packed ASAR entry');
 const reuse=!!index.files['receipt-print-preload.js'];
 if(reuse)check(read(a,'receipt-print-preload.js')?.equals(PRELOAD),'Unknown receipt preload. No changes.');
 const original=a.bytes.subarray(a.start);
 item.offset=String(original.length);item.size=mainData.length;
 const previous=item.integrity;
 if(previous)item.integrity=integrity(mainData,previous);
 const preloadEntry={offset:String(original.length+mainData.length),size:PRELOAD.length};
 if(previous)preloadEntry.integrity=integrity(PRELOAD,previous);
 if(!reuse)index.files['receipt-print-preload.js']=preloadEntry;
 const j=Buffer.from(JSON.stringify(index),'utf8');const padded=(j.length+3)&~3;const n=8+padded;
 const header=Buffer.alloc(8+n);header.writeUInt32LE(4,0);header.writeUInt32LE(n,4);header.writeUInt32LE(4+padded,8);header.writeUInt32LE(j.length,12);j.copy(header,16);
 const result=Buffer.concat(reuse?[header,original,mainData]:[header,original,mainData,PRELOAD]);const reread=parse(result);
 check(read(reread,'main.js')?.equals(mainData),'Patched main.js failed checksum verification');
 check(read(reread,'receipt-print-preload.js')?.equals(PRELOAD),'Receipt preload failed checksum verification');
 check(result.subarray(reread.start,reread.start+original.length).equals(original),'Original archive payload changed unexpectedly');
 for(const name of paths(a)){
  if(name==='main.js')continue;
  check(read(a,name)?.equals(read(reread,name)),'Original app.asar entry changed: '+name);
 }
 return result;
}
function revise(text){
 // Preserve original line endings and all bytes outside the exact handler.
 const eol=text.includes('\r\n')?'\r\n':'\n';
 const target=text.includes('MLX_RECEIPT_DIRECT_PRINT_20261223')?PRIOR:EXACT;
 const old=target.replace(/\n/g,eol),next=REPLACEMENT.replace(/\n/g,eol);
 check(text.includes("main/m/update.json")&&text.includes('isAuthenticated')&&text.includes('function config()')&&text.includes('function save('),'Unsupported MediLab desktop shell.');
 check(text.split(old).length===2,'Native print handler differs from verified reference. No changes.');
 check(!text.includes(MARKER),'Receipt print patch already installed.');
 return text.replace(old,()=>next);
}
function inspect(){
 check(fs.existsSync(EXE),'MediLab X.exe not found: '+EXE);
 check(fs.existsSync(ASAR),'Native ASAR not found: '+ASAR);
 check(fs.lstatSync(ASAR).isFile()&&!fs.lstatSync(ASAR).isSymbolicLink(),'ASAR path is not a normal file');
 const bytes=fs.readFileSync(ASAR),a=parse(bytes);
 const source=read(a,'main.js');const pkgBytes=read(a,'package.json');const html=read(a,'index.html');
 check(source&&pkgBytes&&html,'Unrecognized Electron ASAR: main.js/package.json/index.html missing');
 const pkg=JSON.parse(pkgBytes.toString('utf8'));
 check(pkg.name==='medilab-x-standard'&&pkg.main==='main.js'&&pkg.productName==='MediLab X','This archive is not the target MediLab X Standard application');
 const text=source.toString('utf8'),normal=text.replace(/\r\n/g,'\n');
 const count=normal.split(EXACT).length+normal.split(PRIOR).length-2;
 const prior=normal.includes(PRIOR);
 const patched=normal.includes(REPLACEMENT)&&read(a,'receipt-print-preload.js')?.equals(PRELOAD);
 if(prior)check(read(a,'receipt-print-preload.js')?.equals(PRELOAD),'Unknown previous receipt preload. No changes.');
 if(patched)validateHelper(HELPER_PATH);
 say('Earlier direct print release:',String(prior));
 say('MediLab X EXE:',EXE);say('Loaded ASAR:',ASAR);say('Desktop shell version:',pkg.version||'unknown');
 say('ASAR SHA256:',sha(bytes));say('Known receipt preview handler matches:',String(count));
 say('POS-80 print fix installed:',String(patched));
 if(count===0&&!patched)say('NOT PATCHABLE: this installed main.js differs from the supplied reference. STOP; no change will be made.');
 if(count>1)error('More than one print handler found. No changes.');
 return {bytes,a,text,count,patched,version:pkg.version||'unknown'};
}
function backup(original){
 fs.mkdirSync(BACKUP_PARENT,{recursive:true});const label=new Date().toISOString().replace(/[:.]/g,'-')+'-'+process.pid;
 const dir=path.join(BACKUP_PARENT,label);fs.mkdirSync(dir,{recursive:false});
 const filename=path.join(dir,'app.asar.original');fs.copyFileSync(ASAR,filename);
 check(sha(fs.readFileSync(filename))===sha(original),'Backup SHA256 verification failed');
 say('Original backup:',filename);return filename;
}
function atomic(file,content){
 const temp=file+'.mlx-updater-'+process.pid+'.temp',old=file+'.mlx-updater-'+process.pid+'.previous';
 check(!fs.existsSync(temp)&&!fs.existsSync(old),'Interrupted repair files found; manual recovery required');let moved=false;
 try{
  fs.writeFileSync(temp,content,{flag:'wx'});check(sha(fs.readFileSync(temp))===sha(content),'Staged ASAR checksum failed');
  fs.renameSync(file,old);moved=true;fs.renameSync(temp,file);
  check(sha(fs.readFileSync(file))===sha(content),'Installed ASAR checksum failed');fs.unlinkSync(old);
 }catch(e){
  if(moved){try{if(fs.existsSync(file))fs.unlinkSync(file);fs.renameSync(old,file)}catch(b){say('CRITICAL: automatic revert failed. Temporary original:',old,'Error:',b.message)}}
  try{if(fs.existsSync(temp))fs.unlinkSync(temp)}catch{}
  throw e;
 }
}
function apply(){
 check(!running(),'Close MediLab X completely before applying the patch. Stock Manager may stay open.');
 const found=inspect();
 if(found.patched){say('ALREADY PATCHED: POS-80 printing already enabled; no files changed.');return}
 check(found.count===1,'Installed native print code differs from the verified reference. No files changed.');
 if(fs.existsSync(STATE))error('A previous repair state already exists. Keep backups intact; do not overwrite.');
 const revised=revise(found.text);
 check(revised!==found.text&&revised.includes(MARKER),'Receipt code replacement failed');
 // Node syntax validation: no application code is executed here.
 const tempSource=path.join(ROOT,'.validate-main-'+process.pid+'.js');
 try{fs.writeFileSync(tempSource,revised,{flag:'wx'});cp.execFileSync(process.execPath,['--check',tempSource],{stdio:'pipe'})}
 catch(e){error('Node syntax check failed for proposed main.js: '+String(e.message).slice(0,150))}
 finally{try{fs.unlinkSync(tempSource)}catch{}}
 const newMain=Buffer.from(revised,'utf8'),patchedAsar=make(found.a,newMain);
 validateHelper(path.join(ROOT,HELPER));
 const originalBackup=backup(found.bytes);
 if(fs.existsSync(HELPER_PATH))validateHelper(HELPER_PATH);
 const newHelper=!fs.existsSync(HELPER_PATH);
 if(newHelper)fs.copyFileSync(path.join(ROOT,HELPER),HELPER_PATH,fs.constants.COPYFILE_EXCL);
 validateHelper(HELPER_PATH);
 const state={version:found.version,asar:ASAR,backup:originalBackup,originalHash:sha(found.bytes),installedHash:sha(patchedAsar),date:new Date().toISOString(),newHelper,patchedRoutine:'POS-80 separate receipt images'};
 const draft=STATE+'.tmp-'+process.pid;
 fs.writeFileSync(draft,JSON.stringify(state,null,2)+'\r\n','utf8');
 try{
  check(sha(fs.readFileSync(ASAR))===state.originalHash,'Installation changed while preparing. Restart the fix.');
  atomic(ASAR,patchedAsar);
  try{fs.renameSync(draft,STATE)}catch(err){atomic(ASAR,found.bytes);throw err}
 }catch(e){
  if(sha(fs.readFileSync(ASAR))===state.originalHash){
   if(newHelper&&sha(fs.readFileSync(HELPER_PATH))===HELPER_HASH)fs.unlinkSync(HELPER_PATH);
   if(fs.existsSync(draft))fs.unlinkSync(draft);
  }
  if(['EPERM','EACCES','EBUSY'].includes(e.code))error('Windows permissions or file-lock error. Right-click 2_FIX_POS80.cmd and Run as administrator.',23);throw e}
 check(sha(fs.readFileSync(ASAR))===sha(patchedAsar),'Post-install ASAR hash mismatch');
 say('SUCCESS: POS-80 receipt printing enabled. Existing settings, HTML and patient records retained.');
 say('Please keep this extracted ZIP directory for its Undo button.');
}
function undo(){
 check(!running(),'Close MediLab X before undo.');check(fs.existsSync(STATE),'No printer patch state recorded in this extracted folder.');
 const state=JSON.parse(fs.readFileSync(STATE,'utf8'));
 check(state.asar===ASAR&&fs.existsSync(state.backup),'Backup state or original ASAR missing.');
 check(sha(fs.readFileSync(ASAR))===state.installedHash,'App.asar changed after repair: refusing to overwrite newer installed version.');
 const prior=fs.readFileSync(state.backup);check(sha(prior)===state.originalHash,'Original backup checksum incorrect.');
 try{atomic(ASAR,prior)}catch(e){if(['EPERM','EACCES','EBUSY'].includes(e.code))error('Administrator permissions required to undo ASAR patch.',23);throw e}
 if(state.newHelper&&fs.existsSync(HELPER_PATH)&&sha(fs.readFileSync(HELPER_PATH))===HELPER_HASH)fs.unlinkSync(HELPER_PATH);
 fs.renameSync(STATE,STATE+'.undone-'+Date.now());say('UNDO SUCCESS: Original app.asar restored exactly.');
}
if(require.main===module)try{
 check(process.platform==='win32','This patch must run on the Windows workstation.');
 say('MediLab X safe native receipt print patch /',MODE);
 if(MODE==='check'){const state=inspect();say(state.patched?'NO ACTION REQUIRED: patch already applied.':state.count===1?'PATCHABLE: receipt print handler recognized.':'STOP: unknown native print handler.');if(!state.patched&&state.count!==1)error('Installer source differs from reference. No write permitted.',2);}
 else if(MODE==='fix')apply();else if(MODE==='undo')undo();else error('Unknown operation (check, fix, undo)');
 flush();
}catch(e){say('STOPPED:',e.message);flush();process.exitCode=e.exitCode||1}

module.exports={parse,read,make,revise,integrity};
