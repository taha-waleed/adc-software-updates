// MLX_POS80_RECEIPTS_10428
// Only for local POS-80 queues configured with the 10.4.28 Windows helper.
const pos80Queue=name=>typeof name==='string'&&/^POS[- _]?80(?: \(Copy [0-9]+\))?$/i.test(name);
function pos80Rows(encoded,copy){
 if(typeof encoded!=='string'||encoded.length>682668||encoded.length<10240)
  throw Error('Missing POS-80 image. Install the 10.4.28 UI and reopen the receipt.');
 const bits=Buffer.from(encoded,'base64');
 if(bits.toString('base64')!==encoded||bits.length%64||bits.length<64*120||bits.length>64*(copy==='test'?650:8000))
  throw Error('Invalid receipt size. No receipt was sent.');
 let ink=0;
 for(let x of bits)while(x){x&=x-1;ink++}
 if(ink<512||ink>bits.length*4.4)throw Error('Blank or invalid receipt. No receipt was sent.');
 return bits;
}
function sendPos80(device,copy,bits){
 const exe=path.join(process.resourcesPath,'MediLabX.Pos80.10.4.28.exe');
 const actual=require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(exe)).digest('hex');
 if(actual!=='__POS80_DIGEST__')throw Error('POS-80 helper differs from the installed version. Use Windows dialog.');
 return new Promise((resolve,reject)=>{
  const child=require('node:child_process').execFile(exe,[device,copy],{windowsHide:true,timeout:30000,maxBuffer:4096,encoding:'utf8'},(err,out,stderr)=>{
   if(err||!/^QUEUED \d+$/.test(out.trim())){
    reject(Error('POS-80 queue did not confirm the '+copy+' job. '+String(stderr||'Check Windows printer status.').trim().slice(0,140)));
   }else resolve();
  });
  child.stdin.on('error',()=>reject(Error('Writing the receipt failed. Check the POS-80 queue.')));
  child.stdin.end(bits);
 });
}
// Only the registered receipt preview can access the receipt printer API.
const receiptWindows=new Map();
let receiptPrinting=false;
function receiptEntry(event){
 const entry=receiptWindows.get(event.sender.id);
 if(!isAuthenticated||!entry||entry.child.isDestroyed())return null;
 if(event.senderFrame&&event.senderFrame!==entry.child.webContents.mainFrame)return null;
 return entry;
}
async function receiptPrinters(page){
 const devices=await page.getPrintersAsync();
 const saved=config().receiptPrinterName;
 const selected=saved?(devices.find(p=>p.name===saved)?.name||''):(devices.find(p=>p.isDefault)?.name||'');
 return {devices,selected,paper:config().receiptPaper==='58'?'58':'80'};
}
on('receiptPrinters',async(event)=>{
 const entry=receiptEntry(event);
 if(!entry)return {ok:false,error:'Sign in and open a MediLab receipt.'};
 try{
  const {devices,selected,paper}=await receiptPrinters(entry.child.webContents);
  return {ok:true,pos80:devices.map(p=>p.name).filter(pos80Queue),printers:devices.map(p=>({name:p.name,label:p.displayName||p.name})),selected,paper};
 }catch(e){return {ok:false,error:String(e.message||e)}}
});
on('receiptDirectPrint',async(event,input)=>{
 const entry=receiptEntry(event),queued=[];
 if(!entry)return {ok:false,error:'Sign in and open a MediLab receipt.',queued};
 if(receiptPrinting)return {ok:false,error:'Another receipt is being printed. Please wait.',queued};
 const {mode,deviceName,paper}=input||{};
 if(!['patient','centre','both','test'].includes(mode)||typeof deviceName!=='string'||!deviceName||!['58','80'].includes(paper))
  return {ok:false,error:'Select a valid receipt printer and paper width.',queued};
 receiptPrinting=true;
 const page=entry.child.webContents;
 try {
  const {devices}=await receiptPrinters(page);
  if(!devices.some(p=>p.name===deviceName))throw new Error('The selected printer is unavailable. Choose an installed printer.');
  if(pos80Queue(deviceName)){
   if(paper!=='80')throw Error('Choose 80 mm for POS-80.');
   const copies=mode==='both'?['patient','centre']:[mode];
   if(!Array.isArray(input.rasters)||input.rasters.length!==copies.length)
    throw Error('Install the MediLab X 10.4.28 update and open a fresh receipt.');
   const images=copies.map((copy,i)=>pos80Rows(input.rasters[i],copy));
   if(images.length===2&&images[0].equals(images[1]))throw Error('The two print images are identical. Reopen the receipt.');
   save({receiptPrinterName:deviceName,receiptPaper:paper});
   for(let i=0;i<copies.length;i++){
    if(!isAuthenticated||entry.child.isDestroyed())throw Error('Receipt preview was closed or signed out.');
    await sendPos80(deviceName,copies[i],images[i]);
    queued.push(copies[i]);
   }
   return {ok:true,queued};
  }
  if(input.rasters||mode==='test')throw Error('Choose the registered POS-80 printer.');
  save({receiptPrinterName:deviceName,receiptPaper:paper});
  for(const copy of mode==='both'?['patient','centre']:[mode]){
   if(!isAuthenticated||entry.child.isDestroyed())throw new Error('Receipt preview was closed or signed out.');
   const selector=copy==='patient'?'.patient-copy .thermal':'.centre-copy .thermal';
   const height=await page.executeJavaScript(`(async()=>{
    document.body.dataset.paper=${JSON.stringify(paper)};
    document.body.classList.toggle('only-patient',${copy==='patient'});
    document.body.classList.toggle('only-centre',${copy==='centre'});
    await document.fonts.ready;
    const el=document.querySelector(${JSON.stringify(selector)});
    if(!el)throw Error('Receipt copy is missing');
    return Math.ceil(el.getBoundingClientRect().height*25400/96)+3000;
   })()`);
   if(!Number.isFinite(height)||height<20000||height>1000000)throw new Error('Receipt length is outside the supported thermal range.');
   const result=await new Promise(resolve=>page.print({
    silent:true,deviceName,printBackground:false,color:false,copies:1,
    margins:{marginType:'none'},pageSize:{width:Number(paper)*1000,height}
   },(success,failureReason)=>resolve({success,failureReason})));
   if(!result.success)throw new Error(result.failureReason||'Windows did not queue the '+copy+' copy.');
   queued.push(copy);
  }
  return {ok:true,queued};
 }catch(e){return {ok:false,error:String(e.message||e),queued}}
 finally{
  try{if(!pos80Queue(deviceName)&&!entry.child.isDestroyed())await page.executeJavaScript("document.body.classList.remove('only-patient','only-centre')")}catch{}
  receiptPrinting=false;
 }
});
on('openPrintPreview', async (event, html) => {
 try {
  const markup=String(html||'');
  if(!markup.trim() || Buffer.byteLength(markup,'utf8')>1024*1024) return {ok:false,error:'Invalid or oversized print preview'};
  const receipt=markup.includes('<meta name="medilab-native-receipt" content="1">')&&markup.includes('class="patient-copy"')&&markup.includes('class="centre-copy"');
  if(receipt&&(!win||win.isDestroyed()||event.sender.id!==win.webContents.id||!isAuthenticated))return {ok:false,error:'Sign in before printing.'};
  const prefs={sandbox:true,nodeIntegration:false,contextIsolation:true,webSecurity:true};
  if(receipt)prefs.preload=path.join(__dirname,'receipt-print-preload.js');
  const child=new BrowserWindow({width:630,height:800,minWidth:360,minHeight:420,autoHideMenuBar:true,backgroundColor:'#ffffff',title:'MediLab X • Print Preview',parent:win||undefined,webPreferences:prefs});
  child.removeMenu();
  child.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  if(receipt){
   const id=child.webContents.id;
   receiptWindows.set(id,{child});
   child.on('closed',()=>receiptWindows.delete(id));
   child.webContents.on('will-navigate',e=>e.preventDefault());
   child.webContents.on('will-attach-webview',e=>e.preventDefault());
  }
  try{await child.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(markup))}
  catch(e){if(!child.isDestroyed())child.close();throw e}
  return {ok:true};
 }catch(e){return {ok:false,error:String(e?.message||e)}}
});
