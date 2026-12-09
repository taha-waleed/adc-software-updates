const fs=require('node:fs'),{chromium}=require('playwright');
const source=fs.readFileSync('/tmp/MediLabX-10.4.24-QA.html','utf8');
function check(n,v,d){if(!v)throw Error('FAIL '+n+' '+JSON.stringify(d));console.log('PASS '+n)}
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});try{
for(const [width,height] of [[1920,1080],[1536,900],[1280,760],[990,700]]){
const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width===1536?1.25:width===1280?1.5:1});let errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',r=>r.request().url()==='https://medilab-qa.invalid/?medilabDesktop=1'?r.fulfill({contentType:'text/html; charset=utf-8',body:source}):r.abort());
const login=async()=>{await p.goto('https://medilab-qa.invalid/?medilabDesktop=1',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);await p.evaluate(()=>{db.users=[{name:'Synthetic QA',username:'QA_TEST_ADMIN',password:'QA_TEST_ONLY_10416',role:'admin'}];localStorage.setItem(KEY,JSON.stringify(db));document.getElementById('adcBackProfiles').click();[...document.querySelectorAll('#adcUserTiles .adc-profile-tile')].find(e=>e.textContent.includes('Synthetic QA')).click();document.getElementById('loginPass').value='QA_TEST_ONLY_10416';document.getElementById('loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))});await p.waitForTimeout(650);check('desktop login '+width,await p.locator('#app').evaluate(e=>e.classList.contains('authenticated')))};
const appearance=async()=>{await p.locator('#nav button[data-page=settings]').click();await p.evaluate(()=>document.querySelector('#settings [data-px-key=appearance]').click());await p.waitForTimeout(250)};
const reception=async()=>{await p.locator('#nav button[data-page=reception]').click();await p.waitForTimeout(100)};

const nav=async(id)=>{await p.locator('#nav button[data-page='+id+']').click();await p.waitForTimeout(100)};
const color=async(sel)=>p.locator(sel).evaluate(e=>({text:e.textContent.trim(),color:getComputedStyle(e).color,fill:getComputedStyle(e).webkitTextFillColor,classes:e.className}));
await login();await nav('expenses');
const tiles=await p.evaluate(()=>[...document.querySelectorAll('#nav button[data-page]')].filter(e=>e.getClientRects().length).map(e=>({h:e.getBoundingClientRect().height,txt:e.textContent.trim()})));
check('compact navigation tile height '+width,tiles.length>=8&&tiles.every(x=>x.h<=42&&x.h>=28),tiles);
check('zero amounts neutral '+width,!(await color('#expenseCashRemaining')).classes.includes('mlx23-money-'),null);
const date=await p.evaluate(()=>today());await p.locator('#expenseDate').fill(date);
const geometry=await p.evaluate(()=>{const r=e=>e.getBoundingClientRect();const a=r(document.querySelector('#expenseForm')),b=r(document.getElementById('mlx23SavedPanel')),v=r(document.querySelector('#expenses'));return {left:a.left,right:a.right,savedLeft:b.left,savedRight:b.right,pageRight:v.right}});
check('saved list fits beside expense form '+width,geometry.savedLeft>=geometry.right-1&&geometry.savedRight<=geometry.pageRight+2,geometry);
await p.locator('#mlx23SavedAdd').click();await p.locator('#mlx23SavedName').fill('QA Tea');await p.locator('#mlx23SavedAddForm button[type=submit]').click();
check('saved name added '+width,await p.locator('.mlx23-saved-name').count()===1);
await p.locator('#mlx23SavedAdd').click();await p.locator('#mlx23SavedName').fill('qa tea');await p.locator('#mlx23SavedAddForm button[type=submit]').click();check('duplicate prevented '+width,await p.locator('.mlx23-saved-name').count()===1);
await p.locator('#mlx23SavedCancel').click();
await p.locator('.mlx23-saved-name').click();check('selection fills name and focuses amount '+width,await p.locator('#expenseDescription').inputValue()==='QA Tea'&&await p.locator('#expenseAmount').evaluate(e=>document.activeElement===e));
await p.locator('#expenseAmount').fill('150');await p.locator('#expenseAmount').press('Enter');await p.waitForTimeout(100);
const saved=await p.evaluate(()=>({names:db.savedExpenseNames,expenses:db.expenses.map(x=>({description:x.description,amount:x.amount}))}));
check('native expense save records one entry '+width,saved.expenses.length===1&&saved.expenses[0].description==='QA Tea'&&saved.expenses[0].amount===150,saved);
await p.locator('#expenseFilterDate').fill(date);await p.locator('#filterExpenses').click();await p.waitForTimeout(100);
let c=await color('#expenseTodayTotal'),neg=await color('#expenseCashRemaining');check('expense red and negative remaining red '+width,c.text.includes('150')&&c.color==='rgb(180, 35, 50)'&&neg.color==='rgb(180, 35, 50)'&&!neg.classes.includes('mlx23-money-highlight'),{c,neg});
await login();await nav('expenses');check('name and history survive reload '+width,await p.locator('.mlx23-saved-name').innerText()==='QA Tea'&&(await p.evaluate(()=>db.expenses.length))===1);
await p.locator('#mlx23SavedDelete').click();p.once('dialog',dialog=>dialog.accept());await p.locator('.mlx23-saved-name').click();check('delete shortcut only '+width,await p.locator('.mlx23-saved-name').count()===0&&(await p.evaluate(()=>db.expenses.length))===1);
await p.evaluate(()=>{const date=today();db.patients=[{receipt:'QA-1',date,name:'Synthetic QA record',phone:'',age:'30',gender:'Male',mr:'',tests:[],subtotal:1000,discount:0,received:600,method:'Cash'}];saveDB();renderDashboard();renderExpenses();renderDailySummary();renderEarnings();renderPatientTables()});await p.waitForTimeout(150);
c=await color('#expenseCashRemaining');check('positive cash after expense green '+width,c.text.includes('450')&&c.color==='rgb(8, 117, 76)'&&!c.classes.includes('mlx23-money-highlight'),c);
await nav('dashboard');c=await color('#statBalance');check('dashboard outstanding amber '+width,c.text.includes('400')&&c.color==='rgb(145, 84, 7)'&&!c.classes.includes('mlx23-money-highlight'),c);
await nav('daily');c=await color('#dailyPrintable .stat:nth-child(8) .value');check('daily cash green '+width,c.text.includes('450')&&c.color==='rgb(8, 117, 76)',c);
check('no financial highlight boxes '+width,await p.locator('.mlx23-money-highlight').count()===0);
await nav('earnings');check('net billed remains neutral '+width,!(await color('#earnNet')).classes.includes('mlx23-money-'));
c=await color('#adc85EarningChips > span:nth-child(3) b');check('earnings cash green '+width,c.color==='rgb(8, 117, 76)',c);
await appearance();await p.locator('#mlxPrefDark').click();await nav('expenses');c=await color('#expenseCashRemaining');check('dark theme financial colors '+width,c.color==='rgb(132, 224, 176)'&&c.fill===c.color,c);await p.screenshot({path:'/tmp/medilab24-expenses-'+width+'.png'});
check('no new runtime errors '+width,errors.length===0,errors);await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
