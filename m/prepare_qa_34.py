"""Run prior platform and print checks on the 10.4.34 candidate."""
from pathlib import Path
import runpy
p=Path(__file__).resolve().parent
runpy.run_path(str(p/'prepare_qa_33.py'))
for n in ['qa','qa_desktop','qa_weather','qa_expenses','qa_access','qa_receipts','qa_letters','qa_buttons','qa_shortcuts']:
 suffix='33' if n=='qa_shortcuts' else '10_4_33'
 code=(p/f'{n}_{suffix}.cjs').read_text()
 code=code.replace('/tmp/MediLabX-10.4.33-QA.html','/tmp/MediLabX-10.4.34-QA.html')
 if n=='qa':
  code=code.replace("['v10.4.33','v10.4.32','v10.4.31','v10.4.30','v10.4.29']","['v10.4.34','v10.4.33','v10.4.32','v10.4.31','v10.4.30']")
 if n=='qa_shortcuts':
  code=code.replace("version:'10.4.34'","version:'10.4.35'")
 (p/f'{n}_{suffix[:-2]}34.cjs').write_text(code)
