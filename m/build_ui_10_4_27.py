"""Build the two white thermal receipt tables from the verified 10.4.26 UI."""
from pathlib import Path
import hashlib

root = Path(__file__).resolve().parents[1]
data = (root / 'medilabx-ui-10.4.26/MediLabX.html').read_bytes()
assert hashlib.sha256(data).hexdigest() == '4cd301053e72f7183ad8d318e07dfcc01c8cf02fd51f10da471a2a83a6f99e5d'
html = data.decode('utf-8')

def once(text, old, new):
    assert text.count(old) == 1, old[:100]
    return text.replace(old, new, 1)

# Prepare print-only rows. Reuse the ledger's balance calculation and leave saved records alone.
start = html.index('function receiptHTML(p,copy,qrData){')
end = html.index('function adcPrintPreviewWindow()', start)
receipt = html[start:end]
receipt = once(receipt, ' const tests=Array.isArray(p.tests)?p.tests:[];', """ const tests=Array.isArray(p.tests)?p.tests:[];
 const subtotal=Number(p.subtotal??tests.reduce((sum,t)=>sum+(Number(t.price)||0),0))||0;
 const discount=Number(p.discount)||0, received=Number(p.received)||0;
 const due=balance({subtotal,discount,received});
 const rows=[['Total Amount',subtotal]];
 if(Math.round(discount*100)>0)rows.push(['Discount',discount]);
 rows.push(['Received Amount',received]);
 if(Math.round(due*100)>0)rows.push(['Balance',due,'balance']);
 const rupees=n=>Number.isInteger(n)?money(n):'Rs '+n.toLocaleString('en-PK',{maximumFractionDigits:2});""")
a = receipt.index(' <table class="receipt-tests">')
b = receipt.index(' <div class="receipt-copy">', a)
receipt = receipt[:a] + """ <table class="receipt-tests" aria-label="Tests and charges">
  <colgroup><col class="receipt-serial"><col><col class="receipt-amount"></colgroup>
  <thead><tr><th scope="col">Sr.</th><th scope="col">TEST NAME</th><th scope="col">AMOUNT</th></tr></thead>
  <tbody>${tests.map((t,i)=>`<tr><td>${i+1}</td><td>${esc(t.name||'')}</td><td>${Number(t.price||0).toLocaleString('en-PK')}</td></tr>`).join('')}</tbody>
 </table>
 <table class="receipt-totals" aria-label="Payment summary">
  <colgroup><col><col class="receipt-amount"></colgroup>
  <tbody>${rows.map(([label,value,kind])=>`<tr${kind?' class="receipt-balance"':''}><th scope="row">${label}</th><td><strong>${rupees(value)}</strong></td></tr>`).join('')}</tbody>
 </table>
""" + receipt[b:]
html = html[:start] + receipt + html[end:]

# Both boxes share a right edge and amount column, also on 48 mm printable stock.
start = html.index('<style>', html.index('async function showReceipt(p){'))
end = html.index('</style>', start)
css = html[start:end]
a = css.index('.receipt-tests{')
b = css.index('.receipt-copy{', a)
css = css[:a] + """.receipt-tests,.receipt-totals{width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0;margin:4px 0 0;color:#000;background:#fff;font-variant-numeric:tabular-nums}
.receipt-totals{margin-top:6px}
.receipt-serial{width:28px}
.receipt-amount{width:35%}
.receipt-tests :is(th,td),.receipt-totals :is(th,td){border:1px solid #000;background:#fff;color:#000;padding:4px 5px;text-align:left;vertical-align:middle;line-height:1.28;overflow-wrap:anywhere;font-size:12.5px}
.receipt-tests th{font-size:12px;font-weight:700}
.receipt-tests :is(th,td):first-child{text-align:center;padding-inline:1px}
.receipt-tests :is(th,td):last-child,.receipt-totals td{text-align:right}
.receipt-tests td:last-child{font-size:13px}
.receipt-totals th{font-weight:400}
.receipt-totals tr:first-child th,.receipt-totals .receipt-balance th{font-weight:700}
.receipt-totals strong{font-size:13.5px;font-weight:700}
body[data-paper="58"] .receipt-serial{width:23px}
body[data-paper="58"] .receipt-amount{width:43%}
body[data-paper="58"] .receipt-tests :is(th,td),body[data-paper="58"] .receipt-totals :is(th,td){padding:3px}
body[data-paper="58"] .receipt-tests :is(th,td):first-child{padding-inline:1px}
body[data-paper="58"] .receipt-totals th{font-size:12px}
""" + css[b:]
html = html[:start] + css + html[end:]

assert html.count("const VERSION='10.4.26';") == 2
html = html.replace("const VERSION='10.4.26';", "const VERSION='10.4.27';")
html = once(html, "['10.4.26','Current release','Classic receipt totals without a billing box'],",
            "['10.4.27','Current release','White receipt tables with optional discount and balance rows'],\n  ['10.4.26','23 Dec 2026','Classic receipt totals without a billing box'],")
html = once(html, ",\n  ['10.4.22','07 Dec 2026','Balanced sidebar and live weather feed']", '')
out = html.encode('utf-8')
Path('/tmp/MediLabX-10.4.27-QA.html').write_bytes(out)
print('Staged 10.4.27', len(out), hashlib.sha256(out).hexdigest())
