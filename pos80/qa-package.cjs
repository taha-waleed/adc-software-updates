'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),os=require('node:os'),cp=require('node:child_process'),path=require('node:path');
const bundle=path.resolve(process.argv[2]);
const from=name=>fs.readFileSync(path.join(bundle,name),'utf8');
const upgrade=require(path.join(bundle,'patch.js'));
const original="const DEFAULT_SOURCE='main/m/update.json';let isAuthenticated=true;function config(){} function save(){} function bind(){\n"+from('original-print-handler.txt')+"}\n";
const prior=original.replace(from('original-print-handler.txt'),()=>from('previous-print-handler.txt'));
const newMain=upgrade.revise(original);
new vm.Script(newMain);
assert.equal(upgrade.revise(prior),newMain);
assert.equal(upgrade.revise(prior.replace(/\n/g,'\r\n')).replace(/\r\n/g,'\n'),newMain);
assert.throws(()=>upgrade.revise(newMain));
assert.throws(()=>upgrade.revise(prior.replace("const receiptWindows","var receiptWindows")));
function makeFixture(main){
 const source={'main.js':main,'package.json':JSON.stringify({name:'medilab-x-standard',main:'main.js',productName:'MediLab X',version:'10.4.1'}),'index.html':'synthetic clinical HTML','preload.js':'original preload'};
 if(main===prior)source['receipt-print-preload.js']=from('receipt-print-preload.js');
 const files={},chunks=[];let offset=0;
 for(const [k,value] of Object.entries(source)){
  const data=Buffer.from(value);files[k]={offset:String(offset),size:data.length,integrity:upgrade.integrity(data,{blockSize:4194304,hash:'a'.repeat(64)})};
  offset+=data.length;chunks.push(data);
 }
 const j=Buffer.from(JSON.stringify({files})),padded=(j.length+3)&~3,n=8+padded,h=Buffer.alloc(8+n);
 h.writeUInt32LE(4,0);h.writeUInt32LE(n,4);h.writeUInt32LE(4+padded,8);h.writeUInt32LE(j.length,12);j.copy(h,16);
 return Buffer.concat([h,...chunks]);
}
function testPatch(main){
 const bytes=makeFixture(main),result=upgrade.make(upgrade.parse(bytes),Buffer.from(newMain)),a=upgrade.parse(result);
 assert.equal(upgrade.read(a,'index.html').toString(),'synthetic clinical HTML');
 assert.equal(upgrade.read(a,'main.js').toString(),newMain);
 assert.equal(upgrade.read(a,'receipt-print-preload.js').toString(),from('receipt-print-preload.js'));
 if(process.platform!=='win32')return;
 assert.equal(process.env.GITHUB_ACTIONS,'true');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'POS eighty '));
 const file=path.join(dir,'resources','app.asar');
 fs.mkdirSync(path.dirname(file));fs.writeFileSync(file,bytes);fs.writeFileSync(path.join(dir,'MediLab X.exe'),'fixture');
 const invoke=cmd=>cp.execFileSync(process.execPath,[path.join(bundle,'patch.js'),cmd,dir],{encoding:'utf8'});
 assert.match(invoke('check'),/PATCHABLE: receipt/);
 assert.match(invoke('fix'),/SUCCESS: POS-80/);assert(fs.readFileSync(file).equals(result));
 assert.match(invoke('fix'),/ALREADY PATCHED/);
 assert.match(invoke('undo'),/UNDO SUCCESS/);assert(fs.readFileSync(file).equals(bytes));
 console.log('PASS Windows installer check, upgrade, duplicate refusal and exact undo from '+(main===prior?'10.4.25':'original'));
}
testPatch(original);testPatch(prior);
console.log('PASS ASAR upgrade from either version, unknown source refusal, CRLF and preload integrity');
const handlers={},calls=[],parent={isDestroyed:()=>false,webContents:{id:1}};
let auth=true,fail='',saved={},running=0;
class Win{
 constructor(){this.webContents={id:2,mainFrame:{},setWindowOpenHandler(){},on(){},getPrintersAsync:async()=>[{name:'POS-80',isDefault:true},{name:'Office'}],print:()=>{throw Error('Old direct print path called')}};Win.last=this}
 removeMenu(){} on(){} isDestroyed(){return false} async loadURL(){}
}
const runner={execFile(file,args,opt,cb){
 assert.equal(path.basename(file),'MediLabX.Pos80.10.4.28.exe');
 assert.equal(args[0],'POS-80');assert.equal(running++,0);
 return {stdin:{on(){},end(buf){calls.push([args[1],buf]);setImmediate(()=>{running--;if(args[1]===fail)cb(Error('offline'),'','offline');else cb(null,'QUEUED 42\n','')})}}};
}};
const scope={on:(n,fn)=>handlers[n]=fn,config:()=>saved,save:v=>{saved={...saved,...v}},get isAuthenticated(){return auth},win:parent,
 BrowserWindow:Win,Buffer,path,process:{resourcesPath:bundle},require:id=>id==='node:child_process'?runner:require(id),__dirname:bundle};
vm.runInNewContext(from('native-print-handler.js'),scope);
(async()=>{
 const markup='<meta name="medilab-native-receipt" content="1"><div class="patient-copy"></div><div class="centre-copy"></div>';
 assert((await handlers.openPrintPreview({sender:{id:1}},markup)).ok);
 const ev={sender:{id:2},senderFrame:Win.last.webContents.mainFrame};
 assert.equal((await handlers.receiptPrinters(ev)).pos80.join(),'POS-80');
 const rows=['patient','centre','test'].map(k=>fs.readFileSync(path.join(process.argv[3],'medilab28-'+k+'.bits')));
 const opts={mode:'both',paper:'80',deviceName:'POS-80',rasters:rows.slice(0,2).map(b=>b.toString('base64'))};
 const send=o=>handlers.receiptDirectPrint(ev,{...opts,...o});
 for(const invalid of [{deviceName:'Office'},{deviceName:'missing'},{paper:'58'},{rasters:[]},{rasters:[opts.rasters[0],opts.rasters[0]]},{rasters:[opts.rasters[0],Buffer.alloc(64000).toString('base64')]}])assert(!(await send(invalid)).ok);
 assert(!(await handlers.receiptDirectPrint({sender:{id:99}},opts)).ok);
 assert(!(await handlers.receiptDirectPrint({sender:{id:2},senderFrame:{}},opts)).ok);
 assert.equal(calls.length,0);
 const first=send({});assert(!(await send({})).ok);
 const ok=await first;assert(ok.ok,ok.error);assert.equal(ok.queued.join(','),'patient,centre');
 assert(calls[0][1].equals(rows[0])&&calls[1][1].equals(rows[1]));
 assert((await send({mode:'test',rasters:[rows[2].toString('base64')]})).ok);
 assert(calls[2][1].equals(rows[2]));
 fail='centre';
 const partial=await send({});assert(!partial.ok&&partial.queued.join()==='patient');
 auth=false;assert(!(await send({})).ok);
 assert.equal(calls.length,5);
 console.log('PASS bridge sends exact selected patient, centre and test image bytes. Duplicate, blank, unauthorized, mismatched and partial jobs guarded.');
})().catch(e=>{console.error(e);process.exitCode=1});
