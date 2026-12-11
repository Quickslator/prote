import asyncio, pathlib
from playwright.async_api import async_playwright
root=pathlib.Path('/home/claude/prote')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1300,'height':500})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script('delete window.showOpenFilePicker')
        await pg.goto((root/'dist/index.html').as_uri())
        await pg.set_input_files('#fileInput', str(root/'test/sp.txt')); await pg.wait_for_selector('.para')
        await pg.click('#showSp'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(root/'test/sp.png'), clip={'x':0,'y':0,'width':1300,'height':220})
        print(errs); await b.close()
asyncio.run(main())
