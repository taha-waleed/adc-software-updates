/* MediLab X 10.4.15 — idempotent UI repair from 10.4.13 source. */
(()=>{
 'use strict';
 if(window.__mlx10415Repair)return;
 window.__mlx10415Repair=true;
 const $=(q,root=document)=>root.querySelector(q);
 const $$=(q,root=document)=>Array.from(root.querySelectorAll(q));
 const glyphs={
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  reception:'<path d="M12 3v18M3 12h18"/>',
  patients:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2c0-3 2-5 6-5s6 2 6 5v2M17 10a3 3 0 1 0-1-5M17 14c3 .3 4 2.1 4 4v2"/>',
  reports:'<path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h7"/>',
  daily:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h4M8 18h8"/>',
  expenses:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
  earnings:'<path d="M3 20h18M6 16V9M11 16V5M16 16v-4M20 16V7"/>',
  admin:'<circle cx="8.5" cy="8" r="3"/><path d="M3 20v-2c0-3 2-5 5.5-5 2 0 3.5.5 4.6 1.5M17 12v8M13 16h8"/>',
  settings:'<path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="2"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>'
 };
 function icons(){
  const duplicate=$('#app #nav button[data-page="ratelist"]');
  if(duplicate){
    duplicate.hidden=true;
    duplicate.setAttribute('aria-hidden','true');
    duplicate.tabIndex=-1;
    duplicate.style.setProperty('display','none','important');
    // Original bottom Rate List shortcut stays intact.
  }
  for(const btn of document.querySelectorAll('#app #nav button[data-page]')){
   const label=$('.adc-nav-label',btn);
   if(label)label.style.setProperty('font-weight','400','important');
   const span=$('.adc-nav-icon',btn),body=glyphs[btn.dataset.page];
   if(span&&body&&span.dataset.mlx15Done!=='yes'){
    span.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+body+'</svg>';
    span.dataset.mlx15Done='yes';
   }
  }
 }
 function settings(){
  const root=$('#settings');
  if(!root)return;
  root.classList.remove('px47-welcome-active');
  const views=$('#adcSettingsViews',root);
  const current=$('.adc-setting-view:not([hidden])',views||root);
  // The native 10.4.5 settings controller selects its own pane.
  // Only choose a default once if no pane is visible; never click tabs in an observer.
  if(!current && !root.dataset.mlx15InitialSelection){
    const centre=$('.px-tabs button[data-px-key="centre"]',root)||
                 $('.px-tabs button[data-px-key="appearance"]',root);
    if(centre){root.dataset.mlx15InitialSelection='yes';centre.click();}
  }
 }
 function gemini(){
  const root=$('#settings');
  const ai=root&&$('[data-setting-view="mlxaicustom"]',root);
  const original=root&&$('[data-setting-view="gemini"]',root);
  if(!ai||!original)return;
  // Move, never clone, the original Gemini controls: keep their desktop
  // configure/status listeners and encrypted key storage bridge intact.
  const key=$('#adc85GeminiKey',root);
  let group=key?.closest('.adc-settings-group')||$('.adc-settings-group',original);
  if(group&&!ai.contains(group)){
   group.classList.add('mlx1050-ai-panel');
   ai.appendChild(group);
  }
  const heading=$(':scope > h2',ai);
  if(heading)heading.textContent='Gemini AI Configuration';
  // Legacy UI may re-add an explanatory sentence on navigation.
  const duplicateText='Configure a Gemini API key to enable supported AI features. Never include patient information in online requests.';
  const matches=$$('p',ai).filter(n=>n.textContent.trim()===duplicateText);
  for(const excess of matches.slice(1))excess.remove();
  const oldMessage=$('#mlx15GeminiIntro',ai);
  if(!oldMessage){
   const note=document.createElement('p');
   note.id='mlx15GeminiIntro';
   note.className='muted';
   note.textContent='Connect Gemini using your own API key. Save and disconnect use the existing MediLab desktop integration. Never send patient identifiers or medical details to online AI services.';
   const first=$(':scope > h2',ai);
   if(first)first.insertAdjacentElement('afterend',note);
   else ai.prepend(note);
  }
  const save=$('#adc85GeminiSave',ai);
  const remove=$('#adc85GeminiRemove',ai);
  const status=$('#adc85GeminiStatus',ai);
  // Do not simulate success in web preview. If Electron is missing, native
  // handlers already report "Windows desktop app required".
  if(status)status.setAttribute('aria-live','polite');
 }

 function releaseHistory(){
  const root=$('#settings'),view=root&&$('[data-setting-view="updates"]',root);
  if(!view)return;
  if($('#mlx15VersionHistory',view))return;
  // Four prior officially published GitHub releases; these are NOT a claim that
  // four local recoverable backups exist. Native rollback uses only its own backup.
  const entries=[
   {version:'10.4.15',date:'Current release',detail:'Stable Settings, Gemini setup, sidebar and page-layout fixes',current:true},
   {version:'10.4.14',date:'30 Nov 2026',detail:'Animated icons and interface refinement'},
   {version:'10.4.13',date:'28 Nov 2026',detail:'Reception scan filters aligned with Add tests'},
   {version:'10.4.12',date:'28 Nov 2026',detail:'Compact tests and clearer version labels'},
   {version:'10.4.11',date:'28 Nov 2026',detail:'Single native update confirmation and cleaner controls'}
  ];
  const card=document.createElement('section');card.id='mlx15VersionHistory';
  card.setAttribute('aria-label','Version History');
  const h=document.createElement('h3');h.className='mlx15-history-heading';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
  circle.setAttribute('cx','12');circle.setAttribute('cy','12');circle.setAttribute('r','9');
  const hand=document.createElementNS('http://www.w3.org/2000/svg','path');
  hand.setAttribute('d','M12 7v5l3.5 2');
  svg.append(circle,hand);h.append(svg,document.createTextNode('Version History'));
  const intro=document.createElement('p');intro.className='mlx15-history-sub';
  intro.textContent='Pichli 4 published versions.';
  const list=document.createElement('ol');list.className='mlx15-timeline';
  for(const item of entries){
   const li=document.createElement('li');
   const strong=document.createElement('strong');
   strong.textContent='v'+item.version;
   li.append(strong);
   if(item.current){
    const tag=document.createElement('span');tag.className='mlx15-current';tag.textContent='Current';
    li.append(tag);
   }
   const desc=document.createElement('small');desc.className='mlx15-release-desc';
   desc.textContent=(item.current?'':item.date+' · ')+item.detail;
   li.append(desc);list.append(li);
  }
  const btn=document.createElement('button');btn.id='mlx15RestoreButton';btn.type='button';
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.7 6.3M3 4v7h7"/></svg> Previous version par wapas jayen';
  const status=document.createElement('p');status.id='mlx15RestoreStatus';status.setAttribute('role','status');
  status.textContent='Yeh release history hai; rollback sirf available local recovery backup par kaam karega.';
  btn.addEventListener('click',()=>{
    const native=$('#adc85RestoreUpdate');
    if(typeof window.adcDesktop?.rollbackUpdate!=='function'||!native){
     status.textContent='Restore sirf MediLab X Windows desktop app mein available hai.';
     return;
    }
    if(!window.confirm('Recent saved interface backup restore karna hai? Patient records untouched rehne chahiye, lekin pehle apna backup verify karein.'))return;
    status.textContent='Restoring available previous interface snapshot…';
    native.click(); // Retain native rollback, status, backup and confirmation handlers
  });
  card.append(h,intro,list,btn,status);
  // Show history directly under the Software Updates title, not at the end
  // of the legacy release notes. Existing updater UI stays intact below.
  const title=$(':scope > h2',view);
  if(title)title.insertAdjacentElement('afterend',card);
  else view.prepend(card);
 }

 function boot(){
  icons();settings();gemini();releaseHistory();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
 // Legacy UI pieces mount after DOMContentLoaded; idempotent static retries only.
 setTimeout(boot,240);
 setTimeout(boot,850);
 document.addEventListener('click',e=>{
  if(e.target.closest('#app #nav button[data-page="settings"]')){
   // At most once per navigation, after native page transition.
   setTimeout(()=>{settings();gemini();releaseHistory()},45);
  }
  if(e.target.closest('#settings .px-tabs button[data-px-key="mlxaicustom"],#settings .px-more-menu button[data-px-key="mlxaicustom"]')){
   setTimeout(gemini,90);
  }
 },true);
})();