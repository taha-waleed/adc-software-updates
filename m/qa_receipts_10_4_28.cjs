const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('/tmp/MediLabX-10.4.28-QA.html','utf8');

const cases=[
 ['partial',{discount:1000,received:2000},[['Total Amount','Rs 10,000'],['Discount','Rs 1,000'],['Received Amount','Rs 2,000'],['Balance','Rs 7,000']]],
 ['paid',{discount:0,received:10000},[['Total Amount','Rs 10,000'],['Received Amount','Rs 10,000']]],
 ['discounted',{discount:'1000',received:'9000'},[['Total Amount','Rs 10,000'],['Discount','Rs 1,000'],['Received Amount','Rs 9,000']]],
 ['unpaid',{discount:'0',received:0},[['Total Amount','Rs 10,000'],['Received Amount','Rs 0'],['Balance','Rs 10,000']]],
 ['legacy',{received:6000},[['Total Amount','Rs 10,000'],['Received Amount','Rs 6,000'],['Balance','Rs 4,000']]],
 ['waived',{discount:10000,received:0},[['Total Amount','Rs 10,000'],['Discount','Rs 10,000'],['Received Amount','Rs 0']]],
 ['multiple',{tests:[{name:'Test A & B',price:8000},{name:'Test <C>',price:2000}],discount:0,received:1000},[['Total Amount','Rs 10,000'],['Received Amount','Rs 1,000'],['Balance','Rs 9,000']]]
];
async function checkTables(page,expected,multiple){
 const copies=await page.locator('.thermal').evaluateAll(items=>items.map(el=>{
  const tests=el.querySelector('.receipt-tests'),bill=el.querySelector('.receipt-totals');
  const cells=[...el.querySelectorAll('th,td')];
  const white=cells.every(c=>{
   const s=getComputedStyle(c);
   return s.backgroundColor==='rgb(255, 255, 255)'&&s.color==='rgb(0, 0, 0)'&&
    ['Top','Bottom','Left','Right'].every(k=>s['border'+k+'Style']==='solid'&&s['border'+k+'Width']==='1px');
  });
  const col=tests.rows[0].cells[2].getBoundingClientRect();
  const aligned=[...tests.rows,...bill.rows].every(r=>{
   const a=r.lastElementChild,box=a.getBoundingClientRect();
   return Math.abs(box.left-col.left)<1&&Math.abs(box.right-col.right)<1&&getComputedStyle(a).textAlign==='right';
  });
  const fits=cells.every(c=>c.scrollWidth<=c.clientWidth+1)&&[...bill.querySelectorAll('strong')].every(e=>e.getClientRects().length===1);
  const separated=bill.getBoundingClientRect().top-tests.getBoundingClientRect().bottom>=4;
  const read=body=>[...body.rows].map(r=>[...r.cells].map(c=>c.textContent));
  return {white,aligned,fits,separated,rows:read(bill),tests:read(tests),font:getComputedStyle(bill.querySelector('strong')).fontSize};
 }));
 assert.equal(copies.length,2);
 for(const c of copies){
  assert(c.white&&c.aligned&&c.fits&&c.separated,JSON.stringify(c));
  assert.equal(c.font,'13.5px');
  assert.deepEqual(c.rows,expected);
  assert.deepEqual(c.tests[0],['Sr.','TEST NAME','AMOUNT']);
  assert.deepEqual(c.tests.slice(1),multiple?[['1','Test A & B','8,000'],['2','Test <C>','2,000']]:[['1','CE CT Abdomen Pancreatic Protocol','10,000']]);
 }
}
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try {
 const app=await b.newPage({viewport:{width:1280,height:760}});
 await app.route('**/*',r=>r.request().url()==='https://medilab-qa.invalid/'?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort());
 await app.goto('https://medilab-qa.invalid/',{waitUntil:'domcontentloaded'});await app.waitForTimeout(900);
 const p=await b.newPage({viewport:{width:630,height:900},deviceScaleFactor:2});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const [scenario,payment,expected] of cases){
  const markup=await app.evaluate(async payment=>{
   window.adcDesktop={openPrintPreview:async html=>{window.__receipt=html;return {ok:true}}};
   const record={receipt:'AH-1003',date:'2026-12-23',createdAt:'2026-12-23T12:48:00',name:'Synthetic Patient',age:'35 Years',gender:'Male',phone:'03000000000',mr:'001',doctor:'Self',tests:[{name:'CE CT Abdomen Pancreatic Protocol',price:10000,modality:'CT'}],subtotal:10000,...payment};
   await showReceipt(Object.freeze(record));return window.__receipt;
  },payment);
  assert(markup.includes('medilab-native-receipt'));
  if(scenario==='partial')fs.writeFileSync('/tmp/receipt-10428.html',markup);
  await p.setContent(markup);
  for(const width of ['80','58']){
   await p.locator('#receiptPaper').selectOption(width);
   if(scenario==='partial'||scenario==='paid'){
    await p.locator('.patient-copy .thermal').screenshot({path:'/tmp/medilab28-'+scenario+'-'+width+'.png'});
    if(scenario==='partial')await p.locator('.centre-copy .thermal').screenshot({path:'/tmp/medilab28-centre-'+width+'.png'});
   }
   await checkTables(p,expected,scenario==='multiple');
   await p.emulateMedia({media:'print'});
   await checkTables(p,expected,scenario==='multiple');
   if(scenario==='partial'){
    const m=await p.evaluate(()=>({font:getComputedStyle(document.querySelector('.receipt-totals strong')).fontFamily,size:getComputedStyle(document.querySelector('.receipt-meta strong')).fontSize,qr:!!document.querySelector('.receipt-qr svg')}));
    assert(m.font.includes('Arial'));assert.equal(m.size,'13px');assert(m.qr);
    await p.evaluate(()=>document.body.classList.add('only-patient'));assert.equal(await p.locator('.centre-copy').isVisible(),false);
    await p.pdf({path:'/tmp/medilab28-patient-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
    await p.evaluate(()=>{document.body.classList.remove('only-patient');document.body.classList.add('only-centre')});assert.equal(await p.locator('.patient-copy').isVisible(),false);
    await p.pdf({path:'/tmp/medilab28-centre-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
    await p.evaluate(()=>document.body.classList.remove('only-centre'));
    assert.equal(await p.locator('.centre-copy').evaluate(e=>getComputedStyle(e).breakBefore),'page');
    await p.pdf({path:'/tmp/medilab28-both-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
   }
   if(scenario==='paid')await p.pdf({path:'/tmp/medilab28-paid-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
   await p.emulateMedia({media:'screen'});
   console.log('PASS '+width+'mm '+scenario+' patient and centre copies in preview and print, white boxes and aligned amounts');
  }
 }
 assert.equal(errors.length,0,errors.join(';'));
 await p.close();

 const native=await b.newPage({viewport:{width:630,height:900}});
 await native.addInitScript(()=>{
  window.calls=[];window.dialogs=[];
  window.medilabReceiptPrint={
   printers:async()=>({ok:true,printers:[{label:'POS-80',name:'POS-80'},{label:'Legacy',name:'Legacy'}],pos80:['POS-80'],selected:'POS-80',paper:'80'}),
   print:async o=>{
    const sheets=document.querySelectorAll('#receiptArea .thermal');
    const el=sheets[0],img=el?.querySelector('img');
    window.calls.push({o,count:sheets.length,img:img?.src,alt:img?.alt});
    if(window.fail&&o.mode==='centre')return {ok:false,queued:[],error:'Offline'};
    return {ok:true,queued:o.mode==='both'?['patient','centre']:[o.mode]};
   }
  };
  window.print=()=>window.dialogs.push(document.getElementById('receiptArea').innerText);
 });
 native.on('pageerror',e=>errors.push(e.message));
 await native.goto('file:///tmp/receipt-10428.html');
 await native.waitForFunction(()=>document.getElementById('receiptStatus').textContent.includes('POS-80 direct'));
 const run=async mode=>native.evaluate(async mode=>{
  window.calls=[];window.dialogs=[];
  await window.printCopies(mode);
  return {calls:window.calls,dialogs:window.dialogs,status:document.querySelector('#receiptStatus').textContent,
   restored:document.querySelectorAll('#receiptArea .receipt-meta').length===2&&!document.querySelector('.receipt-measure')};
 },mode);
 const r=await run('both');
 console.log('POS-80:',r.status);
 assert.equal(r.calls.length,1,r.status);
 assert.equal(r.dialogs.length,0);assert(r.restored);
 const packet=r.calls[0].o;
 assert.equal(packet.mode,'both');assert.equal(packet.deviceName,'POS-80');assert.equal(packet.paper,'80');
 assert.equal(packet.rasters.length,2);assert.notEqual(packet.rasters[0],packet.rasters[1]);
 function saveRaster(copy,s) {
  const bytes=Buffer.from(s,'base64');assert.equal(bytes.length%64,0);assert(bytes.length>=64*120&&bytes.length<=64*8000);
  fs.writeFileSync('/tmp/medilab28-'+copy+'.bits',bytes);
 }
 saveRaster('patient',packet.rasters[0]);saveRaster('centre',packet.rasters[1]);
 for(const [i,key] of ['patient','centre'].entries()){
  const one=await run(key);assert.equal(one.calls[0].o.rasters.length,1);
  assert.equal(one.calls[0].o.rasters[0],packet.rasters[i]);
 }
 const test=await run('test');assert.equal(test.calls.length,1,test.status);assert.equal(test.calls[0].o.mode,'test');
 assert.equal(test.calls[0].o.rasters.length,1);
 saveRaster('test',test.calls[0].o.rasters[0]);
 assert(test.calls[0].o.rasters[0].length<packet.rasters[0].length/2);
 console.log('PASS real POS-80 image payloads, single-copy parity and shorter test slip');
 await native.selectOption('#receiptPrinter','Legacy');
 for(const w of ['80','58']){
  await native.selectOption('#receiptPaper',w);
  const legacy=await run('both');assert(legacy.restored);assert.equal(legacy.dialogs.length,0);
  assert.deepEqual(legacy.calls.map(c=>[c.o.mode,c.count,c.alt,c.o.paper]),[['patient',1,'patient copy',w],['centre',1,'centre copy',w]]);
  for(const c of legacy.calls){
   const image=Buffer.from(c.img.split(',')[1],'base64');
   assert.equal(image.readUInt32BE(16),w==='80'?576:384);
   fs.writeFileSync('/tmp/medilab28-legacy-'+c.o.mode+'-'+w+'.png',image);
  }
 }
 await native.evaluate(()=>window.fail=true);
 const failed=await run('both');assert(failed.restored&&failed.calls.length===2&&failed.status.includes('Already queued: patient')&&failed.dialogs.length===0);
 await native.selectOption('#receiptMethod','dialog');
 for(const k of ['patient','centre','both','test']){
  const d=await run(k);assert(d.restored&&d.dialogs.length===1&&d.calls.length===0);
  assert.equal(d.dialogs[0].includes('PATIENT COPY'),['patient','both'].includes(k));
  assert.equal(d.dialogs[0].includes('CENTRE COPY'),['centre','both'].includes(k));
  if(k==='test')assert(!d.dialogs[0].includes('Synthetic')&&d.dialogs[0].includes('0123456789'));
 }
 await native.selectOption('#receiptMethod','direct');
 await native.selectOption('#receiptPrinter','POS-80');
 await native.evaluate(()=>{const ctx=CanvasRenderingContext2D.prototype;ctx.drawImage=()=>{}});
 const blank=await run('both');assert.equal(blank.calls.length,0);assert.match(blank.status,/Empty or incomplete/);
 assert(blank.restored);assert.equal(errors.length,0,errors.join(';'));
 const old=await b.newPage();
 await old.addInitScript(()=>{
  window.medilabReceiptPrint={printers:async()=>({ok:true,printers:[{name:'POS-80',label:'POS-80'}],selected:'POS-80',paper:'80'}),print:async()=>{window.tried=true}};
  window.print=()=>{window.manual=true};
 });
 await old.goto('file:///tmp/receipt-10428.html');
 await old.waitForFunction(()=>document.getElementById('receiptStatus').textContent.includes('Windows POS-80 fix'));
 await old.evaluate(()=>window.printCopies('test'));
 assert.deepEqual(await old.evaluate(()=>[!!window.manual,!!window.tried]),[true,false]);
 await old.selectOption('#receiptMethod','direct');
 await old.evaluate(()=>window.printCopies('both'));
 assert.equal(await old.evaluate(()=>!!window.tried),false);
 console.log('PASS older POS-80 bridge falls back to dialog and cannot submit old blank job');
 console.log('PASS blank-image refusal, fallback, two legacy isolated jobs, 58/80, test privacy, partial failure without automatic duplicate');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
