#!/usr/bin/env python3
"""Build compact 10.4.17 from checksum-pinned 10.4.16. No clinical storage changes."""
from pathlib import Path
import hashlib,json,re,sys
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'medilabx-ui-10.4.16/MediLabX.html'
DEST=ROOT/'medilabx-ui-10.4.17/MediLabX.html'
META=ROOT/'m/update.json'
SHA='e42e9753da24885ee5281ac79337daa7a0c8c578059781a91adc0b063e74c3ce'
def sha(b):return hashlib.sha256(b).hexdigest()
def once(s,a,b):
 if s.count(a)!=1:raise RuntimeError('Expected one occurrence: '+a[:120])
 return s.replace(a,b,1)
raw=BASE.read_bytes()
assert sha(raw)==SHA,'Base checksum mismatch'
s=raw.decode('utf-8')
# Reserve first layer priority before all historical CSS. Screen rules only.
css=(ROOT/'m/ux-10.4.17.css').read_text(encoding='utf8')
assert s.index('<head>')<100,'Unexpected document head'
s=s.replace('<head>','<head><style id="mlx10417-compact-css">\n'+css+'\n</style>',1)
# Remove actual dashboard shortcut panel, leaving all primary navigation and chart actions.
s,n=re.subn(r'  <div class="panel mlx-quick-panel">.*?</div></div>\n','',s,count=1)
assert n==1
# Move the original lookup to the registration heading, before any native rate shortcut.
# Explicit form association preserves form ownership. Original lookup results stay in the form.
pattern=r'(<section class="page" id="reception"><div class="split"><div class="panel"><div class="panel-head">)(<h2>Patient registration</h2><span class="pill">Reception</span>)(</div><form id="patientForm">\n)(<div class="ml85-lookup">.*?</button></div>)'
def move(m):
 lookup=m[4].replace('id="ml85RecallMR"','id="ml85RecallMR" form="patientForm"').replace('id="ml85RecallButton"','id="ml85RecallButton" form="patientForm"')
 return m[1].replace('class="panel-head"','class="panel-head mlx17-reception-head"')+m[2]+lookup+m[3]
s,n=re.subn(pattern,move,s,count=1,flags=re.S)
assert n==1,'Reception source layout not found'
s=once(s,"const short=full.length>90?full.slice(0,87)+'…':full;","const short=full;")
s=once(s,'placeholder="Search patients, phone, receipt or tests…"','placeholder="Name, phone, MR or receipt"')
# Reset main workspace scroll on page changes without changing navigation permissions.
s=once(s,"document.getElementById('pageSub').textContent=titles[id][1];if(id==='patients')","document.getElementById('pageSub').textContent=titles[id][1];const main=document.querySelector('#app .main');if(main)main.scrollTop=0;const page=document.getElementById(id);if(page&&['dashboard','reception','patients'].includes(id))page.scrollTop=0;if(id==='patients')")
assert s.count("const VERSION='10.4.16';")==2
s=s.replace("const VERSION='10.4.16';","const VERSION='10.4.17';")
s=once(s,"const BUILD='2026.12.01';","const BUILD='2026.12.02';")
s=once(s,"['10.4.16','Current release','Fixed Software Updates layout, Samsung Sans and steady Settings'],","['10.4.17','Current release','Compact Full HD workspace and adaptive patient rows'],\n  ['10.4.16','01 Dec 2026','Fixed Software Updates layout, Samsung Sans and steady Settings'],")
s=once(s,",\n  ['10.4.12','28 Nov 2026','Compact test listing and clean update labels']","")
for token in ['id="patientForm"','id="patientRows"','id="ml85RecallMR"','id="ml85RecallButton"','id="ml85RecallResults"','id="savePatient"','id="testResults"','id="selectedTests"','id="adc85UpdateNow"','id="adc85RestoreUpdate"','id="adc85GeminiKey"','medilabx10_html_v1']:
 assert token in s,token
out=s.encode('utf8')
if '--qa' in sys.argv:
 Path('/tmp/MediLabX-10.4.17-QA.html').write_bytes(out)
 print('QA BUILD',len(out),sha(out))
else:
 meta=json.loads(META.read_text(encoding='utf8'))
 assert meta['version']=='10.4.16' and meta['sha256']==SHA,'Live manifest changed; stop'
 DEST.parent.mkdir(parents=True,exist_ok=True)
 DEST.write_bytes(out)
 meta.update(version='10.4.17',htmlUrl='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.17/MediLabX.html',sha256=sha(out),notes=[
 'Compact Full HD desktop workspace: smaller typography, controls, sidebar spacing and Now Brief.',
 'Removed Dashboard Quick Actions; original navigation and chart interactions retained.',
 'Returning patient lookup moved into registration header; original MR, receipt and phone handlers retained.',
 'Patients & Receipts: compact action buttons and adaptive row heights, full test names, sticky header and internal table scrolling.',
 'Reception uses compact fields and internally scrollable test lists; smaller windows can scroll the content to keep all controls accessible.',
 'Samsung Sans remains preferred when installed; otherwise system font fallback.',
 'Existing Settings, Software Updates, Gemini, clinical records, billing and desktop updater retained. Current plus four previous versions.',
 'Browser QA uses synthetic data. Back up records before updating; actual Windows workstation acceptance remains necessary.'
 ])
 META.write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
 print('PUBLISHED BUILD',len(out),sha(out))
