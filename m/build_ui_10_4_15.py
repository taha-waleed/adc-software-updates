#!/usr/bin/env python3
"""MediLab X 10.4.15 — regression-safe UI build from checksum-verified 10.4.13.

10.4.14 intentionally NOT used as base: it rendered inactive Admin UI and
competed with legacy Settings welcome timers. Keep all medical/business
logic, forms, IPC update transport, print templates and patient storage.
"""
from pathlib import Path
import argparse,hashlib,json,re,subprocess,tempfile

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'medilabx-ui-10.4.13/MediLabX.html'
DEST=ROOT/'medilabx-ui-10.4.15/MediLabX.html'
MANIFEST=ROOT/'m/update.json'
SOURCE_SHA='94f314328d2615717ee8043770d65f2c90ae8194bac697342908e76d0cbe81af'
PREV_URL='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.14/MediLabX.html'
PREV_SHA='bf864066b029d6ab25bd4a31ed7c7c4d16a69fdf0cb1cadc7ce8fccfb600f60e'
NEW_URL='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.15/MediLabX.html'
NOTES=[
 'MediLab X 10.4.15 repairs Settings flicker from conflicting delayed welcome timers. Native category selection no longer gets reset.',
 'Restores one-visible-page navigation; inactive Admin Workspace cannot appear below Reception or Settings.',
 'Admin and Settings use fixed viewport workspaces with their own content-pane scrolling, not a full document scrollbar.',
 'Samsung Sans is preferred if locally installed and licensed; system Segoe UI fallback is used otherwise. No proprietary font files shipped.',
 'Sidebar navigation text enlarged and changed to regular weight; lightweight animated SVG icons retained.',
 'Duplicate Radiology Rate List sidebar navigation icon hidden; original bottom Rate List shortcut remains available.',
 'Gemini AI Configuration displays original API-key input, Save, Disconnect and status controls together without cloning or replacing IPC handlers.',
 'Version History timeline shows current UI version and four previous officially published GitHub releases, with real dates and short descriptions.',
 'Previous version button delegates to the original Windows desktop rollback action and only restores an available local recovery snapshot.',
 'Reception search and fields remain compact, Patients and Receipts category chips stay minimal, with smaller right-aligned search and Export Contacts.',
 'Settings and update-dialog surfaces refined for Light/Dark mode while preserving original updater and SHA-256 verification.',
 'Built from production-sourced 10.4.13 clinical UI: existing patient data, accounts, reports, billing, rate catalog, receipts and print styles untouched.',
 'Automated Chromium smoke tests are synthetic; real Windows installation and medical/printing workflows still need workstation acceptance. Back up first.'
]
def digest(raw):return hashlib.sha256(raw).hexdigest()
def build():
 raw=BASE.read_bytes()
 if digest(raw)!=SOURCE_SHA:raise RuntimeError('Base HTML is not verified MediLab X 10.4.13')
 s=raw.decode('utf8')
 needed=[
  'id="reception"','id="patients"','id="admin"','id="settings"',
  'id="patientForm"','id="savePatient"','id="patientRows"','id="testResults"',
  'id="uName"','id="userRows"','id="adc85UpdateNow"','id="adc85RestoreUpdate"',
  'id="adc85UpdateOverlay"','id="adc85GeminiKey"','id="adc85GeminiSave"',
  'id="adc85GeminiRemove"','id="adc85GeminiStatus"',
  'id="mlx10413-filter-script"','medilabx10_html_v1'
 ]
 for token in needed:
  if token not in s:raise RuntimeError('Original application control missing: '+token)
 needle="const VERSION='10.4.13';"
 if s.count(needle)!=1:raise RuntimeError('Version script changed, refusing')
 # Fully disable the obsolete welcome() callback (which is scheduled multiple
 # times by old 10.4.7 handlers). Do not change the stable 10.4.5 tab controller.
 if s.count('function welcome(){')!=1:raise RuntimeError('Settings welcome callback changed')
 s=s.replace('function welcome(){','function welcome(){return;',1)
 s=s.replace(needle,"const VERSION='10.4.15';",1)
 css=(ROOT/'m/ux-10.4.15.css').read_text(encoding='utf8')
 js=(ROOT/'m/ux-10.4.15.js').read_text(encoding='utf8')
 if css.count('{')!=css.count('}') or '@media screen' not in css:
  raise RuntimeError('Invalid CSS braces / presentation-only scope')
 for token in ['function icons()','function settings()','function gemini()','function releaseHistory()']:
  if token not in js:raise RuntimeError('Missing UI repair '+token)
 for forbidden in ['localStorage.', 'indexedDB.', 'saveDB(', 'savePatient(', 'installOnline(', 'XMLHttpRequest(']:
  if forbidden in js:raise RuntimeError('UI patch touches storage or updater: '+forbidden)
 with tempfile.TemporaryDirectory() as folder:
  candidate=Path(folder)/'repair.js'
  candidate.write_text(js,encoding='utf8')
  subprocess.run(['node','--check',str(candidate)],check=True)
 if 'mlx10415-repair-css' in s:raise RuntimeError('Duplicate release patch')
 closing=re.search(r'</body>\s*</html>\s*$',s,re.I)
 if not closing:raise RuntimeError('Base HTML closing tags missing')
 injection=('\n<style id="mlx10415-repair-css">\n'+css+'\n</style>\n'
            '<script id="mlx10415-repair-js">\n'+js+'\n</script>\n')
 out=(s[:closing.start()]+injection+s[closing.start():]).encode('utf8')
 if not len(raw)<len(out)<len(raw)+30000:
  raise RuntimeError('Result length unexpected')
 final=out.decode('utf8')
 for token in needed:
  if token not in final:raise RuntimeError('Original control removed: '+token)
 for token in ['id="mlx10415-repair-css"','id="mlx10415-repair-js"']:
  if final.count(token)!=1:raise RuntimeError('Injected patch duplication')
 return out

def main():
 parser=argparse.ArgumentParser()
 parser.add_argument('--qa',action='store_true')
 parser.add_argument('--qa-output',default='/tmp/MediLabX-10.4.15-QA.html')
 args=parser.parse_args()
 output=build()
 checksum=digest(output)
 if args.qa:
  test=Path(args.qa_output);test.parent.mkdir(parents=True,exist_ok=True)
  test.write_bytes(output)
  print('QA build 10.4.15',len(output),checksum)
  return
 meta=json.loads(MANIFEST.read_text(encoding='utf8'))
 live=(meta.get('version'),meta.get('htmlUrl'),meta.get('sha256'))
 if live[0]=='10.4.15':
  if DEST.exists() and DEST.read_bytes()==output and live[2]==checksum:
   print('Verified previously published 10.4.15')
   return
  raise RuntimeError('Conflict: 10.4.15 already exists with different output')
 if live!=('10.4.14',PREV_URL,PREV_SHA):
  raise RuntimeError('Live update channel changed, refusing overwrite '+str(live))
 if DEST.exists() and DEST.read_bytes()!=output:
  raise RuntimeError('Other artifact already present at release path')
 DEST.parent.mkdir(parents=True,exist_ok=True)
 DEST.write_bytes(output)
 meta.update(version='10.4.15',htmlUrl=NEW_URL,sha256=checksum,notes=NOTES)
 MANIFEST.write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
 print('PUBLISHED MediLab X 10.4.15',len(output),checksum)

if __name__=='__main__':main()
