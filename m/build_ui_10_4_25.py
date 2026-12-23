#!/usr/bin/env python3
from pathlib import Path
import hashlib
ROOT=Path(__file__).resolve().parents[1]
data=(ROOT/'medilabx-ui-10.4.24/MediLabX.html').read_bytes()
assert hashlib.sha256(data).hexdigest()=='79ed2483b8c0e79da3b654b44d0a78afc89b75745008e2a500227fc264ce3253'
s=data.decode('utf-8')
assert s.count("const VERSION='10.4.24';")==2
s=s.replace("const VERSION='10.4.24';","const VERSION='10.4.25';")
old="['10.4.24','Current release','Compact navigation and logical amount colors'],"
assert s.count(old)==1
s=s.replace(old,"['10.4.25','Current release','Clear thermal receipts and separate-copy printing'],\n  ['10.4.24','09 Dec 2026','Compact navigation and logical amount colors'],")
s=s.replace(",\n  ['10.4.20','07 Dec 2026','Now Brief theme, Studio and Privacy Screen controls']","")
# Scope replacement to showReceipt only. Never edit DB logic, reports, QR payload or calculations.
a=s.index('async function showReceipt(p){')
b=s.index('\nfunction showDetail(p)',a)
old=s[a:b]
style=(ROOT/'m/receipt-10.4.25.css').read_text().strip()
script=(ROOT/'m/receipt-10.4.25-preview.js').read_text().strip()
assert all(x not in style+script for x in ['`','${','</script>'])
c=old.index('<style>')+len('<style>')
d=old.index('</style>',c)
new=old[:c]+'\n'+style+'\n '+old[d:]
oldnav='<nav class="receipt-actions"><button onclick="printCopies(\'patient\')">Print Patient Copy</button><button onclick="printCopies(\'centre\')">Print Centre Copy</button><button onclick="printCopies(\'both\')">Print Both (2 Copies)</button></nav>'
nav='<nav class="receipt-actions"><button data-print-copy="patient">Print Patient Copy</button><button data-print-copy="centre">Print Centre Copy</button><button data-print-copy="both">Print Both (2 Copies)</button><label id="receiptPrinterLabel" hidden>Printer <select id="receiptPrinter"></select></label><label>Paper <select id="receiptPaper"><option value="80">80 mm</option><option value="58">58 mm</option></select></label><div id="receiptStatus" class="receipt-status" role="status" aria-live="polite"></div></nav>'
assert new.count(oldnav)==1
new=new.replace(oldnav,nav)
new=new.replace('<meta charset="utf-8"><title>Receipt','<meta charset="utf-8"><meta name="medilab-native-receipt" content="1"><title>Receipt',1)
c=new.index('<script>function printCopies')
d=new.index('</scr`+`ipt>',c)
new=new[:c]+'<script>\n'+script+'\n'+new[d:]
s=s[:a]+new+s[b:]
out=Path('/tmp/MediLabX-10.4.25-QA.html')
out.write_bytes(s.encode('utf-8'))
print('STAGING HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
