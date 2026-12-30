# 쇼핑몰: 홈페이지에서 상품을 눌러 상세, 옵션, 장바구니, 쿠폰, 결제, 후기까지. 사장님 화면에서 상세 만들기, 쿠폰, 후기 답글. 예약금 받기.
# python3 qa/mall-flow.py http://localhost:4173
import asyncio,sys,json,os,struct,zlib
from playwright.async_api import async_playwright
B=sys.argv[1];OUT=os.environ.get('SHOTS','/tmp/w');bad=[]
def ok(n,v,x=''):print(('PASS ' if v else 'FAIL ')+n+(' · '+str(x)[:260] if x!='' else ''));(v or bad.append(n))
def png(w,h,c):
 raw=b''.join(b'\0'+bytes(c)*w for _ in range(h));k=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
 return b'\x89PNG\r\n\x1a\n'+k(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+k(b'IDAT',zlib.compress(raw))+k(b'IEND',b'')
open('/tmp/w/a.png','wb').write(png(900,700,(196,132,84)));open('/tmp/w/tall.png','wb').write(png(800,5200,(230,220,205)))
async def ctx(b,W,H,qa=None):
 c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600)
 if qa:await c.add_cookies([{'name':'qa','value':qa,'url':B}])
 await c.route('https://gujo.me/**',lambda r:asyncio.ensure_future(r.fulfill(status=302,headers={'Location':r.request.url.replace('https://gujo.me',B)}))) # 게시한 홈페이지는 운영 주소로 보내므로 시험 서버로 돌린다
 g=await c.new_page();g.er=[];g.on('pageerror',lambda e:'serviceWorker' in str(e) or g.er.append(str(e)[:300]));return g
