"""Regression checks for customer-managed catalogues under guest trial sandbox."""
from pathlib import Path
import uuid
exec(Path(__file__).with_name('self.py').read_text().split('with sync_playwright()')[0])
def guest(t,industry,items,n):
 profile=dict(template=t,shop='시안시험',industry=industry,representative='검증',registration=str(1111100000+n),phone='01000000000',items=items)
 r=call('customer',dict(action='selfPublish',profile=profile,consent=True,token=str(uuid.uuid4())))
 assert r['status']==200,r
 key=call('customer',dict(action='list'))['d']['rows'][0]['trial']['key']
 v=b.new_page(viewport={'width':1280,'height':850},reduced_motion='reduce')
 v.set_default_timeout(12000)
 v.context.route('**/*',lambda r:route(r,'anonymous'))
 v.on('pageerror',lambda e:errors.append(str(e)))
 v.goto('https://desk.local/api/projects?trial='+key,wait_until='domcontentloaded')
 return v
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').getenv('TEST_CHROME','/tmp/chromium'),args=['--no-sandbox','--disable-webgl'])
 e=page('customer',390)
 e.set_default_timeout(15000)
 f=e.locator('[data-action=selfPublish]')
 f.locator('xpath=..').locator('summary').click()
 f.locator('select[name=template]').select_option('wear-knit')
 f.locator('[data-lines] summary').click()
 for i,x in enumerate(['니트','80000','부드러운 니트','상의','S,M','화이트,블랙','10']):
  f.locator('[data-col="'+str(i)+'"]').first.fill(x)
 items=f.locator('[name=items]').input_value()
 assert '화이트,블랙 | 10' in items,items
 e.close()
 v=guest('wear-knit','의류',items,1)
 v.wait_for_function('globalThis.READY===1')
 assert v.evaluate('STORE.items[0].zs.join()')=='S,M'
 assert v.evaluate('STORE.items[0].v.length')==2
 assert '72,000' in v.locator('#shop').inner_text()
 v.close();print('PASS clothing')
 v=guest('pension-01','펜션','숲 | 180000 | 독채 | 220000 | 2 | 4 | 15000',2)
 v.evaluate("""()=>{for(const [id,val] of Object.entries({checkin:'2027-05-01',checkout:'2027-05-04',guests:3})){const x=document.getElementById(id);x.value=val;x.dispatchEvent(new Event('change',{bubbles:true}))}}""")
 v.wait_for_function("document.querySelector('#gpContact output').textContent.includes('625,000')")
 v.fill('#guests','5')
 v.wait_for_function("document.querySelector('#gpContact output').textContent.includes('최대 4명')")
 v.close();print('PASS guest fee, weekend, occupancy')
 v=guest('car','중고차','세단 | 36000000 | 점검 | 세단 | 2024 | 3000km | 전기 | 81,82,83,84,85',3)
 v.wait_for_timeout(900)
 v.get_by_text('상세 · 진단 보기',exact=True).first.click()
 v.get_by_text('36개월',exact=True).first.click()
 assert '1,000,000원' in v.locator('body').inner_text()
 assert '81점' in v.locator('body').inner_text()
 v.close();print('PASS car')
 b.close();node.terminate()
 assert not errors,errors
