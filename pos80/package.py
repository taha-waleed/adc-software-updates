"""Stage a self-contained, versioned upgrade, also usable with the original shell."""
from pathlib import Path
from hashlib import sha256
import sys
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
old = root / 'native-print'
src = root / 'pos80'
exe = Path(sys.argv[1])
assert exe.name == 'MediLabX.Pos80.10.4.28.exe'
target = Path(sys.argv[2])
target.mkdir(parents=True, exist_ok=True)
folder = 'MediLab_X_POS80_10.4.28'
hash_exe = sha256(exe.read_bytes()).hexdigest()
paths = {
 'original-print-handler.txt': old/'original-print-handler.txt',
 'previous-print-handler.txt': old/'native-print-handler.js',
 'receipt-print-preload.js': old/'receipt-print-preload.js',
 'native-print-handler.js': src/'native-print-handler.js',
 'patch.js': src/'patch.js',
 'README.txt': src/'README.txt',
 '1_CHECK.cmd':old/'1_CHECK.cmd',
 '2_FIX_POS80.cmd':src/'2_FIX_POS80.cmd',
 '3_UNDO_PRINT_PATCH.cmd':old/'3_UNDO_PRINT_PATCH.cmd',
 'Pos80.cs':src/'Pos80.cs',
}
staging=target/folder
staging.mkdir()
(staging/exe.name).write_bytes(exe.read_bytes())
for name,path in paths.items():
    text=path.read_text(encoding='utf-8')
    if name in ('patch.js','native-print-handler.js'):
        assert text.count('__POS80_DIGEST__')==1
        text=text.replace('__POS80_DIGEST__',hash_exe)
    if name.endswith('.cmd'): text=text.replace('\n','\r\n')
    (staging/name).write_bytes(text.encode('utf-8'))
archive=target/(folder+'.zip')
with ZipFile(archive,'w',ZIP_DEFLATED) as out:
    for p in sorted(staging.iterdir()):
        out.write(p,folder+'/'+p.name)
with ZipFile(archive) as checked:
    assert checked.testzip() is None
    for p in staging.iterdir(): assert checked.read(folder+'/'+p.name)==p.read_bytes()
digest=sha256(archive.read_bytes()).hexdigest()
(target/(folder+'.zip.sha256')).write_bytes((digest+'  '+archive.name+'\n').encode('ascii'))
print('Windows package SHA-256',digest)
