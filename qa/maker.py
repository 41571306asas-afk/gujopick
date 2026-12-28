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
    """편집 시험에 쓸 홈페이지를 하나 만든다. 만드는 화면은 ways.py, 공개와 결제는 open.py, 부분 바꾸기는 editor.py 가 본다."""
    c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();g.goto(B+'/qa/login?who=customer')
    r=g.evaluate(api,{'action':'site.create','way':'sample','template':'mall','industry':'중고폰 매입','info':{'shop':'전자마켓','phone':'032-123-4567','address':'인천 남동구 예술로 149','hours':'평일 10:00–19:00'}});assert r['s']==200,r
    return c,B+'/maker.html#/edit/'+r['j']['id']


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
    g.click('[data-a=undo]');g.wait_for_timeout(200);t1=f.locator('h1').inner_text();g.click('[data-a=redo]');g.wait_for_timeout(200);t2=f.locator('h1').inner_text();ok('실행 취소와 다시 실행','오늘 정리' not in t1 and '오늘 정리' in t2)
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
    ok('원본 사진은 그대로',im['src'].startswith('media:') or im.get('orig','').startswith('img-') and im['orig']!=im['src'])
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


def admin(b):
    # 시험할 고객 한 명을 미리 공개 상태로 만든다
    c=b.new_context();g=c.new_page();g.goto(B+'/qa/login?who=customer');r=g.evaluate(api,{'action':'site.create','way':'sample','template':'mall','industry':'중고폰 매입','info':{'shop':'전자마켓','owner':'홍길동','registration':'1234567891','phone':'032-123-4567','address':'인천 남동구 예술로 149','hours':'평일 10:00–19:00'}});r=g.evaluate(api,{'action':'site.publish','id':r['j']['id'],'rev':r['j'].get('rev',1),'consent':True,'facts':True});ok('시험 고객 공개',r['s']==200);c.close()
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
    cc=b.new_context(viewport={'width':1280,'height':800});g=cc.new_page();g.goto(B+'/qa/login?who=customer');g.goto(B+'/maker.html#/new');g.click('[data-way=sample]');g.wait_for_selector('.tpl');ok('고객 목록에 노출',g.locator('[data-t=town-repair]').count()==1);g.fill('.tools input','시계 수리');g.wait_for_timeout(700);g.click('[data-t=town-repair]');g.wait_for_selector('[name=shop]');g.fill('[name=shop]','초침시계방');g.fill('[name=phone]','010-1000-2000');g.click('[data-next]');g.wait_for_selector('.page.see',timeout=20000);g.wait_for_timeout(1200);g.click('[data-next]');g.wait_for_selector('.ed');g.wait_for_timeout(700)
    f=g.frame_locator('.frame');ok('직접 입력 업종 적용','시계' in f.locator('body').inner_text() and '이런 기기를 고칩니다' in f.locator('body').inner_text());g.click('[data-sec=items]');ok('관리자가 끈 권한은 숨김',g.locator('[data-drop]').count()==0 and g.locator('[data-variant]').count()==0);shot(g,'s4.png')
    a.goto(B+'/maker-admin.html#/');a.wait_for_selector('.adm-r');a.click('[data-id=town-repair] [data-do=remove]');a.wait_for_timeout(200);w=a.inner_text('dialog');a.click('dialog [data-ok]');a.wait_for_timeout(700);g.reload();g.wait_for_selector('.ed');g.wait_for_timeout(600);ok('견본을 삭제해도 고객 홈페이지 유지','초침시계방' in g.frame_locator('.frame').locator('body').inner_text());print('  ',w.split('\n')[1] if '\n' in w else w)
    # 일반 고객은 관리자 기능 접근 불가
    r=g.evaluate("()=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'tpl.list'})}).then(r=>r.status)");ok('고객의 관리자 기능 차단 '+str(r),r==403)


with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    only=sys.argv[2] if len(sys.argv)>2 else ''
    if not only:c,U=start(b);editing(b,c,U)
    for k,fn in (('admin',admin),):
        if only in ('',k):fn(b)
    b.close()
print('실패 '+str(len(bad))+'건');sys.exit(bool(bad))
