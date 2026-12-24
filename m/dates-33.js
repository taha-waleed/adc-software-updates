// The wrappers are emitted in both the static and dynamic form templates.
// A date shortcut never submits the enclosing form or writes a record.
(()=>{
 'use strict';
 const byId=id=>document.getElementById(id);
 const signal=(el,type)=>el.dispatchEvent(new Event(type,{bubbles:true}));
 const current=()=>{
   const now=new Date(),two=v=>String(v).padStart(2,'0');
   return {day:[now.getFullYear(),two(now.getMonth()+1),two(now.getDate())].join('-'),clock:two(now.getHours())+':'+two(now.getMinutes())};
 };
 document.addEventListener('click',event=>{
   const action=event.target.closest('button.mx33-today');
   if(!action||action.closest('#reception'))return;
   const input=action.parentElement.querySelector('input');
   if(!input||input.matches(':disabled,[readonly]'))return;
   event.preventDefault();
   const {day,clock}=current();
   const pair=({mx33PerformingFrom:'mx33PerformingTo',mx33PerformingTo:'mx33PerformingFrom',earnFrom:'earnTo',earnTo:'earnFrom',ml85RefFrom:'ml85RefTo',ml85RefTo:'ml85RefFrom'})[input.id];
   const inputs=[input];
   if(pair&&byId(pair))inputs.push(byId(pair));
   // The expense entry shortcut also refreshes the history below it.
   if(input.id==='expenseDate')inputs.push(byId('expenseFilterDate'));
   if(input.id==='patientFilterDate')byId('showAllPatientDates').checked=false;
   for(const field of inputs){
     field.value=field.type==='datetime-local'?day+'T'+(field.value.split('T')[1]||clock):day;
   }
   for(const field of inputs){signal(field,'input');signal(field,'change')}
   if(pair?.startsWith('earn'))byId('filterEarnings')?.click();
   if(pair?.startsWith('ml85Ref')){
     const detail=byId('ml85RefDetail');if(detail)detail.hidden=true;
     byId('ml85RefApply')?.click();
   }
 },true);
})();
