#!/usr/bin/env node
'use strict';
// MediLab X 10.4.14: exercise the released 10.4.13 HTML + patch in headless Chromium.
// Synthetic sign-in bypass is QA-only; no patient, local storage or login changes ship.
const fs=require('node:fs');
const {chromium}=require('playwright');
const source=fs.readFileSync(process.argv[2]||'/tmp/MediLabX-10.4.14-QA.html','utf8');
const failures=[];
function ok(message,valid,info){if(!valid){failures.push(message);console.error('FAIL '+message+' '+JSON.stringify(info));return}console.log('PASS '+message)}
async function main(){
 ok('Version source and safe patch present',source.includes("const VERSION='10.4.14';")&&source.includes('id="mlx10414-script"'));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[1600,900],[1150,820],[990,720]]){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.setContent(source,{waitUntil:'domcontentloaded',timeout:55000});
   await page.waitForTimeout(1250);
   await page.evaluate(()=>{
    const app=document.getElementById('app');if(app)app.style.setProperty('display','block','important');
    for(const s of ['#adcWelcome','#loginScreen','#startupSplash'])document.querySelector(s)?.style.setProperty('display','none','important');
    document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='reception'));
   });
   await page.waitForTimeout(200);
   const base=await page.evaluate(()=>{
    const $=id=>document.getElementById(id);
    const nav=[...document.querySelectorAll('#nav button[data-page]')];
    const filters=$('mlxScanSelect-reception');
    return {ui:document.body.classList.contains('mlx10414'),
      iconCount:nav.filter(b=>b.querySelector('.adc-nav-icon svg')).length,
      total:nav.length,searchParent:$('patientSearch')?.closest('.panel-head')?.parentElement?.id,
      patientSearchHeader:!!$('patients')?.querySelector('.panel-head > .adc-patient-search'),
      patientDate:!!$('patientFilterDate'),contacts:!!$('ml10ContactExport'),
      reception:!!$('patientForm'),testSearch:!!$('testSearch'),testResults:!!$('testResults'),
      selectedTests:!!$('selectedTests'),testFilters:filters?.querySelectorAll('button[data-scan]').length||filters?.querySelectorAll('button').length,
      update:!!$('adc85UpdateNow'),restore:!!$('adc85RestoreUpdate'),
      saveGemini:!!$('adc85GeminiSave'),removeGemini:!!$('adc85GeminiRemove'),key:!!$('adc85GeminiKey'),
      accounts:!!$('userForm'),access:!!$('adcPermissionOptions'),
      font:getComputedStyle($('pName')).fontFamily
    }
   });
   console.log('BASE',width,JSON.stringify(base));
   ok('SVG icons & CSS initialized '+width,base.ui&&base.iconCount>=8,base);
   await page.evaluate(()=>{
     const b=document.querySelector('#nav button[data-page="admin"]');
     if(b){window.__mlx10414PreviousAdminStyle=b.getAttribute('style');b.setAttribute('style','display: none;')}
   });
   await page.waitForTimeout(80);
   const hiddenRole=await page.evaluate(()=>{
     const b=document.querySelector('#nav button[data-page="admin"]');if(!b)return false;
     const hidden=getComputedStyle(b).display==='none';
     const before=window.__mlx10414PreviousAdminStyle;
     if(before===null)b.removeAttribute('style');else b.setAttribute('style',before);
     return hidden;
   });
   const cssDebug=await page.evaluate(()=>{
     const style=document.getElementById('mlx10414-style');
     const b=document.querySelector('#nav button[data-page="admin"]');
     const prev=b.getAttribute('style');b.setAttribute('style','display: none;');
     const v={styleLength:style?.textContent.length||0,cssRules:style?.sheet?.cssRules?.length||0,
       matches:b.matches('html body.mlx10414 #app #nav button[data-page][style*="display: none"]'),
       computed:getComputedStyle(b).display,inline:b.style.cssText,
       body:document.body.className,font:getComputedStyle(document.getElementById('pName')).fontFamily};
     if(prev===null)b.removeAttribute('style');else b.setAttribute('style',prev);
     return v;
   });
   console.log('CSS-DEBUG',width,JSON.stringify(cssDebug));
   ok('Restricted navigation stays hidden '+width,hiddenRole,hiddenRole);
   ok('Original clinical, user, updater and AI controls preserved '+width,base.reception&&base.testSearch&&base.testResults&&base.selectedTests&&base.testFilters>=4&&base.update&&base.restore&&base.saveGemini&&base.removeGemini&&base.key&&base.accounts&&base.access,base);
   ok('Patients search moved without replacing input '+width,base.patientSearchHeader&&base.patientDate,base);
   ok('Font fallback declaration active '+width,base.font.includes('SF Pro'),base.font);
   await page.evaluate(()=>{
    document.querySelectorAll('.page').forEach(e=>e.classList.toggle('active',e.id==='settings'));
    document.querySelector('#nav button[data-page="settings"]')?.click();
    document.getElementById('settings')?.classList.add('active');
   });
   await page.waitForTimeout(480);
   const settings=await page.evaluate(()=>{
    const root=document.getElementById('settings');
    const views=[...root.querySelectorAll('#adcSettingsViews .adc-setting-view')];
    const visible=views.filter(v=>!v.hidden);
    return {n:views.length,visible:visible.length,which:visible[0]?.dataset.settingView,
      welcome:root.classList.contains('px47-welcome-active'),
      backdrop:getComputedStyle(root.querySelector('.px-content')||root).backgroundColor,
      tabs:root.querySelectorAll('.px-tabs button[data-px-key]').length,
      noteDuplicates:[...root.querySelectorAll('p')].filter(x=>x.textContent.includes('Configure a Gemini API key to enable supported AI features')).length,
      keyVisible:!!root.querySelector('#adc85GeminiKey'),outside:root.scrollWidth>root.clientWidth+8
    };
   });
   console.log('SETTINGS',width,JSON.stringify(settings));
   ok('Settings opens a real panel, no old welcome overlay '+width,settings.n>=1&&settings.visible===1&&!settings.welcome,settings);
   ok('Gemini field retained and duplicate guidance removed '+width,settings.keyVisible&&settings.noteDuplicates<=1,settings);
   ok('No settings horizontal overflow '+width,!settings.outside,settings);
   if(width===1600){
    const ai=await page.evaluate(()=>{
      const root=document.getElementById('settings');
      const tab=root.querySelector('[data-px-key="mlxaicustom"]')||root.querySelector('[data-px-key="gemini"]');
      tab?.click();return !!tab;
    });
    await page.waitForTimeout(380);
    const aiState=await page.evaluate(()=>{
      const root=document.getElementById('settings');
      const group=document.getElementById('adc85GeminiKey')?.closest('.adc-settings-group');
      const pane=group?.closest('[data-setting-view]');
      return {pane:pane?.dataset.settingView,shown:pane&&!pane.hidden,exists:!!group,settingsActive:root.classList.contains('active'),selectedTabs:[...root.querySelectorAll('.px-tabs [aria-selected="true"]')].map(x=>x.dataset.pxKey)};
    });
    if(ai)ok('AI configuration visible when selected',aiState.exists&&aiState.shown,aiState);
    await page.evaluate(()=>document.body.classList.add('adc-dark-mode'));
    await page.waitForTimeout(130);
    const dark=await page.evaluate(()=>{
      const b=document.querySelector('#settings .px-content');
      const c=b?getComputedStyle(b):null;
      return {bg:c?.backgroundColor,text:c?.color};
    });
    ok('Dark settings surface exists',!!dark.bg&&!!dark.text,dark);
   }
   const admin=await page.evaluate(()=>{
    const root=document.getElementById('admin'),el=root?.querySelector('.adc-admin-onecol');
    const b=el?.getBoundingClientRect();
    return {root:!!root,el:!!el,x:b?.x||0,w:b?.width||0,inner:document.documentElement.clientWidth};
   });
   ok('Admin centered layout within viewport '+width,admin.el&&admin.x>=0&&admin.w<=admin.inner,admin);
   const modal=await page.evaluate(()=>{
    const overlay=document.getElementById('adc85UpdateOverlay');
    return {exists:!!overlay,dialog:!!overlay?.querySelector('.adc85-modal'),
      title:!!document.getElementById('adc85ModalTitle'),
      progress:!!document.getElementById('ml10UpdateIndicator'),
      primary:!!document.getElementById('adc85ModalPrimary'),
      cancel:!!document.getElementById('adc85ModalLater')};
   });
   ok('Original update and updating dialog controls present '+width,Object.values(modal).every(Boolean),modal);
   ok('No 10.4.14 runtime exception '+width,errors.filter(e=>/mlx10414|patientControls|settingsReady|aiGroup/.test(e)).length===0,errors);
   await page.close();
  }
  if(failures.length)throw new Error('Regression failures: '+failures.join('; '));
  console.log('MediLab X 10.4.14 browser UI checks passed');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack||String(e));process.exit(1)});
