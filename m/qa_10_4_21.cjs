#!/usr/bin/env node
'use strict';
// Synthetic UI-only browser checks. Real Windows updater and patient data are not accessed.
const fs=require('node:fs');
const {chromium}=require('playwright');
const source=fs.readFileSync(process.argv[2]||'/tmp/MediLabX-10.4.21-QA.html','utf8');
function assert(label,condition,data){
 if(!condition)throw Error('FAIL '+label+' '+JSON.stringify(data));
 console.log('PASS '+label);
}
const sizes=[[1920,1040],[1536,824],[1280,760],[990,700]];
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
   page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.stack||e.message)});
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
   await page.waitForTimeout(650);
   assert('One UI Capsule is mounted '+width,await page.locator('#mlx19StudioBtn').isVisible(),null);
   const title=await page.locator('#mlx19Title').innerText();
   await page.locator('#mlx19Next').click();
   assert('Capsule next changes card '+width,(await page.locator('#mlx19Title').innerText())!==title,null);
   await page.locator('#mlx19StudioBtn').click();
   await page.locator('#mlx19Custom').fill('QA custom content');
   await page.locator('#mlx19Add').click();
   assert('Custom card appears '+width,(await page.locator('#mlx19DetailTitle').innerText())==='QA custom content',null);
   await page.locator('#mlx19Pin').click();
   assert('Pin control changes state '+width,(await page.locator('#mlx19Pin').innerText())==='Unpin',null);
   await page.locator('#mlx19Like').click();
   assert('Like control changes state '+width,(await page.locator('#mlx19Like').innerText())==='Liked',null);
   await page.locator('#mlx19Remove').click();
   assert('Removed card no longer shown '+width,(await page.locator('#mlx19DetailTitle').innerText())!=='QA custom content',null);
   await page.locator('#mlx19Close').click();
   await page.locator('#mlx19Pause').click();
   assert('Pause control '+width,(await page.locator('#mlx19Pause').getAttribute('aria-label'))==='Resume',null);
   await page.locator('#mlx19Pause').click();

   // Real theme buttons, not synthetic class toggles.
   await page.locator('#nav button[data-page="settings"]').click();
   await page.evaluate(()=>document.querySelector('#settings [data-px-key="appearance"]').click());
   await page.waitForTimeout(250);
   await page.locator('#mlxPrefLight').click();
   const light=await page.locator('#adc85NowBrief').evaluate(e=>getComputedStyle(e).backgroundColor);
   await page.locator('#mlxPrefDark').click();
   const dark=await page.locator('#adc85NowBrief').evaluate(e=>({mode:document.body.dataset.mlx101Mode,bg:getComputedStyle(e).backgroundColor,title:getComputedStyle(e.querySelector('.mlx19-title')).color}));
   assert('Real theme button switches Capsule palette '+width,dark.mode==='dark'&&light!==dark.bg&&dark.bg==='rgb(33, 52, 78)'&&dark.title==='rgb(238, 245, 255)',{light,dark});
   await page.locator('#mlxPrefLight').click();
   await page.locator('#nav button[data-page="reception"]').click();
   const asset=await page.evaluate(async()=>{const image=new Image();image.src=window.MLX19_MOUSE_DATA;await image.decode();return {w:image.naturalWidth,h:image.naturalHeight}});assert('Embedded transparent mouse decodes offline '+width,asset.w===96&&asset.h===96,asset);
   const cover=await page.locator('#mlx101Standby').count();if(cover){await page.evaluate(()=>document.getElementById('mlx101StandbyLock').click());await page.waitForTimeout(800);const rat=await page.evaluate(()=>{const c=document.getElementById('mlx101Standby'),i=c.querySelector('.mlx19-mouse');return {locked:!c.hidden&&c.classList.contains('mlx101-show'),animated:!!i&&!i.hidden&&i.getAnimations().length>0,decoded:!!i?.naturalWidth,original:!!c.querySelector('.mlx101-card')}});assert('Existing privacy screen and mouse animation '+width,rat.locked&&rat.animated&&rat.decoded&&rat.original,rat);await page.evaluate(()=>document.getElementById('mlx101Standby').click());await page.waitForTimeout(600);const stopped=await page.evaluate(()=>{const c=document.getElementById('mlx101Standby'),i=c.querySelector('.mlx19-mouse');return c.hidden&&i.hidden&&i.getAnimations().length===0});assert('Unlock stops animation '+width,stopped,null)}
   const rate=await page.evaluate(()=>{
    const e=document.querySelector('#nav button[data-page="ratelist"]'),dock=document.getElementById('mlx1013RatesDock');
    return {hidden:!e||getComputedStyle(e).display==='none',dock:!!dock&&getComputedStyle(dock).display!=='none'&&dock.getBoundingClientRect().height>0};
   });
   assert('Rate List duplicate stays hidden AFTER login; dock retained '+width,rate.hidden&&rate.dock,rate);
   if(width>=1280){
    await page.locator('#nav button[data-page="dashboard"]').click({timeout:5000});
    const dash=await page.evaluate(()=>{
     const main=document.querySelector('#app .main'),nav=document.getElementById('nav'),quick=document.querySelector('#dashboard .mlx-quick-panel');
     return {quick:!!quick&&getComputedStyle(quick).display!=='none',mainScroll:main.scrollHeight-main.clientHeight,navScroll:nav.scrollHeight-nav.clientHeight,font:getComputedStyle(nav.querySelector('.adc-nav-label')).fontSize,graph:!!document.getElementById('mlxCashBars')};
    });
    console.log('COMPACT DASH '+width+' '+JSON.stringify(dash));
    assert('Dashboard shortcuts removed; chart retained '+width,!dash.quick&&dash.graph,dash);
    assert('Fixed outer workspace '+width,dash.mainScroll<=5,dash);
    if(width>=1536)assert('Sidebar fits without scrolling '+width,dash.navScroll<=3,dash);
    assert('Adaptive sidebar font '+width,parseFloat(dash.font)>=14&&parseFloat(dash.font)<=17&&(width<1536||parseFloat(dash.font)>15),dash);
    await page.locator('#nav button[data-page="reception"]').click({timeout:5000});
    await page.waitForTimeout(150);
    assert('Show all tests button removed '+width,await page.locator('#mlx10412TestExpand').count()===0,null);
    const tests=await page.evaluate(()=>{const e=document.getElementById('testResults');return {count:e.querySelectorAll('.result').length,visible:[...e.querySelectorAll('.result')].filter(x=>getComputedStyle(x).display!=='none').length,overflow:getComputedStyle(e).overflowY}});
    assert('All rendered test rows accessible '+width,tests.count===tests.visible&&tests.overflow==='auto',tests);
    const rec=await page.evaluate(()=>{
     const head=document.querySelector('.mlx17-reception-head'),lookup=document.getElementById('ml85RecallMR'),name=document.getElementById('pName'),save=document.getElementById('savePatient');
     const r=e=>e.getBoundingClientRect();
     return {inHeader:head.contains(lookup),form:lookup.form?.id,lookupY:r(lookup).top,nameY:r(name).top,saveBottom:r(save).bottom,saveHeight:r(save).height,headerY:r(head).top,viewport:innerHeight};
    });
    assert('Returning patient lookup is above registration fields '+width,rec.inHeader&&rec.form==='patientForm'&&rec.lookupY<rec.nameY,rec);
    assert('Save & generate receipt remains reachable '+width,rec.saveHeight>0&&rec.saveBottom<rec.viewport+2,rec);
    await page.evaluate(()=>{
     const day=today();
     const base={date:day,createdAt:day+'T12:00:00',age:'40',gender:'Male',phone:'03000000000',mr:'QA-ONLY',subtotal:1000,discount:0,received:1000,tests:[{name:'CXR',abbr:'CXR',department:'Radiology',price:1000}]};
     db.patients=Array.from({length:32},(_,i)=>({...base,receipt:'QA-'+String(i).padStart(3,'0'),name:'Synthetic Patient '+i,createdAt:day+'T12:'+String(i).padStart(2,'0')+':00'}));
     db.patients[0].tests=Array.from({length:12},(_,i)=>({name:'Synthetic long examination name '+i+' with additional detail',department:'Radiology',price:1000}));
     db.patients[0].subtotal=12000;
     db.patients[1].received=0;
     const input=document.getElementById('ml85RecallMR');input.value='QA-031';
     document.getElementById('ml85RecallButton').click();
    });
    const lookup=await page.locator('#ml85RecallResults').innerText();
    assert('Original returning-patient lookup still works '+width,lookup.includes('Synthetic Patient 31'),lookup);
    await page.locator('#nav button[data-page="patients"]').click({timeout:5000});
    await page.waitForTimeout(180);
    const table=await page.evaluate(()=>{
     const rows=[...document.querySelectorAll('#patientRows tr')],normal=rows.find(r=>r.textContent.includes('QA-031')),long=rows.find(r=>r.textContent.includes('QA-000')),due=rows.find(r=>r.textContent.includes('QA-001')),wrap=document.querySelector('#patients .table-wrap'),main=document.querySelector('#app .main');
     const h=e=>e?.getBoundingClientRect().height;
     return {count:rows.length,normal:h(normal),long:h(long),due:h(due),full:long?.textContent.includes('additional detail'),lastTest:long?.textContent.includes('examination name 11'),actions:normal?.querySelectorAll('button').length,receive:!!due?.querySelector('[data-mlx-pay]'),wrapScroll:wrap.scrollHeight-wrap.clientHeight,mainScroll:main.scrollHeight-main.clientHeight,buttonHeight:h(normal?.querySelector('button')),tableWidth:wrap.clientWidth,scrollWidth:wrap.scrollWidth};
    });
    console.log('COMPACT TABLE '+width+' '+JSON.stringify(table));
    assert('Patient records render and original actions retained '+width,table.count===32&&table.actions>=6&&table.receive,table);
    assert('Compact normal rows and adaptive long rows '+width,table.normal<=52&&table.long>table.normal&&table.lastTest&&table.buttonHeight<=30,table);
    assert('Patient table scrolls internally; outer workspace fixed '+width,table.wrapScroll>0&&table.mainScroll<=5,table);
    await page.locator('#patientRows [data-detail="QA-031"]').click({timeout:5000});
    assert('Native receipt detail remains accessible '+width,await page.locator('#receiptDetail').isVisible(),null);
    await page.locator('#receiptDetail button').first().click();
    await page.locator('#nav button[data-page="daily"]').click({timeout:5000});
    await page.evaluate(()=>{
      document.getElementById('summaryDate').value='2000-01-01';
      document.getElementById('refreshDaily').click();
    });
    await page.waitForTimeout(100);
    const daily=()=>page.evaluate(()=>{
      const $=s=>document.querySelector(s),r=e=>e.getBoundingClientRect();
      const main=$('#app .main'),list=$('#daily .mlx18-daily-lists'),stats=$('#dailyPrintable > .stats'),header=$('#daily .mlx18-daily-head'),date=$('#summaryDate'),heading=$('#daily .mlx18-print-heading');
      return {headerDate:header.contains(date),dateWidth:r(date).width,headerHeight:r(header).height,headingHidden:getComputedStyle(heading).display==='none',printHeading:heading.textContent.includes('DAILY RADIOLOGY SUMMARY'),statsCount:stats.children.length,statHeight:r(stats.firstElementChild).height,statsTop:r(stats).top,listHeight:list.clientHeight,listScroll:list.scrollHeight-list.clientHeight,mainScroll:main.scrollHeight-main.clientHeight,outerScroll:document.body.scrollHeight-innerHeight,printBottom:r($('#printDaily')).bottom,patientRows:list.querySelectorAll('table:first-of-type tbody tr').length,values:[...stats.querySelectorAll('.value')].map(x=>x.textContent)};
    });
    let d=await daily();
    console.log('DAILY EMPTY '+width+' '+JSON.stringify(d));
    assert('Daily date in header and compact tiles; original print heading retained '+width,d.headerDate&&d.dateWidth<=155&&d.headingHidden&&d.printHeading&&d.statsCount===8&&d.statHeight<=80,d);
    assert('Empty Daily Summary has no outer scroll and print action reachable '+width,d.mainScroll<=5&&d.outerScroll<=5&&d.listScroll<=3&&d.printBottom<height,d);
    await page.evaluate(()=>{
      const date=today();
      document.getElementById('summaryDate').value=date;
      db.expenses=Array.from({length:20},(_,i)=>({date,description:'Synthetic expense '+i,amount:10,createdBy:'QA'}));
      document.getElementById('refreshDaily').click();
    });
    await page.waitForTimeout(100);
    d=await daily();
    console.log('DAILY POPULATED '+width+' '+JSON.stringify(d));
    assert('Daily totals retained; populated details scroll internally '+width,d.values[0]==='32'&&d.listScroll>0&&d.listHeight>30&&d.mainScroll<=5&&d.outerScroll<=5,d);
    await page.locator('#daily .mlx18-daily-lists').evaluate(e=>e.scrollTop=e.scrollHeight);
    assert('Last expense is reachable '+width,await page.locator('#daily .mlx18-daily-lists').evaluate(e=>e.scrollTop>0&&e.innerText.includes('Synthetic expense 19')),null);

   }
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
   assert('English rollback label '+width,(await page.locator('#mlx15RestoreButton').innerText()).includes('Restore previous version'),null);
   assert('History contains current + four genuine previous versions '+width,
     JSON.stringify(state.historyVersions)===JSON.stringify(['v10.4.21','v10.4.20','v10.4.19','v10.4.18','v10.4.17']),state.historyVersions);
   assert('Two columns with Version History to the right '+width,
     state.main&&state.history&&state.main.right<=state.history.x&&Math.abs(state.main.y-state.history.y)<18,state);
   assert('Settings Software Updates page locked without document scroll '+width,
     state.settingsActive&&state.bodyScroll<=height+5,state);
   assert('Software Updates content panel has no scrolling '+width,
     state.content&&state.content.overflowY==='hidden'&&state.content.scrollHeight<=state.content.clientHeight+3,state.content);
   assert('Updates grid fits or uses internal scrolling on genuinely small windows '+width,
     state.grid&&(state.grid.scrollHeight<=state.grid.clientHeight+3||(width<1100&&state.grid.overflowY==='auto')),state.grid);
   assert('Updater & history cards fit without own scroll '+width,
     state.centreMetric&&state.historyMetric&&state.centreMetric.scrollHeight<=state.centreMetric.clientHeight+4
      &&state.historyMetric.scrollHeight<=state.historyMetric.clientHeight+4,state);
   assert('Check and both restore controls visible within viewport '+width,
     state.visible.check&&state.visible.restore&&state.visible.nativeRestore
      &&state.check.bottom<height+2&&(width<1100||state.restore.bottom<height+2)&&state.nativeRestore.bottom<height+2,state);
   if(width<1100){await page.locator('#mlx15RestoreButton').scrollIntoViewIfNeeded();const rr=await page.locator('#mlx15RestoreButton').boundingBox();assert('Rollback remains reachable via internal scrolling '+width,rr&&rr.y>=0&&rr.y+rr.height<=height+2,rr);await page.locator('.mlx16-updates-grid').evaluate(e=>e.scrollTop=0);}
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
    if(offer){offer.hidden=false;const title=document.getElementById('adc85NewVersion');if(title)title.textContent='MediLab X 10.4.19';}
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
  console.log('PASS MediLab X 10.4.21 synthetic responsive layout smoke checks');
 }finally{await b.close()}
}
main().catch(e=>{console.error(e.stack||String(e));process.exit(1)});
