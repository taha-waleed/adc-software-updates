"""MediLab X 10.4.34. Build only on the published 10.4.33 release."""
from pathlib import Path
import json,hashlib,re
src=Path(__file__).resolve().parent
def read(f): return (src/f).read_text(encoding='utf8')
raw=(src.parent/'medilabx-ui-10.4.33/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='ce194a88be5b86797677be55e06fb5e7a880cee48aa287ec439c0d1b91b3c082'
s=base=raw.decode()
def once(a,b):
 global s
 assert s.count(a)==1,(a[:80],s.count(a))
 s=s.replace(a,b)
once('<style id="mlx-navy-33">','<style id="mlx-doctors-34">@layer mx34 {\n'+read('workspace-34.css')+'\n}</style><style id="mlx-navy-33">')
once('<small>Diagnostic Centre</small></div></div><button aria-label="Edit my profile"', '</div></div><button aria-label="Edit my profile"')
once('buildAppearance();buildClock();nowBrief();','buildAppearance();nowBrief();')
once('<span aria-label="Current time" class="adc-brief-clock" id="adcBriefClock"></span>', '<button id="mx34Doctors" type="button" hidden title="Performing doctors" aria-label="Performing doctors" aria-expanded="false"></button>')
once("currentUser=found;adcUpdateNav();","currentUser=found;adcUpdateNav();window.mx34Auth?.(true);")
once('onclick=()=>{currentUser=null;', 'onclick=()=>{window.mx34Auth?.(false);currentUser=null;')
a=s.index('function showPatientInfo(p){')
b=s.index('\n',a)
s=s[:a]+"function showPatientInfo(p){window.mx34Info(p)}"+s[b:]
s=s.replace("createdBy:currentUser?.username||'Unknown'","createdBy:currentUser?.username||'Unknown',enteredName:currentUser?.name||''")
once('<span class="pill">Cash book</span>','<button id="mx34Cash" type="button" class="secondary small" hidden>Doctor share</button>')
once('esc(x.description)}</td><td>${isEdit?', 'esc(x.description)}${!isEdit&&window.mx34ExpenseLink?window.mx34ExpenseLink(x):""}</td><td>${isEdit?')
once("function adcEditExpense(id){","function adcEditExpense(id){if(db.expenses.find(e=>String(e.id)===String(id))?.usg34){toast('Unlink the doctor payment before editing this expense.');return}")
once('if(!x||adcEditingExpenseId!==String(id))return;', 'if(!x||x.usg34||adcEditingExpenseId!==String(id))return;')
once("if(!await adcConfirmInApp('Delete this expense? Cash balance will be recalculated.'))return;", """if(!await adcConfirmInApp(db.expenses[i].usg34?'Delete this payment? Doctor share and cash balance will both be recalculated.':'Delete this expense? Cash balance will be recalculated.'))return;""")
once('db.expenses.splice(index,1);\n  adcEditingExpenseId=null;\n  saveDB();',"""const old=db.expenses.splice(index,1)[0];
  adcEditingExpenseId=null;
  try{saveDB()}catch{db.expenses.splice(index,0,old);toast('Expense could not be removed');return}""")
assert s.count("const VERSION='10.4.33';")==2
s=s.replace("const VERSION='10.4.33';","const VERSION='10.4.34';")
once("['10.4.33','Current release',","['10.4.34','Current release','Performing doctors, linked expenses and compact patient details'],\n  ['10.4.33','24 Dec 2026',")
s=re.sub(r",\s*\['10\.4\.29','[^']+','[^']+'\](?=\s*\])","",s)
css=read('doctors-34.css')
assert css.count('{')==css.count('}')
js=read('doctors-34.js').replace('/*CSS34*/" "',json.dumps(css))
assert '</script' not in js.lower()
once('</script>\n</body>\n</html>', '</script>\n<script id="mx34-code">\n'+js+'\n</script>\n</body>\n</html>')
for start,end in [('function renderBill()', 'async function showReceipt(p){'),('async function showReceipt(p){','function showDetail(p)'),('function renderPatientTables()', "document.getElementById('patientSearch').addEventListener"),('function adcUpdateNav()', 'function go(id)')]:
 def block(doc):
  pos=doc.index(start)
  return doc[pos:doc.index(end,pos)]
 assert block(base)==block(s),start
out=s.encode()
Path('/tmp/MediLabX-10.4.34-QA.html').write_bytes(out)
print(len(out),hashlib.sha256(out).hexdigest())