async def wide(g):return await g.evaluate('document.documentElement.scrollWidth-innerWidth')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(args=['--use-gl=swiftshader']);c=await b.new_context();only=os.environ.get('ONLY','')
  if not only or only=='samples':
   # 견본: 상품을 누르면 상품 화면으로 넘어간다
   S={'table':('samples/table/index.html','#gd .it img'),'grocer':('samples/grocer/index.html','#gd .it h3'),'closet':('samples/closet/index.html','#gd .it h3'),'scene':('samples/scene/index.html','#gd .it h3'),'engrave':('samples/engrave/index.html','#g6 button'),'flower':('samples/flower/index.html','#gr button'),'fashion':('wear/mono.html','#sh-all .sh-c b'),'wear-hood':('wear/hood.html','#sh-all .sh-c b'),'wear-knit':('wear/knit.html','#sh-all .sh-c b'),'wear-tailor':('wear/tailor.html','#sh-all .sh-c b'),'wear-used':('wear/used.html','#sh-all .sh-c b'),'wear-denim':('wear/denim.html','#sh-all .sh-c b')}
   for k,(u,s) in S.items():
    g=await ctx(b,1280,800);await g.goto(B+'/'+u);await g.wait_for_selector(s,state='attached')
    try:await g.locator(s).first.evaluate('e=>e.click()');await g.wait_for_url('**/mall/sample-'+k+'/**',timeout=6000);await g.wait_for_selector('.inf h1');n=await g.inner_text('.inf h1');pr=await g.inner_text('.pr');back=await g.get_attribute('.logo','href');ok('견본 '+k+' 상품 화면',not g.er and u.split('/')[-1] in back and '원' in pr,(n,pr.replace('\n',' '),back[-30:],g.er))
    except Exception as e:ok('견본 '+k+' 상품 화면',False,str(e)[:200])
    await g.context.close()
   for k in('tutor','chalk','line','spine','tone','tint','drop','candle'):
    g=await ctx(b,390,844);await g.goto(B+f'/samples/{k}/index.html');await g.wait_for_timeout(900);h=await g.evaluate("document.querySelector('#gp-mem')?.shadowRoot.querySelector('.p')?.textContent||''");await g.evaluate("document.querySelector('#gp-mem').shadowRoot.querySelector('.p').click()");await g.wait_for_url('**/mall/sample-'+k,timeout=6000);ok('견본 '+k+' 결제 단추',bool(h) and await g.locator('.row li').count()>0,h);await g.context.close()
  if not only or only=='samples':
   # 홈페이지에서 담은 것이 상품 화면으로 이어진다
   g=await ctx(b,1280,800);await g.goto(B+'/samples/table/index.html');await g.wait_for_selector('#gd .it');await g.locator('#gd .it .pl').nth(1).click();await g.locator('#gd .it .pl').nth(1).click();await g.locator('#gd .it h3').nth(3).click();await g.wait_for_url('**/mall/**');await g.wait_for_selector('[data-cnt]:not([hidden])');ok('담은 것이 이어짐',await g.inner_text('[data-cnt]')=='2');await g.click('[data-add]');await g.go_back();await g.wait_for_selector('#gd .it');await g.locator('#gd .it h3').nth(3).click();await g.wait_for_url('**/mall/**');await g.wait_for_selector('[data-cnt]:not([hidden])');ok('다시 와도 두 번 담기지 않음',await g.inner_text('[data-cnt]')=='3',await g.inner_text('[data-cnt]'))
   await g.goto(B+'/samples/table/index.html');await g.wait_for_selector('#gd .it');await g.locator('[data-cart]').first.click();await g.wait_for_url('**/mall/sample-table/cart');await g.wait_for_selector('.li li');ok('홈페이지 장바구니 단추',await g.locator('.li li').count()==2);await g.click('[data-pay]');await g.wait_for_selector('h1:has-text("주문하고 결제하기")');ok('견본 주문서',await g.locator('.it').count()==2 and not g.er,g.er);await g.context.close()
  if only=='samples':await b.close();print('실패',len(bad),bad);sys.exit(1 if bad else 0)
  J=json.loads(await(await c.request.get(B+'/qa/shops?more=tone,mall:@옷가게')).text());K=J['fashion'];Z=J['closet'];T=J['tone']
  # 사장님: 상세 만들기, 쿠폰
  s=await ctx(b,1366,860,K['qa']);await s.goto(B+'/maker.html#/desk/'+K['id']+'/goods');await s.wait_for_selector('[data-e]');await s.screenshot(path=f'{OUT}/g-list.png');await s.locator('[data-e]').first.click();await s.wait_for_selector('.dk-ed')
  await s.fill('.dk-ed [name=d]','매일 입기 좋은 바지');await s.fill('.dk-ed [name=was]','45000')
  async with s.expect_file_chooser() as f:await s.click('[data-pa]')
  await (await f.value).set_files('/tmp/w/a.png');await s.wait_for_selector('.dk-pics [data-r]')
  await s.click('[data-of]');await s.fill('[data-ot="1"]','M\nL\nXL +2000\n2XL 품절')
  await s.click('[data-add=h]');await s.fill('[data-b="0"]','어떤 옷인가요');await s.click('[data-add=p]');await s.fill('[data-b="1"]','두꺼운 기모라 겨울에 따뜻합니다.\n허리는 고무줄입니다.')
  async with s.expect_file_chooser() as f:await s.click('[data-add=i]')
  await (await f.value).set_files('/tmp/w/tall.png');await s.wait_for_selector('.dk-blk:nth-child(6) img');ok('긴 상세 사진을 나눠 올림',await s.locator('.dk-blk img').count()==4,await s.locator('.dk-blk img').count())
  await s.click('[data-base]');await s.fill('[data-iv="1"]','대한민국');await s.screenshot(path=f'{OUT}/g-edit.png');await s.click('.dk-sv .main');await s.wait_for_selector('.dk-ed',state='detached');ok('상세 저장','상세 고치기' in await s.inner_text('.dk-body'))
  await s.click('[data-new]');await s.fill('.dk-ed [name=n]','양말 세트');await s.fill('.dk-ed [name=p]','9000');await s.click('.dk-sv .main');await s.wait_for_selector('text=양말 세트');ok('상품 더하기',True)
  await s.goto(B+'/maker.html#/desk/'+K['id']+'/perks');await s.wait_for_selector('[data-j]');await s.fill('[data-j] [name=v]','3000');await s.fill('[data-j] [name=min]','20000');await s.click('[data-j] .main');await s.wait_for_selector('[data-joff]');await s.fill('[data-pt] [name=rv]','500');await s.click('[data-pt] .main');await s.wait_for_selector('[data-poff]');await s.fill('[data-c] [name=code]','NEW');await s.fill('[data-c] [name=v]','10');await s.select_option('[data-c] [name=kind]','pct');await s.click('[data-c] .main');await s.wait_for_selector('text=NEW');await s.screenshot(path=f'{OUT}/g-perks.png',full_page=True);ok('쿠폰과 적립금 켜기',True)
  # 손님: 홈페이지 → 상품 → 장바구니 → 가입 → 쿠폰 → 결제
  g=await ctx(b,390,844);await g.goto(B+'/site/'+K['key']);await g.wait_for_selector('#sh-all .sh-c');await g.locator('#sh-all .sh-c b').first.evaluate('e=>e.click()');await g.wait_for_url('**/mall/**');await g.wait_for_selector('.bar [data-open]');ok('홈페이지에서 상품 화면으로',True,g.url[-60:]);await g.screenshot(path=f'{OUT}/g-item.png');await g.screenshot(path=f'{OUT}/g-item-full.png',full_page=True)
  t=await g.inner_text('body');ok('사장님이 만든 상세가 보임','어떤 옷인가요' in t and '45,000원' in t and '대한민국' in t and '첫 가입 3,000원 할인' in t)
  await g.locator('.bar [data-open]').first.click();await g.wait_for_selector('dialog.sheet');await g.click('dialog [data-buy]');ok('옵션을 안 고르면 알려 줌','골라 주세요' in await g.inner_text('dialog .err'),await g.inner_text('dialog .err'));await g.click('dialog [data-o="0,1"]');ok('품절 옵션은 못 고름',await g.locator('dialog [data-o="1,3"]').is_disabled());await g.click('dialog [data-o="1,2"]');await g.wait_for_selector('dialog .pick li');await g.screenshot(path=f'{OUT}/g-sheet.png');await g.click('dialog [data-q="0,1"]');await g.click('dialog [data-add]');await g.wait_for_selector('.toast');ok('장바구니 숫자',await g.inner_text('[data-cnt]')=='2')
  await g.goto(B+'/mall/'+K['key']+'/cart');await g.wait_for_selector('.li li');await g.screenshot(path=f'{OUT}/g-cart.png');ok('장바구니 금액','XL' in await g.inner_text('.li'),(await g.inner_text('.box')).replace('\n',' '));await g.click('[data-pay]');await g.wait_for_selector('h1:has-text("주문하고 결제하기")')
  await g.click('text=로그인');await g.wait_for_url('**/member.html**');await g.click('a[href="#/join"]');await g.wait_for_selector('h1:has-text("회원가입")')
  for k,v in {'email':'mall@example.invalid','password':'abcd1234','name':'홍손님','phone':'01012345678'}.items():await g.fill(f'[name={k}]',v)
  await g.check('[name=age]');await g.check('[name=agree]');await g.click('.go');await g.wait_for_url('**/buy.html**');await g.wait_for_selector('[data-perk]');bill=(await g.inner_text('[data-bill]')).replace('\n',' ');ok('가입 쿠폰이 저절로 들어감','첫 가입 쿠폰' in bill and '-3,000원' in bill,bill);await g.screenshot(path=f'{OUT}/g-buy.png',full_page=True)
  await g.fill('[name=zip]','06236');await g.fill('[name=a]','서울 강남구 테헤란로 1');await g.check('[name=agree]');await g.locator('.go:visible').first.click();await g.locator('[name=choice]').first.click();await g.wait_for_url('**/buy.html?o=*');await g.wait_for_selector('text=주문이 완료됐습니다');oid=g.url.split('o=')[1].split('#')[0];await g.goto(B+'/mall/'+K['key']);ok('주문하면 장바구니가 비워짐',await g.locator('[data-cnt]').is_hidden())
  await s.goto(B+'/maker.html#/desk/'+K['id']+'/orders');await s.wait_for_selector(f'[data-od="{oid}"], [data-o="{oid}"]');r=await s.evaluate("(a)=>fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)}).then(r=>r.status)",{'op':'do','site':K['id'],'id':oid,'act':'sent','co':'CJ대한통운','no':'123456789012'});ok('배송 시작',r==200)
  await g.goto(B+'/member.html?s='+K['key']+'#/orders');await g.wait_for_selector('.od-a');await g.screenshot(path=f'{OUT}/g-orders.png');ok('배송 조회 주소','trace.cjlogistics.com' in await g.get_attribute('.od-a a','href'));await g.click('.od-a button');await g.wait_for_selector('.stars');await g.click('[data-n="5"]');await g.fill('dialog textarea','따뜻하고 편해서 매일 입어요')
  await g.set_input_files('dialog input[type=file]','/tmp/w/a.png');await g.wait_for_selector('.phr img');await g.screenshot(path=f'{OUT}/g-review.png');await g.click('dialog .go');await g.wait_for_selector('text=적립금 500원을 드렸습니다');ok('후기 쓰고 적립금',True);await g.click('dialog .go')
  await g.goto(B+'/member.html?s='+K['key']+'#/perks');await g.wait_for_selector('.pts');ok('내 적립금',await g.inner_text('.pts')=='500원');await g.fill('[name=code]','new');await g.click('form .go');await g.wait_for_selector('text=쿠폰을 받았습니다');await g.screenshot(path=f'{OUT}/g-myperks.png')
  await s.goto(B+'/maker.html#/desk/'+K['id']+'/reviews');await s.wait_for_selector('[data-p]');await s.click('[data-p]');await s.wait_for_selector('dialog textarea');await s.fill('dialog textarea','고맙습니다. 오래 입으세요.');await s.screenshot(path=f'{OUT}/g-reply.png');await s.click('dialog .main');await s.wait_for_selector('text=답글 달림');ok('사장님 답글',True)
  await g.goto(B+'/mall/'+K['key']);await g.locator('.gr a').first.click();await g.wait_for_selector('.rl li');t=await g.inner_text('#rv');ok('상품 화면에 후기','따뜻하고 편해서' in t and '적립금 500원을 받고 쓴 후기' in t and '고맙습니다' in t and '홍*님' in t);await g.locator('#rv').scroll_into_view_if_needed();await g.screenshot(path=f'{OUT}/g-rv.png');await g.click('[data-po]');ok('후기 운영 기준','누가 쓰나요' in await g.inner_text('dialog'))
  ok('손님 화면 넘침과 오류 없음',await wide(g)<=0 and not g.er,g.er)
  # 예약금
  n=await ctx(b,390,844,T['qa']);await n.goto(B+'/maker.html#/desk/'+T['id']+'/goods');await n.wait_for_selector('[data-k=deposit]');await n.screenshot(path=f'{OUT}/g-start.png',full_page=True);await n.click('[data-k=deposit]');await n.wait_for_selector('.dlg .go');await n.click('.dlg .go');await n.wait_for_selector('[data-e]');await n.click('[data-new]');await n.fill('.dk-ed [name=n]','예약금');await n.fill('.dk-ed [name=p]','10000');await n.click('.dk-sv .main');await n.wait_for_selector('.dk-ed',state='detached');await n.screenshot(path=f'{OUT}/g-dep.png',full_page=True);ok('예약금 화면 넘침과 오류 없음',await wide(n)<=0 and not n.er,n.er)
  g=await ctx(b,390,844);await g.goto(B+'/site/'+T['key']);await g.wait_for_timeout(900);await g.screenshot(path=f'{OUT}/g-pill.png');await g.evaluate("document.querySelector('#gp-mem').shadowRoot.querySelector('.p').click()");await g.wait_for_url('**/mall/**');await g.wait_for_selector('.row li');await g.locator('.row li:has-text("예약금") a').click();await g.wait_for_selector('.bar [data-open]');await g.click('.bar [data-open]');await g.click('dialog [data-buy]');ok('날짜를 묻는다','날짜' in await g.inner_text('dialog .err'));d=await g.get_attribute('dialog [data-d]','max');await g.fill('dialog [data-d]',d);await g.select_option('dialog [data-h]','15:30');await g.screenshot(path=f'{OUT}/g-visit.png');await g.click('dialog [data-buy]');await g.wait_for_selector('h1:has-text("주문하고 결제하기")');t=await g.inner_text('main');ok('예약금 주문서','15:30' in t and '10,000원' in t);await g.fill('[name=n]','김예약');await g.fill('[name=p]','01012345678');await g.check('[name=agree]');await g.locator('.go:visible').first.click();await g.locator('[name=choice]').first.click();await g.wait_for_selector('text=주문이 완료됐습니다');ok('예약금 결제','15:30' in await g.inner_text('main'));ok('예약 손님 화면 오류 없음',await wide(g)<=0 and not g.er,g.er)
  # 기본 디자인: 상품 칸을 누르면 상품 화면, 담기 단추는 그대로
  M=J['mall:@옷가게'];g=await ctx(b,390,844);await g.goto(B+'/site/'+M['key']);await g.wait_for_selector('[data-gp-buy]');r=g.locator('.goods>li,.items li').filter(has=g.locator('[data-gp-buy]')).first;await r.locator('h3,b,strong').first.evaluate('e=>e.click()');await g.wait_for_url('**/mall/**');await g.wait_for_selector('.inf h1');ok('기본 디자인 상품 화면',not g.er,(await g.inner_text('.inf h1'),g.er));await g.context.close()
  # 대표: 구조픽 계좌
  o=await ctx(b,390,844);await o.goto(B+'/qa/login?who=owner');await o.goto(B+'/maker.html#/settle');await o.wait_for_selector('[data-cb]');await o.click('[data-cb]')
  for k,v in {'bank':'국민은행','account':'111-222-333444','again':'111-222-333444','holder':'구조픽'}.items():await o.fill(f'dialog [name={k}]',v)
  await o.screenshot(path=f'{OUT}/g-bank.png');await o.click('dialog .go');await o.wait_for_selector('text=********3444');ok('구조픽 계좌 바꾸기',await wide(o)<=0 and not o.er,o.er);ok('사장님 화면 오류 없음',not s.er,s.er)
  await b.close()
 print('실패',len(bad),bad);sys.exit(1 if bad else 0)
asyncio.run(main())
