# 링크 클릭부터 지급까지 실제 화면으로 한 바퀴. 먼저 qa/sales-server.mjs 를 로컬 시험 DB로 띄운다.
# TEST_CHROME=/usr/bin/google-chrome SALES_SQL="psql -h /tmp -p 5499 -d gp_sales_flow" python3 qa/sales-flow.py
import os,json,subprocess,shlex,io
from playwright.sync_api import sync_playwright
RULE=json.loads(os.getenv('SALES_RULE','{"low":30,"high":40,"upto":5,"again":10,"days":30}'))
def sql(q):
 r=subprocess.run(shlex.split(os.environ['SALES_SQL'])+['-qAt','-v','ON_ERROR_STOP=1'],input=q,text=True,capture_output=True)
 assert r.returncode==0,r.stderr
 return r.stdout.strip()
def points(price,rate,cost=0):return (price-cost)*10*rate//1100
def order(no,email,price,day,more='{}'):sql(f"select t.put(t.ord('{no}',(select id from gp.members where email='{email}'),{price},'{day}','{more}'))")
U='https://gujopick.com';errors=[];shots=os.getenv('SHOTS')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['TEST_CHROME'],args=['--no-sandbox','--no-proxy-server','--ignore-certificate-errors','--host-resolver-rules=MAP gujopick.com:443 127.0.0.1:8443, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
 def person(w=390,h=850):
  c=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=True,locale='ko-KR',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) AppleWebKit/605.1.15 KAKAOTALK 11.0');p=c.new_page();p.set_default_timeout(6000);p.on('pageerror',lambda e:errors.append(str(e)));return p
 call='async([u,b])=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});return r.json()}'
 post=lambda p,u,body:p.evaluate(call,[u,body])
 snap=lambda p,n:shots and p.screenshot(path=f'{shots}/{n}.png',full_page=True)
 fits=lambda p,n:(lambda w:(_ for _ in ()).throw(AssertionError(f'{n} 가로 넘침 {w}')) if w>0 else None)(p.evaluate('document.documentElement.scrollWidth-innerWidth'))
 def fill(p,**v):
  for k,x in v.items():
   e=p.locator(f'dialog [name={k}]')
   if isinstance(x,bool):e.set_checked(x)
   elif e.evaluate('e=>e.tagName')=='SELECT':e.select_option(x)
   else:e.fill(str(x))
  p.locator('dialog button.p').click();p.locator('dialog').wait_for(state='hidden')
 # 대표: 인센티브율 등록, 링크 발급, 직원 코드
 boss=person(1200,900);token='b'*64
 sql(f"insert into gp.members(email,name,shop,owner) values('boss@t.kr','대표','구조픽',true);insert into gp.sessions select extensions.digest('{token}','sha256'),id,now()+interval '1 day' from gp.members where owner")
 boss.context.add_cookies([dict(name='__Host-gp',value=token,domain='gujopick.com',path='/',secure=True,httpOnly=True)])
 boss.goto(U+'/sales.html');boss.click('[data-tab=rule]');boss.click('#set');fill(boss,**RULE,vat=True,reason='첫 등록')
 boss.click('[data-tab=staff]');boss.click('[data-s="7127:link"]');fill(boss)
 code=sql("select code from gp.sales_link where lead is null and active");issued=post(boss,'/api/tm',{'op':'issue','p':{}})['code']
 # 직원: 발급 코드로 비밀번호 설정 후 실적 화면
 staff=person();staff.goto(U+'/sales.html');staff.get_by_text('직원 로그인').wait_for();snap(staff,'0-login')
 post(staff,'/api/tm',{'op':'activate','p':{'id':'7127','code':issued,'password':'only-for-local-test'}});post(staff,'/api/tm',{'op':'logout','p':{}})
 staff.fill('[name=id]','7127');staff.fill('[name=password]','only-for-local-test');staff.click('form .p');staff.get_by_text('나의 영업 링크').wait_for()
 assert code in staff.inner_text('main')
 # 고객 1: 링크 → 메인 → 나중에 이메일 가입. 유입표는 스크립트가 읽을 수 없다.
 c1=person();c1.goto(U+'/r/'+code+'-m');assert c1.url==U+'/';jar=[c for c in c1.context.cookies() if c['name']=='__Host-gpsale'];assert len(jar)==1 and jar[0]['httpOnly'] and jar[0]['secure'] and 'gpsale' not in c1.evaluate('document.cookie')
 for _ in range(3):c1.goto(U+'/r/'+code)
 reg=lambda p,e,ph,shop:post(p,'/api/account',{'op':'register','p':{'email':e,'password':'customer-pass','name':shop+' 사장','phone':ph,'shopName':shop,'gpSale':'x'}})
 assert 'error' not in reg(c1,'a@t.kr','010-2000-0001','온빵집');assert not [c for c in c1.context.cookies() if c['name']=='__Host-gpsale'],'쓴 유입표는 지운다'
 # 고객 2: 카카오 로그인에 다녀와서 가입
 c2=person();c2.goto(U+'/r/'+code);state=post(c2,'/api/kakao',{'intent':'login'})['url'].split('state=')[1]
 c2.goto(U+'/api/kakao?code=ok&state='+state);assert 'kakao=signup' in c2.url,c2.url
 assert post(c2,'/api/kakao',{'intent':'signup','name':'카카오 사장','phone':'01020000002','shopName':'달빛미용실','discoverySource':'지인 추천','agree':True}).get('success')
 # 고객 3: 비회원 신청 후 다른 기기에서 가입하고 접수번호로 연결
 c3=person();c3.goto(U+'/r/'+code+'-q');no=post(c3,'/api/account',{'op':'submit','p':{'name':'비회원','phone':'01020000003','shop':'숲펜션','services':['homepage']}})['receipt']
 c4=person();c4.goto(U+'/');reg(c4,'c@t.kr','01020000003','숲펜션');post(c4,'/api/account',{'op':'claimApplication','p':{'code':no}})
 # 링크 없이 가입, 이미 가입한 회원이 링크로 로그인
 c5=person();c5.goto(U+'/');reg(c5,'d@t.kr','01020000004','자연유입');c6=person();c6.goto(U+'/r/'+code,referer='https://m.blog.naver.com/shop/1?q=secret');post(c6,'/api/account',{'op':'login','p':{'email':'d@t.kr','password':'customer-pass'}})
 got=sql("select string_agg(m.shop||':'||o.via||':'||o.state,',' order by o.at) from gp.sales_owner o join gp.members m on m.id=o.member");assert got=='온빵집:link:active,달빛미용실:link:active,숲펜션:request:active',got
 # 유입 경로: 보낼 곳 글자, 앱 이름, 유입 사이트. 주소의 나머지는 남기지 않는다
 assert sql("select string_agg(m.shop||':'||o.source,',' order by o.at) from gp.sales_owner o join gp.members m on m.id=o.member")=='온빵집:sms,달빛미용실:kakao,숲펜션:qr'
 assert sql("select string_agg(source||clicks,',' order by source) from gp.sales_visit")=='blog1,kakao1,qr1,sms1' and sql("select host from gp.sales_click where source='blog'")=='blog.naver.com'
 assert sql("select sum(clicks) from gp.sales_visit")=='4','같은 사람의 반복 클릭은 하루 한 번'
 # 결제: 지난달 신규 2건(하나는 외주 상품), 이번 달 재구매
 order('PJ-A','a@t.kr',99000,'2026-12-10T03:00:00Z');order('PJ-C','c@t.kr',550000,'2026-12-11T03:00:00Z','{"service":"영상"}');order('PJ-A2','a@t.kr',200000,'2026-12-21T03:00:00Z');order('PJ-D','d@t.kr',99000,'2026-12-21T03:00:00Z')
 staff.reload();staff.get_by_text('적립을 기다리는 결제 1건').wait_for();fits(staff,'직원 첫 화면');snap(staff,'1-home')
 first,again=points(99000,RULE['low']),points(200000,RULE['again']);assert f'{again:,}P' in staff.inner_text('.hero .sum').replace('\n','')
 staff.click('[data-tab=ledger]');staff.click('[data-range=all]');staff.get_by_text(f'+{first:,}P').wait_for();body=staff.inner_text('main');assert f'+{again:,}P' in body and '자연유입' not in body;fits(staff,'적립 내역');snap(staff,'2-ledger')
 staff.click('[data-tab=people]');staff.get_by_text('달빛미용실').first.wait_for();assert '자연유입' not in staff.inner_text('main');fits(staff,'고객');snap(staff,'3-people')
 staff.click('[data-who]');staff.locator('dialog',has_text='유입 경로').wait_for();snap(staff,'3-person');staff.click('dialog [data-x]');staff.locator('dialog').wait_for(state='hidden')
 staff.click('[data-tab=source]');staff.click('[data-range=all]');staff.get_by_text('어디에서 들어왔나').wait_for();body=staff.inner_text('main');assert all(x in body for x in ['문자','카카오톡','QR·명함','블로그','blog.naver.com','온빵집']) and 'secret' not in body,body;staff.wait_for_timeout(200);fits(staff,'유입 경로');snap(staff,'3-source')
 staff.click('[data-tab=home]');staff.click('[data-way=blog]');assert code+'-b' in staff.inner_text('.url');staff.click('[data-qr]');staff.locator('dialog img').wait_for();staff.click('dialog [data-x]');staff.locator('dialog').wait_for(state='hidden')
 # 직원이 직접 요청을 만들어도 거부
 assert post(staff,'/api/tm',{'op':'sales.sources','p':{'staff':'x'}})['rows'] and post(c1,'/api/tm',{'op':'sales.sources','p':{}}).get('auth') is False
 for op,p in [('policy',{'low':99,'high':99,'upto':0,'again':99,'vat':False,'days':30}),('adjust',{'staff':'7127','points':999999}),('assign',{'member':sql("select id from gp.members where email='d@t.kr'"),'staff':'7127'}),('pay',{'id':1,'amount':1}),('members',{'q':'자연'})]:
  assert post(staff,'/api/tm',{'op':'sales.'+op,'p':{**p,'reason':'몰래'}}).get('error')=='권한이 없습니다.',op
 assert 'staff' not in post(staff,'/api/tm',{'op':'sales.me','p':{'staff':'x'}}) and post(c1,'/api/tm',{'op':'sales.me','p':{}}).get('auth') is False
 assert staff.evaluate('(async()=>(await fetch("/api/tm",{method:"POST",headers:{"Content-Type":"text/plain"},body:"{}"})).status)()')==403
 # 대표: 외주비 확인 → 정산서 → 확정 → 나눠서 지급
 boss.reload();boss.click('[data-tab=todo]');snap(boss,'4-todo');boss.get_by_text('외주비 입력하고 적립').click();fill(boss,cost=220000,reason='촬영 외주')
 boss.click('[data-tab=pay]');boss.click('#close');boss.get_by_text('정산서 1장을 만들었습니다').wait_for()
 gross=first+points(550000,RULE['low'],220000);tax=gross*3//1000*10;net=gross-tax-tax//100*10
 assert f'{net:,}원' in boss.inner_text('main'),(net,boss.inner_text('main'))
 boss.click('[data-p$=":confirm"]');fill(boss);boss.click('[data-p$=":pay"]');fill(boss,amount=10000,reason='1차 이체');boss.click('[data-p$=":pay"]');fill(boss,reason='2차 이체');boss.locator('.tag.d',has_text='지급 완료').wait_for();snap(boss,'5-pay')
 # 지급한 뒤 환불: 이번 달에서 차감
 order('PJ-A','a@t.kr',99000,'2026-12-10T03:00:00Z','{"refundHistory":[{"date":"2026-12-28T00:00:00Z","amount":99000}]}')
 staff.reload();staff.locator('.hero .sum',has_text=f'{again-first:,}P').wait_for();staff.click('[data-tab=sheets]');staff.click('[data-sheet]');staff.get_by_text('인센티브 정산명세서').wait_for();assert f'{net:,}원' in staff.inner_text('main');fits(staff,'명세서');snap(staff,'6-sheet')
 import openpyxl
 with staff.expect_download() as d:staff.click('#xl')
 rows=list(openpyxl.load_workbook(io.BytesIO(open(d.value.path(),'rb').read())).active.values);assert rows[0][0]=='적립 일시' and rows[-1][7]==net,rows[-1]
 if shots:boss.goto(U+'/sales.html');boss.click('[data-tab=pay]');boss.click('[data-sheet]');boss.get_by_text('인센티브 정산명세서').wait_for();boss.pdf(path=shots+'/sheet.pdf',format='A4')
 boss.goto(U+'/sales.html')
 for t in ['staff','source','rule']:boss.click(f'[data-tab={t}]');boss.wait_for_timeout(700);snap(boss,'7-'+t)
 boss.click('[data-seg=log]');boss.wait_for_timeout(150);snap(boss,'7-log')
 boss.click('[data-tab=staff]');boss.click('[data-s="7127:send"]');boss.locator('dialog [data-way]').first.wait_for();boss.wait_for_timeout(400);snap(boss,'7-send');boss.click('dialog [data-x]');boss.locator('dialog').wait_for(state='hidden')
 boss.click('[data-s="7127:menu"]');boss.get_by_text('포인트 조정').click();fill(boss,points=1000,reason='시험 조정')
 boss.click('[data-s="7127:view"]')
 for k in ['source','who','ledger']:boss.click(f'[data-seg={k}]');boss.wait_for_timeout(250);snap(boss,'8-'+k)
 boss.click('#back')
 boss.set_viewport_size({'width':390,'height':850})
 for t in ['todo','staff','source','pay','rule']:boss.click(f'[data-tab={t}]');boss.wait_for_timeout(150);fits(boss,'대표 '+t)
 assert not errors,errors;print('PASS 링크, 가입, 카카오, 비회원, 적립, 권한, 정산, 지급, 환불, 엑셀')
