'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('/tmp/MediLabX-10.4.29-QA.html','utf8');
const base='https://medilab-qa.invalid/?medilabDesktop=1';
const sample=async (app,num)=>app.evaluate(n=>{
 const names=['Admin','Reception Desk','Radiology Staff'];
 db.users=Array.from({length:n},(_,i)=>({username:'QA_USER_'+i,name:names[i]||('Test staff '+i),role:i===0?'admin':i===1?'reception':'staff',password:'QA_ONLY',photo:i===1?document.querySelector('#loginScreen .login-logo').src:''}));
 localStorage.setItem(KEY,JSON.stringify(db));window.ADCLoginTiles.refresh();
},num);
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try {
  const app=await browser.newPage({viewport:{width:1360,height:860},reducedMotion:'reduce'});
  app.setDefaultTimeout(6000);
  const errors=[];app.on('pageerror',e=>errors.push(e.message));
  await app.route('**/*',r=>r.request().url()===base?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort());
  await app.goto(base,{waitUntil:'domcontentloaded'});await app.waitForTimeout(3500);
  const panel=app.locator('#adcLoginPanel'),row=app.locator('#adcUserTiles .adc-profile-tile').first();
  const snap=(n)=>panel.screenshot({path:'/tmp/access29-'+n+'.png',animations:'disabled'});
  await sample(app,1);
  await app.screenshot({path:'/tmp/access29-screen.png'});
  await snap('single');
  assert.equal(await panel.locator('h1').innerText(),'Welcome back');
  assert.equal(await row.locator('.adc-profile-role').innerText(),'Administrator');
  assert(await app.locator('#adcWelcomeEmblem img').evaluate(img=>img.complete&&img.naturalWidth>0));
  assert(await row.evaluate(el=>el.offsetWidth>=el.parentElement.clientWidth-2));
  assert.equal(await row.locator('.adc-profile-avatar').innerText(),'A');
  await row.focus();await app.keyboard.press('Enter');
  const pass=app.locator('#loginPass');await pass.waitFor({state:'visible'});await snap('password');
  assert(await pass.evaluate(e=>document.activeElement===e));
  await pass.fill('INVALID_QA');await pass.press('Enter');
  assert(await app.locator('#loginError').isVisible());
  assert(!await app.locator('#app').evaluate(e=>e.classList.contains('authenticated')));
  await app.locator('#adcBackProfiles').click();
  assert(await row.isVisible());assert.equal(await pass.inputValue(),'');
  await sample(app,3);await snap('staff');
  assert(await app.locator('#adcUserTiles img').evaluate(im=>im.naturalWidth>0));
  await app.setViewportSize({width:990,height:670});await sample(app,12);
  await app.locator('#adcUserTiles button').last().click();assert.equal(await app.locator('#adcChosenPerson .adc-profile-name').innerText(),'Test staff 11');
  await app.locator('#adcBackProfiles').click();
  for(const [width,height] of [[1360,860],[990,670],[698,498],[360,540]]){
   await app.setViewportSize({width,height});await sample(app,1);
   const fit=()=>panel.evaluate(e=>{const r=e.getBoundingClientRect();return {top:r.top,left:r.left,right:r.right,bottom:r.bottom,dw:e.scrollWidth-e.clientWidth,dh:e.scrollHeight-e.clientHeight}});
   const inside=m=>m.top>=0&&m.left>=0&&m.right<=width+1&&m.bottom<=height+1&&m.dw<=1&&m.dh<=1;
   const m=await fit();assert(inside(m),JSON.stringify({width,height,m}));
   await row.click();const p=await fit();assert(inside(p),JSON.stringify({width,height,p}));
   await app.locator('#adcBackProfiles').click();
  }
  console.log('PASS full-width profile, initials and photo, multi-account selection, small windows, wrong password, keyboard access and back');
  await app.setViewportSize({width:1360,height:860});
  await row.click();await pass.fill('QA_ONLY');await pass.press('Enter');
  await app.waitForFunction(()=>document.getElementById('app').classList.contains('authenticated'));
  assert(!await panel.isVisible());
  console.log('PASS staff sign-in hands off to the application');
  const receipt=await app.evaluate(async()=>{
    window.adcDesktop={openPrintPreview:async s=>{window.__r=s;return {ok:true}}};
    await showReceipt({receipt:'AH-1003',date:'2026-12-23',name:'Synthetic Patient',age:'35 Years',gender:'Male',tests:[{name:'Sample test',price:1200}],subtotal:1200,discount:0,received:1200});
    return window.__r;
  });
  const page=await browser.newPage({viewport:{width:588,height:620}});
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6500);
  await page.evaluate(()=>{
   window.calls=[];
   window.medilabReceiptPrint={
    printers:async()=>({ok:true,printers:[{name:'POS-80',label:'POS-80'},{name:'HP',label:'Hewlett-Packard HP LaserJet 3055'}],pos80:['POS-80'],selected:'POS-80',paper:'80'}),
    print:async o=>{window.calls.push(o.mode);return {ok:true,queued:o.mode==='both'?['patient','centre']:[o.mode]}}
   };
   window.print=()=>{throw Error('Unexpected dialog')};
  });
  await page.setContent(receipt);
  const toggle=page.locator('#receiptSettingsToggle'),nav=page.locator('.receipt-actions');
  const test=page.locator('[data-print-copy=test]');
  await page.waitForFunction(()=>document.getElementById('receiptStatus').textContent.includes('POS-80 direct'));
  assert.equal(await page.locator('[data-print-copy]:visible').count(),3);
  assert(!await page.locator('#receiptSettings').isVisible());
  await nav.screenshot({path:'/tmp/access29-closed.png'});
  assert(await nav.locator('.receipt-commands').evaluate(e=>e.clientHeight<=40),'Single row of actions at the standard preview width');
  await toggle.click();assert(await test.isVisible());
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  assert(await page.locator('#receiptPaper').isDisabled());
  await page.selectOption('#receiptPrinter','HP');await page.selectOption('#receiptPaper','58');
  await nav.screenshot({path:'/tmp/access29-open.png'});
  await page.keyboard.press('Escape');assert(!await test.isVisible());assert(await toggle.evaluate(b=>document.activeElement===b));
  await page.keyboard.press('Space');assert.equal(await page.inputValue('#receiptPaper'),'58');assert.equal(await page.inputValue('#receiptPrinter'),'HP');
  for(const width of [360,560,588,630,780]){
    await page.setViewportSize({width,height:640});
    assert(await nav.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&[...n.querySelectorAll('button,select')].every(b=>b.getBoundingClientRect().right<=innerWidth)),String(width));
  }
  await page.selectOption('#receiptPrinter','POS-80');
  await page.emulateMedia({media:'print'});assert(!await nav.isVisible());await page.emulateMedia({media:'screen'});
  assert.deepEqual(await page.evaluate(()=>window.calls),[]);
  await test.click();await page.waitForFunction(()=>window.calls.length===1);
  await toggle.click();
  for(const key of ['patient','centre','both']){
   await page.locator('[data-print-copy='+key+']').click();
   await page.waitForFunction(k=>window.calls.includes(k),key);
  }
  assert.deepEqual(await page.evaluate(()=>window.calls),['test','patient','centre','both']);
  assert(await page.locator('#receiptStatus').isVisible());assert(!await test.isVisible());
  await page.setContent(receipt);assert(!await test.isVisible());
  assert.equal(errors.length,0,errors.join(' | '));
  console.log('PASS settings closed by default, toggle/escape, stored selections, no overflow, no print on toggle, working test and three main actions');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
