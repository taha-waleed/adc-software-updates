(()=>{'use strict';
function boot(){
const nav=document.getElementById('nav'),offer=document.getElementById('adc85UpdateOffer');if(!nav||!offer){setTimeout(boot,250);return}
function sync(){const b=nav.querySelector('button[data-page="settings"]');if(!b)return;let d=b.querySelector('.mlx21-update-dot');if(!d){d=document.createElement('span');d.className='mlx21-update-dot';d.setAttribute('role','img');d.setAttribute('aria-label','Software update available');b.append(d)}const hidden=offer.hidden;if(d.hidden!==hidden)d.hidden=hidden}
new MutationObserver(sync).observe(offer,{attributes:true,attributeFilter:['hidden']});new MutationObserver(sync).observe(nav,{childList:true,subtree:true});sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();