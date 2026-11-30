/* MediLab X 10.4.14 — presentation/navigation repair only. No patient DB, billing or updater changes. */
(()=>{
 'use strict';
 if(window.__mlx10414UI)return;
 window.__mlx10414UI=true;
 const $=(q,root=document)=>root.querySelector(q);
 const $$=(q,root=document)=>Array.from(root.querySelectorAll(q));
 const icons={
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  reception:'<path d="M12 3v18M3 12h18"/><path d="M5 5h3M16 5h3M5 19h3M16 19h3" opacity=".4"/>',
  patients:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2c0-3 2-5 6-5s6 2 6 5v2M17 10a3 3 0 1 0-1-5M17 14c3 .3 4 2.1 4 4v2"/>',
  reports:'<path d="M7 3h8l4 4v14H5V3h2z"/><path d="M15 3v5h4M8 12h8M8 16h8"/>',
  daily:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 18h7"/>',
  expenses:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3M17 3v3"/>',
  earnings:'<path d="M3 19h18M6 16V9M11 16V5M16 16v-4M20 16V7"/><path d="M4 6l6-3 6 4 5-3"/>',
  ratelist:'<path d="M7 4h14M7 10h14M7 16h14M3 4h.01M3 10h.01M3 16h.01M7 21h14"/>',
  admin:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2c0-3 2-5 6-5s6 2 6 5v2"/><path d="m18 12 .8 1.5 1.7.3-.9 1.4.3 1.7-1.9-.3-1.3 1.1-.5-1.7-1.5-.8 1.5-.9.3-1.6z"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.1 1.8-2 2-1.8-1.1a8 8 0 0 1-2 .8L14.4 21h-2.8l-.4-2.4a8 8 0 0 1-2-.8l-1.8 1.1-2-2 1.1-1.8a8 8 0 0 1-.8-2L3.3 12l.4-2.8 2.3-.4a8 8 0 0 1 .9-2L5.8 5l2-2 1.8 1.1a8 8 0 0 1 2-.8L12 1l2.8.4.4 2.3a8 8 0 0 1 2 .8L19 3.4l2 2-1.1 1.8a8 8 0 0 1 .8 2l2.3.4v2.8l-2.3.4a8 8 0 0 1-1.3 2.2z" transform="translate(-.8 1) scale(.95)"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>'
 };
 function renderIcons(){
  for(const btn of $$('#app #nav button[data-page]')){
    const key=btn.dataset.page,span=$('.adc-nav-icon',btn),shape=icons[key];
    if(!span||!shape||span.dataset.mlx14Svg==='1')continue;
    span.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+shape+'</svg>';
    span.dataset.mlx14Svg='1';
  }
 }
 function movePatientSearch(){
  const page=$('#patients');if(!page)return;
  const header=$('.medilab-filter-position',page)?.closest('.panel-head')||$('.panel-head',page);
  const field=$('label.adc-patient-search',page);
  if(header&&field&&!header.contains(field)){
    header.appendChild(field); // move original element; retains search listeners
  }
 }
 function activateSettingsView(preferred){
  const root=$('#settings');if(!root||!root.classList.contains('active'))return;
  const key=preferred||root.dataset.mlx14LastTab||'centre';
  const btn=$('.px-tabs button[data-px-key="'+key+'"],.px-more-menu button[data-px-key="'+key+'"]',root)
          ||$('.px-tabs button[data-px-key="centre"]',root)
          ||$('.px-tabs button[data-px-key="appearance"]',root);
  root.classList.remove('px47-welcome-active');
  if(!btn)return;
  const view=$('#adcSettingsViews [data-setting-view="'+btn.dataset.pxKey+'"]',root);
  if(!view)return;
  // Existing Settings tabs are the only source of truth; trigger their native handlers.
  if(view.hidden||btn.getAttribute('aria-selected')!=='true')btn.click();
 }
 function repairSettingsNavigation(){
  const root=$('#settings');if(!root||root.dataset.mlx14Watch)return;
  root.dataset.mlx14Watch='1';
  root.addEventListener('click',event=>{
    const tab=event.target.closest('.px-tabs button[data-px-key],.px-more-menu button[data-px-key]');
    if(tab)root.dataset.mlx14LastTab=tab.dataset.pxKey;
  },true);
  // Legacy code calls welcome() after 115/170/280 ms. Correct immediately after
  // its class mutation so there is no blank intermediate Settings screen.
  new MutationObserver(()=>{
    if(root.classList.contains('active')&&root.classList.contains('px47-welcome-active')){
      activateSettingsView(root.dataset.mlx14LastTab||'centre');
    }
  }).observe(root,{attributes:true,attributeFilter:['class']});
  const nav=$('#nav');
  nav?.addEventListener('click',event=>{
    if(!event.target.closest('button[data-page="settings"]'))return;
    queueMicrotask(()=>activateSettingsView(root.dataset.mlx14LastTab||'centre'));
    setTimeout(()=>activateSettingsView(root.dataset.mlx14LastTab||'centre'),65);
  },true);
  if(root.classList.contains('active'))activateSettingsView();
 }
 function repairAI(){
  const root=$('#settings'),panel=root&&$('[data-setting-view="mlxaicustom"]',root);
  if(!panel)return;
  const title=$('h2',panel);
  if(title)title.textContent='AI Personalization';
  // An older patch inserted the same sentence on every activation.
  const exact='Configure a Gemini API key to enable supported AI features. Never include patient information in online requests.';
  const notes=$$('p',panel).filter(p=>(p.textContent||'').trim()===exact);
  notes.slice(1).forEach(node=>node.remove());
  const key=$('#adc85GeminiKey',root);
  if(!key){
    // No simulated API-key controls: never imply remote AI is configured.
    panel.dataset.mlx14NoKey='1';
  } else {
    panel.dataset.mlx14NoKey='0';
  }
 }
 function init(){
  renderIcons();movePatientSearch();repairSettingsNavigation();repairAI();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 // Legacy UI mounts asynchronously; a few idempotent passes cover delayed screens.
 setTimeout(init,350);setTimeout(init,1150);
 document.addEventListener('click',event=>{
   if(event.target.closest('#nav button[data-page="patients"],#nav button[data-page="settings"],#settings [data-px-key]')){
     setTimeout(()=>{movePatientSearch();repairAI();renderIcons()},80);
   }
 },true);
})();