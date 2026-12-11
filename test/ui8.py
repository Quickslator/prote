import asyncio, pathlib
from playwright.async_api import async_playwright
root=pathlib.Path(__file__).resolve().parent.parent
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1400,'height':800}, accept_downloads=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto((root/'dist/index.html').as_uri())
        await pg.click('#menuBtn'); await pg.screenshot(path='/tmp/m1.png')
        await pg.click('[data-m=about]'); await pg.screenshot(path='/tmp/m2.png'); await pg.click('#aboutModal [data-close]')
        await pg.click('#menuBtn'); await pg.click('[data-m=update]'); await pg.wait_for_timeout(2500); print(await pg.inner_text('#updBody'))
        print('ERR',errs); await b.close()
asyncio.run(main())
