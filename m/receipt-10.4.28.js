(function(){
 'use strict';
 const api=window.medilabReceiptPrint, $=id=>document.getElementById(id);
 const area=$('receiptArea'),status=$('receiptStatus'),printer=$('receiptPrinter'),paper=$('receiptPaper'),method=$('receiptMethod');
 const buttons=Array.from(document.querySelectorAll('[data-print-copy]'));
 let busy=false,ready=!api,posDevices=[];
 const say=text=>{status.textContent=text};
 const direct=()=>!!api&&method.value==='direct';
 const pos80=()=>direct()&&posDevices.includes(printer.value);
 const oldPos=()=>api&&ready&&/^POS[- _]?80(?: \(Copy [0-9]+\))?$/i.test(printer.value)&&!posDevices.includes(printer.value);
 function refresh(){
  buttons.forEach(b=>b.disabled=busy||(direct()&&(!ready||!printer.value)));
  printer.disabled=busy||!direct()||!ready;
  method.disabled=busy;
  if(pos80())paper.value='80';
  paper.disabled=busy||pos80();
  document.body.dataset.paper=paper.value==='58'?'58':'80';
 }
 function describe(){
  refresh();
  if(oldPos())say('Install the 10.4.28 Windows POS-80 fix for direct printing. Windows dialog is available now.');
  else if(!direct())say('Windows print dialog. Match the paper width and use one copy.');
  else if(!printer.value)say('Select a thermal printer.');
  else if(pos80())say('POS-80 direct • 80 mm. Use Test Print once before printing receipts.');
  else say('Direct image printing. If slips are blank, use Windows dialog or install the POS-80 fix.');
 }
 async function init(){
  $('receiptMethodLabel').hidden=!api;
  method.value=api?'direct':'dialog';
  refresh();
  if(!api){describe();return}
  try{
   const r=await api.printers();
   if(!r.ok)throw Error(r.error);
   printer.replaceChildren(new Option('Choose thermal printer',''));
   for(const p of r.printers)printer.add(new Option(p.label,p.name));
   printer.value=r.selected||'';paper.value=r.paper==='58'?'58':'80';
   posDevices=Array.isArray(r.pos80)?r.pos80:[];
   $('receiptPrinterLabel').hidden=false;
   ready=true;if(oldPos())method.value='dialog';describe();
  }catch(e){
   method.value='dialog';method.querySelector('[value="direct"]').disabled=true;
   refresh();say('Printer list unavailable. Windows dialog is available.');
  }
 }
 for(const control of [printer,paper,method])control.addEventListener('change',describe);
 const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 function source(copy){
  if(copy==='test'){
   const t=document.createElement('section');
   t.className='thermal thermal-test';
   t.innerHTML='<div class="receipt-centre">MEDILAB X</div><div class="receipt-copy">TEST PRINT</div><div class="test-digits">0123456789</div><div class="receipt-thanks">End of test</div>';
   return t;
  }
  const t=area.querySelector('.'+copy+'-copy .thermal');
  if(!t||!t.querySelector('.receipt-centre')?.textContent.trim()||
     !t.querySelector('.receipt-meta strong')||!t.querySelector('.receipt-totals strong')?.textContent.trim()||
     t.querySelector('.receipt-copy')?.textContent.trim()!==copy.toUpperCase()+' COPY')
     throw Error('Receipt incomplete. Close and reopen the preview.');
  return t.cloneNode(true);
 }
 // Capture only the chosen slip, including the inline QR. No preview buttons,
 // scrolling, remote assets, patient files, or print-time visibility switches.
 async function prepare(copy){
  const t=source(copy),isTest=copy==='test',narrow=paper.value==='58';
  const width=narrow?384:pos80()?512:576;
  const mount=document.createElement('div');
  mount.className='receipt-measure';mount.setAttribute('aria-hidden','true');
  mount.append(t);document.body.append(mount);
  try{
   await document.fonts.ready;
   const rect=t.getBoundingClientRect();
   const scale=width/rect.width,height=Math.ceil(rect.height*scale);
   if(!(height>=120&&height<=8000))throw Error('Unexpected receipt size. Use Windows dialog.');
   const regions=(isTest?['.receipt-centre','.test-digits']:['.receipt-head','.receipt-meta','.receipt-totals','.receipt-copy']).map(sel=>{
    const r=t.querySelector(sel).getBoundingClientRect();
    return [Math.max(0,Math.floor((r.top-rect.top)*scale)),Math.min(height,Math.ceil((r.bottom-rect.top)*scale))];
   });
   const css=document.querySelector('style').textContent.split('@media screen')[0].replaceAll('body','#page');
   const page=document.createElement('div');page.id='page';page.dataset.paper=paper.value;
   const style=document.createElement('style');
   style.textContent=css+' #page,#page .thermal{width:100%;margin:0;padding:0} #page .thermal{padding:2mm 0}';
   page.append(style,t.cloneNode(true));
   const markup=new XMLSerializer().serializeToString(page);
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+rect.width+' '+height/scale+'"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>';
   const picture=new Image();
   picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
   await picture.decode();
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.fillStyle='white';ctx.fillRect(0,0,width,height);ctx.drawImage(picture,0,0);
   const raw=ctx.getImageData(0,0,width,height),pixels=raw.data;
   const dots=new Uint16Array(height),bits=new Uint8Array(width*height/8);
   let total=0;
   for(let i=0;i<width*height;i++){
    const off=i*4,ink=pixels[off]<160;
    if(ink){++total;++dots[Math.floor(i/width)];bits[i>>3]|=128>>(i&7)}
    pixels[off]=pixels[off+1]=pixels[off+2]=ink?0:255;
   }
   if(total<width||total>width*height*0.55||regions.some(([a,b])=>dots.slice(a,b).reduce((x,y)=>x+y,0)<80))
    throw Error('Empty or incomplete receipt image. Use Windows dialog.');
   ctx.putImageData(raw,0,0);
   const img=new Image();img.alt=copy+' copy';img.src=canvas.toDataURL('image/png');
   await img.decode();
   if(img.naturalHeight!==height||img.naturalWidth!==width)throw Error('Receipt image unavailable.');
   let data='';
   if(pos80())for(let i=0;i<bits.length;i+=12288)data+=btoa(String.fromCharCode(...bits.subarray(i,i+12288)));
   return {copy,img,data};
  }finally{mount.remove()}
 }
 function shell(copy,content){
  const host=document.createElement('div');
  host.className=(copy==='centre'?'centre':'patient')+'-copy';
  host.append(content);return host;
 }
 function imageSheet(job){
  const sheet=document.createElement('section');
  sheet.className='thermal receipt-image';sheet.append(job.img);
  return shell(job.copy,sheet);
 }
 async function dialog(copies){
  const pages=copies.map(c=>shell(c,source(c)));
  const preview=Array.from(area.childNodes);
  try{
   area.replaceChildren(...pages);
   await document.fonts.ready;await frame();
   if(pages.some(x=>!x.innerText.trim()||!x.offsetHeight))throw Error('No printable content.');
   window.print();
  }finally{area.replaceChildren(...preview)}
 }
 window.printCopies=async function(mode){
  if(busy||!['patient','centre','both','test'].includes(mode))return;
  if(direct()&&(!ready||!printer.value)){say('Select the thermal printer.');return}
  if(direct()&&oldPos()){say('Direct POS-80 printing requires the Windows fix. Select Windows dialog.');return}
  const copies=mode==='both'?['patient','centre']:[mode],queued=[];
  const preview=Array.from(area.childNodes);
  busy=true;refresh();
  try{
   if(!direct()){await dialog(copies);return}
   say('Preparing '+(mode==='test'?'one test slip…':'receipt…'));
   const jobs=[];
   for(const copy of copies)jobs.push(await prepare(copy));
   const send=async request=>{
    const r=await api.print(request);
    if(Array.isArray(r?.queued))queued.push(...r.queued);
    if(!r?.ok)throw Error(r?.error||'Print job was not confirmed.');
   };
   const options={deviceName:printer.value,paper:paper.value};
   if(pos80()){
    await send({...options,mode,rasters:jobs.map(j=>j.data)});
   }else{
    // The original desktop bridge measures a single .thermal before each job.
    // Keep only that finished image in its document until the callback returns.
    for(const job of jobs){
     area.replaceChildren(imageSheet(job));await frame();
     if(!job.img.complete||!job.img.offsetHeight)throw Error('Empty print image.');
     await send({...options,mode:job.copy==='test'?'patient':job.copy});
    }
   }
   say(mode==='test'?'One test queued. Check for printed digits.':queued.length===2?'Both copies sent as separate print jobs.':'One receipt sent to printer.');
  }catch(e){
   say((queued.length?'Already queued: '+queued.join(', ')+'. ':'')+String(e.message||e)+' Check the queue before retrying. Windows dialog is available.');
  }finally{
   if(!preview.every(n=>n.parentNode===area))area.replaceChildren(...preview);
   document.body.classList.remove('only-patient','only-centre');
   busy=false;refresh();
  }
 };
 buttons.forEach(b=>b.addEventListener('click',()=>window.printCopies(b.dataset.printCopy)));
 init();
})();
