'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('/tmp/MediLabX-10.4.33-QA.html','utf8'),url='https://medilab-qa.invalid/?medilabDesktop=1',out='/tmp/new-views/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});
 const p=await browser.newPage({viewport:{width:1440,height:850},timezoneId:'Asia/Karachi',reducedMotion:'no-preference'}),errors=[];
 const $=s=>p.locator(s).first(),wait=ms=>p.waitForTimeout(ms),click=async s=>{await $(s).click();await wait(250)},nav=name=>click('#nav button[data-page="'+name+'"]');
 const snap=async name=>{await p.mouse.move(0,0);await wait(220);await p.screenshot({path:out+name+'.png'})};
 try{
   p.on('pageerror',e=>{errors.push(e.message);console.error('ERROR',e.message)});
   p.setDefaultTimeout(5500);
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:source}):r.abort());
   await p.addInitScript(()=>{
     localStorage.setItem('mlx_notification_history_v1',JSON.stringify([
       {id:'two',key:'expense-example',title:'Expense summary',text:'Today’s cash summary is ready to review.',kind:'info',time:Date.now()},
       {id:'one',key:'success-example',title:'Backup complete',text:'Your local backup is ready.',kind:'success',time:Date.now()-65000}]));
     localStorage.setItem('mlx_ui_preferences_v1',JSON.stringify({lastInsightAt:Date.now()}));
   });
   await p.goto(url,{waitUntil:'domcontentloaded'});await wait(650);
   await click('#mx32Skip');await $('#mlxSelectedStartup').waitFor({state:'detached'});
   await p.evaluate(()=>{
     db.users=[{name:'Sample Admin',username:'QA_TEST_ADMIN',password:'QA_TEST_ONLY',role:'admin'}];
     localStorage.setItem(KEY,JSON.stringify(db));window.ADCLoginTiles.refresh();
   });
   await click('#adcUserTiles button');await $('#loginPass').fill('QA_TEST_ONLY');await $('#loginPass').press('Enter');await $('#app.authenticated').waitFor();await wait(1600);
   const today=await p.evaluate(()=>{
     const m={name:'Sample Patient',receipt:'QA-010',date:today(),createdAt:today()+'T12:00:00',age:'35',gender:'Male',phone:'00000000000',mr:'QA',doctor:'Self',subtotal:1500,discount:0,received:1000,tests:[{name:'CXR',abbr:'CXR',department:'Radiology',price:1500}]};
     db.patients=[m,{...m,receipt:'QA-009',date:'2024-03-04'}];db.expenses=[{id:'fake',date:today(),description:'QA expense',amount:100}];
     return today();
   });
   assert.equal(await p.locator('#reception .mx33-today').count(),0);
   assert.equal(await p.locator('input:is([type=date],[type=datetime-local]):not(#pDate):not(.mx33-date input)').count(),0);
   await nav('patients');await $('#patientFilterDate').fill('2024-03-04');await $('#showAllPatientDates').check();
   await click('#patientFilterDate + .mx33-today');assert.equal(await $('#patientFilterDate').inputValue(),today);assert(!await $('#showAllPatientDates').isChecked());
   assert.match(await $('#patientRows').innerText(),/QA-010/);assert.doesNotMatch(await $('#patientRows').innerText(),/QA-009/);
   await snap('dates');
   for(const [id,key] of [['daily','summaryDate'],['earnings','earnFrom'],['expenses','expenseFilterDate'],['reports','reportDate']]){
     await nav(id);
     await p.evaluate(id=>{const d=document.getElementById(id);d.value=id==='reportDate'?'2024-03-04T15:24':'2024-03-04';d.dispatchEvent(new Event('change',{bubbles:true}))},key);
     await click('#'+key+' + .mx33-today');assert.equal(await $('#'+key).inputValue(),today+(key==='reportDate'?'T15:24':''));
     if(id==='earnings'){assert.equal(await $('#earnTo').inputValue(),today);assert.match(await $('#earnGross').innerText(),/1,?500/)}
     if(id==='expenses'){assert.match(await $('#expenseRows').innerText(),/QA expense/);await $('#expenseDescription').fill('Untouched');await click('#expenseDate + button');assert.equal(await $('#expenseDescription').inputValue(),'Untouched');assert.equal(await p.evaluate(()=>db.expenses.length),1)}
     await snap(id);
   }
   console.log('PASS Today filters, report time, no submission and Reception exclusion');
   await nav('patients');await click('#mlx-notif-btn');await snap('inbox');
   await click('.mlx-notif-mark');assert.equal(await $('#mlx-notif-inbox').getAttribute('aria-pressed'),'true');assert(await $('#mlx-notif-panel').isVisible());
   await click('#mlx-mark-read');assert.equal(await $('#mlx-notif-inbox').getAttribute('aria-pressed'),'true');
   assert(await $('.mlx-notif-empty').isVisible());await snap('read');assert((await $('#mlx-notif-panel').boundingBox()).height<360);await click('#mlx-notif-history');await snap('history');assert((await p.locator('.mlx-notif-card').count())>=2);
   await p.keyboard.press('Escape');assert(!await $('#mlx-notif-panel').isVisible());
   await click('#mlx-notif-btn');assert.equal(await $('#mlx-notif-inbox').getAttribute('aria-pressed'),'true');await click('#mlx-notif-close');
   console.log('PASS single and all read, explicit history, Escape, reopen');
   await nav('settings');await click('#settings [data-px-key="updates"]');
   await p.evaluate(()=>{
     window.installCount=0;window.adcDesktop={checkOnline:async()=>({ok:true,available:true,version:'10.4.34',notes:['Synthetic update']}),installOnline:()=>{window.installCount++;return new Promise(r=>window.complete=r)},onUiUpdateStage:fn=>{window.stage=fn;return ()=>{window.stage=null}}};
     document.getElementById('adc85CheckUpdates').click();
   });
   await $('#adc85UpdateNow').waitFor();await wait(400);assert.equal(await p.evaluate(()=>installCount),0);
   await snap('offer');await p.evaluate(()=>document.querySelector('.mlx-toast-host').replaceChildren());await click('#adc85UpdateNow');
   await p.evaluate(()=>{document.getElementById('adc85UpdateNow').click();window.stage('download');window.stage('verify');window.stage('backup')});
   assert.equal(await p.evaluate(()=>installCount),1);
   await p.keyboard.press('Escape');assert(await $('#mx33-install').isVisible());assert.equal(await $('#mx33-install').getAttribute('data-stage'),'backup');await snap('install');
   await p.evaluate(()=>complete({ok:false,error:'Test connection error'}));await click('#mx33-install button');assert(await $('#adc85UpdateNow').isEnabled());
   await click('#adc85UpdateNow');await p.evaluate(()=>{stage('download');stage('apply');complete({ok:true})});
   await wait(240);assert.equal(await $('#mx33-install').getAttribute('data-stage'),'restart');assert.equal(await p.evaluate(()=>installCount),2);
   assert.deepEqual(errors,[]);console.log('PASS user initiated only, one call, progress, error recovery, restart');
 }catch(e){await snap('failed');throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

