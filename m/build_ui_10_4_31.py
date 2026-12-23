"""Receipt-only change. No screen theme, data, login or transport changes."""
from pathlib import Path
from base64 import b64decode
from hashlib import sha256

src=Path(__file__).resolve().parent
raw=(src.parent/'medilabx-ui-10.4.30/MediLabX.html').read_bytes()
assert sha256(raw).hexdigest()=='e6145d5c343b936ecfa098dfb5536ebb8d9d4a32c43d5ec200371b5052e4fe06'
s=base=raw.decode()
def once(old,new):
    global s
    assert s.count(old)==1,old
    s=s.replace(old,new)
font=''.join((src/'name-letters-31.woff.b64').read_text().split())
assert sha256(b64decode(font,validate=True)).hexdigest()=='3cef009442c5a0b659324bb64d31ec26ecf8a78d3024cee562a6dd8f1985a4ae'
assert 'body' not in font
# One text node per name (no casing, transliteration or per-letter HTML).
once('<span>Name</span><strong>'+'$'+"{esc(p.name||'')}</strong>",'<span>Name</span><strong class="receipt-name">'+'$'+"{esc(p.name||'')}</strong>")
row='.receipt-meta strong{font-size:13px;font-weight:700;line-height:1.32;overflow-wrap:anywhere}'
once(row,row+'''
@font-face{font-family:"MLX Receipt Latin";font-style:normal;font-weight:700;font-display:block;src:url("data:font/woff;base64,'''+font+'''") format("woff");unicode-range:U+0049,U+0069,U+006C}
.receipt-meta strong.receipt-name,.test-letters{font:700 14.5px/1.35 "MLX Receipt Latin",Arial,"Liberation Sans",Helvetica,sans-serif;letter-spacing:.2px;font-kerning:none;font-variant-ligatures:none;overflow-wrap:anywhere;text-transform:none}
.test-letters{margin-top:5px;white-space:pre-wrap}''')
once('<div class="test-digits">0123456789</div>','<div class="test-digits">0123456789</div><div class="test-letters">i    I    l     iIl</div>')
once('mount.append(t);document.body.append(mount);\n  try{\n   await document.fonts.ready;', '''mount.append(t);document.body.append(mount);
  try{
   await document.fonts.load('700 14.5px "MLX Receipt Latin"','iIl');
   await document.fonts.ready;''')
assert base[base.index('   const rect=t.getBoundingClientRect();',base.index('async function showReceipt(p){')):base.index('function showDetail(p)')]==s[s.index('   const rect=t.getBoundingClientRect();',s.index('async function showReceipt(p){')):s.index('function showDetail(p)')]
assert s.count("const VERSION='10.4.30';")==2
s=s.replace("const VERSION='10.4.30';","const VERSION='10.4.31';")
old="['10.4.30','Current release','Consistent taskbar and action buttons'],"
once(old,"['10.4.31','Current release','Clearer patient names on thermal receipts'],\n  "+old.replace('Current release','23 Dec 2026'))
once(",\n  ['10.4.26','23 Dec 2026','Classic receipt totals without a billing box']","")
out=s.encode()
Path('/tmp/MediLabX-10.4.31-QA.html').write_bytes(out)
print('Staged 10.4.31',len(out),sha256(out).hexdigest())
