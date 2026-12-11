import asyncio, pathlib
from playwright.async_api import async_playwright
root=pathlib.Path('/home/claude/prote')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1500,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept('Mon BD') if d.type=='prompt' else d.accept()))
        await pg.goto((root/'dist/Prote.html').as_uri())
        await pg.set_input_files('#fileInput', str(root/'test/in3.docx')); await pg.wait_for_selector('.mk')
        await pg.click('#allBtn'); print(await pg.inner_text('#pp0'))
        await pg.click('#settingsBtn'); await pg.select_option('#presetSel','BD')
        await pg.click('#pSaveAs'); await pg.click('#pDef')
        await pg.select_option('#presetSel','Roman (Imprimerie nationale)'); await pg.click('#pDel')
        await pg.select_option('#presetSel','BD'); await pg.click('#pDel')
        print([await o.inner_text() for o in await pg.query_selector_all('#presetSel option')], 'del disabled:', await pg.is_disabled('#pDel'))
        await pg.reload(); print('après rechargement:', await pg.eval_on_selector('#presetTop','e=>e.value'))
        print('ERR',errs); await b.close()
asyncio.run(main())
