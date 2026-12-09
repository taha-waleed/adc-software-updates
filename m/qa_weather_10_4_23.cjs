const fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync('/tmp/MediLabX-10.4.23-QA.html','utf8');
const check=(name,value,data)=>{if(!value)throw Error('FAIL '+name+' '+JSON.stringify(data));console.log('PASS '+name)};
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});try{
const p=await b.newPage({viewport:{width:1536,height:900}});let errors=[],requests=0,fail=false;p.on('pageerror',e=>errors.push(e.message));
const now=new Date().toISOString(),fresh={schema:1,location:'Kharian',source:'MET Norway',checkedAt:now,updatedAt:now,points:[{time:now,temp:18.4,humidity:65,wind:2,symbol:'partlycloudy_day'}]};
await p.addInitScript(()=>{if(!localStorage.getItem('mlx22_qa_seeded')){localStorage.setItem('mlx22_qa_seeded','yes');localStorage.setItem('mlx19_brief_v1',JSON.stringify({enabled:['Music & Entertainment','Technology News','Custom Messages','Weather Updates'],items:[{id:'old-song',cat:'Music & Entertainment',title:'Alfaaz — Music recommendations',desc:'old music'},{id:'keep',cat:'Custom Messages',title:'Retained message',desc:'Keep me'}],hidden:[],liked:['old-song'],pin:'old-song',seconds:8}))}});
await p.route('**/*',r=>{const u=r.request().url();if(u==='https://medilab-qa.invalid/?medilabDesktop=1')return r.fulfill({contentType:'text/html; charset=utf-8',body:html});if(u==='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/m/weather-kharian.json'){requests++;return fail?r.abort():r.fulfill({contentType:'application/json',body:JSON.stringify(fresh)})}return r.abort()});
async function login(){await p.goto('https://medilab-qa.invalid/?medilabDesktop=1',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);await p.evaluate(()=>{db.users=[{name:'Synthetic QA',username:'QA_TEST_ADMIN',password:'QA_TEST_ONLY_10416',role:'admin'}];localStorage.setItem(KEY,JSON.stringify(db));document.getElementById('adcBackProfiles').click();[...document.querySelectorAll('#adcUserTiles .adc-profile-tile')].find(e=>e.textContent.includes('Synthetic QA')).click();document.getElementById('loginPass').value='QA_TEST_ONLY_10416';document.getElementById('loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))});await p.waitForTimeout(650)}
await login();check('weather fetch and validation',requests>0&&(await p.evaluate(()=>window.MLX22Weather.current()?.temp))===18.4);
let saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('mlx19_brief_v1')));check('saved Alfaaz removed, unrelated content preserved',!saved.items.some(c=>c.id==='old-song')&&saved.items.some(c=>c.id==='keep')&&!saved.pin&&!saved.liked.includes('old-song'),saved);
await p.locator('#mlx19StudioBtn').click();await p.locator('#mlx20Tab-content').click();
check('no Alfaaz default or saved card',!(await p.locator('#mlx19Library').innerText()).includes('Alfaaz'));
await p.locator('#mlx19Library button').filter({hasText:'Kharian'}).click();await p.locator('#mlx20Tab-overview').click();
check('weather card renders real response fields', (await p.locator('#mlx19DetailTitle').innerText()).includes('18°C')&&(await p.locator('#mlx19DetailDesc').innerText()).includes('Humidity 65%')&&(await p.locator('#mlx19DetailDesc').innerText()).includes('MET Norway'));
await p.locator('#mlx19Close').click();await p.locator('#mlx19Next').click();check('navigation works after dynamic weather card',!(await p.locator('#mlx19Title').innerText()).includes('Kharian'));
await p.context().setOffline(true);await p.waitForTimeout(150);check('offline cache labelled', (await p.evaluate(()=>window.MLX22Weather.card().desc)).includes('Cached'));
await p.context().setOffline(false);fail=true;
await p.evaluate(()=>{let c=JSON.parse(localStorage.getItem('mlx22_weather_cache'));c.checkedAt=new Date(Date.now()-5*3600000).toISOString();localStorage.setItem('mlx22_weather_cache',JSON.stringify(c))});
await login();check('expired cache does not invent temperature',(await p.evaluate(()=>window.MLX22Weather.card().title)).includes('unavailable'));
check('no new weather runtime errors',!errors.some(e=>/MLX22|TypeError|weather/i.test(e)),errors);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
