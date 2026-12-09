#!/usr/bin/env python3
from pathlib import Path
import hashlib,re
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'medilabx-ui-10.4.23/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='83248a1c2f67db1ea0a9dbb2b96bb05ac0613ff6e14c43a7ea867720a427f07d'
s=raw.decode('utf8')
def once(a,b):
 global s
 assert s.count(a)==1,(a[:120],s.count(a))
 s=s.replace(a,b,1)
assert s.count("const VERSION='10.4.23';")==2
s=s.replace("const VERSION='10.4.23';","const VERSION='10.4.24';")
once("['10.4.23','Current release','Saved Expenses, financial highlights and sidebar refinement'],","['10.4.24','Current release','Compact navigation and logical amount colors'],\n  ['10.4.23','09 Dec 2026','Saved Expenses and sidebar refinement'],")
once(",\n  ['10.4.19','07 Dec 2026','Adaptive workspace and interactive One UI Capsule']","")
css=(ROOT/'m/ux-10.4.24.css').read_text()
once('<head><style id="mlx10423-css">','<head><style id="mlx10424-css">\n'+css+'\n</style><style id="mlx10423-css">')
# Drop only custom financial decoration; the original typography and cards stay intact.
once('font-weight:650!important;color:var(--mlx23-money)!important','color:var(--mlx23-money)!important')
s,n=re.subn(r'^html body #app .*\.mlx23-money-highlight.*\n','',s,flags=re.M)
assert n==2,n
js=(ROOT/'m/ux-10.4.24.js').read_text()
assert '</script>' not in js
s,n=re.subn(r'<script id="mlx10423-runtime">.*?</script>',lambda _: '<script id="mlx10424-runtime">\n'+js+'\n</script>',s,flags=re.S)
assert n==1
for token in ['id="patientForm"','id="expenseForm"','id="expenseRows"','id="mlx23SavedPanel"','id="savePatient"','id="summaryDate"','id="printDaily"','id="adc85UpdateNow"','medilabx10_html_v1','mlx20RatToggle','mlx21-update-dot','MLX22Weather']:
 assert token in s,token
out=Path('/tmp/MediLabX-10.4.24-QA.html')
out.write_text(s,encoding='utf8')
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
