import asyncio, pathlib
from playwright.async_api import async_playwright
root=pathlib.Path('/home/claude/prote')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1400,'height':900}, accept_downloads=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto((root/'dist/Prote.html').as_uri())
        await pg.set_input_files('#fileInput', str(root/'test/in.docx'))
        await pg.wait_for_selector('.para')
        print(await pg.inner_text('#stats'))
        await pg.screenshot(path=str(root/'test/shot1.png'))
        await pg.click('.ed >> nth=0')
        print(await pg.inner_text('#stats'))
        async with pg.expect_download() as d:
            await pg.click('#saveBtn')
        dl=await d.value; await dl.save_as(str(root/'test/ui_out.docx')); print(dl.suggested_filename)
        # BD preset
        await pg.select_option('#presetSel','BD')
        await pg.wait_for_timeout(800)
        print(await pg.inner_text('#stats'))
        await pg.screenshot(path=str(root/'test/shot2.png'))
        print('ERR',errs)
        await b.close()
asyncio.run(main())
