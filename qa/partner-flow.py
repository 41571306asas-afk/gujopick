# 파트너 등록부터 세무 자료까지 실제 화면으로 한 바퀴. 먼저 qa/sales-server.mjs 를 로컬 시험 DB(db/partners.sql 까지 적용)로 띄운다.
# TEST_CHROME=/usr/bin/google-chrome SALES_SQL="psql -h /tmp -p 5499 -d gp_partner_flow" python3 qa/partner-flow.py
import os,json,subprocess,shlex,io,datetime
import openpyxl
from playwright.sync_api import sync_playwright
def sql(q):
 r=subprocess.run(shlex.split(os.environ['SALES_SQL'])+['-qAt','-v','ON_ERROR_STOP=1'],input=q,text=True,capture_output=True);assert r.returncode==0,r.stderr;return r.stdout.strip()
def order(no,email,price,day,way='sample',site='ST-none',**more):
 # 운영과 같은 길: 입금 확인된 주문이 저장되면 DB가 바로 적립한다
 x=json.dumps({'way':way,**({'hub':'HB-'+no} if way=='hub' else {'site':site}),**more},ensure_ascii=False);sql(f"select t.put(t.ord('{no}',(select id from gp.members where email='{email}'),{price},'{day}','{x}')||jsonb_build_object('shop',(select shop from gp.members where email='{email}')))")
