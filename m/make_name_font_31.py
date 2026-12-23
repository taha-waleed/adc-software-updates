"""Optional font source for the receipt. Run with fontTools to rebuild the inline WOFF."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from io import BytesIO
from pathlib import Path
from base64 import b64encode
from textwrap import fill
from hashlib import sha256

fb=FontBuilder(1000,isTTF=True)
order=['.notdef','I','i','l']
fb.setupGlyphOrder(order)
fb.setupCharacterMap({ord(x):x for x in order[1:]})
def glyph(*contours):
    p=TTGlyphPen(None)
    for c in contours:
        p.moveTo(c[0])
        for pt in c[1:]:
            if len(pt)==4:
                p.qCurveTo(pt[:2],pt[2:])
            else:
                p.lineTo(pt)
        p.closePath()
    return p.glyph()
# Match an Arial-like bold body with an enlarged dot and 132-unit air gap,
# two wide bars for upper-case I, and a short curved exit for lower-case L.
fb.setupGlyf({
    '.notdef':glyph(),
    'i':glyph([(85,0),(85,515),(234,515),(234,0)],
              [(72,675),(72,647,101,647),(218,647),(247,647,247,675),(247,781),(247,810,218,810),(101,810),(72,810,72,781)]),
    'I':glyph([(44,0),(44,124),(199,124),(199,593),(44,593),(44,717),(505,717),(505,593),(350,593),(350,124),(505,124),(505,0)]),
    'l':glyph([(75,745),(225,745),(225,198),(225,123,292,123),(348,123),(348,1),(280,-6),(75,-6,75,183)]),
})
fb.setupHorizontalMetrics({'.notdef':(520,0),'i':(319,72),'I':(549,44),'l':(387,75)})
fb.setupHorizontalHeader(ascent=910,descent=-215)
fb.setupNameTable({'familyName':'MLX Receipt Latin','styleName':'Bold','uniqueFontIdentifier':'MLXReceiptLatin-Bold-1.0','fullName':'MLX Receipt Latin Bold','psName':'MLXReceiptLatin-Bold','version':'Version 1.0'})
fb.setupOS2(sTypoAscender=910,sTypoDescender=-215,sTypoLineGap=0,usWinAscent=910,usWinDescent=215,usWeightClass=700,sCapHeight=717,sxHeight=515,fsSelection=32)
fb.setupPost()
fb.font['head'].created=fb.font['head'].modified=3817756800
fb.font['head'].macStyle=1
fb.font.recalcTimestamp=False
fb.font.flavor='woff'
buf=BytesIO()
fb.font.save(buf)
data=b64encode(buf.getvalue()).decode()
print(sha256(buf.getvalue()).hexdigest())
Path(__file__).with_name('name-letters-31.woff.b64').write_text(fill(data,100)+'\n')
