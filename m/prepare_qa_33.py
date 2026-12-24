"""Adapt the previous full regression scripts to the new design tokens and output path."""
from pathlib import Path
import re
src=Path(__file__).resolve().parent
target='/tmp/MediLabX-10.4.33-QA.html'
colors={'249, 251, 254':'248, 250, 252','138, 186, 255':'160, 206, 255','36, 91, 158':'23, 61, 103','81, 216, 255':'255, 209, 152'}
for name in ['qa','qa_desktop','qa_weather','qa_expenses','qa_access','qa_receipts','qa_letters','qa_buttons']:
    n={'qa_access':29,'qa_receipts':28,'qa_letters':31,'qa_buttons':30}.get(name,24)
    code=(src/f'{name}_10_4_{n}.cjs').read_text().replace(f'/tmp/MediLabX-10.4.{n}-QA.html',target)
    if name=='qa':
        code=code.replace("['v10.4.24','v10.4.23','v10.4.22','v10.4.21','v10.4.20']","['v10.4.33','v10.4.32','v10.4.31','v10.4.30','v10.4.29']")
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
        code=code.replace('rgb(32, 55, 80)','rgb(24, 44, 69)').replace('rgb(245, 249, 255)','rgb(44, 76, 113)')
        marker='  const pages=await p.locator'
        code=code.replace(marker,(src/'qa_pulse_33.cjs').read_text()+'\n'+marker)
    (src/f'{name}_10_4_33.cjs').write_text(code)

