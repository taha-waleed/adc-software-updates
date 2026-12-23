'use strict';
// Compare the same screens with synthetic data in an isolated browser profile.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const url='https://medilab-qa.invalid/?medilabDesktop=1';
const source=fs.readFileSync(process.argv[2]||'medilabx-ui-10.4.29/MediLabX.html','utf8');
const out='/tmp/control-views/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:800},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:source}):r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
  await p.evaluate(()=>{
    db.users=[{name:'Sample Admin',username:'QA_TEST_ADMIN',password:'QA_TEST_ONLY',role:'admin'}];
    localStorage.setItem(KEY,JSON.stringify(db));window.ADCLoginTiles.refresh();
  });
  await p.locator('#adcUserTiles button').first().click();await p.locator('#loginPass').fill('QA_TEST_ONLY');await p.locator('#loginPass').press('Enter');
  await p.waitForFunction(()=>document.getElementById('app').classList.contains('authenticated'));await p.waitForTimeout(650);
  await p.evaluate(()=>{
   const day=today();
   db.patients=[{name:'Sample Patient',receipt:'QA-010',date:day,createdAt:day+'T12:00:00',age:'35',gender:'Male',phone:'00000000000',mr:'QA',doctor:'Self',subtotal:1500,discount:0,received:1000,tests:[{name:'CXR',abbr:'CXR',department:'Radiology',price:1500}]}];
  });
  const click=async s=>{await p.locator(s).first().click();await p.waitForTimeout(130)};
  const nav=async key=>click('#nav button[data-page="'+key+'"]');
  const views={};
  async function snapshot(name){
   await p.mouse.move(0,0);await p.waitForTimeout(160);
   const info=await p.evaluate(()=>{
    const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
    return [...document.querySelectorAll('button,[role=button],input[type=submit],a[href]')].filter(visible).map(e=>{
      const s=getComputedStyle(e),r=e.getBoundingClientRect();
      return [e.id,e.className,e.innerText.trim().replace(/\s+/g,' ').slice(0,38),e.parentElement.id||e.parentElement.className,
       [r.x,r.y,r.width,r.height].map(Math.round),s.backgroundColor,s.color,s.borderRadius,s.borderColor,s.fontWeight,s.fontSize,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight,
       e.closest('section,dialog,aside')?.id||'',e.getAttribute('role')||'',e.style.cssText.slice(0,120),
       [...e.attributes].map(a=>a.name).filter(a=>a.startsWith('data-'))];
    });
   });
   views[name]=info;
   fs.writeFileSync(out+'controls.json',JSON.stringify(views));
   await p.screenshot({path:out+name+'.png',animations:'disabled'});
   console.log('PASS opened',name,info.length);
  }
  const pages=await p.locator('#nav button[data-page]:visible').evaluateAll(els=>els.map(e=>e.dataset.page));
  console.log('Pages',pages);
  assert(pages.includes('reception')&&pages.includes('settings'));
  for(const key of pages){await nav(key);await snapshot(key)}
  await nav('settings');
  const settings=async key=>{await p.evaluate(k=>document.querySelector('#settings [data-px-key="'+k+'"]').click(),key);await p.waitForTimeout(200)};
  await settings('updates');await snapshot('updates');
  await settings('appearance');await snapshot('appearance');
  await click('#mlxPrefDark');await snapshot('dark-appearance');
  for(const key of ['expenses','patients','reception']){await nav(key);await snapshot('dark-'+key)}
  await click('#mlx19StudioBtn');await snapshot('dark-studio');await click('#mlx19Close');
  await p.setViewportSize({width:990,height:700});await snapshot('small');
  await p.setViewportSize({width:1280,height:760});await nav('settings');await settings('appearance');await click('#mlxPrefLight');
  await nav('reception');await click('#mlx1013RatesDock');await snapshot('rates');
  await click('#mlx108Rates [data-r108=close]');
  await nav('patients');await click('#patientRows [data-detail]');await snapshot('detail');
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
