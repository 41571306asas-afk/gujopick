# 견본 고르기 화면에 쓰는 작은 그림. 시험 서버(4300)가 켜져 있어야 한다. 사용: python3 originals/thumbs.py [견본 id …]
import asyncio,io,json,os,sys
from playwright.async_api import async_playwright
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__));ids=sys.argv[1:] or [f[:-5] for f in os.listdir(R+'/dist') if f[0]!='_' and not f.startswith('pension')]
async def go():
 async with async_playwright() as p:
  b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
  for id in ids:
   for name,w,h,out in (('',1280,960,(880,660)),('-m',390,780,(260,520))):
    pg=await b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce',device_scale_factor=1);await pg.goto('http://localhost:4300/t/'+id);await pg.wait_for_timeout(2500);s=await pg.screenshot();Image.open(io.BytesIO(s)).convert('RGB').resize(out,Image.LANCZOS).save(f'{R}/thumbs/{id}{name}.webp','WEBP',quality=80);await pg.close()
  await b.close()
asyncio.run(go())
