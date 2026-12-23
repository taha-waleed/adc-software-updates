(function(){
 'use strict';
 var api=window.medilabReceiptPrint, busy=false;
 var $=function(id){return document.getElementById(id)};
 var status=$('receiptStatus'),printer=$('receiptPrinter'),paper=$('receiptPaper');
 var buttons=Array.from(document.querySelectorAll('[data-print-copy]'));
 var ready=!api;
 var selected='';
 function say(s){status.textContent=s}
 function setBusy(v){busy=v;buttons.forEach(function(b){b.disabled=busy||!ready||(api&&!selected)});printer.disabled=busy||!ready;paper.disabled=busy}
 function setPaper(value){document.body.dataset.paper=value==='58'?'58':'80';paper.value=document.body.dataset.paper}
 paper.addEventListener('change',function(){setPaper(paper.value)});
 async function loadPrinters(){
  try{
   var res=await api.printers();
   if(!res.ok)throw new Error(res.error);
   printer.replaceChildren(new Option('Choose thermal printer',''));
   res.printers.forEach(function(p){printer.add(new Option(p.label,p.name))});
   selected=res.selected||'';printer.value=selected;setPaper(res.paper||'80');ready=true;
   say(selected?'Ready to print directly.':'Select the thermal printer before printing.');
  }catch(e){say('Cannot access printers: '+String(e.message||e));ready=false}
  finally{setBusy(false)}
 }
 printer.addEventListener('change',function(){selected=printer.value;setBusy(false);say(selected?'Ready to print directly.':'Select the thermal printer before printing.')});
 window.printCopies=async function(mode){
  if(busy||!['patient','centre','both'].includes(mode))return;
  if(api){
   if(!selected){say('Select the thermal printer before printing.');return}
   setBusy(true);say(mode==='both'?'Sending patient copy, then centre copy…':'Sending receipt…');
   try{
    var r=await api.print({mode:mode,deviceName:selected,paper:paper.value});
    if(r.ok)say(r.queued.length===2?'Both copies sent as separate print jobs.':'Receipt sent to printer.');
    else say((r.queued&&r.queued.length?'Already queued: '+r.queued.join(', ')+'. ':'')+(r.error||'Could not print.')+' Use the individual copy button if retrying a missing copy.');
   }catch(e){say('Print request failed: '+String(e.message||e))}
   finally{setBusy(false)}
  }else{
   // The browser or older shell must use its built-in dialog. The copies have
   // a forced page break in this fallback so they cannot print on one page.
   document.body.classList.toggle('only-patient',mode==='patient');
   document.body.classList.toggle('only-centre',mode==='centre');
   window.print();
  }
 };
 buttons.forEach(function(b){b.addEventListener('click',function(){window.printCopies(b.dataset.printCopy)})});
 window.addEventListener('afterprint',function(){if(!api)document.body.classList.remove('only-patient','only-centre')});
 if(api){$('receiptPrinterLabel').hidden=false;setBusy(true);loadPrinters()}
 else{say('Direct printing requires the MediLab X native print patch. Standard print dialog is available.');setBusy(false)}
})();
