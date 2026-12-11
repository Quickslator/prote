import asyncio, pathlib
from playwright.async_api import async_playwright
root=pathlib.Path(__file__).resolve().parent.parent
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1400,'height':800}, accept_downloads=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script('delete window.showSaveFilePicker; delete window.showOpenFilePicker')
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto((root/'dist/index.html').as_uri())
        for f in ['sample.odt','sample.xliff','sample.idml']:
            await pg.set_input_files('#fileInput', str(root/'test'/f)); await pg.wait_for_function(f"document.title.startsWith('{f}')")
            await pg.click('#sureBtn')
            async with pg.expect_download() as dl: await pg.click('#saveBtn')
            d=await dl.value; out='/tmp/fmt/ui_'+d.suggested_filename; await d.save_as(out); print(f,'->',d.suggested_filename)
        print('ERR',errs); await b.close()
asyncio.run(main())
