/* One doctor dashboard. All payments reference the existing cash book. */
(()=>{
'use strict';
const glyphs={
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 plus:'M5 12h14M12 5v14',reception:'M12 3v18M3 12h18',
 patients:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-2c0-3 3-5 7-5s7 2 7 5v2m1-10a3 3 0 1 0-1-6m2 10q4 1 4 6"/>',
 reports:'M6 2h9l4 4v16H5V2zm8 0v6h5M9 12h6m-6 4h6',
 daily:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v5m8-5v5M4 11h16M7 15h4m2 0h4"/>',
 expenses:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M2 10h20M6 15h4"/>',
 earnings:'M3 20h18M6 16V9m5 7V4m5 12v-4m5 4V6',
 admin:'<circle cx="9" cy="7" r="3.5"/><path d="M2 20c0-5 3-7 7-7 2 0 3 .3 4 1m5-3v8m-4-4h8"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l.8 2.6L17 6l2.5-.6 2 3.4-1.8 2v2.4l1.8 2-2 3.4L17 18l-2.2 1.4L14 22h-4l-.8-2.6L7 18l-2.5.6-2-3.4 1.8-2v-2.4l-1.8-2 2-3.4L7 6l2.2-1.4Z"/>',
 about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
 list:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
 exit:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12l-4-4m4 4-4 4',
 palette:'<path d="M21.5 12c0 3-2.5 3.5-4.5 3.5h-2c-1 0-1.5.8-1 2l.5 1.5c.5 1.5-.5 2.5-2.5 2.5A9.5 9.5 0 1 1 21.5 12Z"/><circle cx="7" cy="10" r=".8"/><circle cx="11.5" cy="6.8" r=".8"/><circle cx="16.5" cy="9" r=".8"/>',
 film:'<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m10 9 5 3-5 3Z"/>',down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',
 play:'M3 10a9 9 0 1 1 1 7M3 4v6h6',maximize:'M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5',x:'M6 6l12 12M18 6 6 18',check:'m4 12 5 5L20 6',menu:'M3 6h18M3 12h18M3 18h18',clinic:'M4 21V4a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v17M2 21h20m-12 0v-5h4v5m-2-15v6m-3-3h6',
 printer:'M6 9V3h12v6M6 18H3V9h18v9h-3m-12-4h12v7H6zm11-2h1',
 bell:'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3ZM10 20q2 2 4 0',
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 balance:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 pulse:'M2 12h5l2-7 4 14 3-11 2 4h4',cash:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M21 9h-6a3 3 0 0 0 0 6h6m-5-3h.1"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'
};
const icon=(id,c='')=>`<svg class="ico ${c}" aria-hidden="true" viewBox="0 0 24 24">${glyphs[id].startsWith('<')?glyphs[id]:'<path d="'+glyphs[id]+'"/>'}</svg>`;
Object.assign(glyphs,{
 doctor:'<circle cx="12" cy="6" r="4"/><path d="M2 21v-2a7 7 0 0 1 7-7l3 3 3-3a7 7 0 0 1 7 7v2M7 12.5v3M5 20v-2.5a2 2 0 0 1 4 0V20m8-7.5v4"/><circle cx="17" cy="18.4" r="1.6"/>',
 link:'M10 13.5a4.5 4.5 0 0 0 6.5-.1l4-4a4.6 4.6 0 0 0-6.5-6.5l-2 2m2 5.6a4.5 4.5 0 0 0-6.5.1l-4 4a4.6 4.6 0 0 0 6.5 6.5l2-2',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',ledger:'M4 3h16v18H4zM4 9h16M4 15h16M10 9v12',
 profile:'<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5 16q4-5 8 0m1-7h4m-4 4h4"/>',
 scan:'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M2 12h6l2-4 3 8 2-4h7'
});
function avatar(id){id=id%3;
 const bg=['#deedfc','#d9f3ef','#efe8ff'][id],uniform=['#3969a1','#238576','#7560ad'][id],skin=['#edb995','#df9f72','#efbf9c'][id],hair=['#233854','#273750','#475670'][id];
 return `<span class="avatar" style="--tint:${bg}"><svg aria-hidden="true" viewBox="0 0 56 56">
 ${id===1?'<path d="M10 44Q12 38 13 23C12 4 41 1 43 21L47 44" fill="#255e66"/>':''}
 <path d="M4 57Q5 41 20 38H36Q51 41 52 57" fill="#fff"/><path d="M19 38L28 58 37 38" fill="${uniform}"/>
 <path d="M23 31v8q5 7 10 0v-8" fill="${skin}"/><path d="M22 32q6 8 12 0" fill="none" stroke="#98523b" stroke-width="3" opacity=".3"/>
 <ellipse cx="28" cy="24" rx="12" ry="13" fill="${skin}"/>
 <path d="${id===1?'M15 28Q11 7 27 7Q44 7 41 29L38 22Q32 21 25 14Q21 20 17 21Z':'M16 27Q9 9 22 9Q29 4 41 11L39 14Q43 17 40 27L37 20 35 16Q27 20 19 17Z'}" fill="${hair}"/>
 <g fill="${hair}"><circle cx="23" cy="24" r="1.1"/><circle cx="33" cy="24" r="1.1"/></g>
 <g fill="none" stroke-linecap="round"><path d="M25 30Q28 32 31 30" stroke="#994f41" stroke-width="1.2"/>
 ${id===2?'<path d="M19 22h7v3q-3 4-7 0zM30 22h7v3q-3 4-7 0zM26 23h4" stroke="#374359"/>':''}
 <path d="M18 39q-3 0-3 8m-3 5v-3a3 3 0 0 1 6 0v3m19-13q4 0 4 9" stroke="#46627f" stroke-width="1.7"/><circle cx="41" cy="49" r="2.2" fill="#7aabc4" stroke="#354a68"/></g></svg></span>`
}
function table(head,rows,c=''){
 return `<div class="scroll" tabindex="0" role="region" aria-label="${head[0]} table"><table class="${c}"><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
}
const by=id=>document.getElementById(id),app=by('app'),launch=by('mx34Doctors'),cash=by('mx34Cash');
const host=document.createElement('div');host.id='mx34Host';
host.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147482750';
document.body.append(host);
const root=host.attachShadow({mode:'open'}),$=id=>root.getElementById(id);
const styles=document.createElement('style');styles.textContent=/*CSS34*/" ";
root.innerHTML='<div id="board" hidden tabindex="-1" role="dialog" aria-modal="true" aria-label="Performing doctors"></div><div class="overlay" id="shade" hidden><section id="modal" role="dialog" aria-modal="true" aria-labelledby="dialogTitle" tabindex="-1"></section></div><div role="status" id="toast" hidden></div>';
root.prepend(styles);
launch.innerHTML=icon('doctor');
const session=()=>!!currentUser&&app.classList.contains('authenticated');
const allowed=()=>session()&&adcHasAccess('expenses')&&adcHasAccess('patients');
const admin=()=>allowed()&&currentUser.role==='admin';
const key=v=>String(v??'').trim().replace(/\s+/g,' ').toLowerCase();
const sum=(list,fn)=>list.reduce((v,x)=>v+fn(x),0);
const money34=n=>n==null?'—':'Rs '+Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
function day(n=0){const x=new Date(today()+'T12:00:00');x.setDate(x.getDate()-n);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-')}
function label(date,year=false){const d=new Date(date+'T12:00:00');return isNaN(d)?'—':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',...(year?{year:'numeric'}:{})})}
const pill=(text,c='bluebg',ic='')=>`<span class="pill ${c}">${ic?icon(ic):''}${text}</span>`;
const btn=(action,text,ic='',cls='',val='',pressed=null)=>`<button type="button" class="${cls}" data-do="${action}" data-v="${esc(val)}" ${pressed===null?'':'aria-pressed="'+pressed+'"'}>${ic?icon(ic):''}${text}</button>`;
const note=(v,ic='about')=>`<div class="notice">${icon(ic)}<span>${v}</span></div>`;
let period=1,tab=0,from='',to='',state,view=null,initialFocus=null,toastId,page=0,subPage=0,subTab=0,selected=-1,animTimer;
function range(){return from===to?label(to,true):label(from,true)+' – '+label(to,true)}
function dates(n){period=n;to=day();from=day(n-1)}
function storeField(field,value){
 const old=db[field];db[field]=value;
 try{saveDB();return true}catch{
  if(old===undefined)delete db[field];else db[field]=old;
  error('Could not save changes. Check local storage and retry.');return false
 }
}
function error(msg){if($('err')){$('err').hidden=false;$('err').textContent=msg}else flash(msg)}
function flash(msg){clearTimeout(toastId);$('toast').hidden=false;$('toast').textContent=msg;toastId=setTimeout(()=>$('toast').hidden=true,3400)}
function base(){
 const aliases=new Map(),names=new Map(),rules=new Map(),all=[],scans=new Map(),links=[],bad=[];
 let map={};try{map=JSON.parse(localStorage.getItem('mlx1045_doctor_aliases_v1')||'{}')||{}}catch{}
 const add=name=>{name=String(name??'').trim();const id=key(name);if(id&&!names.has(id))names.set(id,name);return id};
 for(const name of db.doctors||[])add(name);
 for(const [id,name] of names)for(const old of Array.isArray(map[name])?map[name]:[])if(!names.has(key(old)))aliases.set(key(old),id);
 const resolve=name=>aliases.get(key(name))||key(name);
 for(const item of db.usgRates34||[]){
  const id=resolve(item.name);if(!id||!Number.isFinite(item.percent)||item.percent<0||item.percent>100)continue;
  if(!rules.has(id))rules.set(id,[]);
  rules.get(id).push(item)
 }
 for(const list of rules.values())list.sort((a,b)=>b.start.localeCompare(a.start));
 const rate=(id,date)=>rules.get(id)?.find(r=>r.start<=date)?.percent??null;
 for(const p of db.patients||[]){
  if(!p||!Array.isArray(p.tests)||!p.date)continue;
  const id=resolve(p.performingDoctor),seen=new Map();
  for(const test of p.tests){
   if(!test||window.mlx108Kind(test)!=='Ultrasound')continue;
   if(!names.has(id))add(p.performingDoctor);
   const name=String(test.name||test.testName||test.abbr||'Ultrasound');
   const type=String(test.id||key(name)),pos=seen.get(type)||0;seen.set(type,pos+1);
   const ref=JSON.stringify([String(p.receipt||''),String(p.createdAt||''),type,pos]);
   const fee=Number(test.price),pct=rate(id,p.date),ok=Number.isFinite(fee)&&fee>=0&&test.price!=null&&test.price!=='';
   const row={p,id,name,ref,date:p.date,fee:ok?fee:null,pct,earned:!id||!ok||pct==null?null:Math.round(fee*pct/100),paid:0};
   if(!p.receipt||scans.has(ref)){if(scans.has(ref))scans.get(ref).ambiguous=true;row.ambiguous=true}
   all.push(row);scans.set(ref,row);
  }
 }
 all.sort((a,b)=>a.date.localeCompare(b.date)||String(a.p.createdAt||'').localeCompare(String(b.p.createdAt||'')));
 for(const expense of db.expenses||[]){
  const x=expense.usg34;if(!x)continue;
  const id=resolve(x.doctor),parts=Array.isArray(x.parts)?x.parts:[],entry={expense,id,parts:[],applied:0,review:false};
  if(!parts.length||sum(parts,p=>Number(p.amount))!==Number(expense.amount))entry.review=true;
  for(const part of parts){
   const s=scans.get(part.ref);
   if(!s||s.ambiguous||s.id!==id||s.date!==part.date||!Number.isSafeInteger(part.amount)||part.amount<1){entry.review=true;continue}
   s.paid+=part.amount;
   if(s.earned==null||s.paid>s.earned)entry.review=true;
   if(s.date>=from&&s.date<=to)entry.applied+=part.amount;
   entry.parts.push({s,amount:part.amount})
  }
  if(entry.review)bad.push(entry);
  if(entry.applied||entry.review)links.push(entry);
 }
 const rows=all.filter(s=>s.date>=from&&s.date<=to),docs=[];
 if(rows.some(s=>!s.id))names.set('','Unassigned');
 function summarize(rows){
  const known=rows.filter(s=>s.earned!==null&&!s.ambiguous);
  return {rows,count:rows.length,fee:sum(rows,s=>s.fee||0),earned:sum(known,s=>s.earned),paid:sum(rows,s=>s.paid),due:sum(known,s=>Math.max(0,s.earned-s.paid)),missing:rows.length-known.length}
 }
 for(const [id,name] of names){
  const stats=summarize(rows.filter(s=>s.id===id));
  docs.push({id,name,i:docs.length,...stats,rate:rate(id,to),blocked:bad.some(e=>e.id===id)})
 }
 return {docs,all,rows,links,bad,resolve,rules,...summarize(rows)};
}
function refresh(){state=base()}
function setBusy(on){
 if(on&&!app.inert){initialFocus=document.activeElement;app.inert=true}
 if(!on){app.inert=false;if(initialFocus?.isConnected)initialFocus.focus({preventScroll:true});initialFocus=null}
}
function openModal(title,body,css='',back=null){
 $('toast').hidden=true;setBusy(true);view=back;$('board').inert=true;$('shade').hidden=false;
 const el=$('modal');el.className=css;
 el.innerHTML=`<div class="modalhead"><div class="flex">${back?btn('back',icon('right','back'),'','square backBtn'):''}<h2 id="dialogTitle">${esc(title)}</h2></div><button type="button" class="square" data-do="close" aria-label="Close">${icon('x')}</button></div>${body}`;
 el.querySelector('.backBtn')?.setAttribute('aria-label','Back');el.scrollTop=0;el.focus({preventScroll:true});
}
function closeModal(){
 view=null;$('modal').replaceChildren();$('shade').hidden=true;$('board').inert=false;
 if($('board').hidden)setBusy(false);else $('board').focus({preventScroll:true});
}
function exit(){
 $('toast').hidden=true;
 $('board').hidden=true;$('board').replaceChildren();launch.setAttribute('aria-expanded','false');closeModal();state=null;selected=-1;
}
window.mx34Auth=on=>{
 clearTimeout(animTimer);app.classList.remove('mx34-start');
 launch.hidden=cash.hidden=!on||!adcHasAccess('patients')||!adcHasAccess('expenses');
 if(!on){exit();$('toast').hidden=true;return}
 app.classList.add('mx34-start');animTimer=setTimeout(()=>app.classList.remove('mx34-start'),570)
};
function patient(p,back=null){
 if(!session()||!adcHasAccess('patients')||!db.patients.includes(p))return;
 const creator=p.enteredName||db.users.find(u=>u.username===p.createdBy)?.name||p.createdBy||'Not recorded';
 const age=p.age!=null&&p.age!==''?String(p.age)+(p.ageUnit&&!/[a-z]/i.test(p.age)?' '+p.ageUnit:''):'—';
 const fields=[['Mobile',p.phone],['Age / Gender',age+' / '+(p.gender||'—')],['MR / Patient ID',p.mr],['Referring doctor',p.doctor],['Performing doctor',p.performingDoctor],['Payment method',p.method],['Entered by',creator+(p.createdBy&&creator!==p.createdBy?' ('+p.createdBy+')':'')],['Visit date',p.date],['Entry date & time',p.createdAt&&!isNaN(Date.parse(p.createdAt))?new Date(p.createdAt).toLocaleString():'Not recorded']];
 const lines=(p.tests||[]).map(t=>`<div class="line"><span>${esc(t.name||t.testName||t.abbr||'Service')}</span><b>${money34(t.price)}</b></div>`).join('');
 const history=(p.paymentHistory||[]).map(x=>`<div class="line"><span>${esc(x.method||'Cash')} · ${esc(x.at?new Date(x.at).toLocaleString():'Date not recorded')}</span><b>${money34(x.amount)}</b></div>`).join('');
 const bill=[['Total amount',p.subtotal],['Discount',p.discount||0],['Net total',net(p)],['Received amount',p.received||0],['Balance',balance(p)]];
 openModal('Patient info',`<div class="patientBody"><div class="between"><h2 class="infoName">${esc(p.name||'Unnamed patient')}</h2>${pill(esc(p.receipt))}</div>
 <dl>${fields.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v||'—')+'</dd></div>').join('')}</dl>
 ${p.notes?'<p style="white-space:pre-wrap;overflow-wrap:anywhere;margin-bottom:10px">Notes · '+esc(p.notes)+'</p>':''}
 <h3>Tests &amp; bill</h3>${lines||'<p>No tests recorded</p>'}
 <div class="bill">${bill.map(([k,v])=>'<div class="line"><span>'+k+'</span><b>'+money34(v)+'</b></div>').join('')}</div>
 ${history?'<details><summary>Additional payments</summary>'+history+'</details>':''}
 <div class="actions">${btn('whatsapp','Open WhatsApp')}${btn('print','Print receipt','printer','primary')}</div></div>`,'patient',back);
 $('modal').querySelector('[data-do=print]').onclick=()=>{if(adcHasAccess('patients')){exit();showReceipt(p)}};
 $('modal').querySelector('[data-do=whatsapp]').onclick=()=>{if(adcHasAccess('patients'))openPatientChat(p)};
}
window.mx34Info=p=>{by('receiptDetail')?.classList.add('hidden');patient(p)};

function identity(d){
 const rates=new Set(d.rows.map(s=>s.pct));
 const text=!d.id?'No doctor recorded':rates.size>1?'Rates by date':d.rate==null?'Share not set':d.rate+'% share';
 return `<span class="identity">${avatar(d.i)}<span>${esc(d.name)}<small>${text}</small></span></span>`
}
function chart(){
 const bars=[];
 if(period===1||from===to)state.docs.forEach(d=>bars.push([d.name,d.count]));
 else{
  const n=Math.round((Date.parse(to)-Date.parse(from))/86400000)+1,step=Math.ceil(n/7);
  for(let i=0;i<n;i+=step){
   const a=new Date(Date.parse(from)+i*86400000).toISOString().slice(0,10);
   const b=new Date(Date.parse(from)+Math.min(n-1,i+step-1)*86400000).toISOString().slice(0,10);
   bars.push([label(a)+(step>1?' – '+label(b):''),state.rows.filter(s=>s.date>=a&&s.date<=b).length])
  }
 }
 const max=Math.max(1,...bars.map(b=>b[1]));
 return `<div class="card chart"><div class="between"><div><div class="eyebrow">${icon('scan')} USGs performed</div><h2 class="big">${state.count}</h2></div>${pill(from===to?'By doctor':'By date','')}</div>
 <div class="bars">${bars.map(([name,n],i)=>`<div class="bar"><b>${n}</b><i style="height:${Math.round(58*n/max)}px;opacity:${n?1:0};animation-delay:${Math.min(i,8)*35}ms"></i><small>${esc(name)}</small></div>`).join('')||'<small>No performing doctors yet</small>'}</div></div>`
}
function finance(){
 const t=state,pct=t.earned?100*t.paid/t.earned:0;
 return `<div class="card finance"><div class="between"><div><small>${t.missing?'Configured doctor share':'Total doctor share'}</small><div class="total">${money34(t.earned)}</div></div>${t.bad.length?pill('Review needed','duebg'):pill(+pct.toFixed(1)+'% paid','paidbg',pct>=100?'check':'')}</div>
 <div><div class="track" style="background:${t.earned?'#ffc26b':'var(--line)'}"><i style="width:${Math.min(pct,100)}%;${t.paid&&t.due?'':'border:0'}"></i></div>
 <div class="legend"><div><small><i class="dot"></i>Paid via Expenses</small><b class="green">${money34(t.paid)}</b></div><div><small><i class="dot gold"></i>Balance due</small><b class="orange">${money34(t.due)}</b></div></div></div>
 <div class="between"><small>${t.links.length} linked expense${t.links.length===1?'':'s'}</small>${btn('expenses','View expenses '+icon('arrow'),'','link')}</div></div>`
}
function overview(){
 if(!state.docs.length)return '<div class="empty">Add performing doctors in Admin &amp; Users or assign a doctor at Reception.</div>';
 return table(['Performing doctor','USGs','USG charges','Share earned','Paid','Balance due',''],state.docs.map(d=>{
 const missing=d.count&&d.missing===d.count;
 return `<tr><td>${btn('detail',identity(d),'','identityBtn',d.i)}</td><td class="num">${d.count}</td><td>${money34(d.fee)}</td><td class="num">${missing?'—':money34(d.earned)}</td><td class="num green">${money34(d.paid)}</td><td class="num orange">${d.blocked?pill('Review','duebg'):missing?pill('Pending setup','duebg'):d.due?money34(d.due):d.missing?pill('Check rates','duebg'):d.count?pill('Settled','paidbg','check'):'—'}</td><td><div class="flex rowend">${btn('detail','Details '+icon('right'),'','compact',d.i)}</div></td></tr>`
 }),'overview')
}
function paginate(head,rows,sub){
 const n=sub?subPage:page,size=sub?6:10,start=n*size,act=sub?'subpage':'page';
 if(!rows.length)return '<div class="empty">No records for these dates.</div>';
 return table(head,rows.slice(start,start+size),'ledger')+(rows.length<=size?'':`<div class="pageNav between"><span>${start+1}–${Math.min(rows.length,start+size)} of ${rows.length}</span><div class="flex">${n?btn(act,'Previous','','compact',n-1):''}${start+size<rows.length?btn(act,'Next','','compact',n+1):''}</div></div>`)
}
function records(d=null){
 const current=d?subTab:tab,act=d?'subtab':'tab';
 let out=`<div class="card" id="${d?'subList':'list'}"><div class="tabbar"><div class="tabs">${btn(act,d?'USG records':'Doctors <em>'+state.docs.length+'</em>',d?'scan':'doctor','',0,!current)}${btn(act,'Linked expenses','link','',1,!!current)}</div>${current?btn('link','Link existing expense','link','compact',d?.i??-1):btn('export','Export CSV','download','compact',d?.i??-1)}</div>`;
 if(!current&&!d)out+=overview();
 else if(!current){
  const rows=d.rows.map((s,i)=>`<tr><td>${btn('patient',esc(s.p.name||'Unnamed patient'),'','link patientName',i)}<small>${label(s.date,true)}</small></td><td class="test">${esc(s.name)}</td><td>${money34(s.fee)}</td><td>${money34(s.earned)}<small>${s.pct==null?'No rate':s.pct+'%'}</small></td><td class="green">${money34(s.paid)}</td><td class="orange">${s.earned==null?'—':s.earned<s.paid?'Review':money34(s.earned-s.paid)}</td></tr>`).reverse();
  out+=paginate(['Patient name','Ultrasound','Charges','Earned','Paid','Due'],rows,true)
 }else{
  const rows=state.links.map((l,i)=>d&&l.id!==d.id?'':`<tr><td>${btn('expense',esc(l.expense.id),'','link',i)}<small>${l.review?'Review required':esc(l.expense.usg34.method)}</small></td><td>${label(l.expense.date,true)}</td><td>${esc(l.expense.usg34.doctor)}</td><td>${money34(l.expense.amount)}</td><td class="green num">${money34(l.applied)}</td></tr>`).filter(Boolean);
  out+=paginate(['Expense ID','Paid on','Doctor','Expense total','In period'],rows,!!d)
 }
 return out+'<div class="noteline">'+icon('about')+(current?'Open an expense to check the payment allocation.':d?'Select a patient name for the full visit record.':'USGs use the visit date and saved service charges. Payments come from linked expenses.')+'</div></div>'
}
function render(){
 if(!allowed())return exit();refresh();
 const tools=[1,7,30,0].map(n=>btn('days',!n?'Custom':n===1?'Today':n+' days','','',n,period===n)).join('');
 $('board').innerHTML=`<header><div class="headerIn"><div class="brand"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M24 43C20 38.9 3 26.7 3 16.4 3 4.6 16.9 1.9 24 10.5 31.1 1.9 45 4.6 45 16.4 45 26.7 28 38.9 24 43Z"/><path d="M2 22H13L16.9 17 21 28 25.5 12 30 25 33 21H46" stroke="var(--paper)" stroke-width="2.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>MediLab <span>X</span></div><div class="clinic"><strong>Al Hameed Diagnostic Centre</strong><small>Kharian &nbsp; · &nbsp; ${label(day(),true)}</small></div><div class="space"></div><div class="user"><strong>${esc(currentUser.name||currentUser.username)}</strong></div>${btn('exit','Close','x','compact')}</div></header>
 <main><div class="titlebar"><div><h1>Performing doctors</h1><p>Ultrasound services &nbsp; · &nbsp; ${range()}</p></div><div class="actions"><div class="period">${tools}</div>${admin()?btn('rates','Share rates','settings'):''}${btn('pay','Record payment','plus','primary',-1)}</div></div>
 ${state.bad.length?note('Some linked expenses need review after changes to visits or rates. Open Linked expenses before paying again.') :''}
 ${state.missing?note(state.missing+' USG service(s) have no applicable rate, charge or reliable visit reference. Check the doctor and share rates before settlement.'):''}
 <div class="summary enter">${chart()}${finance()}</div><div class="enter delay">${records()}</div></main>`;
}
function openBoard(which=0){
 if(!allowed())return;
 setBusy(true);dates(1);page=subPage=subTab=0;tab=which;selected=-1;
 launch.setAttribute('aria-expanded','true');$('board').hidden=false;render();$('board').scrollTop=0;$('board').focus({preventScroll:true})
}
function detail(i,reset=true){
 if(!allowed())return;const d=state.docs[i];if(!d)return;
 if(reset)subPage=subTab=0;selected=i;
 const stats=[['USGs',d.count],['Share earned',money34(d.earned)],['Paid via Expenses',money34(d.paid)],['Balance due',money34(d.due)]];
 openModal('Doctor details · '+range(),`<div class="detail"><div class="profileHead">${identity(d)}<div class="actions">${admin()&&d.id?btn('rates','Share rates','settings','compact',i):''}${d.due&&!d.blocked?btn('pay','Record payment','plus','compact',i):''}</div></div><div class="card kpis">${stats.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')}</div>${d.missing?note('Some USGs are unassigned or missing a rate or charge. Only configured services contribute to earned share.'):''}${records(d)}</div>`,'wide')
}
function dateField(id,value,max=day()){
 return `<div class="flex daterow"><input type="date" id="${id}" value="${esc(value)}" max="${max}" required><button type="button" class="compact" data-do="today" data-v="${id}">Today</button></div>`
}
function form(title,html,action,fn,back){
 openModal(title,'<form class="content stack" id="form">'+html+'<div class="error" id="err" role="alert" hidden></div><button class="primary" type="submit">'+action+'</button></form>','',back);
 $('form').onsubmit=e=>{e.preventDefault();if(allowed()&&e.target.isConnected)fn()}
}
function chooseDates(){
 form('USG service dates','<label for="from">From</label>'+dateField('from',from)+'<label for="to">To</label>'+dateField('to',to),'Show records',()=>{
  const a=$('from').value,b=$('to').value;if(!a||!b||a>b||b>day())return error('Choose a valid range ending today or earlier.');
  from=a;to=b;period=0;page=0;closeModal();render()
 })
}
const options=(docs,id)=>docs.map(d=>`<option value="${d.i}" ${d.i===id?'selected':''}>${esc(d.name)}</option>`).join('');
function rates(i=-1){
 if(!admin())return;
 const docs=state.docs.filter(d=>d.id);if(!docs.length)return flash('Add a performing doctor first.');
 form('Doctor share rates',`<label>Performing doctor<select id="doctor">${options(docs,i)}</select></label><div id="rules"></div><label>Share of USG charges (%)<input type="number" id="pct" step="0.01" min="0" max="100" required placeholder="Enter agreed percentage"></label><label for="start">Effective from</label>${dateField('start',day())}
 ${note('Calculated per USG on its saved price before bill discounts, rounded to the nearest rupee. Earlier visits keep their original rate. Choose an earlier date to cover past visits.')}`,'Save rate',()=>{
  if(!admin())return;
  const d=state.docs[+$('doctor').value],start=$('start').value,percent=Number($('pct').value);
  if(!d?.id||!start||start>day()||!Number.isFinite(percent)||percent<0||percent>100)return error('Check the share percentage and date.');
  const schedule=state.rules.get(d.id)||[],next=schedule.filter(r=>r.start>start).at(-1)?.start;
  if(state.all.some(r=>r.id===d.id&&r.paid&&r.date>=start&&(!next||r.date<next)&&r.pct!==percent))return error('Paid visits are protected. Choose a later start date or review those payments first.');
  const list=(db.usgRates34||[]).filter(r=>state.resolve(r.name)!==d.id||r.start!==start);
  list.push({name:d.name,percent,start,by:currentUser.username,at:new Date().toISOString()});
  if(!storeField('usgRates34',list))return;
  closeModal();render();flash('Share rate saved for '+d.name)
 },i>=0?()=>detail(i,false):null);
 const show=()=>{const d=state.docs[+$('doctor').value];$('pct').value=d.rate??'';$('start').value=day();
  $('rules').innerHTML=(state.rules.get(d.id)||[]).map(r=>'<p>'+label(r.start,true)+' · '+r.percent+'%</p>').join('')||'<p>No share rate set.</p>'};
 $('doctor').onchange=show;show()
}
function syncCash(){
 for(const fn of [renderExpenses,renderDailySummary,renderEarnings,renderDashboard]){
  try{fn()}catch{flash('Payment saved. Reopen the page to refresh totals.')}
 }
}
function pay(id=-1,existing=false,pre=''){
 if(!allowed())return;
 const docs=state.docs.filter(d=>d.id&&!d.blocked&&d.due>0&&(id<0||id===d.i));
 if(!docs.length)return flash('No payable share. Check rates, USG dates and linked expenses.');
 const eligible=db.expenses.filter(x=>!x.usg34&&x.date<=to&&x.date>=from&&+x.amount>0);
 if(existing&&!eligible.length)return flash('No unlinked expense in these dates. Try a wider date range.');
 const old=existing?`<label>Existing expense<select id="expense">${eligible.map((x,i)=>'<option value="'+i+'" '+(String(x.id)===pre?'selected':'')+'>'+label(x.date)+' · '+money34(x.amount)+' · '+esc(x.description)+'</option>').join('')}</select></label>`:'';
 const supplement=existing?'The selected expense will be linked once. Cash totals stay unchanged.':'A single entry will also be added to Expenses today.';
 const back=selected>=0&&$('modal').classList.contains('wide')?()=>detail(selected,false):null;
 form(existing?'Link existing expense':'Record payment',`<label>Performing doctor<select id="doctor">${options(docs,id)}</select></label>${old}
 <div class="moneyBox"><small>Service dates · ${range()}</small><div class="line">Eligible share <b class="orange" id="due"></b></div></div>
 <label>Amount (Rs)<input id="amount" type="number" step="1" min="1" inputmode="numeric" required ${existing?'readonly':''}></label>
 <div class="between"><small id="after"></small>${existing?'':btn('full','Pay full balance','','link')}</div>
 <label>Method<select id="method">${existing?'<option>Not recorded</option>':''}<option>Cash</option><option>Bank transfer</option><option>Easypaisa</option></select></label>
 ${note(supplement+' Payments cover the oldest unpaid USGs in this period up to the payment date.','link')}`,existing?'Link expense':'Save payment & expense',()=>{
  const original=state.docs[+$('doctor').value],chosen=existing?eligible[+$('expense').value]:null;
  const amount=Number($('amount').value),method=$('method').value,live=base(),d=live.docs.find(d=>d.id===original.id);
  if(!d||d.blocked||!Number.isSafeInteger(amount)||amount<1)return error('Check the doctor and payment amount.');
  if(existing&&(!chosen||chosen.usg34||!db.expenses.includes(chosen)||amount!==Number(chosen.amount)))return error('This expense changed. Reopen the list.');
  let left=amount;const parts=[];
  for(const s of d.rows){
   if(s.ambiguous||s.earned==null||s.date>(chosen?.date||day())||!left)continue;
   const applied=Math.min(left,s.earned-s.paid);if(applied<=0)continue;
   parts.push({ref:s.ref,date:s.date,amount:applied});left-=applied
  }
  if(left||!parts.length)return error('Amount exceeds the eligible balance. Check the service and expense dates.');
  const at=new Date().toISOString(),by=currentUser.username;
  const payment={...(chosen||{id:'EXP-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),date:day(),description:'USG share · '+d.name+' · '+method,amount,createdAt:at,createdBy:by}),usg34:{doctor:d.name,parts,method,at,by}};
  const list=chosen?db.expenses.map(x=>x===chosen?payment:x):[payment,...db.expenses];
  if(!storeField('expenses',list))return;
  closeModal();selected=-1;page=0;render();syncCash();flash(money34(amount)+' linked to '+d.name)
 },back);
 function update(fill=false){
  const d=state.docs[+$('doctor').value],e=existing?eligible[+$('expense').value]:null;
  const due=sum(d.rows,s=>!s.ambiguous&&s.earned!=null&&s.date<=(e?.date||day())?Math.max(0,s.earned-s.paid):0);
  $('due').textContent=money34(due);$('amount').max=due;
  if(fill)$('amount').value=existing?e.amount:due;
  const amount=+$('amount').value;
  $('after').textContent=amount>due?'Exceeds eligible share':'Balance after payment · '+money34(d.due-amount);
  $('err').hidden=true
 }
 $('doctor').onchange=()=>update(true);if(existing)$('expense').onchange=()=>update(true);
 else $('modal').querySelector('[data-do=full]').onclick=()=>update(true);
 $('amount').oninput=()=>update();update(true);
 if(!existing){$('amount').focus();$('amount').select()}
}
function expenseInfo(entry,back=null){
 const x=entry.expense;
 const parts=entry.parts.map(({s,amount},i)=>`<div class="line"><span>${btn('linkedPatient',esc(s.p.name||'Unnamed patient'),'','link',i)}<small>${label(s.date,true)} · ${esc(s.name)}</small></span><b>${money34(amount)}</b></div>`).join('');
 openModal('Linked expense',`<div class="sheet stack"><div><h2>${esc(x.usg34.doctor)}</h2><p>${esc(x.id)} · ${label(x.date,true)} · ${esc(x.usg34.method)}</p><div class="line"><span>Paid</span><b>${money34(x.amount)}</b></div><div class="line"><span>Entered by</span><span>${esc(x.createdBy||'Not recorded')}</span></div></div>
 ${entry.review?note('A visit, rate or expense changed. Check the original payment before unlinking and allocating it again.'):''}
 <div><h3>Applied to patients</h3>${parts}</div>
 ${admin()?'<details><summary>Correct this link</summary><p>Unlinking removes the allocation. The original expense stays in the cash book.</p>'+btn('unlink','Unlink payment','','compact danger')+'</details>':''}</div>`,'',back);
 for(const b of $('modal').querySelectorAll('[data-do=linkedPatient]'))b.onclick=()=>patient(entry.parts[+b.dataset.v].s.p,()=>expenseInfo(entry,back));
 const unlink=$('modal').querySelector('[data-do=unlink]');
 if(unlink)unlink.onclick=()=>{
  if(!admin()||!db.expenses.includes(x))return;
  const copy={...x};delete copy.usg34;copy.unlinkedBy=currentUser.username;copy.unlinkedAt=new Date().toISOString();
  if(!storeField('expenses',db.expenses.map(row=>row===x?copy:row)))return;
  closeModal();selected=-1;page=0;render();syncCash();flash('Link removed. Original expense retained.')
 }
}
function csv(index){
 if(!allowed())return;
 const rows=index<0?state.rows:state.docs[index].rows;
 const quote=x=>{let v=String(x??'');if(/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 const data=[['Patient name','Date','Performing doctor','USG','Charges','Rate (%)','Earned','Paid','Due'],...rows.map(s=>[s.p.name,s.date,s.p.performingDoctor,s.name,s.fee,s.pct,s.earned,s.paid,s.earned==null?'':s.earned-s.paid])].map(row=>row.map(quote).join(',')).join('\r\n');
 const a=document.createElement('a');a.download='USG-'+from+'-'+to+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
window.mx34ExpenseLink=x=>allowed()?`<button type="button" class="secondary small mx34-link" data-mx34-link="${esc(x.id)}">${x.usg34?'Linked · '+esc(x.usg34.doctor):'Link share'}</button>`:'';
by('expenseRows').addEventListener('click',e=>{
 const b=e.target.closest('[data-mx34-link]');if(!b||!allowed())return;
 const x=db.expenses.find(el=>String(el.id)===b.dataset.mx34Link);if(!x)return;
 openBoard(1);period=0;from=x.date;to=x.date;
 if(x.usg34?.parts?.length)from=x.usg34.parts.reduce((d,p)=>p.date<d?p.date:d,from);
 render();if(x.usg34){const l=state.links.find(l=>l.expense===x);if(l)expenseInfo(l)}else pay(-1,true,String(x.id))
});
launch.onclick=()=>openBoard();cash.onclick=()=>openBoard(1);
function dismiss(){
 if(!$('shade').hidden){if(view)view();else closeModal()}
 else if(!$('board').hidden)exit()
}
root.addEventListener('click',e=>{
 if(e.target===$('shade')){dismiss();return}
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const act=b.dataset.do,v=+b.dataset.v;
 if(act==='close'||act==='back')return dismiss();
 if(!allowed())return;
 switch(act){
  case 'exit':exit();break;
  case 'today':$(b.dataset.v).value=day();break;
  case 'days':if(!v)return chooseDates();dates(v);page=0;selected=-1;render();break;
  case 'rates':rates(b.dataset.v===''?-1:v);break;
  case 'expenses':case 'tab':case 'page':
   if(act==='page')page=v;else{tab=act==='expenses'?1:v;page=0}
   $('list').outerHTML=records();$('list').scrollIntoView({block:'nearest'});break;
  case 'detail':detail(v);break;
  case 'subpage':case 'subtab':
   if(act==='subtab'){subTab=v;subPage=0}else subPage=v;
   $('subList').outerHTML=records(state.docs[selected]);break;
  case 'pay':case 'link':pay(v,act==='link');break;
  case 'expense':expenseInfo(state.links[v],$('shade').hidden?null:()=>detail(selected,false));break;
  case 'patient':patient(state.docs[selected].rows[v].p,()=>detail(selected,false));break;
  case 'export':csv(v);break;
 }
});
root.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();return}
 if(e.key!=='Tab')return;
 const wrap=$('shade').hidden?$('board'):$('modal');
 const els=[...wrap.querySelectorAll('button:not(:disabled),input,select,summary,[tabindex="0"]')].filter(el=>el.getClientRects().length);
 if(!els.length)return;
 if(e.shiftKey&&(root.activeElement===els[0]||root.activeElement===wrap)){e.preventDefault();els.at(-1).focus()}
 else if(!e.shiftKey&&root.activeElement===els.at(-1)){e.preventDefault();els[0].focus()}
});
new MutationObserver(()=>{if(!session()&&(!$('board').hidden||!$('shade').hidden))exit()}).observe(app,{attributes:true,attributeFilter:['class']});
})();
