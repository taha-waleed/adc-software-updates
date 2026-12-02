#!/usr/bin/env python3
"""10.4.18 UI-only update, from verified 10.4.17. Preserve clinical and print logic."""
from pathlib import Path
import hashlib,json,re,sys
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'medilabx-ui-10.4.17/MediLabX.html'
DEST=ROOT/'medilabx-ui-10.4.18/MediLabX.html'
META=ROOT/'m/update.json'
SHA='60048d2f16cfbb6ad819e2ab68b04046404de0c0833fd7868be08ae84a37e808'
def sha(b):return hashlib.sha256(b).hexdigest()
def once(s,a,b):
 if s.count(a)!=1:raise RuntimeError('Expected one occurrence: '+a[:120])
 return s.replace(a,b,1)
raw=BASE.read_bytes()
assert sha(raw)==SHA,'Base checksum mismatch'
s=raw.decode('utf8')
css=(ROOT/'m/ux-10.4.18.css').read_text(encoding='utf8')
s,n=re.subn(r'<style id="mlx10417-compact-css">.*?</style>',lambda m:'<style id="mlx10418-balanced-css">\n'+css+'\n</style>',s,count=1,flags=re.S)
assert n==1
# Reuse existing date, filter and print controls, not duplicate handlers.
pattern=r'(<section class="page" id="daily"><div class="panel">)<div class="panel-head">(<h2>Daily Summary &amp; PDF</h2>)(.*?)</div><div class="row"><div class="field"><label>Summary date</label>(<input id="summaryDate" type="date"/>)</div>(<button class="secondary" id="refreshDaily">Refresh summary</button><button class="primary" id="printDaily">Print / Save PDF</button>)</div><p class="muted"'
def daily(m):
 return m[1]+'<div class="panel-head mlx18-daily-head">'+m[2]+'<div class="field mlx18-daily-date"><label for="summaryDate">Date</label>'+m[4]+'</div>'+m[3]+m[5]+'</div><p class="muted mlx18-daily-help"'
s,n=re.subn(pattern,daily,s,count=1,flags=re.S)
assert n==1,'Daily header source changed'
# Screen-only heading hide; original printed report retains identification.
s=once(s,'<div class="panel" id="dailyPrintable"><div style="text-align:center;margin-bottom:18px">','<div class="panel" id="dailyPrintable"><div class="mlx18-print-heading" style="text-align:center;margin-bottom:18px">')
s=once(s,'</div></div><h3>Patient-wise details</h3><div class="table-wrap">','</div></div><div class="mlx18-daily-lists"><h3>Patient-wise details</h3><div class="table-wrap">')
s=once(s,'Cash remaining after expenses: ${money(received-expenseTotal)}</p></div>`;}','Cash remaining after expenses: ${money(received-expenseTotal)}</p></div></div>`;}')
s=once(s,"['dashboard','reception','patients'].includes(id)","['dashboard','reception','patients','daily'].includes(id)")
assert s.count("const VERSION='10.4.17';")==2
s=s.replace("const VERSION='10.4.17';","const VERSION='10.4.18';")
s=once(s,"['10.4.17','Current release','Compact Full HD workspace and adaptive patient rows'],","['10.4.18','Current release','Balanced Reception and compact Daily Summary'],\n  ['10.4.17','02 Dec 2026','Compact Full HD workspace and adaptive patient rows'],")
s=once(s,",\n  ['10.4.13','28 Nov 2026','Reception scan filters beside Add tests']","")
for token in ['id="patientForm"','id="patientRows"','id="ml85RecallMR"','id="ml85RecallButton"','id="savePatient"','id="summaryDate"','id="refreshDaily"','id="printDaily"','id="dailyPrintable"','id="adc85UpdateNow"','medilabx10_html_v1']:
 assert s.count(token)>=1,token
out=s.encode('utf8')
if '--qa' in sys.argv:
 Path('/tmp/MediLabX-10.4.18-QA.html').write_bytes(out)
 print('QA BUILD',len(out),sha(out))
else:
 meta=json.loads(META.read_text(encoding='utf8'))
 assert meta['version']=='10.4.17' and meta['sha256']==SHA,'Live manifest changed; stop'
 DEST.parent.mkdir(parents=True,exist_ok=True)
 DEST.write_bytes(out)
 meta.update(version='10.4.18',htmlUrl='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.18/MediLabX.html',sha256=sha(out),notes=[
 'Balanced Reception: comfortable field and button sizes, returning patient search remains in the header.',
 'Restored original styling for unrelated pages instead of globally shrinking controls.',
 'Daily Summary: date and actions in header, compact eight metrics, centre heading hidden on screen only.',
 'Daily patient and expense details scroll internally only when needed; original print/PDF heading and totals retained.',
 'Patients & Receipts retains compact adaptive rows, original actions and internal scrolling.',
 'Removed unnecessary reserved scrollbar gutters; small windows retain accessible scrolling.',
 'Existing data, billing, Settings, Gemini, rollback and update functions retained. Back up records before updating.'
 ])
 META.write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
 print('PUBLISHED BUILD',len(out),sha(out))
