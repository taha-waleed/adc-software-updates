'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('/tmp/MediLabX-10.4.34-QA.html','utf8'),url='https://medilab-qa.invalid/?medilabDesktop=1',out='/tmp/doctors34/';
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
   assert(await $('#mx34Doctors').isVisible());
   assert.equal(await p.locator('#mlxClockWidget:visible').count(),0);
   assert.equal(await p.locator('#app .brand small:visible').count(),0);
   const alignment=await p.evaluate(()=>['.brand-logo','.ml-new-brand-label strong'].map(s=>{let r=document.querySelector('#app .sidebar '+s).getBoundingClientRect();return [r.left,r.y+r.height/2]}));
   assert(alignment[0][0]<alignment[1][0]&&Math.abs(alignment[0][1]-alignment[1][1])<5,JSON.stringify(alignment));
   await click('#mlx32Profile');await snap('profile');
   assert((await $('.adc-profile-dialog-card').boundingBox()).height<775);
   await click('#adcCancelMyProfile');
   console.log('PASS staff login, logo alignment, compact profile and new doctor shortcut');
   await p.evaluate(()=>{
    db.doctors=['Doctor 1','Doctor 2','Doctor 3'];
    db.patients=[];
    for(let i=0;i<15;i++){
     const d=i<6?0:i<10?1:2;
     db.patients.push({name:i<2?'Same Name':'Patient '+(i+1),receipt:'QA-'+i,date:today(),createdAt:today()+'T12:'+String(i).padStart(2,'0')+':00',age:'35 Years',gender:'Male',phone:'00000000000',mr:'MR-'+i,doctor:'Self',performingDoctor:db.doctors[d],subtotal:3500,discount:0,received:2500,tests:[{name:'USG Abdomen',id:'A',price:2500},{name:'X-Ray',price:1000}],createdBy:'QA_TEST_ADMIN',notes:'Visit '+i+' <b>plain text</b>'})
    }
    db.expenses=[{id:'EXP-old',description:'Test expense',amount:250,date:today(),createdBy:'Sample Admin'}];
    db.usgRates34=[{name:'Doctor 2',percent:35,start:today()},{name:'Doctor 3',percent:50,start:today()}];
    saveDB();renderExpenses();renderPatientTables()
   });
   const action=(a,id='')=>'#mx34Host [data-do="'+a+'"]'+(id===''?'':'[data-v="'+id+'"]');
   const act=(a,id='')=>click(action(a,id));
   const count=()=>p.evaluate(()=>db.expenses.length);
   const checkTotals=async()=>{
    const x=await p.evaluate(()=>db.expenses.filter(x=>x.usg34).map(x=>[x.amount,x.usg34.parts.reduce((s,r)=>s+r.amount,0)]));
    for(const [a,b] of x)assert.equal(a,b);
   };
   await click('#mx34Doctors');assert.match(await $('.overview').innerText(),/Pending setup/);await act('rates');await $('#mx34Host #pct').fill('40');await click('#mx34Host #form button[type=submit]');
   assert.equal(await $('#mx34Host .chart .big').innerText(),'15');
   await act('detail',0);await snap('patients');
   assert(await $('#mx34Host .profileHead button').evaluate(b=>getComputedStyle(b).color!==getComputedStyle(b).backgroundColor));
   const same=p.locator('#mx34Host .patientName').filter({hasText:'Same Name'});assert.equal(await same.count(),2);
   for(let i=0;i<2;i++){
    await same.nth(i).click();await wait(350);
    const txt=await $('#mx34Host .patientBody').innerText();
    assert(txt.includes('MR-'+(1-i))&&txt.includes('Visit '+(1-i))&&txt.includes('Sample Admin')&&txt.includes('X-Ray')&&txt.includes('<b>plain text</b>'),txt);
    if(!i)await snap('patient-info');await act('back')
   }
   console.log('PASS rate setup, 15 USGs excluding X-rays, exact visits for repeated names and escaped notes');
   await act('close');await act('pay',-1);await $('#mx34Host #amount').fill('6001');await click('#mx34Host #form button[type=submit]');assert.equal(await count(),1);
   await $('#mx34Host #amount').fill('4250');await click('#mx34Host #form button[type=submit]');assert.equal(await count(),2);
   await act('expenses');await act('link',-1);await click('#mx34Host #form button[type=submit]');assert.equal(await count(),2);
   await checkTotals();await act('tab',0);assert.match(await $('.overview').innerText(),/4,500/);
   await act('pay',-1);await $('#mx34Host #doctor').selectOption('1');await click('#mx34Host #form button[type=submit]');
   assert.match(await $('.overview').innerText(),/Settled/);await checkTotals();await wait(3500);await snap('overview');
   for(const n of [7,30,1]){await act('days',n);assert.match(await $('.overview').innerText(),/4,500/)}
   for(const [width,height] of [[990,700],[1920,1080]]){
    await p.setViewportSize({width,height});await wait(300);
    assert(await $('#mx34Host #board').evaluate(e=>e.scrollWidth<=e.clientWidth+1));await snap('size'+width)
   }
   console.log('PASS overpayment prevention, linked prior expense without double count, partial and full payout, date filters');
   await act('exit');await nav('patients');await click('[data-patient-info="QA-0"]');assert.match(await $('.patientBody').innerText(),/MR-0/);await act('close');
   await nav('expenses');await click('[data-mx34-link="EXP-old"]');assert.match(await $('#mx34Host #modal').innerText(),/Patient 5/);await act('linkedPatient',0);assert.match(await $('.patientBody').innerText(),/MR-4/);await act('back');
   await click('#mx34Host summary');await act('unlink');assert.equal(await count(),3);assert.equal(await p.evaluate(()=>!!db.expenses.find(x=>x.id==='EXP-old').usg34),false);
   await act('exit');await click('[data-mx34-link="EXP-old"]');await click('#mx34Host #form button[type=submit]');assert.equal(await count(),3);await checkTotals();
   await act('exit');
   await p.evaluate(()=>{loadDB();renderExpenses()});
   assert.equal(await p.evaluate(()=>db.expenses.filter(e=>e.usg34).length),3);
   await click('#mx34Doctors');await act('detail',0);
   await act('rates',0);await $('#mx34Host #pct').fill('50');await click('#mx34Host #form button[type=submit]');
   assert.match(await $('#mx34Host #err').innerText(),/protected/);await act('back');await act('close');
   await act('days',0);await click('#mx34Host #form button[type=submit]');
   await p.evaluate(()=>document.body.dataset.mlx101Mode='dark');await snap('dark');await act('exit');
   await p.evaluate(()=>{loadDB();currentUser={username:'staff',role:'reception',permissions:['reception']};window.mx34Auth(true)});
   assert(!await $('#mx34Doctors').isVisible());await p.evaluate(()=>document.getElementById('mx34Doctors').click());assert(!await $('#mx34Host #board').isVisible());
   assert.deepEqual(errors,[]);console.log('PASS compact Info in Patients, cash book unlink/relink, persistence and restricted staff guard');
 }catch(err){await snap('failure');throw err}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
