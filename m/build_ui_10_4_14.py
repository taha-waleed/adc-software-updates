#!/usr/bin/env python3
"""MediLab X 10.4.14 — preserve official 10.4.13 HTML and append scoped UI patch."""
from pathlib import Path
import argparse, hashlib, json, re, subprocess, tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'medilabx-ui-10.4.13' / 'MediLabX.html'
TARGET = ROOT / 'medilabx-ui-10.4.14' / 'MediLabX.html'
MANIFEST = ROOT / 'm' / 'update.json'
SOURCE_SHA = '94f314328d2615717ee8043770d65f2c90ae8194bac697342908e76d0cbe81af'
BASE_URL = 'https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.13/MediLabX.html'
NEW_URL = 'https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.14/MediLabX.html'
NOTES = [
 'MediLab X 10.4.14: new line-style SVG navigation icons with restrained hover motion and an accessible reduced-motion option.',
 'SF Pro font-family preferred where installed; clean system UI font fallback on Windows. No Apple font binaries are included.',
 'Reception and Patients & Receipts: smaller search and modality controls, reduced unused spacing; existing search inputs, test handlers and filters retained.',
 'Settings: suppress legacy welcome-screen flashes, align active panels, and remove unwanted background color layers.',
 'Gemini AI/AI Personalization: retain original key and connection actions, display the existing configuration card in the selected panel, deduplicate configuration guidance.',
 'Admin & Users: centered workspace, aligned forms and responsive page-permission cards; access logic unchanged.',
 'Update Available and Updating popups: clearer typography, compact navy design and improved progress presentation; native update pipeline unchanged.',
 'Light and Dark colors harmonized. Original patient, reports, receipt printing, WhatsApp, authentication, backup and SHA verification scripts are preserved.',
 'Browser regression tests cover UI plumbing, filters, Gemini controls, modal components and responsive layout. Windows-native updater and printing still need on-device verification. Back up local records before installing.'
]

def sha(data): return hashlib.sha256(data).hexdigest()

def build():
    raw=SOURCE.read_bytes()
    if sha(raw)!=SOURCE_SHA:
        raise RuntimeError('Refusing change: 10.4.13 clinical source SHA256 mismatch')
    source=raw.decode('utf-8')
    required=['id="patientForm"', 'id="patientSearch"', 'id="pPhone"', 'id="userForm"',
              'id="adc85GeminiKey"', 'id="adc85GeminiSave"', 'id="adc85GeminiRemove"',
              'id="adc85UpdateOverlay"', 'id="adc85UpdateNow"', 'id="adc85RestoreUpdate"',
              'id="mlx10413-filter-script"', 'id="testResults"', 'id="selectedTests"',
              'id="nav"', 'medilabx10_html_v1']
    missing=[p for p in required if p not in source]
    if missing:raise RuntimeError('Missing original production controls: '+repr(missing))
    old="const VERSION='10.4.13';"
    if source.count(old)!=1:raise RuntimeError('Version synchronizer changed')
    if 'id="mlx10414-script"' in source:raise RuntimeError('Patch already present')
    css=(ROOT/'m/ux-10.4.14.css').read_text(encoding='utf-8')
    js=(ROOT/'m/ux-10.4.14.js').read_text(encoding='utf-8')
    if not css.startswith('/* MediLab X 10.4.14') or css.count('{')!=css.count('}'):
        raise RuntimeError('CSS patch missing or structurally invalid')
    for p in ['function icons()', 'function settingsReady(force=false)', 'function patientControls()', 'function aiGroup(key)']:
        if p not in js:raise RuntimeError('Incomplete UI patch: '+p)
    for p in ['fetch(', 'XMLHttpRequest(', 'saveDB(', 'localStorage.', 'indexedDB.',
              'installOnline(', 'window.adcDesktop.', 'document.write(', 'eval(']:
        if p in js:raise RuntimeError('Unsafe patient/update operation in UI patch: '+p)
    with tempfile.TemporaryDirectory() as folder:
        script=Path(folder)/'patch.js'
        script.write_text(js,encoding='utf-8')
        subprocess.run(['node','--check',str(script)],check=True)
    html=source.replace(old,"const VERSION='10.4.14';",1)
    end=re.search(r'</body>\s*</html>\s*$',html,re.I)
    if not end:raise RuntimeError('Unexpected source HTML ending')
    injection=('\n<style id="mlx10414-style">\n'+css+'\n</style>\n'
               '<script id="mlx10414-script">\n'+js+'\n</script>\n')
    result=(html[:end.start()]+injection+html[end.start():]).encode('utf-8')
    if result.count(b'id="mlx10414-script"')!=1:
        raise RuntimeError('Duplicate patch marker')
    return result

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--qa',action='store_true')
    p.add_argument('--qa-output',default='/tmp/MediLabX-10.4.14-QA.html')
    args=p.parse_args()
    data=build();new_sha=sha(data)
    if args.qa:
        out=Path(args.qa_output);out.parent.mkdir(parents=True,exist_ok=True)
        out.write_bytes(data);print('QA HTML',len(data),new_sha);return
    meta=json.loads(MANIFEST.read_text(encoding='utf-8'))
    old=(meta.get('version'),meta.get('htmlUrl'),meta.get('sha256'))
    if old[0]=='10.4.14':
        if TARGET.exists() and TARGET.read_bytes()==data and meta.get('sha256')==new_sha:
            print('Verified previously published 10.4.14');return
        raise RuntimeError('Conflicting existing 10.4.14 publication')
    if old!=('10.4.13',BASE_URL,SOURCE_SHA):
        raise RuntimeError('Official update channel moved; refusing release: '+repr(old))
    if TARGET.exists() and TARGET.read_bytes()!=data:raise RuntimeError('Target file collision')
    TARGET.parent.mkdir(parents=True,exist_ok=True);TARGET.write_bytes(data)
    meta.update(version='10.4.14',htmlUrl=NEW_URL,sha256=new_sha,notes=NOTES)
    MANIFEST.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('PUBLISHED 10.4.14',len(data),new_sha)

if __name__=='__main__':main()
