#!/usr/bin/env python3
"""MediLab X 10.4.14 — UI-only update, pinned to released 10.4.13.
Original clinical workflows, native Windows update transport, and patient data are unchanged.
"""
from pathlib import Path
import argparse, hashlib, json, re, subprocess, tempfile

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'medilabx-ui-10.4.13/MediLabX.html'
DEST=ROOT/'medilabx-ui-10.4.14/MediLabX.html'
MANIFEST=ROOT/'m/update.json'
BASE_SHA='94f314328d2615717ee8043770d65f2c90ae8194bac697342908e76d0cbe81af'
OLD_URL='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.13/MediLabX.html'
NEW_URL='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.14/MediLabX.html'
NOTES=[
  'MediLab X 10.4.14: animated line-style SVG sidebar icons with accessible hover and reduced-motion support.',
  'Reception registration spacing compressed; returning-patient search and test filters stay attached to the original working controls.',
  'Patients and Receipts: smaller category chips, compact Export Contacts and original patient search moved to the right of the header.',
  'Settings opens the selected section directly: the delayed legacy welcome view no longer covers the active settings pane.',
  'Settings and Appearance use a more uniform surface with fewer nested background boxes in both themes.',
  'AI Personalization removes duplicate Gemini setup messages and retains the original API-key settings and privacy guidance.',
  'Admin and Users workspace recentred, reducing horizontal offsets and compacting permission controls.',
  'Update Available and Updating progress dialogs restyled; native confirmation, SHA-256 check, recovery and retry behavior unchanged.',
  'Global typography prefers locally installed licensed SF Pro, with Segoe UI and Inter as system fallbacks; no font files are redistributed.',
  'UI-only update layered over verified 10.4.13; data records, accounts, reporting, receipts, saved rates and original event listeners preserved.',
  'Automated Chromium UI smoke tests are synthetic and cannot replace Windows acceptance testing. Back up records before installing.'
]
NEEDLE="const VERSION='10.4.13';"
def digest(raw): return hashlib.sha256(raw).hexdigest()
def build():
    raw=BASE.read_bytes()
    if digest(raw)!=BASE_SHA:
        raise RuntimeError('Original release 10.4.13 does not match published SHA256')
    src=raw.decode('utf-8')
    mandatory=['id="reception"','id="patientForm"','id="pName"','id="pPhone"',
        'id="testResults"','id="patients"','id="patientRows"',
        'id="settings"','id="adc85GeminiKey"','id="admin"','id="userForm"',
        'id="adc85UpdateOverlay"','id="adc85UpdateNow"','id="adc85RestoreUpdate"',
        'id="mlx10413-filter-script"','medilabx10_html_v1']
    missing=[x for x in mandatory if x not in src]
    if missing: raise RuntimeError('Mandatory original controls missing: '+repr(missing))
    if src.count(NEEDLE)!=1:
        raise RuntimeError('Version-management script changed. Refusing unsafe patch.')
    if 'id="mlx10414-refinement-style"' in src or 'id="mlx10414-refinement-script"' in src:
        raise RuntimeError('Duplicate 10.4.14 patch')
    css=(ROOT/'m/ux-10.4.14.css').read_text(encoding='utf-8')
    js=(ROOT/'m/ux-10.4.14.js').read_text(encoding='utf-8')
    if css.count('{')!=css.count('}') or '@media screen' not in css:
        raise RuntimeError('CSS syntax/braces changed')
    for token in ['function renderIcons()', 'function movePatientSearch()', 'function repairSettingsNavigation()', 'function repairAI()']:
        if token not in js: raise RuntimeError('Required UI repair missing: '+token)
    for forbidden in ('saveDB(', 'savePatient(', 'localStorage.', 'indexedDB.', 'installOnline(', 'window.adcDesktop.', 'XMLHttpRequest('):
        if forbidden in js: raise RuntimeError('Unexpected patient data or updater access: '+forbidden)
    with tempfile.TemporaryDirectory() as tmp:
        candidate=Path(tmp)/'patch.js'
        candidate.write_text(js,encoding='utf-8')
        subprocess.run(['node','--check',str(candidate)],check=True)
    end=re.search(r'</body>\s*</html>\s*$',src,re.I)
    if not end: raise RuntimeError('Official HTML closing tags missing')
    injection=(
        '\n<style id="mlx10414-refinement-style">\n'+css+'\n</style>\n'
        '<script id="mlx10414-refinement-script">\n'+js+'\n</script>\n'
    )
    output=(src[:end.start()].replace(NEEDLE,"const VERSION='10.4.14';",1)
          +injection+src[end.start():]).encode('utf-8')
    if len(output)<len(raw) or len(output)>len(raw)+25000:
        raise RuntimeError('Unexpected output size; base may have been removed')
    out=output.decode('utf-8')
    for token in mandatory:
        if token not in out: raise RuntimeError('Lost original control '+token)
    for token in ['id="mlx10414-refinement-style"','id="mlx10414-refinement-script"']:
        if out.count(token)!=1: raise RuntimeError('Missing or duplicate injected block '+token)
    return output

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--qa',action='store_true')
    cli.add_argument('--qa-output',default='/tmp/MediLabX-10.4.14-QA.html')
    args=cli.parse_args()
    output=build()
    checksum=digest(output)
    if args.qa:
        target=Path(args.qa_output)
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(output)
        print('QA BUILD 10.4.14',len(output),checksum)
        return
    meta=json.loads(MANIFEST.read_text(encoding='utf-8'))
    existing=(meta.get('version'),meta.get('htmlUrl'),meta.get('sha256'))
    if existing[0]=='10.4.14':
        if DEST.exists() and DEST.read_bytes()==output and existing[2]==checksum:
            print('Already published and verified MediLab X 10.4.14')
            return
        raise RuntimeError('Conflicting 10.4.14 publication')
    if existing!=('10.4.13',OLD_URL,BASE_SHA):
        raise RuntimeError('Official manifest moved; refusing overwrite: '+str(existing))
    if DEST.exists() and DEST.read_bytes()!=output:
        raise RuntimeError('Conflicting output at release path')
    DEST.parent.mkdir(parents=True,exist_ok=True)
    DEST.write_bytes(output)
    meta.update(version='10.4.14',htmlUrl=NEW_URL,sha256=checksum,notes=NOTES)
    MANIFEST.write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('PUBLISHED 10.4.14',len(output),checksum)

if __name__=='__main__':
    main()
