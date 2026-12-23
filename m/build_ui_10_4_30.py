"""Style the existing desktop actions without re-creating controls or changing handlers."""
import hashlib
from pathlib import Path
import re

src = Path(__file__).resolve().parent
raw = (src.parent/'medilabx-ui-10.4.29/MediLabX.html').read_bytes()
assert hashlib.sha256(raw).hexdigest() == '7d674cc458ac992c90c516a76af378636b0db01d7ae6bc4b6eaf439e8978544a'
base = raw.decode('utf-8')
css = (src/'buttons-10.4.30.css').read_text()
assert '</style' not in css.lower() and css.count('{') == css.count('}')
assert base.count('<head><style id="mlx10424-css">') == 1
html = base.replace('<head><style id="mlx10424-css">', '<head><style id="mlx-buttons-10430">\n'+css+'</style>\n<style id="mlx10424-css">')
# Some Windows font sets and Linux fallback fonts cannot draw the wide plus glyph.
# Use a small decorative icon inside each original button. It cannot intercept a click.
plus = '<svg class="mlx30-icon" aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 2v12M2 8h12"/></svg>'
html,n = re.subn(r'(<button\b[^>]*>)＋ ',lambda m:m[1]+plus+' ',html)
assert n == 8
# Replace the remaining text glyphs in table actions using the same stroke
# weight. Existing labels and the accessible name on the edit button remain.
icons = {
 '✎': 'M2 11l-.5 3.5L5 14 14 5a1.6 1.6 0 0 0 0-2l-1-1a1.6 1.6 0 0 0-2 0L2 11ZM9 4l3 3',
 '⌫': 'M2 4h12M6 4V2h4v2M4 4l.6 10h6.8L12 4M7 7v4M9 7v4',
 'ℹ': 'M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8 7.5v3M8 5v.2',
 '✆': 'M14 7.5a6 6 0 0 1-8.6 5.4L2 14l.9-3.3A6 6 0 1 1 14 7.5ZM5.5 5c0 2.5 2.5 5 5 5',
}
for glyph,path in icons.items():
    icon=plus.replace('M8 2v12M2 8h12',path).replace('1.7','1.45')
    html,count=re.subn(r'(<button\b[^>]*>)'+re.escape(glyph),lambda m:m[1]+icon,html)
    assert count == (3 if glyph=='✎' else 1),glyph
old = "['10.4.29','Current release','Staff sign-in and collapsible print settings'],"
last = ",\n  ['10.4.25','23 Dec 2026','Clear thermal receipts and separate-copy printing']"
assert html.count(old)==html.count(last)==1 and html.count("const VERSION='10.4.29';")==2
html=html.replace("const VERSION='10.4.29';","const VERSION='10.4.30';")
html=html.replace(old, "['10.4.30','Current release','Consistent taskbar and action buttons'],\n  "+old.replace('Current release','23 Dec 2026')).replace(last,'')
def receipt(s):
    return s[s.index('async function showReceipt(p){'):s.index('function showDetail(p)',s.index('async function showReceipt(p){'))]
assert receipt(base) == receipt(html)
assert re.findall('<button[^>]*>',base) == re.findall('<button[^>]*>',html)
out = html.encode('utf-8')
Path('/tmp/MediLabX-10.4.30-QA.html').write_bytes(out)
print('Staged 10.4.30',len(out),hashlib.sha256(out).hexdigest())
