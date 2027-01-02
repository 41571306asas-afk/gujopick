"""파트너, 가게 사장님, 가게 손님, 구조픽 네 사람의 입장에서 처음부터 끝까지. qa/whole-server.mjs 를 로컬 시험 DB(db/partners.sql 까지 적용)로 띄운 뒤 실행한다.
TEST_CHROME=/usr/bin/google-chrome SALES_SQL="psql -h /tmp -p 5499 -d gp_whole" python3 qa/whole-flow.py"""
import os,json,subprocess,shlex,io,uuid
import openpyxl
from playwright.sync_api import sync_playwright
def sql(q):
 r=subprocess.run(shlex.split(os.environ['SALES_SQL'])+['-qAt','-v','ON_ERROR_STOP=1'],input=q,text=True,capture_output=True);assert r.returncode==0,r.stderr;return r.stdout.strip()
U='https://gujo.me';shots=os.getenv('SHOTS');bad=[];errors=[];won=lambda n:f'{n:,}원'
def ok(who,what,v,more=''):
 print(('PASS ' if v else 'FAIL ')+who+' · '+what+('' if v else ' → '+str(more)[:600]),flush=True);v or bad.append(who+' · '+what)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['TEST_CHROME'],args=['--no-sandbox','--no-proxy-server','--ignore-certificate-errors','--host-resolver-rules=MAP gujo.me:443 127.0.0.1:8443, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
 def person(w=390,h=844,phone=True):
  c=b.new_context(viewport={'width':w,'height':h},ignore_https_errors=True,locale='ko-KR',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) AppleWebKit/605.1.15 Version/20.0 Mobile Safari/604.1' if phone else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36',permissions=['clipboard-read','clipboard-write']);p=c.new_page();p.set_default_timeout(9000);p.on('pageerror',lambda e:errors.append(p.url+' '+str(e)[:200]));return p
 post=lambda p,u,body:p.evaluate('async([u,b])=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});const t=await r.text();try{return {...JSON.parse(t),_:r.status}}catch{return {_:r.status,text:t.slice(0,300)}}}',[u,body])
 snap=lambda p,n:shots and p.screenshot(path=f'{shots}/{n}.png',full_page=True)
 fits=lambda p:p.evaluate('document.documentElement.scrollWidth-innerWidth')<=0
 reg=lambda p,e,ph,shop:post(p,'/api/account',{'op':'register','p':{'email':e,'password':'customer-pass','name':shop+' 사장','phone':ph,'shopName':shop}})
 pr=lambda p,action,**k:post(p,'/api/projects',{'action':action,**k})
 dlg=lambda p:(p.locator('#dlg button.p').click(),p.locator('#dlg').wait_for(state='hidden'))
 def make(p,shop,tpl='mall',ind='카페',way='sample',reg='0000000000'):
  s=pr(p,'site.create',way=way,asis=True,template=tpl,industry=ind,info={'shop':shop,'owner':shop+' 사장','registration':reg,'phone':'0200000000','address':'서울 중구 세종대로 110','hours':'매일 10시'});assert s.get('id'),s;return s['id']
 def publish(p,i,act='site.publish'):
  o=pr(p,'site.open',id=i);r=pr(p,act,id=i,rev=o['rev'],consent=True,facts=True,prices=True);assert r.get('order'),r;return r['order']
 def accept(p,receipt):
  r=next(x for x in pr(p,'list')['rows'] if x['receipt']==receipt);return pr(p,'accept',token=str(uuid.uuid4()),id=receipt,version=r['version'],price=r['quote']['price'],signer='시험 사장',consent=True)
 def paid(p,receipt,note):
  r=next(x for x in pr(p,'list')['rows'] if x['receipt']==receipt);return pr(p,'paid',token=str(uuid.uuid4()),id=receipt,version=r['version'],price=r['quote']['price'],note=note)

 boss=person(1200,900,False);token='b'*64
 sql(f"insert into gp.members(email,name,shop,owner) values('boss@t.kr','대표','구조픽',true);insert into gp.sessions select extensions.digest('{token}','sha256'),id,now()+interval '1 day' from gp.members where owner")
 boss.context.add_cookies([dict(name='__Host-gp',value=token,domain='gujo.me',path='/',secure=True,httpOnly=True)])

 # ── 파트너: 모집 화면 → 등록 → 승인 ─────────────────────────
 P=person();P.goto(U+'/partner');ok('파트너','모집 화면에 상품별 금액과 등록 단추','396,000원' in P.inner_text('main') and P.locator('a[href="/partner/my"]').count()>0 and fits(P))
 P.click('#join a.btn[href="/partner/my"]');P.get_by_text('파트너로 로그인해 주세요').wait_for();ok('파트너','로그인하지 않으면 로그인 안내',True)
 reg(P,'pa@t.kr','010-1111-2222','김파트');P.goto(U+'/maker.html#/sites');P.wait_for_timeout(900);site=make(P,'넘긴세탁','spin','세탁소');P.goto(U+'/maker.html#/new');P.goto(U+'/maker.html#/sites');P.wait_for_selector('.sites li')
 ok('파트너','승인 전에는 넘기기 단추가 없음',P.locator('[data-give]').count()==0 and pr(P,'site.give',id=site)['_']==403)
 P.goto(U+'/partner/my');P.get_by_role('heading',name='파트너 등록').wait_for();P.fill('[name=name]','김파트');P.select_option('[name=bank]','국민은행');P.fill('[name=holder]','김파트');P.fill('[name=account]','123-456-789012');P.check('[name=agree]');P.click('form .btn[type=submit]');P.get_by_text('확인하고 있어요').wait_for();ok('파트너','등록하면 확인 중 화면',fits(P))
 mail=post(P,'/qa/mail',{});ok('구조픽','등록 신청이 오면 메일로 알림','파트너 등록 신청' in json.dumps(P.evaluate('fetch("/qa/mail").then(r=>r.json())'),ensure_ascii=False))
 boss.goto(U+'/sales.html#partner');boss.get_by_text('등록 신청 1건').wait_for();boss.click('[data-a^="on:"]');dlg(boss);boss.get_by_text('파트너 1명').wait_for();ok('구조픽','승인하면 목록에 나타남',True)
 outbox=lambda:json.dumps(P.evaluate('fetch("/qa/mail").then(r=>r.json())'),ensure_ascii=False);ok('파트너','승인되면 메일이 옴','파트너 등록이 끝났습니다' in outbox() and 'pa@t.kr' in outbox(),outbox())
 P.reload();P.locator('.url').wait_for();link=U+'/r/'+P.input_value('.url').split('/r/')[1];code=link.split('/r/')[1];ok('파트너','승인되면 전용 링크',len(code)==8)
 P.goto(U+'/maker.html#/new');P.goto(U+'/maker.html#/sites');P.wait_for_selector('.sites li');P.wait_for_selector('[data-give]');ok('파트너','승인되면 넘기기 단추와 적립 화면 링크',P.locator('a[href="/partner/my"]').count()==1);snap(P,'w1-sites')

 P.goto(U+'/#/mypage');P.reload();P.wait_for_timeout(2500);t=P.evaluate("document.querySelector('gp-my')?.shadowRoot?.textContent||''");ok('파트너','마이페이지에 파트너 적립과 정산','파트너 적립과 정산' in t,t[-400:])
 P.goto(U+'/maker.html#/new');P.goto(U+'/maker.html#/sites');P.wait_for_selector('[data-give]')
 # ── 사장님 1: 만들어 준 홈페이지를 받아 결제 ─────────────────
 P.click('[data-give]');P.wait_for_selector('dialog .gv');P.click('[data-make]');P.wait_for_selector('.gv-u input');gl=P.input_value('.gv-u input');ok('파트너','넘기는 링크가 나옴','#/take/' in gl,gl);P.click('dialog [data-close]')
 A=person();A.goto(gl);A.wait_for_selector('.gv-p h1');ok('사장님','받기 전에 무엇인지 보임','넘긴세탁' in A.inner_text('main') and fits(A));snap(A,'w2-take')
 reg(A,'a@t.kr','010-2000-0001','넘긴세탁');A.reload();A.wait_for_selector('[data-take]');A.click('[data-take]');A.locator('dialog button',has_text='받').last.click();A.wait_for_timeout(1500)
 L=pr(A,'site.list');ok('사장님','받으면 내 홈페이지가 됨',[s['id'] for s in L['sites']]==[site],L);ok('파트너','넘긴 뒤에는 열 수 없음',pr(P,'site.open',id=site)['_']==404)
 o=publish(A,site);ok('사장님','무료로 공개됨',o['open'] and not o['paid'],o)
 R=post(boss,'/api/tm',{'op':'sales.partner.report','p':{}});mine=[x for x in R['orders'] if x['receipt']==o['receipt']];ok('구조픽','결제 전 주문이 보고서에 "무료 공개 중"으로 보임',len(mine)==1 and mine[0]['label']=='무료 공개 중' and mine[0]['staff']=='P0001' and mine[0]['given'],mine)
 # ── 가게 손님: 공개된 홈페이지를 열고 문의를 남긴다 ───────────
 G=person();r=G.goto(U+'/site/'+o['key']);G.wait_for_timeout(1500);ok('가게 손님','홈페이지가 열리고 상호가 보임',r.status==200 and '넘긴세탁' in G.content() and fits(G));snap(G,'w3-site')
 ld=post(G,'/api/projects?lead='+o['key'],{'name':'손님','phone':'010-9999-0000','message':'이불도 되나요?','consent':True});ok('가게 손님','문의가 접수됨',ld.get('ok') is True or ld['_']==200,ld)
 ld=post(G,'/api/projects?lead='+o['key'],{'name':'손님','phone':'010-9999-0000','message':'동의 없이'});ok('가게 손님','동의하지 않으면 접수하지 않음',ld['_']==400)
 L=pr(A,'site.leads',id=site);ok('사장님','받은 문의가 보임','이불도 되나요?' in json.dumps(L,ensure_ascii=False),L);ok('파트너','넘긴 가게의 손님 문의는 볼 수 없음',pr(P,'site.leads',id=site)['_']==404)
 x=accept(A,o['receipt']);ok('사장님','계약하고 입금 신청',x['_']==200,x);R=post(boss,'/api/tm',{'op':'sales.partner.report','p':{}});ok('구조픽','입금 확인 전으로 바뀜',[y['label'] for y in R['orders'] if y['receipt']==o['receipt']]==['입금 확인 전'])
 P.goto(U+'/partner/my');P.get_by_text('이번 정산 0건').wait_for();ok('파트너','결제 전에는 적립되지 않음',True)
 x=paid(boss,o['receipt'],'입금-1');ok('구조픽','입금 확인',x['_']==200,x)
 P.reload();P.get_by_text('이번 정산 1건').wait_for();t=P.inner_text('main');ok('파트너','입금 확인 즉시 29,700원 적립, 세금 640원','29,060' in P.inner_text('.sum') and '넘긴세탁' in t and '넘긴 홈페이지' in t,t)
 r=G.goto(U+'/site/'+o['key']);ok('가게 손님','결제 뒤에도 같은 주소로 열림',r.status==200)

 # ── 사장님 2: 파트너 링크로 들어와 직접 만들어 결제 ───────────
 B=person();B.goto(link+'-k');ok('사장님','링크를 누르면 구조픽 첫 화면',B.url==U+'/',B.url);B.wait_for_timeout(500)
 reg(B,'b@t.kr','010-2000-0002','링크카페');s2=make(B,'링크카페','mall','카페','sample','1111111119');o2=publish(B,s2);accept(B,o2['receipt']);x=paid(boss,o2['receipt'],'입금-2');ok('구조픽','링크 손님의 입금 확인',x['_']==200,x)
 P.reload();P.get_by_text('이번 정산 2건').wait_for();t=P.inner_text('main');ok('파트너','링크 손님은 상호 첫 글자만 보임','링**' in t and '링크카페' not in t,t)
 # 본인이 본인 것을 결제, 이미 회원이던 손님, 링크 없이 온 손님
 s3=make(P,'본인가게','mall','카페','sample','2222222227');o3=publish(P,s3);accept(P,o3['receipt']);paid(boss,o3['receipt'],'입금-3')
 N=person();N.goto(U+'/');reg(N,'n@t.kr','010-2000-0003','자연가게');s4=make(N,'자연가게','mall','카페','sample','3333333336');o4=publish(N,s4);N.goto(link);accept(N,o4['receipt']);paid(boss,o4['receipt'],'입금-4')
 P.reload();P.get_by_text('이번 정산 2건').wait_for();ok('파트너','본인 결제와 이미 회원이던 손님은 적립되지 않음',True)
 # 같은 전화번호로 다시 가입한 손님은 대표가 확인한 뒤 적립
 D=person();D.goto(link);reg(D,'d@t.kr','010-2000-0003','다시가입');s5=make(D,'다시가입','mall','카페','sample','4444444445');o5=publish(D,s5,'site.order');accept(D,o5['receipt']);paid(boss,o5['receipt'],'입금-5')
 P.reload();P.get_by_text('이번 정산 2건').wait_for();boss.reload();boss.get_by_text('확인할 손님 1명').wait_for();ok('구조픽','같은 번호로 다시 가입한 손님은 확인 목록에',True);boss.click('[data-r$=":yes"]');dlg(boss);boss.wait_for_timeout(700)
 P.reload();P.get_by_text('이번 정산 3건').wait_for();ok('파트너','대표가 확인하면 적립됨',True)

 # ── 구조픽: 사람을 누르면 내역, 보고서, 엑셀 ─────────────────
 boss.goto(U+'/sales.html#partner');boss.reload();boss.click('[data-p2]');boss.locator('[data-o]').first.wait_for();t=boss.inner_text('main');ok('구조픽','파트너를 누르면 그 사람의 주문·결제가 나옴',boss.locator('[data-o]').count()==3 and all(n in t for n in ['넘긴세탁','링크카페','다시가입']) and '자연가게' not in t,t);snap(boss,'w4-mate')
 boss.locator('[data-o]',has_text='링크카페').click();boss.locator('#dlg[open]').wait_for();d=boss.inner_text('#dlg');ok('구조픽','결제를 누르면 손님, 연락처, 들어온 길, 주문번호',all(n in d for n in ['010-2000-0002','카카오톡',o2['receipt'],'29,700원']),d);boss.click('#dlg [data-x]')
 boss.click('[data-seg=who]');boss.locator('[data-c]').first.wait_for();ok('구조픽','데려온 손님 목록',boss.locator('[data-c]').count()==3);boss.click('#back');boss.get_by_text('파트너 1명').wait_for();ok('구조픽','뒤로 가면 파트너 목록',True)
 boss.goto(U+'/sales.html#report');boss.reload();boss.get_by_text('사람별 실적').wait_for();t=boss.inner_text('main');ok('구조픽','보고서: 파트너 3건, 링크 없이 온 결제 2건, 결제금액 합계',won(99000*5) in t and '담당자가 없는 결제 2건' in t and '손님 3명, 결제 3건' in t,t);snap(boss,'w5-report')
 with boss.expect_download() as d:boss.click('#xl')
 wb=openpyxl.load_workbook(io.BytesIO(open(d.value.path(),'rb').read()));rows=list(wb['주문·결제'].values);ok('구조픽','보고서 엑셀: 시트 네 장, 주문마다 한 줄',wb.sheetnames==['사람별','손님별','주문·결제','안내'] and len(rows)==5+2 and {r[3] for r in rows[1:-1]}=={'넘긴세탁','링크카페','다시가입','자연가게','본인가게'},rows);ok('구조픽','엑셀 적립 합계가 장부와 같음',sum(r[11] for r in rows[1:-1])==int(sql("select coalesce(sum(points),0) from gp.sales_ledger")))
 for w in [(390,844),(768,1024)]:
  boss.set_viewport_size({'width':w[0],'height':w[1]});boss.wait_for_timeout(300);ok('구조픽',f'보고서가 {w[0]}px 에서 넘치지 않음',fits(boss))
 boss.set_viewport_size({'width':1200,'height':900})
 # ── 환불 ─────────────────────────────────────────────────
 def step(p,receipt,action,**k):
  r=next(x for x in pr(p,'list')['rows'] if x['receipt']==receipt);return pr(p,action,token=str(uuid.uuid4()),id=receipt,version=r['version'],**k)
 x=step(B,o2['receipt'],'dispute',price=99000,note='마음이 바뀌었어요');ok('사장님','환불 요청',x['_']==200,x);P.reload();P.get_by_text('이번 정산 3건').wait_for();ok('파트너','환불을 검토하는 동안에는 그대로',True)
 f=step(boss,o2['receipt'],'resolve',approve=True,price=99000,note='환불-1');ok('구조픽','환불 승인',f['_']==200,f)
 P.reload();P.get_by_text('이번 정산 2건').wait_for();t=P.inner_text('main');ok('파트너','환불되면 그 건의 적립이 빠짐','환불됨' in t and '58,110' in P.inner_text('.sum'),t)
 G=person();G.goto(U+'/')
 # ── 권한: 사장님과 파트너는 대표 자료를 볼 수 없다 ────────────
 for w,n in ((A,'사장님'),(P,'파트너')):ok(n,'보고서, 명단, 엑셀, 세무 자료를 볼 수 없음',all(post(w,'/api/tm',{'op':'sales.partner.'+q,'p':{'month':'2027-01'}}).get('error') for q in ['report','reportBook','board','tax','book']))
 ok('가게 손님','로그인하지 않고는 아무 자료도 볼 수 없음',all(post(G,'/api/tm',{'op':'sales.partner.'+q,'p':{}}).get('auth') is False or post(G,'/api/tm',{'op':'sales.partner.'+q,'p':{}}).get('error') for q in ['report','board','me']))
 # ── 파트너 종료와 거절 ─────────────────────────────────────
 Q=person();Q.goto(U+'/partner/my');reg(Q,'q@t.kr','010-3000-0001','거절될분');post(Q,'/api/tm',{'op':'sales.partner.save','p':{'name':'이거절','phone':'01030000001','kind':'person','bank':'신한은행','account':'11122233344','holder':'이거절','agree':True}})
 boss.goto(U+'/sales.html#partner');boss.reload();boss.click('[data-a^="off:"]');dlg(boss);boss.get_by_text('거절한 신청 1건').wait_for();Q.reload();Q.get_by_text('등록을 받지 못했어요').wait_for();ok('파트너','거절되면 이유를 물을 수 있는 안내가 보임',fits(Q))
 boss.click('[data-p2]');boss.click('[data-seg=info]');boss.click('[data-k=off]');dlg(boss);boss.wait_for_timeout(600);P.reload();P.get_by_text('파트너 활동이 끝나').wait_for();ok('파트너','종료되면 링크가 꺼지고 쌓인 금액은 남음','58,110' in P.inner_text('.sum') and pr(P,'site.list').get('partner') is False,P.inner_text('main'))
 E=person();E.goto(link);reg(E,'e@t.kr','010-3000-0009','끝난뒤');ok('구조픽','종료한 링크로 온 손님은 연결되지 않음',sql("select count(*) from gp.sales_owner o join gp.members m on m.id=o.member where m.email='e@t.kr'")=='0')
 ok('모두','화면 오류 없음',not errors,errors);ok('구조픽','장부 오류 기록 없음',sql('select count(*) from gp.sales_error')=='0',sql("select string_agg(msg,' / ') from gp.sales_error"))
 b.close()
print('실패',len(bad),bad);raise SystemExit(1 if bad else 0)
