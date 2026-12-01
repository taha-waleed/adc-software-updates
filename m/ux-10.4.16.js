/* MediLab X 10.4.16 — layout-only enhancement on verified 10.4.15.
   Keep original updater, rollback, patient DB and login event handlers. */
(()=>{
 'use strict';
 if(window.__mlx10416)return;
 window.__mlx10416=true;
 const $=(query,root=document)=>root.querySelector(query);
 const $$=(query,root=document)=>Array.from(root.querySelectorAll(query));
 const releases=[
  ['10.4.16','Current release','Fixed Software Updates layout, Samsung Sans and steady Settings'],
  ['10.4.15','01 Dec 2026','Settings and page isolation, Gemini and version history'],
  ['10.4.14','30 Nov 2026','Animated navigation icons and interface refinement'],
  ['10.4.13','28 Nov 2026','Reception scan filters beside Add tests'],
  ['10.4.12','28 Nov 2026','Compact test listing and clean update labels']
 ];
 function history(){
  const card=$('#mlx15VersionHistory');
  if(!card||card.dataset.mlx16Done==='1')return;
  const list=$('.mlx15-timeline',card);
  if(!list)return;
  const nodes=releases.map(([version,date,description],index)=>{
   const item=document.createElement('li');
   const name=document.createElement('strong');name.textContent='v'+version;
   item.append(name);
   if(index===0){
    const current=document.createElement('span');
    current.className='mlx15-current';current.textContent='Current';
    item.append(current);
   }
   const note=document.createElement('small');note.className='mlx15-release-desc';
   note.textContent=(index===0?'':date+' · ')+description;
   item.append(note);
   return item;
  });
  list.replaceChildren(...nodes);
  const intro=$('.mlx15-history-sub',card);
  if(intro)intro.textContent='Current version and previous 4 published releases.';
  card.dataset.mlx16Done='1';
 }
 function placeUpdateGrid(){
  const root=$('#settings');
  if(!root)return;
  const view=$('[data-setting-view="updates"]',root);
  const centre=$('#adc85UpdateCentre',view||root);
  const timeline=$('#mlx15VersionHistory',view||root);
  if(!view||!centre||!timeline)return;
  let layout=$(':scope > .mlx16-updates-grid',view);
  if(!layout){
   layout=document.createElement('div');
   layout.className='mlx16-updates-grid';
   layout.setAttribute('aria-label','Software Updates and Version History');
   view.append(layout);
  }
  let main=$(':scope > .mlx16-updates-main',layout);
  if(!main){
   main=document.createElement('div');
   main.className='mlx16-updates-main';
   layout.append(main);
  }
  // Move existing native controller DOM nodes, NEVER clone buttons or listeners.
  if(centre.parentElement!==main)main.append(centre);
  if(timeline.parentElement!==layout)layout.append(timeline);
  if(layout.firstElementChild!==main)layout.prepend(main);
  if(layout.lastElementChild!==timeline)layout.append(timeline);
  history();
 }
 function stabilizeTabNav(){
  const settings=$('#settings');
  if(!settings||settings.dataset.mlx16Stabilized==='1')return;
  settings.dataset.mlx16Stabilized='1';
  // 10.4.5 remains the sole tab controller. No competing setTimeout/select
  // loops: update the layout after the native tab has completed.
  settings.addEventListener('click',event=>{
   if(!event.target.closest('.px-tabs button[data-px-key],.px-more-menu button[data-px-key]'))return;
   const tab=event.target.closest('[data-px-key]');
   if(tab?.dataset.pxKey==='updates')queueMicrotask(placeUpdateGrid);
  },false);
 }
 function boot(){
  placeUpdateGrid();
  stabilizeTabNav();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
 // Legacy 10.4.15 timeline and 10.4.10 native update cards can mount later.
 // Bounded retries are DOM-idempotent; never trigger settings tab clicks.
 setTimeout(boot,260);
 setTimeout(boot,900);
 document.addEventListener('click',event=>{
  if(event.target.closest('#nav button[data-page="settings"]'))
   queueMicrotask(placeUpdateGrid);
 },false);
})();