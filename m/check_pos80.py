"""Read back the exact one-bit data used for each synthetic Windows spool job."""
from pathlib import Path
from PIL import Image, ImageOps
import zxingcpp
for k in ['patient','centre','test']:
    raw = Path('/tmp/medilab28-'+k+'.bits').read_bytes()
    assert len(raw)%64==0
    img = ImageOps.invert(Image.frombytes('1', (512,len(raw)//64),raw).convert('L'))
    assert .005 < img.histogram()[0]/(img.width*img.height) < .5
    img.save('/tmp/medilab28-dots-'+k+'.png')
    ids=[b.text for b in zxingcpp.read_barcodes(img)]
    assert ids==(['MEDILAB|AH-1003'] if k=='patient' else []),ids
    print('PASS raster',k,img.size,'black pixels',img.histogram()[0],'codes',len(ids))
for size in ('58','80'):
    img=Image.open('/tmp/medilab28-legacy-patient-'+size+'.png').convert('L')
    assert 'MEDILAB|AH-1003' in [b.text for b in zxingcpp.read_barcodes(img)]
    print('PASS legacy',size,'QR')
