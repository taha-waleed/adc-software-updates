'use strict';
// Offline only. Never launches, reads or modifies an installed MediLab instance.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const {parse,read,modify,integrity}=require('./patch.cjs'),ref=require('./fixture.json');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'mlx33-qa-'));
function pack(files){
 const chunks=[],index={files:{}};let length=0;
 for(const [name,text] of Object.entries(files)){
   const data=Buffer.from(text);chunks.push(data);
   index.files[name]={offset:String(length),size:data.length,integrity:integrity(data,{hash:'1'.repeat(64)})};length+=data.length;
 }
 const j=Buffer.from(JSON.stringify(index)),n=8+((j.length+3)&~3),h=Buffer.alloc(8+n);
 h.writeUInt32LE(4);h.writeUInt32LE(n,4);h.writeUInt32LE(n-4,8);h.writeUInt32LE(j.length,12);j.copy(h,16);
 return Buffer.concat([h,...chunks]);
}
function fixture(kind='install',eol='\n'){
 return {'main.js':("const source='main/m/update.json';let isAuthenticated=true;function safeHtmlUrl(){return true}function saveMigrationSnapshot(){}function bind(){on('installOnline',installOnline)}\n"+ref[kind]+"async function rollbackUi(){return 'preserve'}\n").replace(/\n/g,eol),
 'preload.js':ref.pre.replace(/\n/g,eol),'index.html':'Synthetic records only','package.json':JSON.stringify({name:'medilab-x-standard',productName:'MediLab X',main:'main.js'}),'receipt-print-preload.js':'retained'};
}
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
async function checks(){
 for(const kind of ['install','repair'])for(const eol of ['\n','\r\n']){
  const f=fixture(kind,eol),x=pack(f),updated=modify(x);
  const a=parse(updated);assert.equal(modify(updated),null);
  for(const key of Object.keys(f)){
   const data=read(a,key);assert.equal(digest(data),a.index.files[key].integrity.hash);
   if(!['main.js','preload.js'].includes(key))assert.equal(data.toString(),f[key]);
  }
  assert.throws(()=>modify(pack({...f,'main.js':f['main.js'].replace('Download and restart','Unrecognised update')})));
  assert.throws(()=>modify(pack({...f,'preload.js':f['preload.js']+'\n// changed'})));
 }
 console.log('PASS both archive variants, CRLF, LF, integrity, printer isolation and mismatched release rejection');
 const original=pack(fixture('repair')),target=path.join(root,'Test MediLab X'),asar=path.join(target,'resources','app.asar');
 fs.mkdirSync(path.dirname(asar),{recursive:true});fs.writeFileSync(asar,original);fs.writeFileSync(path.join(target,'MediLab X.exe'),'fixture');
 const testFile=path.join(root,'patch.cjs');fs.copyFileSync(path.join(__dirname,'patch.cjs'),testFile);
 const old=os.homedir;os.homedir=()=>root;process.argv[3]=target;const sample=require(testFile);os.homedir=old;
 sample.apply(false);assert(fs.readFileSync(asar).equals(original));sample.apply(true);
 const updated=fs.readFileSync(asar);assert(updated.equals(modify(original)));sample.apply(true);
 fs.appendFileSync(asar,'newer');assert.throws(()=>sample.undo());fs.writeFileSync(asar,updated);
 sample.undo();assert(fs.readFileSync(asar).equals(original));
 console.log('PASS verified backup, install, already installed, newer version protection and exact undo');
 const a=parse(updated),native=read(a,'main.js').toString(),start=native.slice(native.indexOf('// MLX_IN_APP_UPDATE'),native.indexOf('async function rollbackUi'));
 const valid=Buffer.from('<html>medilabx10_html_v1 adcWelcome</html>'),frame={url:'file:///C:/test.html'},stages=[],web={mainFrame:frame,send:(_,stage)=>stages.push(stage)};
 let downloaded=0,backups=0,saveRecord,exited=false;
 const info={ok:true,available:true,version:'10.4.33',htmlUrl:'local fixture',sha256:digest(valid)};
 const mock={win:{webContents:web,isDestroyed:()=>false},isAuthenticated:true,checkOnline:async()=>info,
   safeHtmlUrl:v=>v==='local fixture',remote:async()=>{downloaded++;return valid},fs,path,root,__dirname:root,digest,
   saveMigrationSnapshot:async()=>{backups++;const file=path.join(root,'test.json');fs.writeFileSync(file,'{}');return file},
   config:()=>({uiVersion:'10.4.32',uiSha256:'previous'}),save:o=>saveRecord=o,app:{relaunch(){},exit(){exited=true}},setTimeout};
 const install=vm.runInNewContext(start+'\ninstallOnline',mock),event={sender:web,senderFrame:frame};
 const run=()=>install(event,info.version);
 assert(!(await install({},info.version)).ok);
 assert(!(await install({...event,senderFrame:{url:'file:///any'}},info.version)).ok);
 assert(!(await install(event,'10.4.34')).ok);
 mock.isAuthenticated=false;assert(!(await run()).ok);mock.isAuthenticated=true;
 assert.equal(downloaded,0);
 mock.remote=async()=>Buffer.from('bad');assert.match((await run()).error,/SHA-256/);assert.equal(backups,0);
 mock.remote=async()=>valid;
 const capture=mock.saveMigrationSnapshot;
 mock.saveMigrationSnapshot=async()=>{throw Error('snapshot unavailable')};
 assert.match((await run()).error,/snapshot/);assert(!exited&&!saveRecord);
 mock.saveMigrationSnapshot=capture;stages.length=0;
 const result=run();assert(!(await run()).ok);
 const ok=await result;assert(ok.ok,ok.error);assert(exited);assert.equal(backups,1);
 assert.equal(saveRecord.previousUiVersion,'10.4.32');assert.equal(saveRecord.uiSha256,info.sha256);
 assert.deepEqual(stages,['check','download','verify','backup','apply','restart']);
 console.log('PASS main frame, login, stale offer, single invocation, bad download, failed backup, stage events, rollback metadata and restart');
}
if(require.main===module)checks().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1});
module.exports={fixture,pack,root};