U='https://gujopick.com';errors=[];shots=os.getenv('SHOTS');won=lambda n:f'{n:,}원'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['TEST_CHROME'],args=['--no-sandbox','--no-proxy-server','--ignore-certificate-errors','--host-resolver-rules=MAP gujopick.com:443 127.0.0.1:8443, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
 def person(w=390,h=844):
  c=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=True,locale='ko-KR',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) AppleWebKit/605.1.15 Version/20.0 Mobile Safari/604.1');p=c.new_page();p.set_default_timeout(7000);p.on('pageerror',lambda e:errors.append(str(e)));return p
 post=lambda p,u,body:p.evaluate('async([u,b])=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});return r.json()}',[u,body])
 snap=lambda p,n:shots and p.screenshot(path=f'{shots}/{n}.png',full_page=True)
 def fits(p,n):w=p.evaluate('document.documentElement.scrollWidth-innerWidth');assert w<=0,f'{n} 가로 넘침 {w}'
 reg=lambda p,e,ph,shop:post(p,'/api/account',{'op':'register','p':{'email':e,'password':'customer-pass','name':shop+' 사장','phone':ph,'shopName':shop}})
 def ok(p):p.locator('#dlg button.p').click();p.locator('#dlg').wait_for(state='hidden')
 boss=person(1200,900);token='b'*64
 sql(f"insert into gp.members(email,name,shop,owner) values('boss@t.kr','대표','구조픽',true);insert into gp.sessions select extensions.digest('{token}','sha256'),id,now()+interval '1 day' from gp.members where owner")
 boss.context.add_cookies([dict(name='__Host-gp',value=token,domain='gujopick.com',path='/',secure=True,httpOnly=True)])

 # 1. 등록: 로그인 전 안내 → 빈 칸 막기 → 신청 → 확인 중
 p=person();p.goto(U+'/partner/my');p.get_by_text('파트너로 로그인해 주세요').wait_for();fits(p,'로그인 안내');snap(p,'1-guest')
 assert p.locator('[data-login]').first.get_attribute('href')=='/#/login'
 assert 'error' not in reg(p,'pa@t.kr','010-1111-2222','김파트');p.reload();p.get_by_role('heading',name='파트너 등록').wait_for();fits(p,'등록');snap(p,'2-form')
 p.fill('[name=name]','김파트');p.select_option('[name=bank]','국민은행');p.fill('[name=holder]','김파트');p.fill('[name=account]','12');p.check('[name=agree]');p.click('form .btn[type=submit]');p.get_by_text('계좌번호, 예금주를 확인해').wait_for()
 p.check('[name=kind][value=biz]');assert p.locator('[name=bizNo]').is_visible() and '세금계산서' in p.inner_text('#why');p.check('[name=kind][value=person]');assert not p.locator('[name=bizNo]').is_visible() and '2.2%' in p.inner_text('#why')
 p.fill('[name=account]','123-456-789012');p.click('form .btn[type=submit]');p.get_by_text('확인하고 있어요').wait_for();assert '••••••••9012' in p.inner_text('main');fits(p,'확인 중');snap(p,'3-wait')
 # 2. 대표 승인. 메뉴에 할 일 수가 보인다
 boss.goto(U+'/sales.html#partner');boss.get_by_text('등록 신청 1건').wait_for();assert '123456789012' in boss.inner_text('main');assert boss.locator('[data-tab=partner] em').first.inner_text()=='1';snap(boss,'4-boss-wait')
 boss.click('[data-a^="on:"]');ok(boss);boss.get_by_text('파트너 1명').wait_for()
 p.reload();p.locator('.url').wait_for();link=p.input_value('.url');code=link.split('/r/')[1];assert len(code)==8;fits(p,'빈 첫 화면');snap(p,'5-empty')
 p.click('[data-qr]');p.locator('#dlg img').wait_for();p.click('#dlg [data-close]')
 # 3. 손님: 링크 → 가입 → 결제. 이미 회원인 사람, 링크 없이 온 사람은 적립되지 않는다
 def shopper(i,via=True):
  c=person();c.goto(U+('/r/'+code if via else '/'));assert 'error' not in reg(c,f'c{i}@t.kr',f'0102000{i:04d}',f'손님{i}');return c
 old=person();old.goto(U+'/');reg(old,'old@t.kr','01030000001','먼저회원');old.goto(U+'/r/'+code);post(old,'/api/account',{'op':'login','p':{'email':'old@t.kr','password':'customer-pass'}})
 natural=shopper(900,False)
 for i in range(1,11):shopper(i)
 now=datetime.datetime.fromisoformat(sql("select to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD')"));start=(now.replace(day=20) if now.day>=20 else (now.replace(day=1)-datetime.timedelta(days=1)).replace(day=20));start=max(start,now-datetime.timedelta(days=3)) # 승인한 날부터 적립
 day=sql("select to_char(now() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')")
 order('N1','c1@t.kr',99000,day);p.reload();p.get_by_text('이번 정산 1건').wait_for();body=p.inner_text('main');assert won(29700) in body and won(-640) in body and '29,060' in p.inner_text('.sum'),body
 order('N2','c2@t.kr',199000,day,'url');order('N3','c3@t.kr',990000,day,'hub');order('N4','old@t.kr',99000,day);order('N5','c900@t.kr',99000,day)
 p.reload();p.get_by_text('이번 정산 3건').wait_for();gross=29700+59700+297000;tax=gross*2//1000*10;net=gross-tax-tax//100*10;assert f'{net:,}' in p.inner_text('.sum'),(net,p.inner_text('.sum'));body=p.inner_text('main');assert '웹플랫폼' in body and '먼저회원' not in body and '손**' in body and '손님3' not in body;snap(p,'6-three')
 # 4. 만들어서 넘긴 홈페이지: 링크 없이 가입한 사장님이 결제해도 적립된다
 pid=sql("select id from gp.members where email='pa@t.kr'")
 sql(f"""select public.gp_studio_live_store('read')""")
 owner=person();owner.goto(U+'/');reg(owner,'given@t.kr','01040000001','넘긴가게')
 order('SITE1','given@t.kr',0,None,**{'from':{'uid':pid}}) if False else sql(f"insert into public.gp_studio_live_rows(category,identity_key,body) values('orders','SITE1',jsonb_build_object('receipt','SITE1','from',jsonb_build_object('uid','{pid}')))")
 order('N6','given@t.kr',99000,day,site='SITE1');p.reload();p.get_by_text('이번 정산 4건').wait_for();assert '넘긴가게' in p.inner_text('main') and '넘긴 홈페이지' in p.inner_text('main')
 # 5. 10건이 되면 첫 건부터 40%
 for i in range(4,10):order(f'M{i}',f'c{i}@t.kr',99000,day)
 p.reload();p.get_by_text('이번 정산 10건').wait_for();gross=8*39600+79600+396000;tax=gross*2//1000*10;net=gross-tax-tax//100*10;assert f'{net:,}' in p.inner_text('.sum'),(net,p.inner_text('.sum'));assert '모든 건을 40%' in p.inner_text('main');fits(p,'10건');snap(p,'7-ten')
 # 환불로 9건이 되면 모두 30%
 order('M9','c9@t.kr',99000,day,refundHistory=[{'date':day,'amount':99000}]);p.reload();p.get_by_text('이번 정산 9건').wait_for();gross=7*29700+59700+297000;tax=gross*2//1000*10;net=gross-tax-tax//100*10;assert f'{net:,}' in p.inner_text('.sum'),(net,p.inner_text('.sum'));assert '환불됨' in p.inner_text('main');snap(p,'8-refund')
 boss.goto(U+'/sales.html#partner');boss.reload();boss.get_by_text('파트너 1명').wait_for();assert f'{net:,}' in boss.inner_text('main');snap(boss,'9-boss')
 boss.click('[data-p2]');boss.locator('[data-o]').first.wait_for();assert boss.locator('[data-o]').count()==10 and '넘긴가게' in boss.inner_text('main');snap(boss,'9-boss-one');boss.click('[data-seg=info]');boss.get_by_text('세율 바꾸기').wait_for();boss.click('#back');boss.get_by_text('파트너 1명').wait_for()
 # 직원용 화면에는 파트너가 섞이지 않는다
 me=post(boss,'/api/tm',{'op':'sales.me','p':{}});assert not [s for s in me['staff'] if s['id'].startswith('P')] and not [s for s in me['statements'] if str(s['staff']).startswith('P')] and 'partnerTodo' in me
 # 6. 정산일이 되면 정산서가 저절로 만들어진다(기록 날짜를 한 달 당겨 확인)
 sql("set session_replication_role=replica;update gp.sales_ledger set period=(period-interval '1 month')::date,at=at-interval '1 month';set session_replication_role=default;select gp.sales_close()")
 rate=3 if sql('select min(period) from gp.sales_statement')<'2027' else 2;tax=gross*rate//1000*10;net=gross-tax-tax//100*10 # 2026년 정산일은 3%, 2027년부터 2%
 p.reload();p.locator('[data-st]').first.wait_for();body=p.inner_text('main');assert won(net) in body and '정산 예정' in body;p.click('[data-st]');p.locator('#dlg[open]').wait_for();assert won(-tax) in p.inner_text('#dlg');snap(p,'10-sheet');p.click('#dlg [data-close]')
 boss.reload();boss.get_by_text('보냈어요').first.wait_for();snap(boss,'11-due');boss.locator('[data-s2^="items:"]').first.click();boss.locator('#dlg[open]').wait_for();assert '손님1' in boss.inner_text('#dlg');boss.click('#dlg [data-x]')
 boss.locator('[data-s2^="paid:"]').click();boss.locator('#dlg[open]').wait_for();snap(boss,'12-paid-ask');ok(boss);boss.get_by_text('보낸 정산').wait_for();boss.locator('.card',has_text='세무 자료').locator('button').first.wait_for()
 p.reload();p.get_by_text('에 보냈어요').wait_for();assert won(net) in p.inner_text('.info')
 # 7. 세무 자료
 with boss.expect_download() as d:boss.locator('[data-x^="month:"]').first.click()
 f=d.value;assert f.suggested_filename.endswith('.xlsx'),f.suggested_filename;wb=openpyxl.load_workbook(io.BytesIO(open(f.path(),'rb').read()));ws=wb['개인 (원천징수)'];r=[c.value for c in ws[2]];assert r[0]=='김파트' and r[5]==gross and r[6]==tax and r[7]==tax//100*10 and r[9]==net,r
 assert not r[1];boss.wait_for_timeout(300);snap(boss,'13-tax');fits(boss,'대표')
 with boss.expect_download() as d:boss.locator('[data-x^="year:"]').first.click()
 # 8. 권한: 파트너가 대표 기능을 부르거나 남의 정산서를 볼 수 없다
 for op,q in [('board',{}),('tax',{'month':day[:7]}),('book',{'month':day[:7]}),('on',{'staff':'P0001'}),('percent',{'staff':'P0001','percent':'2'}),('paid',{'id':1})]:assert post(p,'/api/tm',{'op':'sales.partner.'+op,'p':q}).get('error'),op
 assert post(old,'/api/tm',{'op':'sales.partner.sheet','p':{'id':1}}).get('error') and post(old,'/api/tm',{'op':'sales.partner.me','p':{}})['partner'] is None and 'uid' not in post(old,'/api/tm',{'op':'sales.partner.me','p':{}})
 for op in ['ledger','members','policy']:assert post(p,'/api/tm',{'op':'sales.'+op,'p':{}}).get('auth') is False or post(p,'/api/tm',{'op':'sales.'+op,'p':{}}).get('error'),op
 # 9. 종료하면 링크가 꺼지고 쌓인 기록은 남는다
 boss.click('[data-p2]');boss.click('[data-seg=info]');boss.click('[data-k=off]');boss.locator('#dlg button.p').wait_for();ok(boss);p.reload();p.get_by_text('파트너 활동이 끝나').wait_for();fits(p,'종료');snap(p,'14-off')
 boss.set_viewport_size({'width':390,'height':844});boss.goto(U+'/sales.html#partner');boss.reload();boss.get_by_text('파트너 1명').wait_for();fits(boss,'대표 휴대폰');snap(boss,'15-boss-m')
 assert not errors,errors;print('PASS 파트너 등록, 승인, 링크, 넘긴 홈페이지, 10건 40%, 환불, 정산서, 지급, 세무 자료, 권한, 종료')
