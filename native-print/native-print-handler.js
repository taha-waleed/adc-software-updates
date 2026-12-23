// MLX_RECEIPT_DIRECT_PRINT_20261223
// Only the registered receipt preview can access the receipt printer API.
const receiptWindows=new Map();
let receiptPrinting=false;
function receiptEntry(event){
 const entry=receiptWindows.get(event.sender.id);
 return isAuthenticated&&entry&&!entry.child.isDestroyed()?entry:null;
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
  return {ok:true,printers:devices.map(p=>({name:p.name,label:p.displayName||p.name})),selected,paper};
 }catch(e){return {ok:false,error:String(e.message||e)}}
});
on('receiptDirectPrint',async(event,input)=>{
 const entry=receiptEntry(event),queued=[];
 if(!entry)return {ok:false,error:'Sign in and open a MediLab receipt.',queued};
 if(receiptPrinting)return {ok:false,error:'Another receipt is being printed. Please wait.',queued};
 const {mode,deviceName,paper}=input||{};
 if(!['patient','centre','both'].includes(mode)||typeof deviceName!=='string'||!deviceName||!['58','80'].includes(paper))
  return {ok:false,error:'Select a valid receipt printer and paper width.',queued};
 receiptPrinting=true;
 const page=entry.child.webContents;
 try {
  const {devices}=await receiptPrinters(page);
  if(!devices.some(p=>p.name===deviceName))throw new Error('The selected printer is unavailable. Choose an installed printer.');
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
  try{if(!entry.child.isDestroyed())await page.executeJavaScript("document.body.classList.remove('only-patient','only-centre')")}catch{}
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
