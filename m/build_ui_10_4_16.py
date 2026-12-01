#!/usr/bin/env python3
"""MediLab X 10.4.16: SHA-pinned 10.4.15 release + scoped UI repair.
The source clinical application and desktop update engine remain intact.
"""
from pathlib import Path
import argparse,hashlib,json,re,subprocess,tempfile

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'medilabx-ui-10.4.15/MediLabX.html'
DEST=ROOT/'medilabx-ui-10.4.16/MediLabX.html'
META=ROOT/'m/update.json'
SOURCE_SHA='f9b8d6df9960ef273aaec46d240cb1136205eb5ef0cf76927ebe03b2521690cd'
OLD_URL='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.15/MediLabX.html'
NEW_URL='https://raw.githubusercontent.com/taha-waleed/adc-software-updates/main/medilabx-ui-10.4.16/MediLabX.html'
NOTES=[
 'MediLab X 10.4.16: Software Updates redesigned as a locked two-column dashboard with original update controls left and Version History right.',
 'Software Updates has no page or content-panel scroll on tested desktop windows; primary update controls remain reachable.',
 'Settings flicker reduced by removing overlapping delayed native tab selection, legacy reset on navigation and the obsolete delayed fallback.',
 'Samsung Sans preferred throughout the desktop UI, login, popups, and Settings when legally installed; Segoe UI fallback otherwise.',
 'Smooth lightweight control transitions without full-page animations; reduced-motion support.',
 'Update Available, Update Now, rollback, version verification, Gemini API and patient workflows retain native controls and existing handlers.',
 'Version History lists current 10.4.16 and the four real previous published UI releases 10.4.15, 10.4.14, 10.4.13, 10.4.12.',
 'Previous version button invokes only the genuine local recovery snapshot if one is available.',
 'Release is a verified 10.4.15 UI-only patch. No medical records, billing, receipts, printing or updater installation engine changes.',
 'Automated browser checks do not replace Windows workstation acceptance. Back up patient data before updating.'
]
def sha(raw):return hashlib.sha256(raw).hexdigest()
def replace_once(s,old,new,name):
 n=s.count(old)
 if n!=1:raise RuntimeError(f'{name}: expected one source occurrence, got {n}')
 return s.replace(old,new,1)
def build():
 raw=BASE.read_bytes()
 if sha(raw)!=SOURCE_SHA:raise RuntimeError('Base 10.4.15 SHA-256 mismatch')
 s=raw.decode('utf8')
 required=['id="reception"','id="patients"','id="settings"','id="admin"',
  'id="patientForm"','id="savePatient"','id="patientRows"','id="testResults"',
  'id="userRows"','id="adc85UpdateCentre"','id="adc85UpdateNow"',
  'id="adc85CheckUpdates"','id="adc85RestoreUpdate"',
  'id="adc85GeminiKey"','id="adc85GeminiSave"','id="adc85GeminiRemove"',
  'id="mlx10415-repair-css"','id="mlx10415-repair-js"',
  'medilabx10_html_v1']
 for token in required:
  if token not in s:raise RuntimeError('Missing clinical/native control '+token)
 s=replace_once(s,"const VERSION='10.4.15';","const VERSION='10.4.16';",'UI version controller')
 # Native Settings controller remains source of truth. Eliminate delayed
 # second/third renders from overlapping older settings UI.
 s=replace_once(s,
  'const el=button(label,()=>{btn.click();setTimeout(()=>select(key),0);setTimeout(()=>select(key,false),130)});',
  'const el=button(label,()=>{btn.click();select(key);});',
  'delayed settings tab selection')
 s=replace_once(s,
  'const nav=document.querySelector(\'#nav\');nav?.addEventListener(\'click\',e=>{if(e.target.closest(\'[data-page="settings"]\'))settingBack()});',
  "const nav=document.querySelector('#nav');/* native Settings tab remains selected on re-entry */",
  'legacy reset-on-settings-nav')
 s=replace_once(s,
  'core();suggestPhone();extendReturningSearch();tabsFallback();',
  'core();suggestPhone();extendReturningSearch();',
  'delayed duplicate settings fallback')
 css=(ROOT/'m/ux-10.4.16.css').read_text(encoding='utf8')
 js=(ROOT/'m/ux-10.4.16.js').read_text(encoding='utf8')
 if css.count('{')!=css.count('}') or '@media screen' not in css:raise RuntimeError('Invalid CSS structure')
 for name in ['function placeUpdateGrid()','function history()','function stabilizeTabNav()']:
  if name not in js:raise RuntimeError('Missing layout repair '+name)
 for forbidden in ['saveDB(', 'savePatient(', 'indexedDB.', 'localStorage.', 'installOnline(', 'XMLHttpRequest(']:
  if forbidden in js:raise RuntimeError('UI patch unexpectedly touches patient data or update IPC '+forbidden)
 with tempfile.TemporaryDirectory() as folder:
  test=Path(folder)/'ux16.js';test.write_text(js,encoding='utf8')
  subprocess.run(['node','--check',str(test)],check=True)
 end=re.search(r'</body>\s*</html>\s*$',s,re.I)
 if not end:raise RuntimeError('Malformed production HTML')
 injection=('\n<style id="mlx10416-updates-css">\n'+css+'\n</style>\n'
            '<script id="mlx10416-updates-js">\n'+js+'\n</script>\n')
 result=(s[:end.start()]+injection+s[end.start():]).encode('utf8')
 if not len(raw)<len(result)<len(raw)+30000:raise RuntimeError('Unexpected HTML size')
 final=result.decode('utf8')
 for token in required:
  if token not in final:raise RuntimeError('Lost native control '+token)
 if final.count('id="mlx10416-updates-js"')!=1:raise RuntimeError('Duplicate injected UI script')
 return result
def main():
 cli=argparse.ArgumentParser()
 cli.add_argument('--qa',action='store_true')
 cli.add_argument('--qa-output',default='/tmp/MediLabX-10.4.16-QA.html')
 args=cli.parse_args()
 out=build()
 checksum=sha(out)
 if args.qa:
  dest=Path(args.qa_output);dest.parent.mkdir(parents=True,exist_ok=True)
  dest.write_bytes(out);print('QA BUILD 10.4.16',len(out),checksum);return
 data=json.loads(META.read_text(encoding='utf8'))
 current=(data.get('version'),data.get('htmlUrl'),data.get('sha256'))
 if current[0]=='10.4.16':
  if DEST.exists() and DEST.read_bytes()==out and current[2]==checksum:
   print('Verified previously published 10.4.16');return
  raise RuntimeError('Conflicting 10.4.16 release')
 if current!=('10.4.15',OLD_URL,SOURCE_SHA):
  raise RuntimeError('Live update manifest changed, refusing overwrite '+str(current))
 if DEST.exists() and DEST.read_bytes()!=out:raise RuntimeError('Conflicting release HTML path')
 DEST.parent.mkdir(parents=True,exist_ok=True);DEST.write_bytes(out)
 data.update(version='10.4.16',htmlUrl=NEW_URL,sha256=checksum,notes=NOTES)
 META.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
 print('PUBLISHED 10.4.16',len(out),checksum)
if __name__=='__main__':main()
