const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('/tmp/MediLabX-10.4.25-QA.html','utf8');
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try {
 const app=await b.newPage({viewport:{width:1280,height:760}});
 await app.route('**/*',r=>r.request().url()==='https://medilab-qa.invalid/'?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort());
 await app.goto('https://medilab-qa.invalid/',{waitUntil:'domcontentloaded'});await app.waitForTimeout(900);
 const markup=await app.evaluate(async()=>{
  window.adcDesktop={openPrintPreview:async html=>{window.__receipt=html;return {ok:true}}};
  const p={receipt:'AH-1003',date:'2026-12-23',createdAt:'2026-12-23T12:48:00',name:'Synthetic Patient',age:'35 Years',gender:'Male',phone:'03000000000',mr:'001',doctor:'Self',tests:[{name:'CE CT Abdomen Pancreatic Protocol',price:18000,modality:'CT'}],subtotal:18000,discount:1000,received:16000};
  await showReceipt(p);return window.__receipt
 });
 assert(markup.includes('medilab-native-receipt'));assert(markup.includes('Rs 17,000'));assert(markup.includes('Rs 1,000'));assert(markup.includes('Rs 16,000'));
 fs.writeFileSync('/tmp/receipt-10425.html',markup);
 const p=await b.newPage({viewport:{width:630,height:900},deviceScaleFactor:2});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file:///tmp/receipt-10425.html');
 for(const width of ['80','58']){
  await p.locator('#receiptPaper').selectOption(width);
  await p.locator('.patient-copy .thermal').screenshot({path:'/tmp/medilab25-receipt-'+width+'.png'});
  await p.locator('.centre-copy .thermal').screenshot({path:'/tmp/medilab25-centre-'+width+'.png'});
  const m=await p.evaluate(()=>({box:getComputedStyle(document.querySelector('.receipt-totals')).borderTopWidth,font:getComputedStyle(document.querySelector('.receipt-totals strong')).fontFamily,size:getComputedStyle(document.querySelector('.receipt-meta strong')).fontSize,overflow:[...document.querySelectorAll('.receipt-totals strong,.receipt-meta strong,.receipt-tests td')].some(x=>x.scrollWidth>x.clientWidth+1),qr:!!document.querySelector('.receipt-qr svg')}));
  assert.equal(m.box,'1px');assert(m.font.includes('Arial'));assert.equal(m.size,'13px');assert(!m.overflow);assert(m.qr);
  await p.emulateMedia({media:'print'});
  await p.evaluate(()=>document.body.classList.add('only-patient'));assert.equal(await p.locator('.centre-copy').isVisible(),false);
  await p.pdf({path:'/tmp/medilab25-patient-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
  await p.evaluate(()=>{document.body.classList.remove('only-patient');document.body.classList.add('only-centre')});assert.equal(await p.locator('.patient-copy').isVisible(),false);
  await p.pdf({path:'/tmp/medilab25-centre-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
  await p.evaluate(()=>document.body.classList.remove('only-centre'));
  assert.equal(await p.locator('.centre-copy').evaluate(e=>getComputedStyle(e).breakBefore),'page');
  await p.pdf({path:'/tmp/medilab25-both-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
  await p.emulateMedia({media:'screen'});
  console.log('PASS '+width+'mm boxed billing, typography, QR, print isolation and page break');
 }
 assert.equal(errors.length,0,errors.join(';'));
 await p.close();
 const native=await b.newPage({viewport:{width:630,height:900}});
 await native.addInitScript(()=>{window.calls=[];window.medilabReceiptPrint={printers:async()=>({ok:true,printers:[{label:'Thermal',name:'Thermal-80'}],selected:'Thermal-80',paper:'80'}),print:async o=>{window.calls.push(o);return {ok:true,queued:o.mode==='both'?['patient','centre']:[o.mode]}}};window.print=()=>{throw Error('Unexpected print dialog')}});
 await native.goto('file:///tmp/receipt-10425.html');await native.locator('[data-print-copy="both"]').click();
 await native.waitForFunction(()=>document.getElementById('receiptStatus').textContent.includes('separate print jobs'));
 assert.deepEqual(await native.evaluate(()=>window.calls),[{mode:'both',deviceName:'Thermal-80',paper:'80'}]);
 console.log('PASS desktop selects existing printer and invokes direct API without window.print');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
