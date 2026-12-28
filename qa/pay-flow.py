# 신청 → 카드 결제 → 자동결제 → 대표의 카드 취소를 화면으로 확인한다. 먼저 qa/pay-server.mjs 를 띄운다.
import os,uuid
from playwright.sync_api import sync_playwright
U='https://gujopick.test:8444';shots=os.getenv('SHOTS');errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['TEST_CHROME'],args=['--no-sandbox','--no-proxy-server','--ignore-certificate-errors','--host-resolver-rules=MAP gujopick.test:8444 127.0.0.1:8444, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
 def person(email,w=390,h=844):
  c=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=True,locale='ko-KR');p=c.new_page();p.set_default_timeout(7000);p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
  p.goto(U+'/checkout.html');post(p,'/api/studio',op='register',email=email,password='only-for-test',shopName='온빵집');return p
 call='async([u,b])=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});return r.json()}'
 post=lambda p,u,**k:p.evaluate(call,[u,k])
 def act(p,action,id=None,**k):
  rows=post(p,'/api/projects',action='list')['rows'];v=next((x['version'] for x in rows if x['receipt']==id),None)
  r=post(p,'/api/projects',action=action,id=id,version=v,token=str(uuid.uuid4()),**k);assert 'error' not in r,(action,r);return r['id']
 def snap(p,n):
  assert p.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,n+' 가로 넘침'
  if shots:p.screenshot(path=f'{shots}/{n}.png',full_page=True)
 me=person('shop@example.invalid');boss=person('boss@example.invalid',1280,900)
 # 홈페이지 주문: 동의 없이는 결제할 수 없고, 창을 닫거나 거절되면 결제되지 않는다
 o=act(me,'create',service='메뉴 사진',shop='온빵집',note='신청합니다',consent=True);act(boss,'quote',o,price=99000,limit=1,note='작업 범위와 환불 조건 안내');act(me,'accept',o,price=99000,consent=True,signer='홍길동')
 me.goto(U+'/projects.html');me.get_by_text('카드로 결제하기').click();me.get_by_role('heading',name='결제하기').wait_for();snap(me,'p1-order')
 me.click('[data-pay]');me.locator('#err',has_text='동의').wait_for()
 for word,msg in [('창 닫기로 시험','창을 닫았습니다'),('카드 거절로 시험','결제되지 않았습니다')]:
  me.check('[data-agree]');me.click('[data-pay]');me.get_by_text('모의 결제창').wait_for();snap(me,'p2-window');me.get_by_text(word).click();me.locator('.bad',has_text=msg).wait_for()
 snap(me,'p3-fail');me.check('[data-agree]');me.click('[data-pay]');me.get_by_role('button',name='결제하기').click();me.get_by_text('결제가 끝났어요').wait_for();snap(me,'p4-done')
 me.reload();me.get_by_text('결제가 끝났어요').wait_for();rows=post(me,'/api/projects',action='list')['rows'];assert rows[0]['status']=='제작 중' and 'oid' not in rows[0]['card']
 # 월 관리 자동결제
 today=me.evaluate('new Date(Date.now()+32400000).toISOString().slice(0,10)');act(boss,'plan',o,price=19900,until=today)
 me.goto(U+'/projects.html');me.get_by_text('카드 자동결제 등록').click();me.get_by_role('heading',name='월 관리 자동결제').wait_for();snap(me,'p5-plan');me.check('[data-agree]');me.click('[data-pay]');me.get_by_text('카드 등록하기').click();me.get_by_text('자동결제 이용 중').wait_for();snap(me,'p6-auto');assert '19,900원' in me.inner_text('.pay')
 # 대표 화면: 카드 취소
 act(me,'dispute',o,price=99000,note='취소 부탁드립니다')
 boss.goto(U+'/projects.html');boss.locator('[data-cardback="99000"]').first.wait_for();snap(boss,'p7-boss');boss.locator('[data-cardback="99000"]').first.click();boss.wait_for_timeout(1500);assert '카드 결제를 취소했습니다.' in boss.inner_text('#msg'),boss.inner_text('#msg')
 assert post(me,'/api/projects',action='list')['rows'][0]['status']=='취소됨'
 # 남의 주문
 you=person('other@example.invalid');assert post(you,'/api/pay',op='view',id=o).get('error') and post(you,'/api/pay',op='start',id=o,what='pay',agree=True).get('error') and post(you,'/api/pay',op='refund',id=o,amount=99000).get('error')=='대표 전용입니다.'
 # 사진 크레딧
 g=post(me,'/api/studio',op='buy',plan='pack10',key=str(uuid.uuid4()))['receipt'];me.goto(U+'/menu-photo.html#/my');me.get_by_text('카드로 결제').first.click();me.get_by_role('heading',name='결제하기').wait_for();me.get_by_text('계좌이체로 할게요').click();snap(me,'p8-credit');me.check('[data-agree]');me.click('[data-pay]');me.get_by_role('button',name='결제하기').click();me.get_by_text('결제가 끝났어요').wait_for()
 assert post(me,'/api/studio',op='state')['credits']==10
 assert not errors,errors;print('PASS 카드 결제 화면')
