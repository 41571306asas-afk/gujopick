# 결제 디자인마다 로그인 단추가 다른 단추와 겹치지 않는지 본다. python3 qa/member-bar.py http://localhost:4173 [디자인,...]
import asyncio,sys,json,os
from playwright.async_api import async_playwright
B=sys.argv[1];OUT=os.environ.get('SHOTS','/tmp/w');more=sys.argv[2] if len(sys.argv)>2 else '';bad=[]
HIT="""()=>{const h=document.querySelector('#gp-mem'),q=h.shadowRoot.querySelector('button').getBoundingClientRect(),out=[];for(const e of document.querySelectorAll('a,button,input,select,[role=button]')){let p=e,f=0;for(;p;p=p.parentElement){const s=getComputedStyle(p);if(s.position==='fixed'){f=1;break}}if(!f)continue;const s=getComputedStyle(e),r=e.getBoundingClientRect();if(!r.width||s.visibility==='hidden'||s.pointerEvents==='none'||!e.checkVisibility?.({opacityProperty:true,visibilityProperty:true}))continue;if(r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top)out.push((e.textContent||e.getAttribute('aria-label')||e.tagName).trim().slice(0,20))}return [out,Math.round(q.left),Math.round(innerHeight-q.bottom),q.top>=0&&q.right<=innerWidth]}"""
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();c=await b.new_context();S=json.loads(await(await c.request.get(B+'/qa/shops?more='+more)).text())
  for W,H in((390,844),(1366,860)):
   for id,x in S.items():
    if os.environ.get('ONLY') and os.environ['ONLY'] not in id:continue
    c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600);g=await c.new_page()
    try:
     await g.goto(B+'/site/'+x['key'],wait_until='domcontentloaded');await g.wait_for_timeout(2600);a=await g.evaluate(HIT);await g.mouse.wheel(0,H*1.5);await g.wait_for_timeout(2000);z=await g.evaluate(HIT);n=id.replace(':','_').replace('@','');await g.screenshot(path=f'{OUT}/bar-{W}-{n}.png');v=not a[0] and not z[0] and a[3]
     if not v:bad.append((W,id,a,z))
     print('PASS' if v else 'FAIL',W,id,a[1:3],a[0],z[0])
    except Exception as e:bad.append((W,id,str(e)[:80]));print('FAIL',W,id,str(e)[:120])
    await c.close()
  await b.close()
 print('실패',len(bad));sys.exit(1 if bad else 0)
asyncio.run(main())
