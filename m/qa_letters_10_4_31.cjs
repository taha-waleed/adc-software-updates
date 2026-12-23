'use strict';
// Exercise the final POS-80 bytes, not only the colored browser preview.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('/tmp/MediLabX-10.4.31-QA.html','utf8'),url='https://medilab-qa.invalid/';
const record={receipt:'AH-1003',date:'2026-12-23',createdAt:'2026-12-23T12:48:00',age:'35 Years',gender:'Male',doctor:'Self',tests:[{name:'Synthetic test',price:1500}],subtotal:1500,discount:0,received:1500};
const trim=rows=>{while(rows.length&&!rows[0])rows.shift();while(rows.length&&!rows[rows.length-1])rows.pop();return rows};
function read(copy,data,bounds){
 const raw=Buffer.from(data,'base64');
 const [x,y,w,h]=bounds;
 const ink=(a,b)=>!!(raw[b*64+(a>>3)]&(128>>(a&7)));
 let lines=[];
 for(let j=y;j<y+h;j++){
  let n=0;for(let i=x;i<x+Math.min(w,27);i++)if(ink(i,j))n++; lines.push(n);
 }
 return trim(lines);
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const app=await browser.newPage();
  await app.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort());
  await app.goto(url,{waitUntil:'domcontentloaded'});
  const markup=async name=>app.evaluate(async rec=>{
    window.adcDesktop={openPrintPreview:async html=>{window.markup=html;return {ok:true}}};
    await showReceipt(Object.freeze(rec));return window.markup;
  },{...record,name});
  const page=await browser.newPage({viewport:{width:620,height:840}});
  await page.addInitScript(()=>{
   window.medilabReceiptPrint={
    printers:async()=>({ok:true,printers:[{label:'POS-80',name:'POS-80'}],pos80:['POS-80'],selected:'POS-80',paper:'80'}),
    print:async o=>{window.capture=o;return {ok:true,queued:['patient','centre']}}
   };
   window.print=()=>{throw Error('Unexpected dialog')};
  });
  const totals={patient:{},centre:{}};
  for(const [key,name] of Object.entries({example:'Ali Ilyas · Bilal',dot:'i',upper:'I',lower:'l',long:'Ilyas & Ali <Ali> '+('Ilmi Bilal '.repeat(7))+'علی'})){
   fs.writeFileSync('/tmp/letters-31.html',await markup(name));await page.goto('file:///tmp/letters-31.html');
   await page.waitForFunction(()=>document.getElementById('receiptStatus').textContent.includes('POS-80 direct'));
   await page.evaluate(()=>document.fonts.ready);
   const result=await page.evaluate(async()=>{
    const labels=Array.from(document.querySelectorAll('.receipt-name'));
    const bounds=labels.map(e=>{
      const m=document.createElement('div');m.className='receipt-measure';
      m.append(e.closest('.thermal').cloneNode(true));document.body.append(m);
      const base=m.firstChild.getBoundingClientRect(),r=m.querySelector('.receipt-name').getBoundingClientRect();
      const f=512/base.width;m.remove();
      return [Math.floor(f*(r.left-base.left))-1,Math.floor(f*(r.top-base.top)),Math.ceil(f*r.width),Math.ceil(f*r.height)];
    });
    await window.printCopies('both');
    return {bounds,capture:window.capture,names:labels.map(e=>e.textContent),font:document.fonts.check('700 14.5px "MLX Receipt Latin"','iIl'),status:document.getElementById('receiptStatus').textContent};
   });
   assert(result.font);assert.deepEqual(result.names,[name,name]);assert.equal(result.capture?.rasters.length,2,result.status);
   for(const [i,copy] of ['patient','centre'].entries()){
    const data=result.capture.rasters[i];
    if(key==='example')fs.writeFileSync('/tmp/medilab28-letters-'+copy+'.bits',Buffer.from(data,'base64'));
    else if(key!=='long')totals[copy][key]=read(copy,data,result.bounds[i]);
   }
   if(key==='long'){
    await page.click('#receiptSettingsToggle');
    await page.selectOption('#receiptMethod','dialog');
    for(const size of ['58','80']){
     await page.selectOption('#receiptPaper',size);
     assert(await page.locator('.receipt-name').evaluateAll(ls=>ls.length===2&&ls.every(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight>40)));
    }
   }
  }
  for(const [copy,r] of Object.entries(totals)){
   console.log(copy,JSON.stringify(r));
   const gap=r.dot.indexOf(0),last=r.dot.lastIndexOf(0);
   assert(gap>=3&&last-gap>=2&&r.dot.length-last>9&&Math.max(...r.dot.slice(0,gap))>=4,'i needs a distinct dot and three clear rows');
   assert(r.upper[1]>=11&&r.upper.at(-2)>=11&&r.upper[Math.floor(r.upper.length/2)]<=6,'upper I needs both bars');
   assert(r.lower[1]<7&&r.lower.at(-2)>=6&&!r.lower.includes(0),'lower l needs a curved foot');
   console.log('PASS '+copy+' name: separated i dot, capital I bars, lowercase l foot and unchanged spelling');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
