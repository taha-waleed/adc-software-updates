#!/usr/bin/env python3
from pathlib import Path
import hashlib,re
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'medilabx-ui-10.4.21/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='5ed16da85a49c4ac17e633d813bd94835b32cc4d3cd53a5fbf59f3b33f73f1b1'
s=raw.decode('utf8')
def once(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b,1)
assert s.count("const VERSION='10.4.21';")==2
s=s.replace("const VERSION='10.4.21';","const VERSION='10.4.22';")
once("['10.4.21','Current release','Adaptive typography, visible icons and consistent settings'],","['10.4.22','Current release','Balanced sidebar and live weather feed'],\n  ['10.4.21','07 Dec 2026','Adaptive typography, visible icons and consistent settings'],")
once(",\n  ['10.4.17','02 Dec 2026','Compact Full HD workspace and adaptive patient rows']","")
css=(ROOT/'m/ux-10.4.22.css').read_text()
once('<head><style id="mlx10421-refine-css">','<head><style id="mlx10422-css">\n'+css+'\n</style><style id="mlx10421-refine-css">')
weather=(ROOT/'m/weather-10.4.22.js').read_text()
js=(ROOT/'m/nowbrief-10.4.22.js').read_text()
assert '</script>' not in weather+js
s,n=re.subn(r'<script id="mlx10420-runtime">.*?</script>',lambda _: '<script id="mlx10422-weather">\n'+weather+'\n</script><script id="mlx10422-runtime">\n'+js+'\n</script>',s,flags=re.S)
assert n==1
# The old assistant weather lookup uses the same cache instead of the former non-commercial endpoint.
s,n=re.subn(r' async function weatherRead\(\)\{.*?(?=\n function greeting\(\))',lambda _: ' async function weatherRead(){await window.MLX22Weather?.refresh();const c=window.MLX22Weather?.current();weather=c?{temp:c.temp}:null;}',s,count=1,flags=re.S)
assert n==1
s=s.replace('Current Kharian temperature is ','Latest Kharian model temperature is ')
for token in ['data:image/webp;base64,','id="patientForm"','id="patientRows"','id="savePatient"','id="summaryDate"','id="printDaily"','id="adc85UpdateNow"','medilabx10_html_v1','mlx20RatToggle','mlx21-update-dot']:
 assert token in s,token
assert 'Haye Mera Dil — Alfaaz' not in s
out=Path('/tmp/MediLabX-10.4.22-QA.html')
out.write_text(s,encoding='utf8')
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
