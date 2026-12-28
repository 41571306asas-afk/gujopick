"""새 편집기와 견본 관리의 실제 브라우저 시험. 메모리 저장소만 쓰고 외부로 요청하지 않는다.
실행: node --no-warnings qa/maker-server.mjs 4173  →  python3 qa/maker.py [화면을 저장할 폴더]
"""
import json,re,sys,os,pathlib,tempfile
from PIL import Image
from playwright.sync_api import sync_playwright
B='http://localhost:4173';R=pathlib.Path(__file__).resolve().parents[1];OUT=sys.argv[1] if len(sys.argv)>1 else None;T=tempfile.mkdtemp();bad=[]
def ok(n,v):
    print(('PASS ' if v else 'FAIL ')+n);v or bad.append(n)
def shot(g,n):
    if OUT:os.makedirs(OUT,exist_ok=True);g.screenshot(path=OUT+'/'+n)
for n in ['phone-desk','phone-iphone','phone-macbook','phone-watch']:Image.open(R/'templates/media'/(n+'.webp')).convert('RGB').save(f'{T}/{n}.jpg',quality=88)
api="b=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(async r=>({s:r.status,j:await r.json()}))"
def start(b):
    c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('CON',m.text[:300]))
    g.goto(B+'/maker.html');g.wait_for_timeout(800);shot(g,'m0.png')
    g.goto(B+'/qa/login?who=customer');g.goto(B+'/maker.html');g.wait_for_selector('.page h1');g.wait_for_timeout(400)
    g.click('text=새 홈페이지 만들기');g.wait_for_selector('.tpl');shot(g,'m1.png')
    g.click('[data-t=mall]');g.click('[data-next]');g.wait_for_selector('#ind')
    g.fill('#ind','중고폰 매입');g.wait_for_timeout(200);shot(g,'m2.png');g.click('[data-next]')
    g.wait_for_selector('[name=shop]');g.fill('[name=shop]','전자마켓');g.fill('[name=phone]','032-123-4567');g.fill('[name=address]','인천 남동구 예술로 149');g.fill('[name=hours]','평일 10:00–19:00');shot(g,'m3.png');g.click('[data-next]')
    g.wait_for_selector('.drops');g.set_input_files('[data-k=product] input',T+'/phone-desk.jpg');g.wait_for_selector('[data-k=product].has');g.wait_for_timeout(300)
    g.set_input_files('#many',[T+'/phone-iphone.jpg',T+'/phone-macbook.jpg',T+'/phone-watch.jpg']);g.wait_for_selector('text=3장을 넣었습니다',timeout=40000);shot(g,'m4.png')
    g.click('[data-next]');g.wait_for_selector('.ed',timeout=20000);g.wait_for_timeout(2500);shot(g,'m5.png')
    return c,g.url


