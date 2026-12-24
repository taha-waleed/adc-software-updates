"""Produce the single-file Burgundy desktop app from the signed-off 10.4.31 base."""
import base64, hashlib, re
from pathlib import Path
src=Path(__file__).resolve().parent
original=(src.parent/'medilabx-ui-10.4.31/MediLabX.html').read_bytes()
assert hashlib.sha256(original).hexdigest()=='1c93c93850ff2446ffaeb07b21a962cce53d467944313bb07a60c56e27162348'
s=base=original.decode()
def once(old,new):
    global s
    assert s.count(old)==1,(old[:120],s.count(old))
    s=s.replace(old,new)

heart='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true"><path fill="#7b253f" d="M24 43C20 38.9 3 26.7 3 16.4 3 4.6 16.9 1.9 24 10.5 31.1 1.9 45 4.6 45 16.4 45 26.7 28 38.9 24 43Z"/><path d="M2 22H13L16.9 17 21 28 25.5 12 30 25 33 21H46" stroke="#f6f1eb" stroke-width="2.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
def uri(icon):return 'data:image/svg+xml;base64,'+base64.b64encode(icon.encode()).decode()
def line(d):
    return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'

# Keep priorities in a single screen-only layer. Do not re-style printed documents.
def priority(m):
    props=[]
    for prop in m.group(1).split(';'):
        if not prop.strip():continue
        assert ':' in prop and '!important' not in prop,prop
        props.append(prop.rstrip()+'!important')
    return '{'+';'.join(props)+'}'
css='\n'.join((src/n).read_text() for n in ['burgundy-32.css','workspace-32.css','surfaces-32.css','bloom-32.css'])
assert css.count('{')==css.count('}')
css=re.sub(r'\{([^{}]*)\}',priority,css)
fonts=(src/'dm-sans-32.css').read_text()
license=(src/'dm-sans-OFL.txt').read_text()
assert '-->' not in license and len(license)>3900
style='<style id="mlx-burgundy-32">\n'+fonts+'@layer mlx32 { @media screen {\n'+css+'\n}}\n'+(src/'bloom-32-frames.css').read_text()+'</style>\n<!-- '+license+' -->\n'
once('<head><style id="mlx-buttons-10430">','<head><meta charset="utf-8"/>'+style+'<style id="mlx-buttons-10430">')
once('</script><meta charset="utf-8"/><meta content="width=device-width,initial-scale=1"','</script><meta content="width=device-width,initial-scale=1"')
# Replace only the foreground scene. Preserve the independent sign-in cleanup and timeout.
petals=''.join(f'<i style="--turn:{12*i}deg;--delay:{i*24}ms"></i>' for i in range(30))
sweeps=''.join(f'<i class="mx32-sweep" aria-hidden="true" style="--offset:{x}%;--wait:-{t}s"></i>' for x in (-108,108) for t in (1,3,5))
a=s.index('<div id="mlxSelectedStartup"')
b=s.index('<script id="mlxSelectedSplashHandler">',a)
s=s[:a]+f'''<div id="mlxSelectedStartup" role="status" aria-label="MediLab X starting">
 {sweeps}
 <button type="button" id="mx32Skip">Skip &nbsp; →</button>
 <div class="mx32-scene">
  <div class="mx32-flower" aria-hidden="true">{petals}{heart}</div>
  <div class="mx32-name">MediLab <em>X</em></div>
  <div class="mx32-caption">Al Hameed Diagnostic Centre</div>
 </div>
 <div class="mx32-foot">A project by Taha Waleed<span aria-hidden="true"><i></i></span></div>
</div>
'''+s[b:]
once("  const reveal=()=>{if(begun)return;begun=true;setTimeout(()=>{splash.classList.add('mlx-leaving');setTimeout(()=>splash.remove(),320)},2200)};",
"""  const finish=()=>{if(!splash.isConnected||splash.classList.contains('mlx-leaving'))return;
   splash.classList.add('mlx-leaving');setTimeout(()=>splash.remove(),310)};
  document.getElementById('mx32Skip').addEventListener('click',finish,{once:true});
  const reveal=()=>{if(begun)return;begun=true;setTimeout(finish,matchMedia('(prefers-reduced-motion:reduce)').matches?450:2930)};""")
