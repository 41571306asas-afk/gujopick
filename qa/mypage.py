"""마이페이지의 내 홈페이지 칸. 만든 홈페이지가 나오고 관리하기를 누르면 관리페이지가 열리는지 본다.
실행: qa/maker-server.mjs 4173 을 띄운 뒤  GP_PUBLIC=<빌드 결과>/public python3 qa/mypage.py"""
from playwright.sync_api import sync_playwright
import json,os,sys
B='http://localhost:4173';shots=sys.argv[1] if len(sys.argv)>1 else '';R=os.environ['GP_PUBLIC']+'/';HTML=open(R+'_service/root/index.html').read()
U={'id':'u','name':'김사장','email':'shop@example.com','role':'customer','phone':'01000000000','shopName':'예시 가게','isActive':True}
def acc(r):
    op=json.loads(r.request.post_data or '{}').get('op')
    r.fulfill(json={'user':U} if op!='getMyPage' else {'user':U,'applications':[],'contracts':[],'payments':[],'customers':[],'revisions':[],'revisionRequests':[],'reports':[],'performanceRecords':[],'metrics':[],'activities':[]})
with sync_playwright() as p:
    b=p.chromium.launch();bad=0
    def ok(t,x,m=''):
        global bad
        print(('PASS ' if x else 'FAIL ')+t,'' if x else m);bad+=not x
    q=b.new_context().new_page();q.goto(B+'/qa/shops');S=json.loads(q.inner_text('body'));q.context.close()
    for m,k in(('pc',dict(viewport={'width':1280,'height':900})),('m',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True))):
        for who in('있음','없음'):
            c=b.new_context(**k);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]))
            if who=='있음':c.add_cookies([{'name':'qa','value':S['fashion']['qa'],'url':B}])
            g.route(B+'/',lambda r:r.fulfill(body=HTML,content_type='text/html'));g.route('**/api/account',acc)
            if who=='없음':g.goto(B+'/qa/login?who=customer')
            # 시험 서버에는 웹플랫폼과 구조픽 ME 목록이 없어 빈 목록을 준다
            g.route('**/api/hub',lambda r:r.fulfill(json={'hubs':[]}));g.route('**/api/me',lambda r:r.fulfill(json={'sites':[]}))
            g.goto(B+'/#/mypage');g.reload();g.wait_for_timeout(3500)
            t=g.evaluate("(e=>(e?.shadowRoot||e)?.textContent||'')(document.querySelector('gp-my'))");t=t[t.rfind('}')+1:];ok(m+' '+who+' 마이페이지',('내가 만든 것' in t and '수정' in t) if who=='있음' else '홈페이지 만들기' in t,t);ok(m+' '+who+' 오류 없음, 넘침 없음',not er and g.evaluate('document.documentElement.scrollWidth<=innerWidth'),er[:2]);print('   ',t);shots and g.screenshot(path=f'{shots}/my-{m}-{who}.png')
            if who=='있음':
                g.evaluate("document.querySelector('gp-my').shadowRoot.querySelector('a[href*=desk]').click()");g.wait_for_selector('.dk-body>*',timeout=15000);ok(m+' 누르면 관리페이지','#/desk/ST-' in g.url,g.url)
            c.close()
    b.close()
print('실패',bad);sys.exit(1 if bad else 0)
