#!/usr/bin/env python3
from pathlib import Path
import hashlib
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'medilabx-ui-10.4.22/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='1f5f104234c4a95a3715a5062b8779a1e4f49b3e6c2c2344f93034ec5d35060b'
s=raw.decode('utf8')
def once(a,b):
 global s
 assert s.count(a)==1,(a[:120],s.count(a))
 s=s.replace(a,b,1)
assert s.count("const VERSION='10.4.22';")==2
s=s.replace("const VERSION='10.4.22';","const VERSION='10.4.23';")
once("['10.4.22','Current release','Balanced sidebar and live weather feed'],","['10.4.23','Current release','Saved Expenses, financial highlights and sidebar refinement'],\n  ['10.4.22','07 Dec 2026','Balanced sidebar and live weather feed'],")
once(",\n  ['10.4.18','02 Dec 2026','Balanced Reception and compact Daily Summary']","")
start=s.index('<section class="page" id="expenses">')
end=s.index('<div class="grid stats">',start)
original=s[start:end]
assert 'id="expenseForm"' in original and 'id="expenseAmount"' in original
markup='''<section class="page" id="expenses"><div class="mlx23-expense-grid">
<div class="panel"><div class="panel-head"><h2>Reception Expenses</h2><span class="pill">Cash book</span></div>
<form id="expenseForm"><div class="mlx23-fields">
<div class="field"><label for="expenseDate">Date</label><input id="expenseDate" required type="date"/></div>
<div class="field"><label for="expenseAmount">Amount (Rs) *</label><input id="expenseAmount" min="1" required step="1" type="number" placeholder="0"/></div>
<div class="field mlx23-description"><label for="expenseDescription">Expense description *</label><input id="expenseDescription" placeholder="e.g. Tea, stationery, courier" required/></div>
<button class="primary mlx23-submit" type="submit">＋ Add Expense</button></div></form>
<p class="mlx23-hint">Enter the amount, then press Enter or Add Expense.</p></div>
<div class="panel" id="mlx23SavedPanel"><div class="mlx23-head"><h2><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>Saved Expenses</h2>
<div class="mlx23-tools"><button class="secondary mlx23-iconbtn" type="button" id="mlx23SavedAdd" title="Save expense name" aria-label="Save expense name"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
<button class="secondary mlx23-iconbtn" type="button" id="mlx23SavedDelete" title="Delete saved expense names" aria-label="Delete saved expense names" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg></button></div></div>
<form id="mlx23SavedAddForm" hidden><input id="mlx23SavedName" aria-label="New expense name" maxlength="100" placeholder="Expense name" required/><button class="primary" type="submit">Save</button><button class="secondary mlx23-iconbtn" id="mlx23SavedCancel" type="button" aria-label="Cancel adding name">×</button></form>
<div id="mlx23SavedList"></div><p class="mlx23-hint" id="mlx23SavedHint" aria-live="polite"></p></div></div>'''
s=s[:start]+markup+s[end:]
css=(ROOT/'m/ux-10.4.23.css').read_text()
once('<head><style id="mlx10422-css">','<head><style id="mlx10423-css">\n'+css+'\n</style><style id="mlx10422-css">')
js=(ROOT/'m/ux-10.4.23.js').read_text()
assert '</script>' not in js
i=s.lower().rfind('</body>')
assert i>=0
s=s[:i]+'<script id="mlx10423-runtime">\n'+js+'\n</script>'+s[i:]
for token in ['id="patientForm"','id="expenseForm"','id="expenseRows"','id="savePatient"','id="summaryDate"','id="printDaily"','id="adc85UpdateNow"','medilabx10_html_v1','mlx20RatToggle','mlx21-update-dot','MLX22Weather']:
 assert token in s,token
assert s.count('id="expenseForm"')==1
out=Path('/tmp/MediLabX-10.4.23-QA.html')
out.write_text(s,encoding='utf8')
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
