const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const handlers={},jobs=[],scripts=[],events={};
let saved={},failCopy=0,auth=true,counter=100;
const parent={isDestroyed:()=>false,webContents:{id:1}};
class Win{
 constructor(opts){this.opts=opts;this.webContents={id:++counter,setWindowOpenHandler(){},on(){},getPrintersAsync:async()=>[{name:'THERMAL',displayName:'Thermal',isDefault:true}],executeJavaScript:async s=>{scripts.push(s);return 140000},print:(opts,callback)=>{jobs.push(opts);callback(jobs.length!==failCopy,'Test failure')}};Win.last=this}
 removeMenu(){}on(n,fn){events[n]=fn}isDestroyed(){return false}async loadURL(){}
}
const scope={on:(n,f)=>handlers[n]=f,config:()=>saved,save:p=>{saved={...saved,...p}},get isAuthenticated(){return auth},win:parent,BrowserWindow:Win,Buffer,path,__dirname:__dirname};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'native-print-handler.js'),'utf8'),scope);
(async()=>{
 const markup='<meta name="medilab-native-receipt" content="1"><div class="patient-copy"></div><div class="centre-copy"></div>';
 assert.equal((await handlers.openPrintPreview({sender:{id:1}},markup)).ok,true);
 const e={sender:{id:Win.last.webContents.id}};
 assert(Win.last.opts.webPreferences.preload.endsWith('receipt-print-preload.js'));
 assert.equal((await handlers.receiptPrinters(e)).selected,'THERMAL');
 assert.equal((await handlers.receiptDirectPrint({sender:{id:999}},{mode:'both',paper:'80',deviceName:'THERMAL'})).ok,false);
 const r=await handlers.receiptDirectPrint(e,{mode:'both',paper:'80',deviceName:'THERMAL'});
 assert.equal(r.ok,true);assert.equal(r.queued.join(','),'patient,centre');
 assert.equal(jobs.length,2);assert(jobs.every(j=>j.silent===true&&j.deviceName==='THERMAL'&&j.copies===1&&j.pageSize.width===80000));
 assert(scripts[0].includes("only-patient',true")&&scripts[1].includes("only-centre',true"));
 failCopy=4;const partial=await handlers.receiptDirectPrint(e,{mode:'both',paper:'58',deviceName:'THERMAL'});
 assert.equal(partial.ok,false);assert.equal(partial.queued.join(','),'patient');assert.equal(jobs.length,4);assert.equal(jobs[2].pageSize.width,58000);
 assert.equal(saved.receiptPrinterName,'THERMAL');assert.equal(saved.receiptPaper,'58');
 const unknown=await handlers.receiptDirectPrint(e,{mode:'both',paper:'80',deviceName:'missing'});
 assert.equal(unknown.ok,false);assert.equal(jobs.length,4);
 auth=false;assert.equal((await handlers.receiptDirectPrint(e,{mode:'both',paper:'80',deviceName:'THERMAL'})).ok,false);
 auth=true;await handlers.openPrintPreview({sender:{id:1}},'<html><body>Regular report</body></html>');
 assert.equal(Win.last.opts.webPreferences.preload,undefined);
 console.log('PASS two sequential silent jobs, selected printer, paper width, partial failure, unauthorized sender, and report isolation');
})().catch(e=>{console.error(e);process.exitCode=1});
