 // Update Now is the only installation action. Checking and receiving an
 // offer can never start a download. Older Windows clients keep their own prompt.
 const stages33=[
   ['check','Checking the release','Checking the latest version on the official update channel.'],
   ['download','Downloading the update','Keep MediLab X open while the new version downloads.'],
   ['verify','Verifying the download','Checking the file against the published checksum.'],
   ['backup','Backing up records','Creating a local copy of your saved records on this computer.'],
   ['apply','Installing the update','Preparing the verified files and keeping the previous version available.'],
   ['restart','Restarting MediLab X','The new version will open automatically.']
 ];
 function progress33(){
   let d=$('mx33-install');
   if(d)return d;
   d=document.createElement('dialog');d.id='mx33-install';d.setAttribute('aria-labelledby','mx33-update-title');
   d.setAttribute('aria-describedby','mx33-update-detail');
   d.innerHTML='<div class="mx33-install-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4l2-2m0 5v-5h-5"/></svg></div><strong id="mx33-update-label"></strong><h2 id="mx33-update-title" aria-live="polite"></h2><p id="mx33-update-detail"></p><div id="mx33-update-track" role="progressbar" aria-labelledby="mx33-update-title"><i></i></div><footer><span></span><button type="button">Close</button></footer>';
   d.addEventListener('cancel',e=>{if(installing)e.preventDefault()});
   d.querySelector('button').onclick=()=>d.close();
   document.body.append(d);return d;
 }
 function captureNativeInstall(e){
   const btn=e.target.closest?.('#adc85UpdateNow,#adc85ModalPrimary');
   if(!btn)return;
   const modal=$('adc85UpdateOverlay');
   if(btn.id==='adc85ModalPrimary'&&modal?.dataset.kind==='success')return;
   e.preventDefault();e.stopImmediatePropagation();
   if(installing||btn.disabled||!$('app')?.classList.contains('authenticated'))return;
   const client=window.adcDesktop;
   const offer=$('adc85UpdateOffer');
   if(!offer||offer.hidden){setMessage('Check for updates first.');return}
   const version=$('adc85NewVersion')?.textContent.match(/\b\d+\.\d+\.\d+\b/)?.[0]||'';
   const buttons=['adc85UpdateNow','adc85ModalPrimary','adc85CheckUpdates','adc85RestoreUpdate','mlx15RestoreButton','adc85RemindLater'].map($).filter(Boolean);
   const previous=buttons.map(b=>b.disabled);
   installing=true;
   buttons.forEach(b=>b.disabled=true);
   if(modal)modal.hidden=true;
   if($('mlx-notif-panel'))$('mlx-notif-panel').hidden=true;
   const d=progress33(),track=$('mx33-update-track'),foot=d.querySelector('footer span'),exit=d.querySelector('button');
   delete d.dataset.failed;track.hidden=false;exit.hidden=true;
   $('mx33-update-label').textContent='Updating MediLab X'+(version?'  ·  '+version:'');
   let latest=-1,unlisten;
   function stage(key){
     const idx=stages33.findIndex(item=>item[0]===key);
     if(!installing||idx<0||idx<=latest)return;
     latest=idx;d.dataset.stage=key;
     const [,label,description]=stages33[idx];
     $('mx33-update-title').textContent=label;
     $('mx33-update-detail').textContent=description;
     track.setAttribute('aria-valuetext',label);
     track.firstElementChild.style.width=((idx+1)/stages33.length*100)+'%';
     foot.textContent='Step '+(idx+1)+' of '+stages33.length+'  ·  Please keep this window open';
     setMessage(label+'…');
   }
   stage('check');d.showModal();
   function stop(msg,cancelled){
     d.dataset.failed='yes';track.hidden=true;exit.hidden=false;
     $('mx33-update-label').textContent='MediLab X  ·  Software update';
     $('mx33-update-title').textContent=cancelled?'Update cancelled':'Update paused';
     $('mx33-update-detail').textContent=msg;
     foot.textContent=cancelled?'':'Check for updates and try again.';
     setMessage(msg);installing=false;
     buttons.forEach((b,i)=>b.disabled=previous[i]);
     if(cancelled)d.close();else exit.focus();
   }
   (async()=>{
     try{
       if(typeof client?.installOnline!=='function'){stop('Open MediLab X for Windows to install this update.');return}
       if(typeof client.onUiUpdateStage==='function')unlisten=client.onUiUpdateStage(stage);
       else {
         $('mx33-update-title').textContent='Preparing the update';
         $('mx33-update-detail').textContent='This desktop version may ask you to confirm the download in a separate window.';
         foot.textContent='Waiting for the Windows updater';
         track.dataset.legacy='true';
       }
       const result=await client.installOnline();
       if(result?.ok){stage('restart');return}
       stop(result?.cancelled?'No changes were made.':result?.error||'The update could not be installed.',result?.cancelled);
     }catch(error){stop(String(error?.message||error))}
     finally{if(typeof unlisten==='function')unlisten()}
   })();
 }
 document.addEventListener('click',captureNativeInstall,true);

