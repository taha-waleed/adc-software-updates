'use strict';
// MediLab X Standard. Reversible one-click update support for the 10.4.1 Windows shell.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const cp=require('node:child_process');
const MODE=(process.argv[2]||'check').toLowerCase();
const ROOT=__dirname;
const REPORT=path.join(ROOT,'In_App_Update_Report.txt');
const STATE=path.join(ROOT,'last_ui_patch.json');
const candidate=[path.join(process.env.ProgramFiles||'C:\\Program Files','MediLab X'),
 path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','MediLab X'),
 path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'AppData','Local'),'Programs','MediLab X')];
const location=process.argv[3]?path.resolve(process.argv[3]):candidate.find(folder=>fs.existsSync(path.join(folder,'MediLab X.exe')))||candidate[0];
const EXE=path.join(location,'MediLab X.exe');
const ASAR=path.join(location,'resources','app.asar');
const BACKUP_PARENT=path.join(os.homedir(),'Documents','MediLabX_Update_Button_Backups');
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
const ACCEPTED=["b5163daa7e7f19877f80cbeac0f2e430b6ff4d688c53f3bc63f2d8f3e2e38054", "9823d5a89edd27fe7b1ac4ad4e8443dc19daa902660c3b457060042cbf49661e"];
const PRELOAD_HASH="069cfc86afabe2f6cde25a8d46e4ca807c93ed984c4c46a5f9fc6e20b9172330";
const START="// MLX_IN_APP_UPDATE_10433. Only the authenticated main frame can install\n// the same release that was shown when the user clicked Update Now.\nlet updating33=false;\nasync function installOnline(event,version){\n const allowed=()=>win&&!win.isDestroyed()&&isAuthenticated&&event?.sender===win.webContents&&event.senderFrame&&event.senderFrame===win.webContents.mainFrame&&event.senderFrame.url.startsWith('file:');\n if(!allowed()||!/^\\d+\\.\\d+\\.\\d+$/.test(String(version)))return {ok:false,error:'Use Update Now in the signed-in desktop window.'};\n if(updating33)return {ok:false,error:'An update is already running.'};\n updating33=true;\n function stage(key){\n  if(!allowed())throw new Error('The desktop session changed. Reopen Software Updates.');\n  win.webContents.send('mlx:ui-stage',key);\n }\n try{\n  stage('check');\n  const info=await checkOnline();\n  if(!info.ok||!info.available)return {ok:false,error:info.error||'No new update available.'};\n  if(info.version!==version||!safeHtmlUrl(info.htmlUrl))return {ok:false,error:'The release changed. Check for updates again.'};\n  stage('download');\n  const bytes=await remote(info.htmlUrl,'GET',null,90000,20*1024*1024);\n  stage('verify');\n  if(digest(bytes)!==info.sha256)throw new Error('HTML SHA-256 verification failed. The update was NOT applied.');\n  const markup=bytes.toString('utf8');\n  if(!markup.includes('medilabx10_html_v1')||!markup.includes('adcWelcome')||!markup.includes('</html>'))throw new Error('HTML failed minimum MediLab X sanity checks');\n  // Save patient data BEFORE switching file origins. No data is sent to GitHub.\n  stage('backup');\n  const backup33=await saveMigrationSnapshot();\n  if(!backup33||!fs.existsSync(backup33))throw new Error('A backup could not be verified. No update applied.');\n  stage('apply');\n  const dir=path.join(root,'ui',info.version);fs.mkdirSync(dir,{recursive:true});\n  // Reuse packaged icons/assets; GitHub updates themselves contain only HTML + JSON.\n  const assets=path.join(__dirname,'assets');const assetDest=path.join(dir,'assets');if(fs.existsSync(assets)){fs.mkdirSync(assetDest,{recursive:true});for(const image of ['MediLab-X.ico','MediLab-X.png','MediLab-Heartbeat.png']){const src=path.join(assets,image);if(fs.existsSync(src)){const data=fs.readFileSync(src);fs.writeFileSync(path.join(assetDest,image),data,{mode:0o600});}}}\n  const staged=path.join(dir,'MediLabX.html.tmp'),final=path.join(dir,'MediLabX.html');\n  fs.writeFileSync(staged,bytes,{mode:0o600});if(digest(fs.readFileSync(staged))!==info.sha256)throw new Error('Stored update checksum mismatch');\n  if(fs.existsSync(final))fs.unlinkSync(final);fs.renameSync(staged,final);\n  const prev=config();save({previousUiVersion:prev.uiVersion||VERSION,previousUiSha256:prev.uiSha256||'',uiVersion:info.version,uiSha256:info.sha256,pendingMigration:true,lastAvailableVersion:null});\n  stage('restart');\n  await new Promise(resolve=>setTimeout(resolve,460));\n  app.relaunch();app.exit(0);\n  return {ok:true,message:'Verified HTML update staged. Restarting.'};\n }catch(e){return {ok:false,error:e.message}}\n finally{updating33=false}\n}\n";
const ACTIVATION="// One trusted click in the signed-in main UI, consumed synchronously once.\n// A background or programmatic call cannot initiate an installation.\nlet updateActivation33=null;\nwindow.addEventListener('click',event=>{\n if(!event.isTrusted||window!==window.top)return;\n const button=event.target?.closest?.('#adc85UpdateNow,#adc85ModalPrimary,#px-live-update button');\n if(!button||button.disabled||!button.getClientRects().length||!document.querySelector('#app.authenticated'))return;\n if(button.id==='adc85ModalPrimary'&&document.getElementById('adc85UpdateOverlay')?.dataset.kind==='success')return;\n const offer=document.getElementById('adc85UpdateOffer');\n const version=document.getElementById('adc85NewVersion')?.textContent?.match(/\\b\\d+\\.\\d+\\.\\d+\\b/)?.[0];\n if(!version||!offer||offer.hidden)return;\n updateActivation33={event,version};\n},true);\nasync function startUpdate33(){\n const action=updateActivation33;\n updateActivation33=null;\n if(!action||!action.event.eventPhase)return {ok:false,error:'Use Update Now to install the available version.'};\n // A small progress view supports the first upgrade from 10.4.32. Newer\n // interfaces provide their own stage display using onUiUpdateStage.\n let overlay,release;\n if(!document.getElementById('mlx-navy-33')&&!document.getElementById('mx33-install')){\n   const status=document.getElementById('adc85UpdateMessage');\n   if(status)status.textContent='Updating MediLab X…';\n   const labels={check:'Checking the release',download:'Downloading the update',verify:'Verifying the download',backup:'Backing up records',apply:'Installing the update',restart:'Restarting MediLab X'};\n   overlay=document.createElement('dialog');\n   overlay.setAttribute('aria-label','Updating MediLab X');\n   overlay.style.cssText='margin:auto;padding:0;border:0;background:#fff;border-radius:18px;box-shadow:0 20px 100px #06173044;color:#172c4b;width:min(370px,90vw)';\n   const box=document.createElement('div');\n   overlay.append(box);\n   const shadow=box.attachShadow({mode:'closed'});\n   shadow.innerHTML='<style>section{padding:28px;font:14px/1.55 \"Segoe UI\",Arial,sans-serif;color:#172c4b}small{font-weight:650;letter-spacing:1.3px}h2{font-size:21px;line-height:1.3;margin:8px 0 15px}progress{accent-color:#173d67;width:100%;height:10px}p{margin:14px 0 0;color:#536b83}</style><section><small>UPDATING MEDILAB X</small><h2 aria-live=\"polite\">Checking the release</h2><progress aria-label=\"Installation stage\" max=\"6\" value=\"1\"></progress><p>Please keep this window open. MediLab X will restart automatically.</p></section>';\n   overlay.addEventListener('cancel',e=>e.preventDefault());\n   document.body.appendChild(overlay);overlay.showModal();\n   release=listen('mlx:ui-stage',name=>{\n     if(!Object.hasOwn(labels,name))return;\n     shadow.querySelector('h2').textContent=labels[name];\n     shadow.querySelector('progress').value=Object.keys(labels).indexOf(name)+1;\n   });\n }\n try{return await invoke('installOnline',action.version)}\n finally{release?.();overlay?.remove()}\n}\n";

