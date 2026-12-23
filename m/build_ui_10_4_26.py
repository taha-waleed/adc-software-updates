"""Reinstate the compact, unboxed thermal totals while preserving the 10.4.25 print bridge."""
from pathlib import Path
import hashlib

root = Path(__file__).resolve().parents[1]
base = (root / 'medilabx-ui-10.4.25/MediLabX.html').read_bytes()
assert hashlib.sha256(base).hexdigest() == '0c3087634c0238c2da7e54c542d40702c2b3b79736ee8016067d2741783f8679'
html = base.decode('utf-8')

def replace_once(text, old, new):
    assert text.count(old) == 1, old[:90]
    return text.replace(old, new, 1)

start = html.index('<style>', html.index('async function showReceipt(p){'))
end = html.index('</style>', start)
css = html[start:end]
a = css.index('.receipt-totals{')
b = css.index('.receipt-copy{', a)
css = css[:a] + """.receipt-totals{border-bottom:1px dashed #000;padding-bottom:5px;margin-top:7px;font-variant-numeric:tabular-nums}
.receipt-totals>div{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin:4px 0;break-inside:avoid}
.receipt-totals>div span{font-size:12.5px;font-weight:400;min-width:0;overflow-wrap:anywhere}
.receipt-totals>div strong{font-size:13.5px;line-height:1.3;font-weight:700;text-align:right;font-family:Arial,"Liberation Sans",Helvetica,sans-serif;flex:0 0 auto;max-width:70%;overflow-wrap:anywhere}
""" + css[b:]
css = replace_once(css, 'body[data-paper="58"] .receipt-totals>div span,body[data-paper="58"] .receipt-totals>div strong{padding:4px 3px}\n', '')
css = replace_once(css, 'margin:5px 0 8px;border-top:1px solid #000;border-bottom:1px solid #000', 'margin:5px 0;border-top:1px dashed #000;border-bottom:1px dashed #000')
html = html[:start] + css + html[end:]

assert html.count("const VERSION='10.4.25';") == 2
html = html.replace("const VERSION='10.4.25';", "const VERSION='10.4.26';")
html = replace_once(html, "['10.4.25','Current release','Clear thermal receipts and separate-copy printing'],",
                    "['10.4.26','Current release','Classic receipt totals without a billing box'],\n  ['10.4.25','23 Dec 2026','Clear thermal receipts and separate-copy printing'],")
html = replace_once(html, ",\n  ['10.4.21','07 Dec 2026','Adaptive typography, visible icons and consistent settings']", '')
data = html.encode('utf-8')
Path('/tmp/MediLabX-10.4.26-QA.html').write_bytes(data)
print('Staged 10.4.26', len(data), hashlib.sha256(data).hexdigest())