def editing(b,c,U):
    g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and 'load resource' not in m.text and print('CON',m.text[:300]))
    g.goto(U);g.wait_for_selector('.ed');g.wait_for_timeout(900)
    f=g.frame_locator('.frame');sid=U.split('/')[-1]
    doc=lambda:g.evaluate("id=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'site.open',id})}).then(r=>r.json())",sid)
    saved=lambda:g.wait_for_function("document.querySelector('.st').textContent==='저장됨'",timeout=9000)
    # 글자 클릭 수정
    h=f.locator('h1');h.click();ok('글자를 누르면 바로 편집',h.get_attribute('contenteditable')=='plaintext-only')
    g.keyboard.press('Control+A');g.keyboard.type('안 쓰는 폰, 오늘 정리하세요');f.locator('.s0 .kicker').click();g.keyboard.press('Escape');g.wait_for_timeout(500);saved()
    d=doc()['draft'];ok('수정한 글자가 자동 저장됨',d['sections'][0]['d']['title']=='안 쓰는 폰, 오늘 정리하세요')
    # 실행 취소 / 다시 실행
    g.click('[data-a=undo]');g.wait_for_timeout(200);t1=f.locator('h1').inner_text();g.click('[data-a=redo]');g.wait_for_timeout(200);t2=f.locator('h1').inner_text();ok('실행 취소와 다시 실행','서랍' in t1 and '오늘 정리' in t2)
    # 길이 제한
    h=f.locator('h1');h.click();g.keyboard.press('Control+A');g.keyboard.type('가'*70);g.keyboard.press('Tab');f.locator('.foot-n').click();g.wait_for_timeout(600);ok('글자 수 제한',len(f.locator('h1').inner_text().replace('\n',''))<=44);g.click('[data-a=undo]')
    # 가격 한 번 수정 → 모든 곳 반영
    g.click('[data-tab=lists]');g.click('.panel [data-i="0"] summary');g.fill('[data-f="d.items.0.price"]','최대 98만원');g.wait_for_timeout(900)
    ok('가격이 상품 카드와 시세판에 함께 반영',f.locator('text=최대 98만원').count()>=2)
    # 섹션 끌어 옮기기
    g.click('[data-tab=sections]');g.wait_for_timeout(200)
    order=lambda:[x.strip().split(' ')[0] for x in g.locator('[data-sort="@"] .nm').all_inner_texts()]
    a=order();gr=g.locator('[data-sort="@"] li').nth(2).locator('.grip');bx=gr.bounding_box();g.mouse.move(bx['x']+10,bx['y']+15);g.mouse.down();g.mouse.move(bx['x']+10,bx['y']+90,steps=6);g.mouse.move(bx['x']+10,bx['y']+150,steps=6);g.mouse.up();g.wait_for_timeout(400);z=order();ok('섹션을 끌어서 순서 변경 '+str(a[1:6])+'→'+str(z[1:6]),a!=z and sorted(a)==sorted(z))
    secs=f.locator('[data-s]').evaluate_all('x=>x.map(e=>e.dataset.s)');print('  ',secs[:6])
    # 숨기기, 추가, 삭제
    g.locator('[data-hide=trust]').click();g.wait_for_timeout(200);ok('섹션 숨기기',f.locator('[data-s=trust].hid').count()==1)
    g.click('[data-newsec]');g.click('[data-k=story]');g.wait_for_timeout(400);ok('섹션 추가',f.locator('[data-s=story]').count()==1);shot(g,'n1.png')
    g.click('[data-drop]');g.wait_for_timeout(300);ok('섹션 삭제',f.locator('[data-s=story]').count()==0)
    # 첫 화면 배너와 거래 내역
    f.locator('[data-add=banners]').click();g.fill('dialog [name=title]','주말에도 상담합니다');g.click('dialog .go');g.wait_for_timeout(300);ok('배너 추가',f.locator('.slide').count()==4);g.click('[data-a=undo]');g.wait_for_timeout(200)
    g.click('[data-tab=lists]');g.select_option('[data-list]','deals');g.click('.panel [data-add=deals]');g.fill('dialog [name=name]','아이폰 14 매입');g.fill('dialog [name=price]','300,000원');g.click('dialog .go');g.wait_for_timeout(300);ok('거래 내역을 넣으면 시세판이 바뀜',f.locator('.bd-flow li').count()==1 and '아이폰 14 매입' in f.locator('.bd-flow').inner_text());g.click('[data-a=undo]');g.wait_for_timeout(200)
    # 메뉴
    g.click('[data-tab=menu]');g.fill('[data-ml="0"]','무엇을 사나요');g.keyboard.press('Tab');g.wait_for_timeout(300);ok('메뉴 이름 변경',f.locator('.menu a').first.inner_text()=='무엇을 사나요')
    # 버튼
    f.locator('[data-l="s.hero.cta"]').click();g.fill('dialog [name=label]','견적 물어보기');g.select_option('dialog [name=to]','call');g.click('dialog .go');g.wait_for_timeout(300);ok('버튼 문구와 연결 변경',f.locator('.hero .btn-ink').get_attribute('href')=='tel:0321234567')
    # 사진 교체, 위치, 확대
    f.locator('[data-i="d.items.0.image"]').first.click();g.wait_for_selector('dialog .crop img');g.wait_for_timeout(300)
    bx=g.locator('.crop').bounding_box();g.locator('dialog input[type=range]').evaluate("e=>{e.value=1.6;e.dispatchEvent(new Event('input'))}")
    g.mouse.move(bx['x']+150,bx['y']+100);g.mouse.down();g.mouse.move(bx['x']+90,bx['y']+60,steps=5);g.mouse.up();shot(g,'n2.png')
    g.click('dialog [data-ok]');saved();im=doc()['draft']['data']['items'][0]['image'];ok('사진 자르기와 위치 '+str({k:im.get(k) for k in('fx','fy','z')}),im['z']==1.6 and im['fx']!=50)
    ok('원본 사진 별도 보관',im.get('orig','').startswith('img-') and im['orig']!=im['src'])
    # 디자인
    g.click('[data-tab=design]');g.click('[data-color="#2563eb"]');g.wait_for_timeout(200);ok('대표색 변경','#2563eb' in f.locator('#vars').evaluate('e=>e.textContent'));g.click('[data-font=pretendard]');g.uncheck('[data-motion]');saved();t=doc()['draft']['theme'];ok('글꼴과 움직임 설정 '+str(t),t=={'accent':'#2563eb','font':'pretendard','motion':False});shot(g,'n3.png')
    # 업체 정보 검증
    g.click('[data-tab=info]');g.fill('[name=kakao]','https://example.com/x');g.keyboard.press('Tab');ok('잘못된 주소 안내',g.locator('[name=kakao] + [data-bad]').inner_text()!='');g.fill('[name=kakao]','https://pf.kakao.com/_abc');g.keyboard.press('Tab');g.wait_for_timeout(300)
    # 모바일 전환
    g.click('[data-mode=m]');g.wait_for_timeout(500);ok('모바일 화면 전환',g.locator('.frame').evaluate('e=>e.offsetWidth')==390);shot(g,'n4.png');g.click('[data-mode=pc]')
    # 비교
    g.click('[data-a=compare]');g.wait_for_timeout(2500);shot(g,'n5.png');g.click('dialog [data-close]')
    # 새로고침 뒤 유지
    saved();g.reload();g.wait_for_selector('.ed');g.wait_for_timeout(800);ok('새로고침 뒤에도 유지',f.locator('.menu a').first.inner_text()=='무엇을 사나요')


