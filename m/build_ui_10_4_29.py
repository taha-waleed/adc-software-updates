"""Update the staff sign-in card and preview controls, preserving 10.4.28 print data."""
from pathlib import Path
import hashlib

src=Path(__file__).resolve().parent
raw=(src.parent/'medilabx-ui-10.4.28/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='b81a30a0a44a1b851fd7c4031f15b901e488bca34983770668bea9247f530b80'
html=raw.decode('utf-8')

def once(s,old,new):
    assert s.count(old)==1,old[:120]
    return s.replace(old,new)

# Retain the original emblem, profile handlers, photo loading and login form.
html=once(html,'<div class="adc-welcome-emblem" id="adcWelcomeEmblem"></div>',"""<div class="mlx29-brand">
 <div class="adc-welcome-emblem" id="adcWelcomeEmblem" aria-hidden="true"></div>
 <span class="mlx29-brand-name">MediLab <span>X</span></span>
 <svg class="mlx29-pulse" aria-hidden="true" viewBox="0 0 116 32" fill="none">
  <defs><linearGradient id="mlx29-trace"><stop stop-color="#70d8e5" stop-opacity="0"/><stop offset=".47" stop-color="#70d8e5"/><stop offset="1" stop-color="#70d8e5" stop-opacity=".12"/></linearGradient></defs>
  <path d="M1 18h28l4-5 4 5h12l5-15 7 26 6-18 4 7h12q4-9 9 0h23" stroke="url(#mlx29-trace)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
 </svg>
</div>""")
html=once(html,'<h1>Welcome</h1>','<h1>Welcome back</h1>')
html=once(html,'<button class="adc-back-button" id="adcBackProfiles" type="button">← Back to profiles</button>\n<div class="adc-chosen-person" id="adcChosenPerson"></div>',"""<div class="mlx29-current">
 <div class="adc-chosen-person" id="adcChosenPerson"></div>
 <button class="adc-back-button" id="adcBackProfiles" type="button" aria-label="Change profile">Change</button>
</div>""")
html=once(html,'<div class="adc-welcome-credit">A project by <strong>Taha Waleed</strong></div>',"""<div class="adc-foot-lock">
 <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3"/></svg>
 <span>Staff sign-in · Data stored on this device</span>
</div>
<div class="adc-welcome-credit">A project by <strong>Taha Waleed</strong></div>""")
html=once(html,'<label>Password</label><input autocomplete="current-password" id="loginPass"','<label for="loginPass">Password</label><input autocomplete="current-password" id="loginPass" aria-describedby="loginError"')
html=once(html,'<p class="danger-text muted" id="loginError"></p>','<p class="danger-text muted" id="loginError" role="alert"></p>')
label="element('span','adc-profile-role',u.role)"
assert html.count(label)==2
html=html.replace(label,"element('span','adc-profile-role',u.role.toLowerCase()==='admin'?'Administrator':u.role)")
a=html.index('<style id="mlx-login-compact-midnight-final">')
b=html.index('<style id="mlx-final-release-ui">',a)
html=html[:a]+'<style id="mlx-staff-login-10429">\n'+(src/'login-10.4.29.css').read_text()+'</style>\n'+html[b:]
a=html.index('/* S2-matching login: retain')
b=html.index('/* Notification drawer must sit',a)
html=html[:a]+'@media(prefers-reduced-motion:reduce){#mlxSelectedStartup .mlx-prism-card,#mlxSelectedStartup .mlx-load-track i{animation:none!important}}\n'+html[b:]

# Reuse every original printer control in a disclosure. No new print handlers.
a=html.index('async function showReceipt(p){')
b=html.index('function showDetail(p)',a)
part=html[a:b]
css=(src/'receipt-toolbar-10.4.29.css').read_text()
assert not any(c in css for c in (chr(96),'$'+'{','</style>'))
s=part.index('.receipt-actions{')
t=part.index('#receiptArea{',s)
part=part[:s]+css+part[t:]
s=part.index('<nav class="receipt-actions">')
t=part.index('<main id="receiptArea">',s)
oldnav=part[s:t]
def controls(before,after):
    i=oldnav.index(before)
    return oldnav[i:oldnav.index(after,i)]
nav="""<nav class="receipt-actions" aria-label="Receipt printing">
<div class="receipt-commands">"""+controls('<button data-print-copy="patient"','<button data-print-copy="test"')+"""
<button type="button" id="receiptSettingsToggle" aria-controls="receiptSettings" aria-expanded="false">
<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>
Print Settings
<svg aria-hidden="true" class="settings-chevron" width="12" height="12" viewBox="0 0 12 12"><path d="m2 4 4 4 4-4" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg></button></div>
<div id="receiptSettings" role="group" aria-labelledby="receiptSettingsToggle" hidden>"""
nav+=controls('<label id="receiptPrinterLabel"','<label>Paper')
nav+=controls('<label id="receiptMethodLabel"','<label id="receiptPrinterLabel"')
nav+=controls('<label>Paper','<div id="receiptStatus"')
nav+=controls('<button data-print-copy="test"','<label id="receiptMethodLabel"')
nav+='</div>'+oldnav[oldnav.index('<div id="receiptStatus"'):]
part=part[:s]+nav+part[t:]
part=once(part,' const say=text=>{status.textContent=text};',""" const toggle=$('receiptSettingsToggle'),settings=$('receiptSettings');
 function expand(open){
  settings.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
 }
 toggle.addEventListener('click',()=>expand(settings.hidden));
 toggle.closest('nav').addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!settings.hidden){e.preventDefault();expand(false);toggle.focus()}
 });
 const say=(text,hint=false)=>{status.toggleAttribute('data-hint',hint);status.textContent=text};""")
part=once(part,"say('Select a thermal printer.')","say('Choose a printer in Print Settings.')")
part=once(part,"  if(oldPos())say(","  toggle.title=direct()&&printer.value?printer.value+' · '+paper.value+' mm':'Print Settings';\n  if(oldPos())say(")
for msg in ('Windows print dialog. Match the paper width and use one copy.','POS-80 direct • 80 mm. Use Test Print once before printing receipts.','Direct image printing. If slips are blank, use Windows dialog or install the POS-80 fix.'):
    part=once(part,"say('"+msg+"');","say('"+msg+"',true);")
assert part[part.index(' const frame='):]==html[html.index(' const frame=',a):b]
html=html[:a]+part+html[b:]

assert html.count("const VERSION='10.4.28';")==2
html=html.replace("const VERSION='10.4.28';","const VERSION='10.4.29';")
html=once(html,"['10.4.28','Current release','POS-80 receipt printing and single test slip'],",
    "['10.4.29','Current release','Staff sign-in and collapsible print settings'],\n  ['10.4.28','23 Dec 2026','POS-80 receipt printing and single test slip'],")
html=once(html,",\n  ['10.4.24','09 Dec 2026','Compact navigation and logical amount colors']","")
out=html.encode('utf-8')
Path('/tmp/MediLabX-10.4.29-QA.html').write_bytes(out)
print('Staged 10.4.29',len(out),hashlib.sha256(out).hexdigest())