logo=re.search(r'<img alt="" class="brand-logo" src="[^"]+"',s)[0]
once(logo,'<img alt="" class="brand-logo" src="'+uri(heart.replace('#7b253f','#edc78e').replace('#f6f1eb','#54192d'))+'"')
once("x.textContent='Diagnostic Centre Management'","x.textContent='Diagnostic Centre'")
once('<small>Diagnostic Centre Management</small></div></div><button aria-label="Edit my profile"', '<small>Diagnostic Centre</small></div></div><button aria-label="Edit my profile"')
once('id="logoutBtn" style="margin-top:12px">Sign out</button>','id="logoutBtn" aria-label="Sign out" title="Sign out">'+line('M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5')+'<span>Sign out</span></button>')
# Reuse a local vector at all sizes without embedding a second external asset.
once("copy.className='';copy.alt='ADC Centre Logo';emblem.appendChild(copy)", "copy.className='';copy.src='"+uri(heart)+"';copy.alt='MediLab X';emblem.appendChild(copy)")
once("img.className='mlx-about-logo';img.src=logo();","img.className='mlx-about-logo';img.src='"+uri(heart)+"';")
once('One consistent Duo-Tone design throughout MediLab X. Choose Light (Navy & White) or Dark (Navy & Slate).','Burgundy pairs maroon with ivory in Light mode and deep plum in Dark mode.')
once("const BUILD='2026.12.07';","const BUILD='2026.12.24';")
once("duration.value='2.2';duration.disabled=true;duration.title='Compact smooth startup animation (2.2 seconds).'", "duration.value='2.93';duration.disabled=true;duration.title='Bloom startup animation.'")
# Reuse native controls, shortcuts, filtering, and the edit-profile dialog.
clinic=line('M4 21V4a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v17M2 21h20m-12 0v-5h4v5m-2-15v6m-3-3h6')
once('<div class="top"><div><h1 id="pageTitle">','<div class="top"><div id="mlx32Clinic">'+clinic+'<div><b>Al Hameed Diagnostic Centre</b><small>Kharian &nbsp;·&nbsp; <time id="mlx32Date"></time></small></div></div><div id="mlx32Page"><h1 id="pageTitle">')
once('<button class="secondary" id="quickReception">','<button id="mlx32Profile" type="button" aria-label="Edit my profile" title="Edit my profile"><span id="mlx32Avatar"></span><span id="mlx32Username">My profile</span>'+line('m6 9 6 6 6-6')+'</button></div><div id="mlx32Actions"><button class="secondary" id="quickReception">')
once("iconInto($('adcMyProfileAvatar'),u)}","""iconInto($('adcMyProfileAvatar'),u);
 $('mlx32Username').textContent=u.name||u.username;iconInto($('mlx32Avatar'),u)}
$('mlx32Profile').addEventListener('click',()=>openBtn.click());
function refreshDate32(){const t=$('mlx32Date'),d=new Date();t.textContent=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(d)}
refreshDate32();document.addEventListener('visibilitychange',refreshDate32);window.addEventListener('focus',refreshDate32);
""")
once("const head=document.querySelector('#reception .panel .panel-head');\n  if(head&&!head.querySelector('#mlx1011ReceptionRates'))","const head=document.getElementById('mlx32Actions');\n  if(head&&!head.querySelector('#mlx1011ReceptionRates'))")
# Reflow the original fields and output nodes. The bill calculator remains byte-identical.
a=s.index('<div><div class="panel"><div class="panel-head"><h2>Billing summary</h2>')
b=s.index('<button class="primary" id="savePatient"',a)
part=s[a:b]
fields=re.findall(r'<div class="field"><label>.*?</div>',part)
totals=re.findall(r'<div class="total-line"[^>]*>.*?</div>',part)
assert len(fields)==3 and len(totals)==5
block='<div><div class="panel mlx32-billing"><div class="panel-head"><h2>Billing summary</h2></div><div class="row">'+''.join(fields).replace('Amount received (Rs)','Received (Rs)')+'</div>'
block+=''.join(totals[k] for k in (1,2,3,0,4)).replace('>Subtotal<','>Total amount<').replace('>Total received<','>Received amount<')
s=s[:a]+block+s[b:]
once('type="button">Save &amp; generate receipt</button>', 'type="button">'+line('M6 9V3h12v6M6 18H3V9h18v9h-3m-12-4h12v7H6zm11-2h1')+'Save &amp; generate receipt</button>')
once('Saving records for this installation. Print Patient Copy and Lab Copy after saving.','Choose Patient Copy, Centre Copy or Print Both after saving.')
# The separate thermal preview has its own toolbar stylesheet. Its paper is always monochrome.
a=s.index('.receipt-actions{font:',s.index('async function showReceipt(p){'))
b=s.index('.thermal{',a)
bar=s[a:b]
for old,new in {'#f8fafc':'#fffdfb','#19314e':'#301e24','#d1dce6':'#e7ded6','#203750':'#301e24','#bfcedd':'#dacac4','#ecf4fc':'#f3e6e9','#849fbb':'#b98491','#173d67':'#7b253f','#204e80':'#621b31','#12788a':'#a14b61','#21516a':'#7b253f','#124967':'#621b31','#e4eff6':'#f3e6e9','#d9e3ee':'#e7ded6','#486179':'#796568','#12516b':'#7b253f','#f2f8fb':'#fbf8f4','#abc9d8':'#e7ded6','#deeff6':'#f3e6e9','#384f66':'#694d56'}.items():
    bar=bar.replace(old,new)
s=s[:a]+bar+s[b:]
once('@media screen{body{width:100%;background:#eaf0f2!important}#receiptArea','@media screen{body{width:100%;background:#f6f1eb!important}#receiptArea')
assert s.count("const VERSION='10.4.31';")==2
s=s.replace("const VERSION='10.4.31';","const VERSION='10.4.32';")
old="['10.4.31','Current release','Clearer patient names on thermal receipts'],"
once(old,"['10.4.32','Current release','Burgundy workspace and Bloom startup'],\n  "+old.replace('Current release','23 Dec 2026'))
once(",\n  ['10.4.27','23 Dec 2026','White receipt tables with optional discount and balance rows']","")
for start,end in [('function renderBill()', 'async function showReceipt(p){'),('   const rect=t.getBoundingClientRect();','function showDetail(p)'),('function adcUpdateNav()', 'function go(id)')]:
    def segment(doc):
        pos=doc.index(start)
        return doc[pos:doc.index(end,pos)]
    assert segment(base)==segment(s),start
assert sorted(re.findall(r'<(?:input|textarea|select)\b[^>]*>',s))==sorted(re.findall(r'<(?:input|textarea|select)\b[^>]*>',base))
out=s.encode()
Path('/tmp/MediLabX-10.4.32-QA.html').write_bytes(out)
print('Staged 10.4.32',len(out),hashlib.sha256(out).hexdigest())

