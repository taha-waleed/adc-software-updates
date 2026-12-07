#!/usr/bin/env python3
from pathlib import Path
import hashlib,re
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'medilabx-ui-10.4.20/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='47db05ccaabaac9a8f971b4d0f602872de965c2a1cf2eacd79309f366cd09fbb'
s=raw.decode('utf8')
def once(a,b):
 global s
 assert s.count(a)==1, (a,s.count(a))
 s=s.replace(a,b,1)
assert s.count("const VERSION='10.4.20';")==2
s=s.replace("const VERSION='10.4.20';","const VERSION='10.4.21';")
once("['10.4.20','Current release','Now Brief theme, Studio and Privacy Screen controls'],","['10.4.21','Current release','Adaptive typography, visible icons and consistent settings'],\n  ['10.4.20','07 Dec 2026','Now Brief theme, Studio and Privacy Screen controls'],")
once(",\n  ['10.4.16','01 Dec 2026','Fixed Software Updates layout, Samsung Sans and steady Settings']","")
css=(ROOT/'m/ux-10.4.21.css').read_text()
once('<head><style id="mlx10420-polish-css">','<head><style id="mlx10421-refine-css">\n'+css+'\n</style><style id="mlx10420-polish-css">')
js=(ROOT/'m/ux-10.4.21.js').read_text()
assert '</script>' not in js
i=s.lower().rfind('</body>')
assert i>=0
s=s[:i]+'<script id="mlx10421-runtime">\n'+js+'\n</script>'+s[i:]
for token in ['data:image/webp;base64,','id="patientForm"','id="patientRows"','id="savePatient"','id="summaryDate"','id="printDaily"','id="adc85UpdateNow"','medilabx10_html_v1','mlx20RatToggle']:
 assert token in s,token
out=Path('/tmp/MediLabX-10.4.21-QA.html')
out.write_text(s,encoding='utf8')
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
