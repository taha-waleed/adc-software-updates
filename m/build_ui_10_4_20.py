#!/usr/bin/env python3
from pathlib import Path
import hashlib,re
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'medilabx-ui-10.4.19/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='4b3afd37ad663325c73fc408646d7e2fe30217ddf5ad5e5a8f71c20777b50d87'
s=raw.decode('utf8')
def once(a,b):
 global s
 assert s.count(a)==1, (a,s.count(a))
 s=s.replace(a,b,1)
assert s.count("const VERSION='10.4.19';")==2
s=s.replace("const VERSION='10.4.19';","const VERSION='10.4.20';")
once("['10.4.19','Current release','Adaptive workspace and interactive One UI Capsule'],","['10.4.20','Current release','Now Brief theme, Studio and Privacy Screen controls'],\n  ['10.4.19','07 Dec 2026','Adaptive workspace and interactive One UI Capsule'],")
once(",\n  ['10.4.15','01 Dec 2026','Settings and page isolation, Gemini and version history']","")
css=(ROOT/'m/ux-10.4.20.css').read_text()
once('<head><style id="mlx10419-adaptive-css">','<head><style id="mlx10420-polish-css">\n'+css+'\n</style><style id="mlx10419-adaptive-css">')
js=(ROOT/'m/nowbrief-10.4.20.js').read_text()
assert '</script>' not in js
s,n=re.subn(r'<script id="mlx10419-runtime">.*?</script>',lambda _: '<script id="mlx10420-runtime">\n'+js+'\n</script>',s,flags=re.S)
assert n==1
for token in ['data:image/webp;base64,','id="patientForm"','id="patientRows"','id="savePatient"','id="summaryDate"','id="printDaily"','id="adc85UpdateNow"','medilabx10_html_v1','mlx20RatToggle']:
 assert token in s,token
out=Path('/tmp/MediLabX-10.4.20-QA.html')
out.write_text(s,encoding='utf8')
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
