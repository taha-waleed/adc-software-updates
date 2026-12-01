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
 'Duplicate Rate List navigation item remains hidden after real login; bottom Rate List action retained.',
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
  'const el=button(label,()=>{btn.click();});',
  'delayed settings tab selection')
 s=replace_once(s,
  'const nav=document.querySelector(\'#nav\');nav?.addEventListener(\'click\',e=>{if(e.target.closest(\'[data-page="settings"]\'))settingBack()});',
  "const nav=document.querySelector('#nav');/* native Settings tab remains selected on re-entry */",
  'legacy reset-on-settings-nav')
 s=replace_once(s,
  'core();suggestPhone();extendReturningSearch();tabsFallback();',
  'core();suggestPhone();extendReturningSearch();',
  'delayed duplicate settings fallback')
 s=replace_once(s,"btn.hidden=!adcHasAccess(btn.dataset.page);btn.style.display=adcHasAccess(btn.dataset.page)?'':'none'","if(btn.dataset.page==='ratelist'){btn.hidden=true;btn.setAttribute('aria-hidden','true');btn.tabIndex=-1;btn.style.setProperty('display','none','important');return}btn.hidden=!adcHasAccess(btn.dataset.page);btn.style.display=adcHasAccess(btn.dataset.page)?'':'none'",'source repair 1')
 s=replace_once(s,"function settingBack(){if(!settingsList||!views)return;","function settingBack(){if(document.querySelector('#settings .px-tabs'))return;if(!settingsList||!views)return;",'source repair 2')
 s=replace_once(s,"function chosen(key,reset){\n if(!ready()||busy)return false;","function chosen(key,reset){\n if(document.querySelector('#settings .px-tabs'))return false;\n if(!ready()||busy)return false;",'source repair 3')
 s=replace_once(s,"function fit(){\n const root=settings();","function fit(){\n if(document.querySelector('#settings .px-tabs'))return;\n const root=settings();",'source repair 4')
 s=replace_once(s,"settingsList.hidden=true;views.hidden=false;views.querySelectorAll('[data-setting-view]').forEach(el=>el.hidden=el!==view);window.scrollTo({top:0,behavior:'instant'});","if(!document.querySelector('#settings .px-tabs')){settingsList.hidden=true;views.hidden=false;views.querySelectorAll('[data-setting-view]').forEach(el=>el.hidden=el!==view);window.scrollTo({top:0,behavior:'instant'});}",'source repair 5')
 s=replace_once(s,"setTimeout(()=>select(k),0);setTimeout(()=>select(k,false),125)","select(k)",'source repair 6')
 s=replace_once(s,"document.addEventListener('click',e=>{if(e.target.closest('#nav [data-page=\"settings\"]'))setTimeout(()=>{settingsFit();select(current,false)},100)},{passive:true});","document.addEventListener('click',e=>{if(e.target.closest('#nav [data-page=\"settings\"]')){settingsFit();select(current,false)}},{passive:true});",'source repair 7')
 s=replace_once(s,"new MutationObserver(m=>{if(m.some(x=>x.attributeName==='class'&&root.classList.contains('active')))setTimeout(()=>{settingsFit();select(current,false)},80)}).observe(root,{attributes:true,attributeFilter:['class']});","new MutationObserver(()=>{if(root.classList.contains('active')){settingsFit();select(current,false)}}).observe(root,{attributes:true,attributeFilter:['class']});",'source repair 8')
 s=replace_once(s,"try{views.hidden=false;"+chr(36)*2+"(':scope > .adc-setting-view',views).forEach(x=>x.hidden=x!==pane);","try{if(views.hidden)views.hidden=false;Array.from(views.querySelectorAll(':scope > .adc-setting-view')).forEach(x=>{if(x.hidden!==(x!==pane))x.hidden=x!==pane});",'source repair 9')
 s=replace_once(s,"if(key==='doctors')renderDoctors();if(key==='rates')renderRates();","if(key==='doctors'&&reset)renderDoctors();if(key==='rates'&&reset)renderRates();",'source repair 10')
 s=replace_once(s,"for(const key of keep){const b=tabs.querySelector('button[data-px-key=\"'+key+'\"]');if(b)tabs.insertBefore(b,more)}","const ordered=keep.map(key=>tabs.querySelector('button[data-px-key=\"'+key+'\"]')).filter(Boolean);if(ordered.some((b,i)=>tabs.children[i]!==b)){for(const b of ordered)tabs.insertBefore(b,more)}",'source repair 11')
 s=replace_once(s,"more.querySelector('summary').textContent=name?'More · '+name:'More settings';","const summary=more.querySelector('summary'),caption=name?'More · '+name:'More settings';if(summary.textContent!==caption)summary.textContent=caption;",'source repair 12')
 s=replace_once(s,"const VERSION='10.4.10';\n const BUILD='2026.11.28';","const VERSION='10.4.16';\n const BUILD='2026.12.01';",'source repair 13')
 s=replace_once(s,"stable.textContent=`UI ${VERSION}`;","if(stable.textContent!==`UI ${VERSION}`)stable.textContent=`UI ${VERSION}`;",'source repair 14')
 s=replace_once(s,"if(title){const newVer=getLatest();title.textContent=newVer?`MediLab X ${newVer} is available`:'MediLab X Software Updates';if(desc)desc.textContent=newVer?`Installed UI ${VERSION} · Review the update before installing`:`MediLab X UI ${VERSION} · Last checked using your existing updater`}","if(title){const newVer=getLatest(),a=newVer?`MediLab X ${newVer} is available`:'MediLab X Software Updates',b=newVer?`Installed UI ${VERSION} · Review the update before installing`:`MediLab X UI ${VERSION} · Secure update checks`;if(title.textContent!==a)title.textContent=a;if(desc&&desc.textContent!==b)desc.textContent=b}",'source repair 15')
 s=replace_once(s,"if(summary&&!getLatest())summary.textContent=`What's New in MediLab X ${VERSION}`;\n  if(summary&&getLatest())summary.textContent=`What's New in MediLab X (${getLatest()})`;","if(summary){const ver=getLatest()||VERSION,caption=`What's New in MediLab X ${ver}`;if(summary.textContent!==caption)summary.textContent=caption;}",'source repair 16')
 s=replace_once(s,"if(other&&other.querySelector('#adc85GeminiKey')==null){","if(other&&native.querySelector('#adc85GeminiKey')&&!other.querySelector('#adc85GeminiKey')){",'source repair 17')
 s=replace_once(s,"   other.insertBefore(note,other.firstChild);","   if(!other.querySelector('#mlx15GeminiIntro')&&!Array.from(other.querySelectorAll('p')).some(p=>p.textContent===note.textContent))other.insertBefore(note,other.firstChild);",'source repair 18')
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
