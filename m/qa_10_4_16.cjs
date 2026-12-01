#!/usr/bin/env node
'use strict';
// Synthetic UI-only browser checks. Real Windows updater and patient data are not accessed.
const fs=require('node:fs');
const {chromium}=require('playwright');
const source=fs.readFileSync(process.argv[2]||'/tmp/MediLabX-10.4.16-QA.html','utf8');
function assert(label,condition,data){
 if(!condition)throw Error('FAIL '+label+' '+JSON.stringify(data));
 console.log('PASS '+label);
}
const sizes=[[1600,950],[1440,900],[1120,780],[990,700]];
async function inspect(page){
 return await page.evaluate(()=>{
  const $=s=>document.querySelector(s);
  const rect=e=>{const r=e?.getBoundingClientRect();return r?{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}:null};
  const content=$('#settings .px-content'),views=$('#adcSettingsViews'),view=$('#settings [data-setting-view="updates"]'),
        grid=$('.mlx16-updates-grid'),main=$('.mlx16-updates-main'),centre=$('#adc85UpdateCentre'),
        history=$('#mlx15VersionHistory'),check=$('#settings .mlx1050-updates-header button'),
        restore=$('#mlx15RestoreButton'),nativeRestore=$('#adc85RestoreUpdate'),
        available=$('#adc85UpdateOffer'),install=$('#adc85UpdateNow'),buttons=$('#adc85CheckUpdates'),
        navLabel=$('#nav button[data-page="settings"] .adc-nav-label'),
        formLabel=$('#patientForm label'),login=$('#loginScreen');
  const metrics=e=>e?{scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,overflowY:getComputedStyle(e).overflowY}:null;
  const visuallyVisible=e=>{if(!e)return false;let n=e;while(n&&n!==document.body){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||n.hidden)return false;n=n.parentElement}const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
  return {
   currentView:[...document.querySelectorAll('#adcSettingsViews > .adc-setting-view:not([hidden])')].map(x=>x.dataset.settingView),
   settingsActive:$('#settings')?.classList.contains('active'),
   gridColumns:grid?getComputedStyle(grid).gridTemplateColumns:null,
   main:rect(main),history:rect(history),centre:rect(centre),
   check:rect(check),restore:rect(restore),nativeRestore:rect(nativeRestore),
   content:metrics(content),views:metrics(views),view:metrics(view),grid:metrics(grid),centreMetric:metrics(centre),historyMetric:metrics(history),
   bodyScroll:document.body.scrollHeight,viewport:innerHeight,
   visible: {check:visuallyVisible(check),restore:visuallyVisible(restore),nativeRestore:visuallyVisible(nativeRestore),
             install:visuallyVisible(install),offer:!available?.hidden},
   primary:rect(install),
   historyCount:history?.querySelectorAll('.mlx15-timeline li').length,
   historyVersions:[...history?.querySelectorAll('.mlx15-timeline strong')||[]].map(x=>x.textContent.trim()),
   fontMenu:navLabel?getComputedStyle(navLabel).fontFamily:null,
   fontForm:formLabel?getComputedStyle(formLabel).fontFamily:null,
   fontLogin:login?getComputedStyle(login).fontFamily:null,
   navWeight:navLabel?getComputedStyle(navLabel).fontWeight:null,
   nativeControls:['patientRows','patientForm','savePatient','testResults','adc85GeminiKey','adc85GeminiSave','adc85GeminiRemove','adc85UpdateNow','adc85RestoreUpdate'].every(id=>!!document.getElementById(id)),
   welcome:$('#settings')?.classList.contains('px47-welcome-active'),
   version:$('#adc85UpdateHeading')?.textContent||''
  };
  function $$never(){return ''; }
 });
}
async function main(){
 const b=await chromium.launch({headless:true,args:['--no-sandbox']});
 try {
  for(const [width,height] of sizes){
   const page=await b.newPage({viewport:{width,height}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   // Authenticate through the original login form using a throwaway local account.
   // This isolated browser context contains no actual centre or patient records.
   await page.route('**/*',route=>route.request().url()==='https://medilab-qa.invalid/'?
      route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:source}):route.abort());
   await page.goto('https://medilab-qa.invalid/',{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForTimeout(3500);
   const login=await page.evaluate(()=>{
    const u='QA_TEST_ADMIN',p='QA_TEST_ONLY_10416';
    db.users=[{name:'Synthetic QA',username:u,password:p,role:'admin'}];
    localStorage.setItem(KEY,JSON.stringify(db));
    document.getElementById('adcBackProfiles').click();
    const tile=[...document.querySelectorAll('#adcUserTiles .adc-profile-tile')].find(e=>e.textContent.includes('Synthetic QA'));
    if(!tile)throw Error('Synthetic profile tile not found');
    tile.click();
    document.getElementById('loginPass').value=p;
    document.getElementById('loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    return {ok:document.getElementById('app').classList.contains('authenticated'),error:document.getElementById('loginError')?.textContent};
   });
   assert('Original authentication succeeds '+width,login.ok,login);
   await page.waitForTimeout(450);
   const rate=await page.evaluate(()=>{
    const e=document.querySelector('#nav button[data-page="ratelist"]'),dock=document.getElementById('mlx1013RatesDock');
    return {hidden:!e||getComputedStyle(e).display==='none',dock:!!dock&&getComputedStyle(dock).display!=='none'&&dock.getBoundingClientRect().height>0};
   });
   assert('Rate List duplicate stays hidden AFTER login; dock retained '+width,rate.hidden&&rate.dock,rate);
   await page.locator('#nav button[data-page="settings"]').click({timeout:5000});
   await page.waitForTimeout(100);
   const tabInfo=await page.evaluate(()=>{
    const tabs=[...document.querySelectorAll('#settings .px-tabs button[data-px-key],#settings .px-more-menu button[data-px-key]')];
    const tab=tabs.find(x=>x.dataset.pxKey==='updates');
    tab?.click();
    return {tabs:tabs.map(x=>x.dataset.pxKey),found:!!tab};
   });
   assert('Native Software Updates tab present '+width,tabInfo.found,tabInfo);
   await page.waitForTimeout(570);
   let state=await inspect(page);
   console.log('VIEW '+width+' '+JSON.stringify(state));
   assert('Original clinical, AI and updater controls retained '+width,state.nativeControls,state);
   assert('Samsung Sans preferred in sidebar, form and login '+width,
     state.fontMenu?.includes('Samsung Sans')&&state.fontForm?.includes('Samsung Sans')&&state.fontLogin?.includes('Samsung Sans'),state);
   assert('History contains current + four genuine previous versions '+width,
     JSON.stringify(state.historyVersions)===JSON.stringify(['v10.4.16','v10.4.15','v10.4.14','v10.4.13','v10.4.12']),state.historyVersions);
   assert('Two columns with Version History to the right '+width,
     state.main&&state.history&&state.main.right<=state.history.x&&Math.abs(state.main.y-state.history.y)<18,state);
   assert('Settings Software Updates page locked without document scroll '+width,
     state.settingsActive&&state.bodyScroll<=height+5,state);
   assert('Software Updates content panel has no scrolling '+width,
     state.content&&state.content.overflowY==='hidden'&&state.content.scrollHeight<=state.content.clientHeight+3,state.content);
   assert('Updates grid fits content pane vertically '+width,
     state.grid&&state.grid.scrollHeight<=state.grid.clientHeight+3,state.grid);
   assert('Updater & history cards fit without own scroll '+width,
     state.centreMetric&&state.historyMetric&&state.centreMetric.scrollHeight<=state.centreMetric.clientHeight+4
      &&state.historyMetric.scrollHeight<=state.historyMetric.clientHeight+4,state);
   assert('Check and both restore controls visible within viewport '+width,
     state.visible.check&&state.visible.restore&&state.visible.nativeRestore
      &&state.check.bottom<height+2&&state.restore.bottom<height+2&&state.nativeRestore.bottom<height+2,state);
   assert('No duplicate welcome or Settings reset '+width,!state.welcome,state);
   assert('Only Software Updates pane is active '+width,JSON.stringify(state.currentView)===JSON.stringify(['updates']),state.currentView);
   // Repeated Settings pane selection must not produce a welcome-state jump.
   const tabs=await page.evaluate(()=>{
    const appearance=document.querySelector('#settings .px-tabs button[data-px-key="appearance"]');
    const updates=document.querySelector('#settings .px-tabs button[data-px-key="updates"]');
    if(appearance&&updates){appearance.click();updates.click();}
    return {appearance:!!appearance,updates:!!updates};
   });
   if(tabs.appearance){
    await page.waitForTimeout(350);
    const st=await inspect(page);
    assert('Switching Settings tabs remains stable '+width,
      !st.welcome&&st.grid&&st.main&&st.history&&st.content.overflowY==='hidden',st);
   }
   // Verify actual navigation away and back, observing frames rather than only
   // checking a final screenshot after delayed callbacks have finished.
   await page.locator('#nav button[data-page="reception"]').click({timeout:5000});
   const frames=await page.evaluate(async()=>{
    const nav=document.querySelector('#nav button[data-page="settings"]');
    nav.click();
    const samples=[];
    const start=performance.now();
    while(performance.now()-start<650){
     await new Promise(requestAnimationFrame);
     const panes=[...document.querySelectorAll('#adcSettingsViews > .adc-setting-view:not([hidden])')];
     samples.push({active:document.getElementById('settings').classList.contains('active'),keys:panes.map(x=>x.dataset.settingView),welcome:document.getElementById('settings').classList.contains('px47-welcome-active')});
    }
    return samples;
   });
   assert('Real Settings re-entry never clears or swaps active pane '+width,frames.length>0&&frames.every(x=>x.active&&!x.welcome&&x.keys.length===1&&x.keys[0]==='updates'),frames.filter(x=>!x.active||x.welcome||x.keys.length!==1||x.keys[0]!=='updates').slice(0,8));
   // Test "available update" transient pane with synthetic data only.
   await page.evaluate(()=>{
    const offer=document.getElementById('adc85UpdateOffer');
    if(offer){offer.hidden=false;const title=document.getElementById('adc85NewVersion');if(title)title.textContent='MediLab X 10.4.17';}
   });
   await page.waitForTimeout(150);
   const offerState=await inspect(page);
   console.log('OFFER '+width+' '+JSON.stringify({visible:offerState.visible,install:offerState.primary,content:offerState.content}));
   assert('Available Update Now action stays visible and in viewport '+width,
     offerState.visible.install&&offerState.primary&&offerState.primary.bottom<height+2,offerState);
   await page.close();
   const selfErrors=errors.filter(x=>/mlx10416|placeUpdateGrid|releaseHistory|TypeError/.test(x));
   assert('No new runtime exceptions '+width,selfErrors.length===0,selfErrors);
  }
  console.log('PASS MediLab X 10.4.16 synthetic responsive layout smoke checks');
 }finally{await b.close()}
}
main().catch(e=>{console.error(e.stack||String(e));process.exit(1)});
