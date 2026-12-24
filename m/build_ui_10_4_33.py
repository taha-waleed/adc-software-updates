"""Build MediLab X 10.4.33 from the published 10.4.32 UI, leaving native data handling intact."""
from pathlib import Path
import base64,hashlib,re
src=Path(__file__).resolve().parent
def read(name): return (src/name).read_text(encoding='utf8')
raw=(src.parent/'medilabx-ui-10.4.32/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='db2046ed8f9cbde26587c6307c4bb60db84642458def259d4ccd526c010f0eee'
s=base=raw.decode('utf8')
def once(old,new):
    global s
    assert s.count(old)==1,(old[:110],s.count(old))
    s=s.replace(old,new)
def span(start,end,new):
    global s
    a=s.index(start)
    b=s.index(end,a)
    s=s[:a]+new+s[b:]
def priority(m):
    props=[]
    for prop in m.group(1).split(';'):
        if not prop.strip():continue
        assert ':' in prop and '!important' not in prop,prop
        props.append(prop.rstrip()+'!important')
    return '{'+';'.join(props)+'}'
css='\n'.join(read(n+'-33.css') for n in ['theme','notices','dates','pulse'])
assert css.count('{')==css.count('}')
style='<style id="mlx-navy-33">@layer mlx33 { @media screen {\n'+re.sub(r'\{([^{}]*)\}',priority,css)+'\n}}\n'+read('motion-33.css')+'\n@media print{.mx33-today,#mx33-install{display:none!important}}</style>\n'
# Remove the old animation without touching the shared typeface or its licence.
span('/* Bloom, the selected MediLab X startup.', '</style>', '}}\n')
once('<style id="mlx-burgundy-32">',style+'<style id="mlx-workspace-32">')
# Keep the existing light/dark preference. The UI uses navy in both modes.
once('Burgundy pairs maroon with ivory in Light mode and deep plum in Dark mode.', 'Navy and white in Light mode, deep navy and slate in Dark mode.')
once("duration.title='Bloom startup animation.'","duration.title='ECG Pulse startup animation.'")
# All heart marks are local. Preserve the user's selected ECG path and timing.
icon=re.search(r'<img alt="" class="brand-logo" src="data:image/svg\+xml;base64,([^"]+)"',s)[1]
heart=base64.b64decode(icon).decode()
def iconurl(text):return base64.b64encode(text.encode()).decode()
once(icon,iconurl(heart.replace('#edc78e','#d5edff').replace('#54192d','#172c4b')))
mark=heart.replace('#edc78e','#7b253f').replace('#54192d','#f6f1eb')
assert s.count(iconurl(mark))==2
s=s.replace(iconurl(mark),iconurl(mark.replace('#7b253f','#173d67').replace('#f6f1eb','#ffffff')))
ecg='M-20 100H145l18-12 18 12h29l13-32 20 70 22-120 24 155 20-73h18q16-25 33 0h70M770 100h104l18-12 18 12h27l13-32 20 70 22-120 24 155 20-73h18q16-25 33 0h155'
heart=heart.replace('<svg ','<svg class="mx33-heart" ').replace('#edc78e','var(--pulse-line)').replace('#54192d','var(--pulse-bg)')
span('<div id="mlxSelectedStartup"','<script id="mlxSelectedSplashHandler">',f'''<div id="mlxSelectedStartup" role="status" aria-label="MediLab X starting">
 <div class="mx33-grid" aria-hidden="true"></div><div class="mx33-halo" aria-hidden="true"><i style="--delay:0s"></i><i style="--delay:.65s"></i><i style="--delay:1.3s"></i></div>
 <svg class="mx33-ecg" aria-hidden="true" viewBox="0 0 1200 200" preserveAspectRatio="none"><path pathLength="1" d="{ecg}"/><path pathLength="1" d="{ecg}"/></svg>
 <div class="mx33-edges mx33-top">MediLab X <button type="button" id="mx32Skip">Skip &nbsp; →</button></div>
 <div class="mx33-wordmark">{heart}<div class="mx33-name">MediLab <em>X</em></div><div class="mx33-caption">Al Hameed Diagnostic Centre</div></div>
 <div class="mx33-edges">A project by Taha Waleed<span aria-hidden="true"><i></i></span></div>
</div>
''')
once("const reveal=()=>{if(begun)return;begun=true;setTimeout(finish,matchMedia('(prefers-reduced-motion:reduce)').matches?450:2930)};",
"""let still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  try{still=still||JSON.parse(localStorage.getItem('adc85_ui_config_v1')||'{}')?.motion==='off'}catch{}
  if(still)splash.dataset.still='';
  const reveal=()=>{if(begun)return;begun=true;setTimeout(finish,still?450:2930)};""")
# Render shortcuts in every form template (including dialogs opened later).
datepat=r'<input\b[^>]*\btype="date(?:time-local)?"[^>]*>'
labels={"reportCollected":"collection date",'patientFilterDate':'patient records','reportDate':'report date','earnFrom':'earnings start','earnTo':'earnings end','summaryDate':'daily summary','expenseDate':'expense date','expenseFilterDate':'expense history','ml85RefFrom':'referral start','ml85RefTo':'referral end','mlx-stock-moved-date':'stock movement','date':'visit date','receivedDate':'received date','expiry':'expiry','joined':'joining date','start':'experience start','end':'experience end','issued':'date issued','requested':'date requested','from':'leave start','to':'leave end','paid':'payment date'}
covered=[]
def todaybutton(m):
    original=m[0]
    field=re.search(r'(?:name|id)="([^"]+)"',original)[1]
    if field=='pDate':return original
    covered.append(field)
    return '<span class="mx33-date">'+original+'<button type="button" class="mx33-today" aria-label="Today for '+labels[field]+'">Today</button></span>'
s=re.sub(datepat,todaybutton,s)
assert sorted(covered)==sorted(labels),covered
once('</script></body></html>', '</script>'+ '<script id="mx33-dates">\n'+read('dates-33.js')+'</script>\n</body>\n</html>')
once("doctorFrom=from.input;doctorTo=to.input;","""doctorFrom=from.input;doctorTo=to.input;
 for(const [input,side] of [[doctorFrom,'From'],[doctorTo,'To']]){
  input.id='mx33Performing'+side;
  const wrapper=node('span','mx33-date'),action=node('button','mx33-today','Today');
  action.type='button';action.setAttribute('aria-label','Today for performing doctor activity '+side.toLowerCase());
  input.replaceWith(wrapper);wrapper.append(input,action);
 }""")
# Inbox and History are independent views. Reading never selects a different tab.
once("persistNotices(notices);notifyPanel.dataset.notifTab='history';mlxNotifLimit=4;renderNotices()", "persistNotices(notices);toastHost?.replaceChildren();mlxNotifLimit=4;renderNotices()")
once("btn.onclick=e=>{e.stopPropagation();notifyPanel.hidden=!notifyPanel.hidden;if(!notifyPanel.hidden)renderNotices()};", """btn.setAttribute('aria-controls',notifyPanel.id);btn.setAttribute('aria-expanded','false');
 notifyPanel.setAttribute('role','region');notifyPanel.setAttribute('aria-label','Notifications');
 new MutationObserver(()=>btn.setAttribute('aria-expanded',String(!notifyPanel.hidden))).observe(notifyPanel,{attributes:true,attributeFilter:['hidden']});
 btn.onclick=e=>{e.stopPropagation();notifyPanel.hidden=!notifyPanel.hidden;
   if(!notifyPanel.hidden){notifyPanel.dataset.notifTab='inbox';mlxNotifLimit=4;mlxNotifQuery='';toastHost.replaceChildren();renderNotices();$('mlx-notif-items').scrollTop=0}};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!notifyPanel.hidden){e.preventDefault();e.stopPropagation();notifyPanel.hidden=true;btn.focus()}},true);
 window.addEventListener('resize',mlxNotifPlace);
""")
once("const clear=$('mlx-clear-history');if(clear)clear.hidden=tab!=='history';","""const clear=$('mlx-clear-history');if(clear)clear.hidden=tab!=='history'||!notices.some(n=>n.read);
 const all=$('mlx-mark-read');all.hidden=tab==='history';all.disabled=!unread;
 if(tab!=='history')notifyPanel.dataset.notifTab='inbox';""")
once("markRead.addEventListener('click',()=>mlxNoticeRead(n))","""markRead.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();
   const focusNext=article.nextElementSibling||article.previousElementSibling;
   mlxNoticeRead(n);if(event.detail===0)(focusNext?box.querySelector('.mlx-notif-mark'):$('mlx-notif-inbox'))?.focus({preventScroll:true})})""")
once("n.readAt=Date.now();persistNotices(notices);renderNotices()","n.readAt=Date.now();persistNotices(notices);for(const t of toastHost?.children||[])if(t.dataset.noticeId===String(n.id)){t.remove();break}renderNotices()")
once("function popup(n){\n if(!toastHost)return;", """function noticeIcon33(n){
 const path=n.kind==='success'?'M5 12l5 5L20 7':n.kind==='warning'?'M12 8v4m0 4v.2M10 4L2.7 18a1.6 1.6 0 0 0 1.4 2.3h15.8a1.6 1.6 0 0 0 1.4-2.3L14 4a2.3 2.3 0 0 0-4 0Z':String(n.key||'').startsWith('update-')?'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4':'M18 9a6 6 0 1 0-12 0c0 5-2 6-3 8h18c-1-2-3-3-3-8M10 20q2 2 4 0';
 return '<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
}
function popup(n){
 if(!toastHost||!notifyPanel.hidden)return;""")
once("mark.textContent=n.kind==='success'?'✓':n.kind==='warning'?'!':'↗';","mark.innerHTML=noticeIcon33(n);")
once("icon.textContent=n.kind==='warning'?'!':n.kind==='success'?'✓':'↗';","icon.innerHTML=noticeIcon33(n);el.dataset.noticeId=String(n.id);")
once("el.addEventListener('pointerenter',()=>window.clearTimeout(timeout),{once:true});","""el.addEventListener('pointerenter',()=>window.clearTimeout(timeout));
 el.addEventListener('pointerleave',()=>{clearTimeout(timeout);timeout=setTimeout(()=>el.remove(),3500)});
 el.addEventListener('focusin',()=>clearTimeout(timeout));
 el.addEventListener('focusout',e=>{if(!el.contains(e.relatedTarget)){clearTimeout(timeout);timeout=setTimeout(()=>el.remove(),3500)}});""")
# Anchor just below the bell in either header layout.
once("const top=document.querySelector('#app .top')||$('adc85Titlebar');","const top=$('mlx-notif-btn')||document.querySelector('#app .top')||$('adc85Titlebar');")


# Keep a single update path. Checking, automatic reminders and rollback never invoke installation.
span(" function suppressOverlay(){\n  const overlay=$('adc85UpdateOverlay');", " function boot(){setup(); for(const sel",read('install-33.js'))
span(' // The existing update system installs only after user confirmation;', ' desktop()?.onAutoUpdate?.(', '')
span("async function installOnline(){\n if(!updateOffer||!api?.installOnline)return;", "async function manualInstall()", '')
once("$('adc85UpdateNow')?.addEventListener('click',installOnline);","")
once("if($('adc85UpdateOverlay').dataset.kind==='success')hideModal();else installOnline()","if($('adc85UpdateOverlay').dataset.kind==='success')hideModal()")
span(" $('adc85ModalPrimary')?.addEventListener('click',()=>{if(modal.dataset.kind!=='success')show(", " const retry=askNode('button','secondary','Restart MediLab');", "")
once("const minWait=Math.max(0,4500-(Date.now()-begin));","const minWait=Math.max(0,480-(Date.now()-begin));")
once("else if(status)status.textContent='Your software is up to date.'}", "else{const offer=$('adc85UpdateOffer');if(offer)offer.hidden=true;if(status)status.textContent='Your software is up to date.'}}")
s=s.replace("Installed UI ${VERSION} · Review the update before installing","Save your work first. Update Now will restart MediLab X.")
s=s.replace("MediLab X UI ${VERSION} · Secure update checks","Version ${VERSION} · Verified updates")
s=s.replace('MediLab X Software Updates','Software updates')
once("['Current UI version',VERSION],['Build',BUILD]","['Installed version',VERSION],['Build',BUILD]")
once('New MediLab X update available.', 'Software update available')
once("const check=()=>{const offer=$('#adc85UpdateOffer');strip.hidden=!offer||offer.hidden||!$('#adc85UpdateNow')}", """const check=()=>{const offer=$('#adc85UpdateOffer');strip.hidden=!offer||offer.hidden||!$('#adc85UpdateNow');
  if(!strip.hidden)strip.firstElementChild.textContent='Save your work. Updating will restart MediLab X.'}""")
assert s.count("const VERSION='10.4.32';")==2
s=s.replace("const VERSION='10.4.32';","const VERSION='10.4.33';")
once("['10.4.32','Current release','Burgundy workspace and Bloom startup'],","['10.4.33','Current release','ECG Pulse, Today shortcuts and Inbox improvements'],\n  ['10.4.32','24 Dec 2026','Burgundy workspace and Bloom startup'],")
once(",\n  ['10.4.28','23 Dec 2026','POS-80 receipt printing and single test slip']", "")
# Only recolour on-screen receipt controls. Both monochrome slips stay on the original renderer.
a=s.index('.receipt-actions{font:',s.index('async function showReceipt(p){'))
b=s.index('.thermal{',a)
bar=s[a:b]
for old,new in {'#fffdfb':'#ffffff','#301e24':'#182c45','#e7ded6':'#dbe3ec','#dacac4':'#bfcedd','#f3e6e9':'#e7effb','#b98491':'#849fbb','#7b253f':'#173d67','#621b31':'#102f52','#a14b61':'#3e6d9c','#796568':'#546a82','#fbf8f4':'#f8fafc','#694d56':'#384f66'}.items():
    bar=bar.replace(old,new)
s=s[:a]+bar+s[b:]
once('@media screen{body{width:100%;background:#f6f1eb!important}#receiptArea','@media screen{body{width:100%;background:#f3f6fa!important}#receiptArea')
for left,right in [('function renderBill()', 'async function showReceipt(p){'),('   const rect=t.getBoundingClientRect();','function showDetail(p)'),('function adcUpdateNav()', 'function go(id)'),('function renderPatientTables()', "document.getElementById('patientSearch').addEventListener")]:
    def block(doc):
        pos=doc.index(left)
        return doc[pos:doc.index(right,pos)]
    assert block(base)==block(s),left
assert sorted(re.findall(r'<(?:input|textarea|select)\b[^>]*>',s))==sorted(re.findall(r'<(?:input|textarea|select)\b[^>]*>',base))
assert s.count('.installOnline(')==1
out=s.encode('utf8')
Path('/tmp/MediLabX-10.4.33-QA.html').write_bytes(out)
print('Staged 10.4.33',len(out),len(covered)+2,'Today actions',hashlib.sha256(out).hexdigest())

