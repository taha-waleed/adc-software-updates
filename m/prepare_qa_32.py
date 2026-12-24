"""Adapt the previous full regression scripts to the new design tokens and output path."""
from pathlib import Path
import re
src=Path(__file__).resolve().parent
target='/tmp/MediLabX-10.4.32-QA.html'
colors={
'33, 52, 78':'77, 48, 59','231, 239, 251':'243, 230, 233',
'24, 38, 56':'57, 43, 51','249, 251, 254':'251, 248, 244',
'238, 245, 255':'247, 238, 233','24, 44, 69':'48, 30, 36',
'138, 186, 255':'240, 174, 174','36, 91, 158':'123, 37, 63',
'81, 216, 255':'255, 209, 152'}
for name in ['qa','qa_desktop','qa_weather','qa_expenses','qa_access','qa_receipts','qa_letters','qa_buttons']:
    n={'qa_access':29,'qa_receipts':28,'qa_letters':31,'qa_buttons':30}.get(name,24)
    code=(src/f'{name}_10_4_{n}.cjs').read_text().replace(f'/tmp/MediLabX-10.4.{n}-QA.html',target)
    if name=='qa':
        code=code.replace("['v10.4.24','v10.4.23','v10.4.22','v10.4.21','v10.4.20']","['v10.4.32','v10.4.31','v10.4.30','v10.4.29','v10.4.28']")
        code=code.replace("Samsung Sans preferred","DM Sans preferred").replace("includes('Samsung Sans')","startsWith('\"DM Sans\"')")
    if name in ['qa','qa_desktop']:
        for old,new in colors.items():code=code.replace('rgb('+old+')','rgb('+new+')')
    if name=='qa_receipts':
        code=code.replace("assert.equal(m.size,'13px');","assert.equal(m.size,'14.5px');assert.equal(await p.locator('.receipt-meta>div:nth-child(2) strong').first().evaluate(e=>getComputedStyle(e).fontSize),'13px');")
        for page,needle in [('p','await p.setContent(markup);'),('native',"await native.selectOption('#receiptPrinter','Legacy');"),('old',"await old.selectOption('#receiptMethod','direct');")]:
            assert code.count(needle)==1
            click=f"await {page}.locator('#receiptSettingsToggle').click();"
            code=code.replace(needle,needle+click if page=='p' else click+needle)
    if name=='qa_buttons':
        code=code.replace('rgb(23, 61, 103)','rgb(123, 37, 63)').replace("'rgb(255, 255, 255)','rgb(32, 55, 80)'","'rgb(255, 253, 251)','rgb(48, 30, 36)'").replace('rgb(245, 249, 255)','rgb(132, 52, 74)')
        marker='  const pages=await p.locator'
        code=code.replace(marker,(src/'qa_burgundy_32.cjs').read_text()+'\n'+marker)
    (src/f'{name}_10_4_32.cjs').write_text(code)

