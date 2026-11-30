/* MediLab X 10.4.14 — safe UI-only enhancements. No storage, clinical record or update transport changes. */
(()=>{
 'use strict';
 if(window.__mlx10414Loaded)return;
 window.__mlx10414Loaded=true;
 const $=id=>document.getElementById(id);
 const paths={
  dashboard:'<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/>',
  reception:'<path d="M4 8V5a2 2 0 0 1 2-2h3M15 3h3a2 2 0 0 1 2 2v3"/><path d="M4 16v3a2 2 0 0 0 2 2h3m6 0h3a2 2 0 0 0 2-2v-3"/><path d="M12 7v10M7 12h10"/>',
  patients:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M11 9h7M11 13h7M11 17h4"/>',
  reports:'<path d="M8 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6H8z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
  daily:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M7 2v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  expenses:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M7 15h3m6 0h2"/>',
  earnings:'<path d="M4 19V5m0 14h17"/><path d="m7 15 4-4 3 2 6-7"/><path d="M16 6h4v4"/>',
  ratelist:'<path d="M4 7h16M4 12h16M4 17h16"/><path d="m7 5-3 2 3 2m10 1 3 2-3 2"/>',
  admin:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2"/><circle cx="18" cy="8" r="2"/><path d="M18 14a4 4 0 0 1 4 4v2"/>',
  settings:'<path d="M12 2.5v3m0 13v3M4.9 4.9 7 7m10 10 2.1 2.1M2.5 12h3m13 0h3M4.9 19.1 7 17m10-10 2.1-2.1"/><circle cx="12" cy="12" r="4"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>'
 };
 function icons(){
  const nav=$('nav');if(!nav)return;
  for(const b of nav.querySelectorAll('button[data-page]')){
   const span=b.querySelector('.adc-nav-icon');const markup=paths[b.dataset.page];
   if(!span||!markup||span.dataset.mlx10414Icon==='1')continue;
   span.dataset.mlx10414Icon='1';
   span.setAttribute('aria-hidden','true');
   span.innerHTML='<svg viewBox="0 0 24 24" role="presentation" aria-hidden="true">'+markup+'</svg>';
  }
 }
 function protectNavPermissions(){
  const nav=$('nav');if(!nav)return;
  function apply(){
   nav.querySelectorAll('button[data-page]').forEach(b=>{
    if((b.hidden||b.style.display==='none')&&b.style.getPropertyPriority('display')!=='important'){
      b.style.setProperty('display','none','important');
    }
   });
  }
  apply();
  const watcher=new MutationObserver(apply);
  watcher.observe(nav,{subtree:true,attributes:true,attributeFilter:['hidden','style']});
 }
 function patientControls(){
  const root=$('patients');if(!root)return;
  const head=root.querySelector('.panel-head');
  const search=root.querySelector('.panel-head > .row .adc-patient-search');
  if(head&&search&&!head.contains(search.parentElement===head?search:null)){
   head.appendChild(search);search.classList.add('mlx10414-compact-search');
  }
  const chips=root.querySelectorAll('[data-modality-group] button[data-scan]');
  chips.forEach(b=>b.setAttribute('aria-label','Filter '+b.textContent.trim()+' scans'));
 }
 let lastSettingsKey='';
 function removeDuplicateAINotes(root){
  if(!root)return;
  const phrases=new Set();
  for(const p of root.querySelectorAll('p')){
   const text=p.textContent.replace(/\s+/g,' ').trim();
   if(!/Configure a Gemini API key to enable supported AI features/i.test(text))continue;
   if(phrases.has(text))p.remove();else phrases.add(text);
  }
 }
 function aiGroup(key){
  const root=$('settings');if(!root)return;
  const native=root.querySelector('[data-setting-view="gemini"]');
  const custom=root.querySelector('[data-setting-view="mlxaicustom"]');
  const group=root.querySelector('#adc85GeminiKey')?.closest('.adc-settings-group');
  const pane=key==='gemini'?native:custom||native;
  if(group&&pane&&group.parentElement!==pane)pane.appendChild(group);
  removeDuplicateAINotes(custom);
  removeDuplicateAINotes(native);
  // The original Save/Disconnect buttons and input remain the same DOM nodes.
  if(native&&!native.querySelector('.adc-settings-group')&&native.querySelectorAll('.mlx10414-ai-link').length===0){
   const info=document.createElement('p');info.className='mlx10414-ai-link muted';
   info.textContent='Use AI Personalization to manage the Gemini connection. Never send patient information to an online assistant.';
   native.appendChild(info);
  }
 }
 let repairing=false;
 function settingsReady(force=false){
  if(repairing)return;
  const root=$('settings');if(!root||(!force&&!root.classList.contains('active')))return;
  const tabs=[...root.querySelectorAll('.px-tabs button[data-px-key],.px-more-menu button[data-px-key]')];
  const views=[...root.querySelectorAll('#adcSettingsViews .adc-setting-view')];
  if(!tabs.length||!views.length)return;
  const selected=tabs.find(t=>t.getAttribute('aria-selected')==='true');
  const key=lastSettingsKey||selected?.dataset.pxKey||tabs[0]?.dataset.pxKey;
  if(key==='gemini'||key==='mlxaicustom')aiGroup(key);
  const keyField=$('adc85GeminiKey');
  const target=(key==='mlxaicustom'||key==='gemini'
   ?views.find(v=>v.dataset.settingView===key&&v.contains(keyField)):null)
   ||views.find(v=>v.dataset.settingView===key)||views[0];
  if(!target)return;
  repairing=true;
  try{
   root.classList.remove('px47-welcome-active');
   const container=$('adcSettingsViews');if(container?.hidden)container.hidden=false;
   for(const v of views){const shouldHide=v!==target;if(v.hidden!==shouldHide)v.hidden=shouldHide;}
   for(const t of tabs){const active=t.dataset.pxKey===target.dataset.settingView;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1}
   if(key!=='gemini'&&key!=='mlxaicustom')removeDuplicateAINotes(root.querySelector('[data-setting-view="mlxaicustom"]'));
  }finally{repairing=false}
 }
 function onSettingsClick(event){
  const tab=event.target.closest('#settings .px-tabs button[data-px-key],#settings .px-more-menu button[data-px-key]');
  if(tab){lastSettingsKey=tab.dataset.pxKey;for(const ms of [0,115,165,310])setTimeout(()=>settingsReady(true),ms);return}
  if(event.target.closest('#nav button[data-page="settings"]')){
   lastSettingsKey='';
   // Earlier 10.4.7 welcome timers run at 170/280ms. Override only the visual selection.
   setTimeout(settingsReady,0);setTimeout(settingsReady,190);setTimeout(settingsReady,320);
  }
 }
 function boot(){
  document.body.classList.add('mlx10414');
  icons();protectNavPermissions();patientControls();aiGroup('mlxaicustom');
  document.addEventListener('click',onSettingsClick,true);
  const settings=$('settings');
  if(settings){
   let wasActive=settings.classList.contains('active');
   new MutationObserver(()=>{
    const active=settings.classList.contains('active');
    if(active&&!wasActive){lastSettingsKey='';setTimeout(settingsReady,0);setTimeout(settingsReady,320)}
    wasActive=active;
   }).observe(settings,{attributes:true,attributeFilter:['class']});
  }
  const settingsViews=$('adcSettingsViews');
  if(settings&&settingsViews){
   let queued=false;
   new MutationObserver(()=>{
    if(queued||!settings.classList.contains('active'))return;
    queued=true;
    queueMicrotask(()=>{queued=false;settingsReady(true)});
   }).observe(settingsViews,{subtree:true,attributes:true,attributeFilter:['hidden']});
  }
  if(settings?.classList.contains('active'))setTimeout(settingsReady,100);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
})();