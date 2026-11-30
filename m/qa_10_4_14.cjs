#!/usr/bin/env node
/* Synthetic Chromium UI smoke checks for the published 10.4.13 clinical source + 10.4.14 patch. */
'use strict';
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'/tmp/MediLabX-10.4.14-QA.html','utf8');
const failures=[];
const assert=(name,ok,details)=>{
 if(!ok){console.error('FAIL '+name+' '+JSON.stringify(details));failures.push(name);}
 else console.log('PASS '+name);
};
async function run(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[1600,950],[1100,800],[990,700]]){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.setContent(html,{waitUntil:'domcontentloaded',timeout:55000});
   await page.waitForTimeout(1550);
   await page.evaluate(()=>{
     document.querySelector('#app')?.style.setProperty('display','block','important');
     for(const id of ['#adcWelcome','#loginScreen','#startupSplash'])document.querySelector(id)?.style.setProperty('display','none','important');
     document.querySelectorAll('#app .page').forEach(p=>p.classList.toggle('active',p.id==='patients'));
   });
   const results=await page.evaluate(()=>{
     const $=q=>document.querySelector(q);
     const nav=$('#nav button[data-page="reception"] .adc-nav-icon');
     const svg=nav?.querySelector('svg');
     const patients=$('#patients .medilab-filter-position')?.closest('.panel-head')||$('#patients .panel-head');
     const search=$('#patientSearch');
     const searchLabel=search?.closest('label');
     const filtered=$('#patients [data-modality-group="patients"] .medilab-scan-buttons button');
     const panel=$('#reception .panel');
     const lookup=$('#reception #patientForm>.ml85-lookup');
     const fonts=getComputedStyle($('#reception')||document.body).fontFamily;
     const info=el=>{const r=el?.getBoundingClientRect();return r?{x:r.x,y:r.y,width:r.width,height:r.height}:null};
     return{
       exists:['patientForm','pName','pPhone','testResults','testSearch','selectedTests','savePatient',
                'patientRows','patientSearch','userForm','uName','adcPermissionPicker','adc85UpdateNow',
                'adc85RestoreUpdate','adc85UpdateOverlay','adc85GeminiKey'].every(id=>!!document.getElementById(id)),
       version:$('#adc85UpdateHeading')?.textContent||'',
       iconsSvg:!!svg,iconsDisplay:nav?getComputedStyle(nav).display:null,
       patientsSearchOriginal:!!search&&!!patients&&patients.contains(searchLabel),
       patientsSearch:info(searchLabel),
       filterHeight:info(filtered)?.height||0,
       lookup:info(lookup),panel:info(panel),
       font:fonts,
       css:!!$('#mlx10414-refinement-style'),
       script:!!$('#mlx10414-refinement-script')
     };
   });
   console.log('VIEW',width,JSON.stringify(results));
   assert('Retain original clinical and update controls '+width,results.exists,results);
   assert('Injected CSS and JS, version updated '+width,results.css&&results.script&&results.version.includes('10.4.14'),results);
   assert('SVG icons visible in sidebar '+width,results.iconsSvg&&results.iconsDisplay!=='none',results);
   assert('Original patient search remains inside header '+width,results.patientsSearchOriginal,results);
   assert('Patient search is compact '+width,results.patientsSearch&&results.patientsSearch.width<=289,results.patientsSearch);
   assert('Patients category chips compact '+width,results.filterHeight<=32,results);
   assert('Reception returning search stays within panel '+width,results.lookup&&results.panel&&results.lookup.width<=results.panel.width+3,results);
   assert('SF Pro preferred while keeping fallback '+width,results.font.includes('SF Pro'),results.font);
   await page.evaluate(()=>{
     document.querySelectorAll('#app .page').forEach(p=>p.classList.toggle('active',p.id==='reception'));
   });
   const reception=await page.evaluate(()=>{
     const panel=document.querySelector('#reception .panel')?.getBoundingClientRect();
     const lookup=document.querySelector('#reception #patientForm>.ml85-lookup')?.getBoundingClientRect();
     return {panelWidth:panel?.width||0,lookupWidth:lookup?.width||0};
   });
   assert('Reception returning search is visibly compact '+width,reception.panelWidth>0&&reception.lookupWidth>0&&reception.lookupWidth<=reception.panelWidth+3,reception);
   await page.evaluate(()=>{
     document.querySelectorAll('#app .page').forEach(p=>p.classList.toggle('active',p.id==='settings'));
     const root=document.getElementById('settings');
     root.classList.add('px47-welcome-active');
   });
   await page.waitForTimeout(340);
   const st=await page.evaluate(()=>{
     const root=document.getElementById('settings');
     const pane=root?.querySelector('#adcSettingsViews .adc-setting-view:not([hidden])');
     const welcome=document.getElementById('px47-welcome');
     const ai=root?.querySelector('[data-setting-view="mlxaicustom"]');
     const exact='Configure a Gemini API key to enable supported AI features. Never include patient information in online requests.';
     return{
       welcomeActive:root?.classList.contains('px47-welcome-active'),
       activeView:pane?.dataset.settingView||null,
       welcomeDisplay:welcome?getComputedStyle(welcome).display:null,
       duplicate:ai?[...ai.querySelectorAll('p')].filter(x=>x.textContent.trim()===exact).length:0,
       aiKey:!!root?.querySelector('#adc85GeminiKey')
     }
   });
   assert('Settings does not flash/park on old welcome '+width,!st.welcomeActive&&st.welcomeDisplay!=='block',st);
   assert('Gemini key exists and duplicates limited '+width,st.aiKey&&st.duplicate<=1,st);
   await page.evaluate(()=>{
     document.querySelectorAll('#app .page').forEach(p=>p.classList.toggle('active',p.id==='admin'));
     document.getElementById('admin')?.classList.add('mlx-admin-selected');
   });
   const admin=await page.evaluate(()=>{
     const root=document.getElementById('admin');
     const panel=root?.querySelector('.adc-admin-onecol');
     const r=root?.getBoundingClientRect(),q=panel?.getBoundingClientRect();
     return {r:r?{x:r.x,width:r.width}:null,p:q?{x:q.x,width:q.width}:null}
   });
   assert('Admin content centred in workspace '+width,admin.r&&admin.p&&Math.abs((admin.r.x+admin.r.width/2)-(admin.p.x+admin.p.width/2))<33,admin);
   if(width===1600){
     await page.evaluate(()=>{
       document.body.classList.add('adc-dark-mode');
       document.body.setAttribute('data-mlx-theme','midnight');
       const modal=document.getElementById('adc85UpdateOverlay');
       if(modal){modal.hidden=false;document.body.classList.remove('mlx10411-native-confirm')}
     });
     const dark=await page.evaluate(()=>{
       const modal=document.querySelector('#adc85UpdateOverlay .adc85-modal');
       const css=modal&&getComputedStyle(modal);
       return{modalVisible:!!modal&&css.display!=='none',radius:css?.borderRadius,navSvg:!!document.querySelector('#nav button[data-page="settings"] .adc-nav-icon svg')};
     });
     assert('Dark update modal and icon variants render',dark.modalVisible&&dark.navSvg,dark);
   }
   const ownErrors=errors.filter(e=>/mlx10414|renderIcons|repairSettingsNavigation|movePatientSearch|repairAI/.test(e));
   assert('No 10.4.14 JavaScript page errors '+width,ownErrors.length===0,ownErrors);
   await page.close();
  }
  if(failures.length)throw Error(failures.length+' UI regression failures: '+failures.join(', '));
  console.log('PASS MediLab X 10.4.14 UI regression smoke test');
 } finally {await browser.close()}
}
run().catch(error=>{console.error(error.stack||String(error));process.exit(1)});
