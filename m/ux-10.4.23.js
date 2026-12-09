(()=>{'use strict';
const $=id=>document.getElementById(id),page=$('expenses'),list=$('mlx23SavedList'),form=$('mlx23SavedAddForm'),input=$('mlx23SavedName'),desc=$('expenseDescription'),amount=$('expenseAmount'),add=$('mlx23SavedAdd'),del=$('mlx23SavedDelete'),hint=$('mlx23SavedHint');
if(!page||!list||!form)return;
let deleting=false,selectedName='';
const allowed=()=>{try{return adcHasAccess('expenses')}catch{return false}};
const names=()=>Array.isArray(db.savedExpenseNames)?db.savedExpenseNames.filter(x=>typeof x==='string'&&x.trim()):[];
const key=s=>s.trim().replace(/\s+/g,' ').toLocaleLowerCase();
function persist(next){if(!allowed())return false;const prev=db.savedExpenseNames;db.savedExpenseNames=next;try{saveDB();return true}catch(e){if(prev===undefined)delete db.savedExpenseNames;else db.savedExpenseNames=prev;toast('Could not save expense names. Check local storage.');return false}}
function render(){list.replaceChildren();const ns=allowed()?names():[];list.classList.toggle('mlx23-deleting',deleting);del.setAttribute('aria-pressed',String(deleting));del.disabled=!ns.length;hint.textContent=deleting?'Select a name to delete its shortcut only.':'Select a saved name, enter the amount, and press Enter.';
if(!ns.length){const e=document.createElement('p');e.className='mlx23-hint';e.textContent='No saved expenses yet. Press + to save a name.';list.append(e);return}
for(const name of ns){const row=document.createElement('div');row.className='mlx23-saved-row';const b=document.createElement('button');b.type='button';b.className='mlx23-saved-name';b.textContent=name;b.setAttribute('aria-pressed',String(key(name)===key(selectedName)));b.addEventListener('click',()=>{if(!allowed())return;if(deleting){remove(name);return}desc.value=name;selectedName=name;render();amount.focus();amount.select()});row.append(b);
if(deleting){const d=document.createElement('button');d.type='button';d.className='secondary mlx23-iconbtn';d.setAttribute('aria-label','Delete saved '+name);d.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg>';d.addEventListener('click',()=>remove(name));row.append(d)}list.append(row)}}
function remove(name){if(!allowed()||!confirm('Remove the saved name "'+name+'"? Existing expense records will not be deleted.'))return;if(persist(names().filter(x=>key(x)!==key(name)))){if(key(selectedName)===key(name))selectedName='';if(!names().length)deleting=false;render();toast('Saved expense name removed')}}
add.onclick=()=>{if(!allowed())return;deleting=false;form.hidden=!form.hidden;render();if(!form.hidden)input.focus()};
del.onclick=()=>{if(!allowed())return;deleting=!deleting;form.hidden=true;render()};
form.addEventListener('submit',e=>{e.preventDefault();if(!allowed())return;const name=input.value.trim().replace(/\s+/g,' ');if(!name||name.length>100){toast('Enter an expense name (1–100 characters)');return}if(names().some(x=>key(x)===key(name))){toast('This expense name is already saved');return}if(persist([...names(),name])){input.value='';form.hidden=true;render();toast('Expense name saved')}});
$('mlx23SavedCancel').onclick=()=>{form.hidden=true;input.value='';add.focus()};
desc.addEventListener('input',()=>{selectedName=desc.value;for(const b of list.querySelectorAll('.mlx23-saved-name'))b.setAttribute('aria-pressed',String(key(b.textContent)===key(selectedName)))});
$('expenseForm').addEventListener('submit',()=>{selectedName=desc.value;render()});
new MutationObserver(()=>{if(page.classList.contains('active')&&allowed()){selectedName=desc.value;render()}else{deleting=false;form.hidden=true;list.replaceChildren()}}).observe(page,{attributes:true,attributeFilter:['class']});
if(page.classList.contains('active'))render();
// Screen-only financial semantics. The original numbers, calculations, and print templates are unchanged.
const classes=['mlx23-money-red','mlx23-money-green','mlx23-money-amber','mlx23-money-highlight'];
function paint(e,kind,highlight=false){if(!e)return;const t=e.textContent.trim();const m=t.match(/^(?:Rs\.?|PKR)\s*([−-]?\s*[\d,]+(?:\.\d+)?)$/i);let color=null;if(m){const n=Number(m[1].replace(/[,\s]/g,'').replace('−','-'));if(Number.isFinite(n))color=kind==='expense'?'red':n<0?'red':kind==='balance'&&n>0?'amber':'green'}for(const c of classes)e.classList.toggle(c,!!color&&(c==='mlx23-money-'+color||c==='mlx23-money-highlight'&&highlight))}
function labelKind(t){const s=t.trim().toLowerCase();if(/^(expenses|today.s expenses|selected date expenses|discounts?|discount amount)$/.test(s))return 'expense';if(/^(outstanding(?: balance)?|balance(?: due)?|amount remaining|remaining balance|pending balance|amount due)$/.test(s))return 'balance';if(/^(cash (?:remaining(?: today)?|after expenses)|amount after expenses|net cash|received(?: \(allocated\))?|total received|amount received|today.s received|net total|net billed)$/.test(s))return 'income';return null}
function rowCells(id,map){const root=$(id);if(!root)return;for(const r of root.querySelectorAll('tr')){const cells=r.cells;for(const [i,k] of map){const e=cells[i];if(e&&e.colSpan===1&&!e.querySelector('input,button'))paint(e,k,k==='balance')}}}
function financial(){
for(const id of ['expenseTodayTotal','expenseSelectedTotal','billDiscount','earnDiscount'])paint($(id),'expense');
for(const id of ['statReceived','expenseCashRemaining'])paint($(id),'income',true);
for(const id of ['statBalance','billBalance','earnBalance','mlxLedgerBalance'])paint($(id),'balance',true);
for(const id of ['expenseTodayReceived','receivedTotal','billNet','earnCollected','earnNet','mlxTotalReceived','mlxLedgerReceived'])paint($(id),'income');
for(const e of document.querySelectorAll('#dailyPrintable .stat,#receiptDetail .total-line,#mlxPatientDetail .mlx-detail-item')){const label=e.querySelector('.label,span,small'),value=e.querySelector('.value,b,strong');if(!label||!value)continue;const k=labelKind(label.textContent);if(k)paint(value,k,k==='balance'||/cash|remaining/i.test(label.textContent))}
for(const e of document.querySelectorAll('#adc85EarningChips > span')){const b=e.querySelector('b');if(!b)continue;const t=e.firstChild?.textContent||'',k=labelKind(t);if(k)paint(b,k,k==='balance'||/cash/i.test(t))}
rowCells('expenseRows',[[2,'expense']]);rowCells('patientRows',[[7,'income'],[8,'balance']]);rowCells('dailyEarnings',[[3,'expense'],[5,'income'],[6,'balance']]);rowCells('adc85EarningRows',[[6,'expense'],[8,'income'],[9,'balance']]);rowCells('mlxLedgerRows',[[6,'income'],[7,'balance']]);
for(const table of document.querySelectorAll('#dailyPrintable table')){const headers=[...table.querySelectorAll('thead th')].map(e=>e.textContent.trim());const isExpense=headers[0]==='Description'&&headers[1]==='Amount';for(const r of table.querySelectorAll('tbody tr'))for(let i=0;i<r.cells.length;i++){const k=isExpense&&i===1?'expense':labelKind(headers[i]||'');if(k&&r.cells[i].colSpan===1)paint(r.cells[i],k,k==='balance')}}
}
let scheduled=false;function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;financial()})}
for(const id of ['dashboard','reception','patients','daily','expenses','earnings','mlxLedgerOverlay']){const root=$(id);if(root)new MutationObserver(queue).observe(root,{childList:true,subtree:true,characterData:true})}queue();
})();