def journey(b):
    def ctx(who,**k):
        c=b.new_context(**k);g=c.new_page();g.on('pageerror',lambda e:print('ERR',who,e));g.on('console',lambda m:m.type=='error' and 'load resource' not in m.text and print('CON',who,m.text[:240]));g.goto(B+'/qa/login?who='+who);return c,g
    c,g=ctx('customer',viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    ac,a=ctx('owner',viewport={'width':1440,'height':900});a.on('dialog',lambda d:d.accept());g.on('dialog',lambda d:d.accept())
    # 스마트폰에서 만들기
    g.goto(B+'/maker.html');g.tap('text=새 홈페이지 만들기');g.wait_for_selector('.tpl');g.wait_for_timeout(400);shot(g,'q1.png');g.tap('[data-t=mall]');g.tap('[data-next]')
    g.wait_for_selector('#ind');g.tap('.chips [data-v=중고\\ 전자제품]');g.tap('[data-next]');g.wait_for_selector('[name=shop]');g.fill('[name=shop]','전자마켓');g.fill('[name=phone]','010-1234-5678');g.tap('[data-next]');g.wait_for_selector('.drops');shot(g,'q2.png');g.tap('[data-next]')
    g.wait_for_selector('.ed');g.wait_for_timeout(1200);shot(g,'q3.png')
    f=g.frame_locator('.frame');h=f.locator('h1');h.tap();ok('스마트폰에서 글자 바로 편집',h.get_attribute('contenteditable')=='plaintext-only');g.keyboard.press('Control+A');g.keyboard.type('쓰던 아이폰 삽니다');shot(g,'q4.png');f.locator('.foot-n').tap();g.wait_for_timeout(500)
    ok('스마트폰 저장',f.locator('h1').inner_text()=='쓰던 아이폰 삽니다')
    g.tap('[data-tab=lists]');g.wait_for_timeout(400);shot(g,'q5.png');g.tap('[data-shut]')
    f.locator('.hero .pic').first.tap(position={'x':40,'y':60});g.wait_for_selector('dialog .crop');g.wait_for_timeout(300);shot(g,'q6.png');g.tap('dialog [data-close]')
    # 게시: 필수 정보 → 동의 → 게시
    g.tap('[data-a=publish]:not(.left)');g.wait_for_selector('dialog [name=owner]');g.fill('dialog [name=owner]','홍길동');g.fill('dialog [name=registration]','1234567891');g.tap('dialog .go');g.wait_for_selector('dialog input[type=checkbox]');g.wait_for_timeout(300);shot(g,'q7.png');g.check('dialog input[type=checkbox]');g.tap('dialog .go');g.wait_for_selector('text=게시했습니다',timeout=15000);shot(g,'q8.png')
    link=g.input_value('dialog input');ok('무료 임시 주소 '+link[:48],'trial=' in link)
    v=b.new_context(viewport={'width':390,'height':844}).new_page();v.on('pageerror',lambda e:print('ERR visit',e));r=v.goto(link);v.wait_for_timeout(2500);shot(v,'q9.png')
    ok('방문자가 게시본을 봄',r.status==200 and '쓰던 아이폰 삽니다' in v.inner_text('h1'));ok('체험판 색인 차단','noindex' in v.content() and 'noindex' in (r.headers.get('x-robots-tag') or 'noindex'))
    # 문의
    fm=v.locator('form[data-lead]');fm.scroll_into_view_if_needed();v.fill('form [name=name]','김손님');v.fill('form [name=phone]','010-2222-3333');v.fill('form [name=message]','아이폰 14 프로 팔고 싶어요');v.set_input_files('form input[type=file]',T+'/phone-iphone.jpg')
    for s in v.locator('form select[required], form input[required][name^=q]').all():
        if s.evaluate('e=>e.tagName')=='SELECT':s.select_option(index=1)
        else:s.fill('256GB')
    v.check('form [name=consent]');v.click('form button[type=submit]');v.wait_for_timeout(2500);m=v.inner_text('.q-msg');ok('방문자 문의 접수: '+m,'접수번호' in m)
    g.tap('dialog a >> nth=0') if False else None
    g.evaluate("document.querySelector('dialog').close()");g.tap('[data-tab=leads]');g.wait_for_selector('.lead');g.wait_for_timeout(500);shot(g,'q10.png');ok('문의함에 도착','김손님' in g.inner_text('.lead'));g.tap('[data-ls=연락함]');g.wait_for_timeout(500);g.tap('[data-shut]')
    # 게시 후 수정은 게시 전까지 손님에게 안 보임
    f.locator('.s0 .kicker').tap();g.keyboard.press('Control+A');g.keyboard.type('오늘도 매입 중');f.locator('.foot-n').tap();g.wait_for_function("document.querySelector('.st').textContent==='저장됨'");v.reload();ok('게시 전 수정본은 비공개','오늘도 매입 중' not in v.inner_text('body'))
    # 체험 종료 → 관리자 연장
    g.evaluate("fetch('/qa/expire')");g.wait_for_timeout(300);r=v.reload();ok('체험 종료 뒤 접속 차단 '+str(r.status),r.status in(404,410))
    a.goto(B+'/projects.html');a.wait_for_selector('article');shot(a,'r0.png');art=a.locator('article').first
    x=art.locator('form[data-action=extendTrial]');art.locator('details:has(form[data-action=extendTrial]) > summary').first.click() if art.locator('details:has(form[data-action=extendTrial])').count() else None
    x.locator('input[name=hours]').fill('2');x.locator('button[type=submit]').click();a.wait_for_timeout(1200);r=v.reload();ok('관리자가 시간을 늘리면 다시 열림 '+str(r.status),r.status==200)
    # 재게시, 입금 신청, 승인
    g.reload();g.wait_for_selector('.ed');g.wait_for_timeout(800);g.tap('[data-a=publish]:not(.left)');g.check('dialog input[type=checkbox]');g.tap('dialog .go');g.wait_for_selector('text=게시했습니다',timeout=15000);v.reload();ok('재게시 반영','오늘도 매입 중' in v.inner_text('body'))
    g.goto(B+'/projects.html');g.wait_for_selector('article');ok('내 프로젝트에 편집기 연결',g.locator('article a[href*="/maker.html#/edit/"]').count()==1);w=g.locator('form[data-action=accept]');w.locator('[name=signer]').fill('홍길동');w.locator('[name=consent]').check();w.locator('button').click();g.wait_for_timeout(1000);ok('99,000원 입금 신청','입금 대기' in g.inner_text('article'))
    a.reload();a.wait_for_selector('article');x=a.locator('form[data-action=paid]').first;x.locator('[name=price]').fill('99000');x.locator('[name=note]').fill('QA-1');x.locator('button').click();a.wait_for_timeout(1200);ok('관리자 입금 확인','정식 운영' in a.locator('article').first.inner_text())
    g.goto(B+'/maker.html');g.wait_for_selector('.sites');ok('정식 운영 상태 표시','정식 운영' in g.inner_text('.sites'));u=g.get_attribute('.sites a[target=_blank]','href');r=v.goto(B+u);v.wait_for_timeout(1500);t=v.content();ok('정식 주소 '+u[:12],r.status==200 and '무료 체험' not in v.inner_text('body'))
    ok('다른 매장 내부 사진은 정식 화면에서 빠짐',not re.search(r'/tpl/media/(cafe-room|cafe-bar|hair-room|hair-mirror|biz-room|biz-table)',t))
    g.tap('text=수정하기');g.wait_for_selector('.ed');g.wait_for_timeout(700);g.frame_locator('.frame').locator('.s0 .kicker').tap();g.keyboard.press('Control+A');g.keyboard.type('정식 운영 후 수정');g.frame_locator('.frame').locator('.foot-n').tap();g.wait_for_timeout(300);g.tap('[data-a=publish]:not(.left)');g.check('dialog input[type=checkbox]');g.tap('dialog .go');g.wait_for_selector('text=게시했습니다',timeout=15000);v.reload();ok('정식 운영 뒤 재수정','정식 운영 후 수정' in v.inner_text('body'))
    # 이전 버전
    g.evaluate("document.querySelector('dialog').close()");g.tap('[data-tab=history]');g.wait_for_timeout(300);g.locator('[data-ver="1"]').tap();g.wait_for_selector('[data-back]');g.wait_for_timeout(600);g.tap('[data-back]');g.wait_for_timeout(900);ok('이전 버전 복구','정식 운영 후 수정' not in g.frame_locator('.frame').locator('body').inner_text())

def shop(v,mode):
    """쇼핑몰형 견본의 방문자 동작: 배너, 진열, 바로가기, 검색, 시세판, 상품별 문의"""
    num=lambda q:v.inner_text(q).strip()
    v.click('.sl-n [data-hold]');v.click('.sl-n [data-go="1"]');v.wait_for_timeout(900);n=num('.sl-n b');v.wait_for_timeout(5600);ok(f'{mode} 배너 넘김과 멈춤 '+n,n=='2' and num('.sl-n b')=='2')
    if mode=='pc':
        v.click('.pager [data-go="1"]');v.wait_for_timeout(900);ok('상품 진열 넘김',num('.pager b')=='2')
    ok(f'{mode} 시세판 흐름',v.locator('.bd-flow.run').count()==1 and v.locator('.bd-flow li[aria-hidden]').count()==11)
    v.click('.kinds [data-kind="갤럭시"]');v.wait_for_timeout(600);names=v.locator('.goods>li:visible h3').evaluate_all("x=>x.filter(e=>e.closest('[data-items]')).map(e=>e.textContent)");ok(f'{mode} 품목 바로가기 '+str(names),len(names)==3 and all('갤럭시' in x for x in names))
    v.click('[data-find]');v.wait_for_timeout(300);v.keyboard.type('맥북');v.wait_for_timeout(200);names=v.locator('[data-items] .goods>li:visible h3').all_inner_texts();ok(f'{mode} 상단 검색 '+str(names),names==['맥북'])
    v.click('[data-items] .goods>li:visible .ask');v.wait_for_timeout(500);ok(f'{mode} 상품에서 문의로 이동',v.input_value('form select[name=item]')=='맥북')
    v.click('[data-all]');v.wait_for_timeout(200);ok(f'{mode} 접기',v.locator('.items-shelf.all').count()==0)

def templates(b):
    """새 견본마다: 만들기 → 편집 화면에서 글자 수정 → 게시 → 방문자 PC·모바일"""
    c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();g.on('pageerror',lambda e:ok('스크립트 오류 '+str(e),False));g.goto(B+'/qa/login?who=customer')
    for n,(t,kind,act) in enumerate([('gauge','중고 전자제품','이 기종으로 문의하기'),('fork','중고 전자제품','판매하기'),('class','애견미용실','여러 개 고를 수 있습니다'),('wave','애견미용실','길찾기'),('towns','헤어샵','길찾기'),('look','헤어샵','예약 문의'),('margin','헤어샵','예약 문의'),('panels','헤어샵','예약 문의')]):
        g.goto(B+'/qa/login?who=customer')  # 계정마다 무료 게시 수에 한도가 있어 견본마다 새 계정을 쓴다
        r=g.evaluate(api,{'action':'site.create','template':t,'industry':kind,'info':{'shop':'시험 '+t,'owner':'시험대표','registration':'22081100%02d'%n,'phone':'010-3000-100'+str(n),'address':'인천 남동구 예술로 149','hours':'평일 10:00–19:00'}});g.goto(B+'/maker.html#/edit/'+r['j']['id']);g.reload();g.wait_for_selector('.ed');g.wait_for_timeout(700)
        f=g.frame_locator('.frame');h=f.locator('h1');h.click();g.keyboard.press('Control+A');g.keyboard.type('새 제목 '+t);f.locator('.foot').click(position={'x':5,'y':5});g.wait_for_timeout(500);g.wait_for_function("document.querySelector('.st').textContent==='저장됨'",timeout=9000);shot(g,f'tpl-{t}-edit.png')
        g.click('[data-a=publish]:not(.left)');g.check('dialog input[type=checkbox]');g.click('dialog .go');g.wait_for_selector('text=게시했습니다',timeout=15000);u=g.input_value('dialog input')
        for mode,w,hh in [('pc',1440,900),('m',390,844)]:
            v=b.new_context(viewport={'width':w,'height':hh}).new_page();v.on('pageerror',lambda e:ok('스크립트 오류 '+str(e),False));v.goto(u);v.wait_for_timeout(1500);t1=v.inner_text('h1');body=v.inner_text('body');wide=v.evaluate('document.documentElement.scrollWidth-innerWidth');broken=v.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length")
            ok(f'{t} {mode} 만들기·수정·게시',t1=='새 제목 '+t and act in body and wide<=0 and broken==0 and not re.search(r'\{[a-zA-Z]+',body))
            if t=='gauge':v.select_option('[data-lookup] select',label='맥북');ok('gauge '+mode+' 품목을 고르면 금액이 바뀜',v.locator('.lk-i:visible img').get_attribute('alt')=='맥북');v.click('[data-ask-now]');ok('gauge '+mode+' 고른 품목이 문의에 들어감',v.input_value('form select[name=item]')=='맥북')
            if t=='class' and mode=='m':
                v.check('input[name=item] >> nth=0',force=True);v.check('input[name=item] >> nth=1',force=True);v.fill('form [name=name]','김손님');v.fill('form [name=phone]','010-2222-3333');[x.fill('푸들 3살') for x in v.locator('form input[required][name^=q]').all()];v.check('form [name=consent]');v.click('form button[type=submit]');v.wait_for_timeout(1500);ok('class 여러 메뉴 문의 접수','접수번호' in v.inner_text('.q-msg'))
                s=g.evaluate(api,{'action':'site.leads','id':r['j']['id']})['j'];ok('class 고른 메뉴가 함께 저장됨',', ' in json.dumps(s,ensure_ascii=False).split('"item": "')[1].split('"')[0])
            v.close()
        g.evaluate("document.querySelector('dialog').close()")
    c.close()

def industries(b):
    # 서로 다른 다섯 업종을 화면에서 직접 만들고 게시한다
    cases=[('중고 전자제품','전자마켓','매입 견적 신청','phone'),('애견미용실','몽글살롱','미용 예약 문의','pet'),('헤어샵','결 헤어','예약 문의','hair'),('동네 카페','느린오후','메뉴 보기','cafe'),('경영 컨설팅','정리와실행','상담 신청','company')]
    for i,(kind,name,act,key) in enumerate(cases):
        c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();g.on('pageerror',lambda e:ok('스크립트 오류 '+str(e),False));g.goto(B+'/qa/login?who=customer');g.goto(B+'/maker.html#/new');g.wait_for_selector('.tpl');g.click('[data-t=mall]');g.click('[data-next]')
        g.fill('#ind',kind);g.click('[data-next]');g.fill('[name=shop]',name);g.fill('[name=phone]','010-1000-200'+str(i));g.fill('[name=address]','인천 남동구 예술로 149');g.fill('[name=hours]','평일 10:00–19:00');g.locator('details summary').click();g.fill('[name=owner]','시험대표');g.fill('[name=registration]','220-81-0000'+str(i));g.click('[data-next]');g.wait_for_selector('.drops');g.click('[data-next]');g.wait_for_selector('.ed');g.wait_for_timeout(500)
        g.click('[data-a=publish]:not(.left)');g.check('dialog input[type=checkbox]');g.click('dialog .go');g.wait_for_selector('text=게시했습니다',timeout=15000);u=g.input_value('dialog input')
        for mode,w,h in [('pc',1440,900),('m',390,844)]:
            v=b.new_context(viewport={'width':w,'height':h}).new_page();v.on('pageerror',lambda e:ok('스크립트 오류 '+str(e),False));v.goto(u);v.wait_for_timeout(2200);t=v.inner_text('body');broken=v.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length");wide=v.evaluate('document.documentElement.scrollWidth-innerWidth');shot(v,f'industry-{key}-{mode}.png')
            ok(f'{kind} {mode} · 문구, 사진, 폭 '+str((name in t,act in t,not re.search(r'\{[a-zA-Z]+',t),broken,wide)),name in t and act in t and not re.search(r'\{[a-zA-Z]+',t) and broken==0 and wide<=0)
            if key=='phone':shop(v,mode)
            if mode=='m':ok(f'{kind} 전화 버튼',v.locator('.dock a[href^="tel:"]').count()==1)
            v.close()
        c.close()

def admin(b):
    c=b.new_context(viewport={'width':1440,'height':950},accept_downloads=True);a=c.new_page();a.on('pageerror',lambda e:print('ERR',e));a.on('console',lambda m:m.type=='error' and 'load resource' not in m.text and print('CON',m.text[:240]))
    a.goto(B+'/qa/login?who=owner');a.goto(B+'/maker-admin.html');a.wait_for_selector('.adm-r');a.wait_for_timeout(500);n=a.locator('.adm-r').count();O=len(__import__('json').load(open('originals/dist/_index.json',encoding='utf8')));ok(f'견본 목록 {n}개, 편집할 수 없는 기존 방식 견본 없음',n==O+10 and a.locator('.adm-r',has_text='기존 방식').count()==0);shot(a,'s1.png')
    a.fill('.tools input','새로고침');ok('견본 검색',a.locator('.adm-r').count()==1);a.locator('[data-id=mall] [name=flag][value=popular]').check();a.wait_for_timeout(400)
    # 실제 고객 정보로 시험
    a.click('[data-id=mall] [data-do=view]');a.wait_for_function("document.querySelectorAll('dialog [data-c] option').length>1");a.select_option('dialog [data-c]',index=1);a.wait_for_timeout(2500);t=a.locator('dialog iframe').get_attribute('srcdoc');ok('실제 고객 정보로 미리보기','전자마켓' in t and '정식 운영' in t or '전자마켓' in t);shot(a,'s2.png');a.click('dialog [data-m=m]');a.wait_for_timeout(400);a.click('dialog [data-close]')
    # 내보내기
    with a.expect_download() as d:a.click('[data-id=mall] [data-do=export]')
    d.value.save_as(T+'/pkg.json');pkg=json.load(open(T+'/pkg.json'));ok('패키지 내보내기 '+d.value.suggested_filename,pkg['manifest']['id']=='mall')
    # 복제 → 수정 → 배포 → 공개
    a.click('[data-id=mall] [data-do=dup]');a.fill('dialog [name=title]','동네전파사');a.fill('dialog [name=nid]','town-repair');a.click('dialog .go');a.wait_for_selector('.tw iframe');a.wait_for_timeout(1500);shot(a,'s3.png')
    a.fill('[data-k=category]','수리점');a.click('[data-sid=items] summary');a.click('[data-pm="items.remove"]');a.click('[data-pm="items.variant"]');a.fill('[data-tx="2.title"]','이런 기기를 고칩니다');a.wait_for_timeout(700);ok('실시간 미리보기 반영','이런 기기를 고칩니다' in a.locator('.tw iframe').get_attribute('srcdoc'))
    a.click('[data-rel]');a.click('dialog [data-ok]');a.wait_for_selector('.adm-r');a.wait_for_timeout(500);a.fill('.tools input','');a.locator('[data-id=town-repair] [name=public]').check();a.wait_for_timeout(500);a.reload();a.wait_for_selector('.adm-r');ok('배포하고 공개','공개' in a.inner_text('[data-id=town-repair] h3') and '비공개' not in a.inner_text('[data-id=town-repair] h3'))
    # 코드가 든 패키지는 거부
    bad=json.loads(json.dumps(pkg));bad['manifest']['id']='evil-one';bad['defaults']['sections'][0]['d']['title']='<script>alert(1)</script>';a.click('[data-import]');a.fill('dialog textarea',json.dumps(bad));a.click('dialog .go');a.wait_for_timeout(300);e1=a.inner_text('dialog [data-err]')
    bad['defaults']['sections'][0]['d']['title']='x';bad['components']={'a.js':'fetch(1)'};a.fill('dialog textarea',json.dumps(bad));a.click('dialog .go');a.wait_for_timeout(300);e2=a.inner_text('dialog [data-err]');ok('코드 포함 패키지 거부: '+e1+' / '+e2,bool(e1 and e2))
    r=a.evaluate("p=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'tpl.import',pkg:p})}).then(r=>r.status)",bad);ok('화면을 우회해도 서버가 거부 '+str(r),r==409)
    del bad['components'];bad['manifest']['title']='가져온 견본';a.fill('dialog textarea',json.dumps(bad));a.click('dialog .go');a.wait_for_selector('.tw iframe');ok('정상 패키지 등록',True)
    # 고객이 새 견본으로 만들고, 삭제해도 고객 홈페이지는 유지
    cc=b.new_context(viewport={'width':1280,'height':800});g=cc.new_page();g.goto(B+'/qa/login?who=customer');g.goto(B+'/maker.html#/new');g.wait_for_selector('.tpl');ok('고객 목록에 노출',g.locator('[data-t=town-repair]').count()==1);g.click('[data-t=town-repair]');g.click('[data-next]');g.fill('#ind','시계 수리');g.click('[data-next]');g.fill('[name=shop]','초침시계방');g.click('[data-next]');g.wait_for_selector('.drops');g.click('[data-next]');g.wait_for_selector('.ed');g.wait_for_timeout(700)
    f=g.frame_locator('.frame');ok('직접 입력 업종 적용','시계 수리' in f.locator('.hero').inner_text() and '이런 기기를 고칩니다' in f.locator('body').inner_text());g.click('[data-sec=items]');ok('관리자가 끈 권한은 숨김',g.locator('[data-drop]').count()==0 and g.locator('[data-variant]').count()==0);shot(g,'s4.png')
    a.goto(B+'/maker-admin.html#/');a.wait_for_selector('.adm-r');a.click('[data-id=town-repair] [data-do=remove]');a.wait_for_timeout(200);w=a.inner_text('dialog');a.click('dialog [data-ok]');a.wait_for_timeout(700);g.reload();g.wait_for_selector('.ed');g.wait_for_timeout(600);ok('견본을 삭제해도 고객 홈페이지 유지','초침시계방' in g.frame_locator('.frame').locator('body').inner_text());print('  ',w.split('\n')[1] if '\n' in w else w)
    # 일반 고객은 관리자 기능 접근 불가
    r=g.evaluate("()=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'tpl.list'})}).then(r=>r.status)");ok('고객의 관리자 기능 차단 '+str(r),r==403)


with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    only=sys.argv[2] if len(sys.argv)>2 else ''
    if not only:c,U=start(b);editing(b,c,U)
    for k,fn in (('templates',templates),('industries',industries),('journey',journey),('admin',admin)):
        if only in ('',k):fn(b)
    b.close()
print('실패 '+str(len(bad))+'건');sys.exit(bool(bad))
