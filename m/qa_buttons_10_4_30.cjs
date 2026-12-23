'use strict';
// Compare the same screens with synthetic data in an isolated browser profile.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const url='https://medilab-qa.invalid/?medilabDesktop=1';
const source=fs.readFileSync(process.argv[2]||'/tmp/MediLabX-10.4.30-QA.html','utf8');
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
  await p.locator('#receiptDetail button').first().click();
  // Test the original filters, keyboard focus, light and dark buttons and row geometry.
  await nav('reception');
  const color=e=>e.evaluate(b=>{const s=getComputedStyle(b);return [s.backgroundColor,s.color,s.borderRadius]});
  const filter=p.locator('#mlxScanSelect-reception button[data-scan-filter="CT"]');
  await filter.click();await p.mouse.move(0,0);await p.waitForTimeout(170);
  assert.deepEqual(await color(filter),['rgb(23, 61, 103)','rgb(255, 255, 255)','8px']);
  await click('#mlxScanSelect-reception button[data-scan-filter="All"]');
  await p.mouse.move(0,0);await p.waitForTimeout(180);
  assert.deepEqual(await color(filter),['rgb(255, 255, 255)','rgb(32, 55, 80)','8px']);
  await p.keyboard.press('Tab');
  assert(await filter.evaluate(e=>document.activeElement===e&&getComputedStyle(e).outlineStyle==='solid'));
  await p.keyboard.press('Enter');await p.waitForTimeout(160);
  assert.equal(await filter.getAttribute('aria-pressed'),'true');
  console.log('PASS keyboard focus, scan filters and selected states');
  await nav('patients');await p.mouse.move(0,0);
  const results=[];
  for(const [width,height] of [[990,700],[1280,720],[1320,760],[1366,768],[1412,800],[1440,810],[1536,824],[1600,900],[1920,1080]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(190);
   if([1280,1412,1536].includes(width))await snapshot('patients-'+width);
   const m=await p.evaluate(()=>{
    const r=e=>e.getBoundingClientRect(),$=s=>document.querySelector(s);
    const wrap=$('#patients .table-wrap'),nav=$('#nav'),row=$('#patientRows .actions');
    const buttons=[...row.querySelectorAll('button')],d=buttons.at(-1);
    const shown=[...nav.querySelectorAll('button')].filter(e=>e.offsetHeight);
    return {w:innerWidth,navOverflow:nav.scrollHeight-nav.clientHeight,
      navClip:shown.filter(e=>r(e).bottom>r(nav).bottom+2||e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),
      buttons:buttons.length,oneLine:buttons.every(e=>r(e).top===r(d).top),over:Math.round(r(d).right-r(wrap).right),
      scroll:wrap.scrollWidth-wrap.clientWidth,clipped:buttons.filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).length,
      navSelected:shown.filter(e=>getComputedStyle(e).backgroundColor==='rgb(245, 249, 255)').length};
   });
   console.log('Geometry',JSON.stringify(m));results.push(m);
  }
  for(const m of results){
   assert(m.navClip.length===0&&m.navOverflow<=2,JSON.stringify(m));
   assert(m.buttons===7&&m.oneLine&&m.clipped===0&&m.navSelected===1,JSON.stringify(m));
   if(m.w>=1280)assert(m.over<=-5&&m.scroll<=1,JSON.stringify(m));
  }
  console.log('PASS action placement and taskbar selection across 9 sizes');
  for(const [name,controls] of Object.entries(views)){
    for(const [id,cls,label,parent,rect,bg,fg,radius,border,wt,sz,dw,dh] of controls){
      if(radius!=='8px'||!label||!bg.startsWith('rgb(')) continue;
      const lum=c=>c.match(/\d+/g).map(v=>v/255).map(x=>x<0.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],.05);
      const ratio=lum(bg)/lum(fg);
      assert(Math.max(ratio,1/ratio)>=4.5,JSON.stringify({name,id,label,bg,fg}));
      assert(dw<=1&&dh<=1,JSON.stringify({name,id,label,dw,dh}));
    }
  }
  console.log('PASS contrast and label fit on outlined and filled buttons');
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
