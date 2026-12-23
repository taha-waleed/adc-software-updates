const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('/tmp/MediLabX-10.4.27-QA.html','utf8');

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
  if(scenario==='partial')fs.writeFileSync('/tmp/receipt-10427.html',markup);
  await p.setContent(markup);
  for(const width of ['80','58']){
   await p.locator('#receiptPaper').selectOption(width);
   if(scenario==='partial'||scenario==='paid'){
    await p.locator('.patient-copy .thermal').screenshot({path:'/tmp/medilab27-'+scenario+'-'+width+'.png'});
    if(scenario==='partial')await p.locator('.centre-copy .thermal').screenshot({path:'/tmp/medilab27-centre-'+width+'.png'});
   }
   await checkTables(p,expected,scenario==='multiple');
   await p.emulateMedia({media:'print'});
   await checkTables(p,expected,scenario==='multiple');
   if(scenario==='partial'){
    const m=await p.evaluate(()=>({font:getComputedStyle(document.querySelector('.receipt-totals strong')).fontFamily,size:getComputedStyle(document.querySelector('.receipt-meta strong')).fontSize,qr:!!document.querySelector('.receipt-qr svg')}));
    assert(m.font.includes('Arial'));assert.equal(m.size,'13px');assert(m.qr);
    await p.evaluate(()=>document.body.classList.add('only-patient'));assert.equal(await p.locator('.centre-copy').isVisible(),false);
    await p.pdf({path:'/tmp/medilab27-patient-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
    await p.evaluate(()=>{document.body.classList.remove('only-patient');document.body.classList.add('only-centre')});assert.equal(await p.locator('.patient-copy').isVisible(),false);
    await p.pdf({path:'/tmp/medilab27-centre-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
    await p.evaluate(()=>document.body.classList.remove('only-centre'));
    assert.equal(await p.locator('.centre-copy').evaluate(e=>getComputedStyle(e).breakBefore),'page');
    await p.pdf({path:'/tmp/medilab27-both-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
   }
   if(scenario==='paid')await p.pdf({path:'/tmp/medilab27-paid-'+width+'.pdf',width:width+'mm',height:'210mm',printBackground:false});
   await p.emulateMedia({media:'screen'});
   console.log('PASS '+width+'mm '+scenario+' patient and centre copies in preview and print, white boxes and aligned amounts');
  }
 }
 assert.equal(errors.length,0,errors.join(';'));
 await p.close();
 const native=await b.newPage({viewport:{width:630,height:900}});
 await native.addInitScript(()=>{window.calls=[];window.medilabReceiptPrint={printers:async()=>({ok:true,printers:[{label:'Thermal',name:'Thermal-80'}],selected:'Thermal-80',paper:'80'}),print:async o=>{window.calls.push(o);return {ok:true,queued:o.mode==='both'?['patient','centre']:[o.mode]}}};window.print=()=>{throw Error('Unexpected print dialog')}});
 await native.goto('file:///tmp/receipt-10427.html');await native.locator('[data-print-copy="both"]').click();
 await native.waitForFunction(()=>document.getElementById('receiptStatus').textContent.includes('separate print jobs'));
 assert.deepEqual(await native.evaluate(()=>window.calls),[{mode:'both',deviceName:'Thermal-80',paper:'80'}]);
 console.log('PASS desktop selects existing printer and invokes direct API without window.print');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
