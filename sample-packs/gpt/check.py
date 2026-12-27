"""python sample-packs/gpt/check.py .gp-review-xxxx (Playwright + Chromium)"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,sys
root=Path(sys.argv[1]).resolve()
rows=json.loads((root/'catalog.json').read_text())
assert len(set(r['id'] for r in rows))==13
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--disable-gpu'])
 page=b.new_page(reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 for width,height in [(1440,900),(390,844),(320,720),(768,1024)]:
  page.set_viewport_size(dict(width=width,height=height))
  for r in rows:
   path=root/'preview'/r['preview']
   page.goto(path.as_uri())
   page.evaluate("async()=>{await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))}")
   page.wait_for_timeout(60)
   result=page.evaluate(r"""()=>{const q=s=>document.querySelector(s), a=q('[data-ask]'),bad=[...document.links].filter(l=>!l.hash||!document.getElementById(l.hash.slice(1))).map(l=>l.href)
   return [document.documentElement.scrollWidth-innerWidth,document.querySelectorAll('h1').length,bad.length,q('button[type=submit]').disabled,q('form').dataset.lead,q('h1').getBoundingClientRect().top>=q('header').getBoundingClientRect().bottom-1,!!a, /\{[a-zA-Z]+[}|]/.test(document.body.innerText)]}""")
   if result[:6]!=[0,1,0,True,'',True] or result[7]:errors.append((r['id'],width,result))
   if width in (390,1440):
    name='pc' if width==1440 else 'mobile'
    page.screenshot(path=str(path.parent/(name+'.jpg')),quality=82)
    dest=root/"templates"/r["id"]/"preview"/(name+".jpg")
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_bytes((path.parent/(name+".jpg")).read_bytes())
   if result[6]:
    ok=page.evaluate("""()=>{const a=document.querySelector('[data-ask]');a.click();return [...document.querySelectorAll('input[name=item]:checked')].some(i=>i.value==a.dataset.ask)}""")
    if not ok:errors.append((r['id'],width,'selection'))
   elif not page.locator('input[name=item]').count():errors.append((r['id'],width,'no inquiry options'))
 b.close()
print('52 views checked',errors)
assert not errors
