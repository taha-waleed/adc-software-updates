#!/usr/bin/env node
'use strict';
/* MediLab X 10.4.15: synthetic Chromium regression for the real
   checksum-verified production HTML. Does not create patient data. */
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'/tmp/MediLabX-10.4.15-QA.html','utf8');
const check=(name,ok,details)=>{
 if(!ok)throw Error('FAIL '+name+' '+JSON.stringify(details));
 console.log('PASS '+name);
};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function openVisibleApp(page){
 await page.evaluate(()=>{
  const app=document.getElementById('app');
  if(app)app.style.setProperty('display','block','important');
  for(const selector of ['#adcWelcome','#loginScreen','#startupSplash']){
   document.querySelector(selector)?.style.setProperty('display','none','important');
  }
 });
}
async function snapshot(page){
 return page.evaluate(()=>{
  const all=[...document.querySelectorAll('#app .page')];
  const visible=all.filter(p=>{
    const st=getComputedStyle(p),r=p.getBoundingClientRect();
    return st.display!=='none'&&st.visibility!=='hidden'&&r.width>0&&r.height>0;
  }).map(p=>p.id);
  const body=getComputedStyle(document.body);
  const main=document.querySelector('#app .main');
  const st=getComputedStyle(main);
  const root=document.querySelector('#settings');
  const view=[...root?.querySelectorAll('.adc-setting-view')||[]].find(e=>!e.hidden);
  const label=document.querySelector('#nav button[data-page="reception"] .adc-nav-label');
  const rate=document.querySelector('#nav button[data-page="ratelist"]');
  return{
    active:all.filter(p=>p.classList.contains('active')).map(p=>p.id),
    visible,
    overflow:body.overflowY,
    scrollHeight:document.body.scrollHeight,viewport:window.innerHeight,
    mainHeight:main?.getBoundingClientRect().height,
    mainOverflow:st.overflowY,
    welcome:root?.classList.contains('px47-welcome-active'),
    setting:root?.classList.contains('active'),
    view:view?.dataset.settingView||null,
    rateDisplay:rate?getComputedStyle(rate).display:null,
    labelWeight:label?getComputedStyle(label).fontWeight:null,
    labelSize:label?getComputedStyle(label).fontSize:null,
    labelFamily:label?getComputedStyle(label).fontFamily:null,
    icons:!!document.querySelector('#nav button[data-page="reports"] .adc-nav-icon svg'),
    historyItems:document.querySelectorAll('#mlx15VersionHistory .mlx15-timeline li').length,
    versionHeading:document.querySelector('#adc85UpdateHeading')?.textContent||''
  };
 });
}
async function switchPage(page,target){
 // In this synthetic UI-only fixture no user is authenticated. The original
 // navigation controller correctly blocks protected routes without a login.
 // Emulate only the visible page class/state and verify CSS containment.
 await page.evaluate(target=>{
   document.querySelectorAll('#app .page').forEach(p=>p.classList.toggle('active',p.id===target));
   document.querySelectorAll('#nav button[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===target));
 },target);
 await page.waitForTimeout(410);
 return snapshot(page);
}
async function main(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1600,950],[1120,780],[990,700]]){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];
   page.on('pageerror',e=>errors.push(String(e.message)));
   await page.setContent(html,{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForTimeout(1350);
   await openVisibleApp(page);
   await page.waitForTimeout(70);
   const initial=await snapshot(page);
   console.log('VIEW',width,'initial',JSON.stringify(initial));
   check('Original critical controls retained '+width,await page.evaluate(()=>{
    return ['patientForm','savePatient','patientRows','testResults','userRows','adc85UpdateNow',
    'adc85RestoreUpdate','adc85GeminiKey','adc85GeminiSave','adc85GeminiRemove',
    'adc85UpdateOverlay','patientSearch'].every(id=>!!document.getElementById(id));
   }));
   check('Samsung Sans font preference + no heavy sidebar bold '+width,
      initial.labelFamily?.includes('Samsung Sans')&&+initial.labelWeight<=500&&parseFloat(initial.labelSize)>=14.5,
      initial);
   check('Animated SVG nav icons present '+width,initial.icons,initial);
   check('Extra Rate List nav hidden '+width,initial.rateDisplay==='none',initial);
   check('Stable 10.4.15 UI version '+width,initial.versionHeading.includes('10.4.15'),initial);
   let st=await switchPage(page,'reception');
   console.log('VIEW',width,'reception',JSON.stringify(st));
   check('Active menu label stays regular '+width,+st.labelWeight<=500,st.labelWeight);
   check('Reception is only visible page '+width,st.active.length===1&&st.active[0]==='reception'
     &&st.visible.length===1&&st.visible[0]==='reception',st);
   check('Clinical search, billing & tests accessible '+width,await page.evaluate(()=>{
    return !!document.querySelector('#ml85RecallMR')&&!!document.querySelector('#testResults')
      &&!!document.querySelector('#savePatient')&&!!document.querySelector('#mlxScanSelect-reception');
   }));
   st=await switchPage(page,'admin');
   console.log('VIEW',width,'admin',JSON.stringify(st));
   check('Admin is only visible page '+width,st.active.length===1&&st.active[0]==='admin'
     &&st.visible.length===1&&st.visible[0]==='admin',st);
   check('Admin uses one internal scroller not body '+width,st.overflow==='hidden'&&st.scrollHeight<=height+5,st);
   const center=await page.evaluate(()=>{
    const root=document.querySelector('#admin')?.getBoundingClientRect();
    const content=document.querySelector('#admin .adc-admin-onecol')?.getBoundingClientRect();
    return root&&content?Math.abs(root.x+root.width/2-(content.x+content.width/2)):9999;
   });
   check('User management centered '+width,center<36,center);
   st=await switchPage(page,'settings');
   console.log('VIEW',width,'settings',JSON.stringify(st));
   check('Settings is the only visible page '+width,st.active.length===1&&st.active[0]==='settings'
     &&st.visible.length===1&&st.visible[0]==='settings',st);
   check('Settings uses internal scrolling, no document overflow '+width,
     st.overflow==='hidden'&&st.scrollHeight<=height+5,st);
   check('No welcome pane after Settings click '+width,!st.welcome,st);
   await page.waitForTimeout(600); // catch delayed 10.4.7 welcome calls
   st=await snapshot(page);
   check('No delayed Settings flash '+width,!st.welcome&&st.visible.length===1&&st.visible[0]==='settings',st);
   check('History shows current + exactly four published previous versions '+width,st.historyItems===5,st);
   const ver=await page.locator('#mlx15VersionHistory .mlx15-timeline strong').allTextContents();
   check('History uses true release numbers '+width,JSON.stringify(ver)===JSON.stringify(['v10.4.15','v10.4.14','v10.4.13','v10.4.12','v10.4.11']),ver);
   await page.evaluate(()=>{
     const tab=document.querySelector('#settings .px-tabs button[data-px-key="updates"]')
       ||document.querySelector('#settings .px-more-menu button[data-px-key="updates"]');
     tab?.click(); // Software Updates tab must be active before testing its controls
   });
   await page.waitForTimeout(410);
   await page.locator('#mlx15RestoreButton').click({timeout:4000});
   const restoreText=await page.locator('#mlx15RestoreStatus').textContent();
   check('Browser preview does not fake rollback '+width,restoreText.includes('Windows desktop'),restoreText);
   const tabs=page.locator('#settings .px-tabs button[data-px-key]');
   const keys=await tabs.evaluateAll(nodes=>nodes.map(n=>n.dataset.pxKey));
   const aiKey=keys.includes('mlxaicustom')?'mlxaicustom':keys.includes('gemini')?'gemini':null;
   check('AI personalization tab exists '+width,!!aiKey,keys);
   await page.evaluate(key=>{
     const tab=document.querySelector('#settings .px-tabs button[data-px-key="'+key+'"]')
       ||document.querySelector('#settings .px-more-menu button[data-px-key="'+key+'"]');
     tab?.click();
   },aiKey);
   await page.waitForTimeout(650);
   const ai=await page.evaluate(()=>{
     const key=document.getElementById('adc85GeminiKey');
     const save=document.getElementById('adc85GeminiSave');
     const remove=document.getElementById('adc85GeminiRemove');
     const status=document.getElementById('adc85GeminiStatus');
     const root=document.getElementById('settings');
     const panel=document.querySelector('[data-setting-view="mlxaicustom"]');
     return {
       keyInside:!!key&&!!panel?.contains(key),
       saveInside:!!save&&!!panel?.contains(save),
       removeInside:!!remove&&!!panel?.contains(remove),
       statusInside:!!status&&!!panel?.contains(status),
       keyVisible:!!key&&getComputedStyle(key).display!=='none'&&key.getBoundingClientRect().width>100,
       welcome:root.classList.contains('px47-welcome-active'),
       duplicate:[...panel?.querySelectorAll('p')||[]].filter(p=>p.textContent.includes('Configure a Gemini API key to enable supported AI features')).length
     };
   });
   console.log('VIEW',width,'gemini',JSON.stringify(ai));
   check('Original Gemini form and actions visible '+width,ai.keyInside&&ai.saveInside&&ai.removeInside&&ai.statusInside&&ai.keyVisible,ai);
   check('No duplicated Gemini text / welcome flash '+width,!ai.welcome&&ai.duplicate<=1,ai);
   await switchPage(page,'reception');
   await page.waitForTimeout(300);
   st=await snapshot(page);
   check('Returning to Reception never reveals Admin/Settings '+width,
      st.visible.length===1&&st.visible[0]==='reception',st);
   const ownErrors=errors.filter(e=>/mlx10415|releaseHistory|function gemini|function settings|versionHistory/.test(e));
   check('No new patch runtime errors '+width,ownErrors.length===0,ownErrors);
   await page.close();
  }
  console.log('PASS MediLab X 10.4.15 full UI smoke tests');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack||String(e));process.exit(1)});