function modify(bytes){
 const a=parse(bytes),pkg=JSON.parse(read(a,'package.json').toString('utf8'));
 check(pkg.main==='main.js'&&pkg.productName==='MediLab X'&&pkg.name==='medilab-x-standard'&&read(a,'index.html'),'Only MediLab X Standard is supported.');
 const decoded=file=>{
  const v=read(a,file);check(v,'Missing '+file);
  const source=v.toString('utf8');check(Buffer.from(source,'utf8').equals(v),'Unsupported encoding in '+file);
  return source;
 };
 const main=decoded('main.js'),pre=decoded('preload.js');
 const norm=x=>x.replace(/\r\n/g,'\n'),eol=(s,model)=>model.includes('\r\n')?s.replace(/\n/g,'\r\n'):s;
 check(main.includes("main/m/update.json")&&main.includes('function safeHtmlUrl(')&&main.includes('function saveMigrationSnapshot()')&&main.includes("on('installOnline',installOnline)")&&main.includes('isAuthenticated=true'),'Unrecognized update service. No changes made.');
 if(main.includes('MLX_IN_APP_UPDATE_10433')){
  check(norm(main).includes(START)&&norm(pre).includes(ACTIVATION)&&pre.includes('onUiUpdateStage:'),'A different version of the update service is installed.');
  return null;
 }
 const from=main.indexOf('async function installOnline(){'),end=main.indexOf('async function rollbackUi(){',from);
 check(from>0&&end>from&&ACCEPTED.includes(sha(norm(main.slice(from,end)))),'Unsupported Windows installer. No changes made.');
 check(sha(norm(pre))===PRELOAD_HASH,'Different desktop bridge found. No changes made.');
 const next=main.slice(0,from)+eol(START,main)+main.slice(end);
 const bridge=pre.replace('contextBridge.exposeInMainWorld(',()=>eol(ACTIVATION,pre)+'contextBridge.exposeInMainWorld(')
   .replace("installOnline:()=>invoke('installOnline')","installOnline:startUpdate33,onUiUpdateStage:cb=>listen('mlx:ui-stage',cb)");
 check(bridge.includes('installOnline:startUpdate33')&&bridge.includes('function startUpdate33()'),'Desktop bridge not recognized.');
 new (require('node:vm').Script)(next);new (require('node:vm').Script)(bridge);
 const index=JSON.parse(JSON.stringify(a.index)),payload=a.bytes.subarray(a.start);
 const changes={'main.js':Buffer.from(next),'preload.js':Buffer.from(bridge)};
 let length=payload.length;
 for(const [name,value] of Object.entries(changes)){
  const entry=index.files[name];
  if(entry.integrity){
   check(entry.integrity.algorithm==='SHA256'&&entry.integrity.hash===integrity(read(a,name),entry.integrity).hash,'An existing app entry did not verify. '+name);
   entry.integrity=integrity(value,entry.integrity);
  }
  entry.size=value.length;entry.offset=String(length);length+=value.length;
 }
 const json=Buffer.from(JSON.stringify(index)),size=(json.length+3)&~3;
 const h=Buffer.alloc(16+size);
 h.writeUInt32LE(4);h.writeUInt32LE(size+8,4);h.writeUInt32LE(size+4,8);h.writeUInt32LE(json.length,12);json.copy(h,16);
 const out=Buffer.concat([h,payload,...Object.values(changes)]),result=parse(out);
 for(const name of paths(a)){
  const expected=Object.hasOwn(changes,name)?changes[name]:read(a,name);
  check(expected&&expected.equals(read(result,name)),'Verification failed for '+name);
 }
 return out;
}
function current(){
 check(fs.existsSync(EXE)&&fs.existsSync(ASAR),'MediLab X was not found at '+location+'. See README.txt for a custom folder.');
 check(fs.lstatSync(ASAR).isFile()&&!fs.lstatSync(ASAR).isSymbolicLink(),'Unsupported installation archive.');
 return fs.readFileSync(ASAR);
}
function apply(write){
 if(write)check(!running(),'Exit MediLab X first. Save your open work.');
 const bytes=current(),result=modify(bytes);
 say('MediLab X:',location);say('Original SHA-256:',sha(bytes));
 if(!result){say('One-click update support is already installed.');return}
 check(modify(result)===null,'Update service failed final verification.');
 if(!write){say('Compatible. No files changed.');return}
 check(!fs.existsSync(STATE),'Existing restore information detected. Extract to a new folder first.');
 const filename=backup(bytes);
 const state={asar:ASAR,backup:filename,originalHash:sha(bytes),installedHash:sha(result)};
 check(!running()&&sha(current())===state.originalHash,'Application changed while creating the backup.');
 fs.writeFileSync(STATE,JSON.stringify(state,null,2),{flag:'wx'});
 try{atomic(ASAR,result)}
 catch(e){if(sha(current())===state.originalHash)fs.unlinkSync(STATE);throw e}
 say('SUCCESS. Reopen MediLab X and select Update Now once. Save work before updating.');
}
function undo(){
 check(!running(),'Exit MediLab X before restoring.');
 const state=JSON.parse(fs.readFileSync(STATE,'utf8'));
 check(state.asar===ASAR&&sha(current())===state.installedHash,'An app file changed. Undo stopped to preserve newer changes.');
 check(path.dirname(path.dirname(state.backup))===BACKUP_PARENT&&path.basename(state.backup)==='app.asar.original','Invalid backup location.');
 const bytes=fs.readFileSync(state.backup);
 check(sha(bytes)===state.originalHash&&sha(modify(bytes))===state.installedHash,'Wrong backup. No changes made.');
 atomic(ASAR,bytes);
 fs.renameSync(STATE,STATE+'.restored-'+Date.now());
 say('Original Windows update service restored. Your current UI version is unchanged.');
}
if(require.main===module){
 try{
  check(process.platform==='win32','Run on the Windows computer with MediLab X.');
  if(MODE==='check'||MODE==='install')apply(MODE==='install');
  else if(MODE==='undo')undo();else error('Unknown operation');
 }catch(e){
  say('STOPPED:',e.message);
  if(['EPERM','EACCES'].includes(e.code))say('Windows requires write access to this application folder. Use Run as administrator if needed.');
  process.exitCode=1;
 }finally{flush()}
}
module.exports={parse,read,modify,integrity,apply,undo};

