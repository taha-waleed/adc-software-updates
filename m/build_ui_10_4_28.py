"""Change only receipt dispatch, controls and version history in the verified production UI."""
from pathlib import Path
import hashlib

root = Path(__file__).resolve().parents[1]
raw = (root / 'medilabx-ui-10.4.27/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest() == 'ebef5b9075f7ebecb6efc63b93d6c38447d6cb3399c896f603edefcdf2d5f8db'
html = raw.decode('utf-8')
def replace(text,old,new):
    assert text.count(old)==1,old[:80]
    return text.replace(old,new)

start=html.index('async function showReceipt(p){')
end=html.index('function showDetail(p)',start)
part=html[start:end]
a=part.index('<script>')+len('<script>')
b=part.index('</scr',a)
js=(root/'m/receipt-10.4.28.js').read_text()
assert all(t not in js for t in [chr(96), '$'+'{','</script>'])
js=js.replace(chr(92),chr(92)*2)
part=part[:a]+'\n'+js+part[b:]
part=replace(part,'@media screen{', """.thermal-test{text-align:center;min-height:30mm}
.test-digits{border:1px solid #000;padding:4px;font-size:16px;font-weight:700}
.receipt-measure{position:fixed;top:0;left:-10000px;width:var(--slip);pointer-events:none}
.receipt-measure .thermal{width:100%!important;margin:0!important;box-shadow:none!important;padding:2mm 0!important}
.receipt-image.thermal{width:var(--slip)!important;max-width:100%;margin:0 auto!important;box-shadow:none!important;padding:0!important;line-height:0;break-inside:avoid}
.receipt-image img{display:block;width:100%;height:auto}
@media screen{""")
part=replace(part,' .receipt-actions,.cut-line{display:none!important}', ' .receipt-actions,.cut-line,.receipt-measure{display:none!important}')
part=replace(part,'body:not(.only-patient):not(.only-centre) .centre-copy{','body:not(.only-patient):not(.only-centre) .patient-copy~.centre-copy{')
part=replace(part,'<label id="receiptPrinterLabel"', '<button data-print-copy="test">Test Print</button><label id="receiptMethodLabel" hidden>Mode <select id="receiptMethod"><option value="direct">Direct</option><option value="dialog">Windows dialog</option></select></label><label id="receiptPrinterLabel"')
html=html[:start]+part+html[end:]
assert html.count("const VERSION='10.4.27';")==2
html=html.replace("const VERSION='10.4.27';","const VERSION='10.4.28';")
html=replace(html,"['10.4.27','Current release','White receipt tables with optional discount and balance rows'],",
           "['10.4.28','Current release','POS-80 receipt printing and single test slip'],\n  ['10.4.27','23 Dec 2026','White receipt tables with optional discount and balance rows'],")
html=replace(html,",\n  ['10.4.23','09 Dec 2026','Saved Expenses and sidebar refinement']","")
out=html.encode('utf-8')
Path('/tmp/MediLabX-10.4.28-QA.html').write_bytes(out)
print('Staged 10.4.28', len(out), hashlib.sha256(out).hexdigest())
