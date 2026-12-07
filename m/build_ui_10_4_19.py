#!/usr/bin/env python3
"""Staging-only build. Does not modify the live update manifest."""
from pathlib import Path
import hashlib,re,base64,json,sys
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'medilabx-ui-10.4.18/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='3c2c55cad3145815328073fd57f8c62dead72862fe1069cfa5c90a590e2ea913'
s=raw.decode('utf8')
def once(a,b):
 global s
 assert s.count(a)==1, f'Unexpected source count {s.count(a)}: {a[:80]}'
 s=s.replace(a,b,1)
# Remove expansion button code entirely and keep scrollable full search results.
s,n=re.subn(r' function syncTestList\(\)\{.*?(?= function boot\(\)\{\n  document.body\?\.classList.add\(\'mlx10412\'\))',
 ''' function setupTests(){
  const list=$('testResults');if(!list)return;
  list.classList.remove('mlx10412-collapsed','mlx10412-searching');
  list.tabIndex=0;list.setAttribute('aria-label','Available tests. Scroll to view more.');
  $('mlx10412TestExpand')?.remove();
 }
''',s,count=1,flags=re.S)
assert n==1,'Test list patch missing'
start=s.index('function renderTestResults(){')
end=s.index('el.innerHTML=list.map',start)
part=s[start:end];assert part.count('.slice(0,80)')==1
s=s[:start]+part.replace('.slice(0,80)','')+s[end:]
once('Previous version par wapas jayen','Restore previous version')
once('Yeh release history hai; rollback sirf available local recovery backup par kaam karega.','Rollback is available only when a local recovery backup exists.')
once('Restore sirf MediLab X Windows desktop app mein available hai.','Restore is available only in the MediLab X Windows desktop app.')
once('Recent saved interface backup restore karna hai? Patient records untouched rehne chahiye, lekin pehle apna backup verify karein.','Restore the most recent saved interface backup? Verify your records backup before continuing.')
assert s.count("const VERSION='10.4.18';")==2
s=s.replace("const VERSION='10.4.18';","const VERSION='10.4.19';")
once("const BUILD='2026.12.02';","const BUILD='2026.12.07';")
once("['10.4.18','Current release','Balanced Reception and compact Daily Summary'],","['10.4.19','Current release','Adaptive workspace and interactive One UI Capsule'],\n  ['10.4.18','02 Dec 2026','Balanced Reception and compact Daily Summary'],")
once(",\n  ['10.4.14','30 Nov 2026','Animated navigation icons and interface refinement']","")
css=(ROOT/'m/ux-10.4.19.css').read_text()
css+='\n@layer mlx19 {@media screen {#app #adc85NowBrief.mlx19-capsule #mlxAiFeedChip{display:none!important}#mlx101Standby .mlx19-mouse{left:0;top:0}}}'
once('<head><style id="mlx10418-balanced-css">','<head><style id="mlx10419-adaptive-css">\n'+css+'\n</style><style id="mlx10418-balanced-css">')
# Asset must be supplied as a reviewed transparent animated WebP before production use.
asset=ROOT/'m/medilabx-mouse.webp.b64'
data=base64.b64decode(asset.read_text().strip(),validate=True)
assert hashlib.sha256(data).hexdigest()=='6255524efd76b7a591e6a580109ae250c7f460edbeb1048366a767a28c600b91','Mouse asset checksum mismatch'
assert data[:4]==b'RIFF' and data[8:12]==b'WEBP' and data.count(b'ANMF')==4
payload='<script>window.MLX19_MOUSE_DATA='+json.dumps('data:image/webp;base64,'+base64.b64encode(data).decode())+'</script>'
js=(ROOT/'m/nowbrief-10.4.19.js').read_text()
assert '</script>' not in js
i=s.lower().rfind('</body>')
assert i>=0
s=s[:i]+payload+'<script id="mlx10419-runtime">\n'+js+'\n</script>'+s[i:]
for token in ['id="patientForm"','id="patientRows"','id="savePatient"','id="summaryDate"','id="printDaily"','id="adc85UpdateNow"','medilabx10_html_v1']:
 assert token in s,token
out=Path('/tmp/MediLabX-10.4.19-QA.html')
out.write_text(s,encoding='utf8')
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
