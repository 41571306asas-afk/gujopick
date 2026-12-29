# 견본 바로 고쳐 보기. 로그인하지 않은 손님이 견본 41종을 그대로 열어 고치고, 로그인한 뒤 내 홈페이지로 저장하는지 본다.
# 실행: GP_PUBLIC=<빌드 결과>/public node --no-warnings qa/maker-server.mjs 4173  다음에  python3 qa/try.py [견본 이름,...] [그림 폴더]
import json,re,sys,subprocess
from playwright.sync_api import sync_playwright
B='http://localhost:4173';bad=0;pick=set(filter(None,(sys.argv[1] if len(sys.argv)>1 else '').split(',')));shots=sys.argv[2] if len(sys.argv)>2 else ''
IDS=json.loads(subprocess.run(['node','--no-warnings','-e',"const {SAMPLES}=await import('./studio/showcase.mjs'),{originals}=await import('./studio/site/originals.mjs');const o=new Set(originals().map(x=>x.id));console.log(JSON.stringify(SAMPLES.map(s=>o.has(s)?s:s.split('-')[1])))"],capture_output=True,text=True,check=True).stdout)
if pick:IDS=[i for i in IDS if i in pick]
def ok(n,v,x=''):
    global bad;print('PASS' if v else 'FAIL',n,'' if v else str(x)[:300],flush=True);bad+=not v
DOC='(id)=>JSON.parse(localStorage.getItem("gp-try-"+id)||"null")?.doc'
def errs(g):
    e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]));return e
def ready(g):
    g.wait_for_selector('.ed.try .frame',timeout=30000);g.wait_for_timeout(1800)
def shopname(g,v):
    g.locator('[data-tab=info]').click();g.wait_for_selector('[data-info] [name=shop]');f=g.locator('[data-info] [name=shop]');f.fill(v);f.press('Tab');g.wait_for_timeout(300)
def text(g,v):
    # 화면 왼쪽(휴대폰은 아래) 메뉴에서 첫 문구 칸을 고친다
    t=g.locator('[data-tab=text]')
    if t.count():
        t.click();z=g.locator('.panel details[data-zone]')
        for i in range(z.count()):
            if not z.nth(i).get_attribute('open') is None:continue
            z.nth(i).locator('summary').click();f=z.nth(i).locator('textarea[data-x],input[data-k=text]')
            if f.count():f.first.fill(v);g.wait_for_timeout(200);return True
        return False
    g.locator('[data-tab=sections]').click();g.locator('.panel [data-sec]').first.click();f=g.locator('.panel [data-f]').first;f.fill(v);g.wait_for_timeout(500);return True
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,w,h,m in [('pc',1440,900,False),('m',390,844,True)]:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m)
        for i in IDS:
            g=c.new_page();e=errs(g);posts=[];g.on('request',lambda r:posts.append(r.post_data or '') if r.method=='POST' else None)
            g.goto(f'{B}/maker.html#/try/{i}')
            try:ready(g)
            except Exception as x:ok(f'{n} {i} 열림',False,x);g.close();continue
            if shots:g.screenshot(path=f'{shots}/{n}-{i}.png')
            word='고친 문구 '+i;did=text(g,word);g.wait_for_timeout(1700);d=g.evaluate(DOC,i)
            ok(f'{n} {i} 문구를 고치면 이 기기에 남음',did and word in json.dumps(d,ensure_ascii=False),d and str(d)[:120])
            sent=[x for x in posts if not re.search(r'"action":"site\.(catalog|template)"',x) and '"project"' not in x and '"t":' not in x]
            ok(f'{n} {i} 로그인도 서버 저장도 없음',not [x for x in sent if 'site.' in x] and g.locator('dialog').count()==0,sent)
            ok(f'{n} {i} 오류 없음, 가로 넘침 없음',not e and g.evaluate('document.documentElement.scrollWidth<=innerWidth'),e)
            g.close()
        c.close()
    # 고치기 → 사진 → 새로고침 → 로그인 → 저장 → 내 홈페이지
    from PIL import Image
    Image.effect_noise((1400,1000),60).convert('RGB').save('/tmp/try-photo.jpg',quality=80)
    for i in [x for x in ('stay','cinematic','gauge','towns') if x in IDS]:
        c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();e=errs(g);g.goto(f'{B}/maker.html#/try/{i}');ready(g)
        text(g,'우리 집 첫 문구');g.locator('[data-tab=photos]').click();g.wait_for_timeout(300);q=g.locator('.pics [data-photo]');q.nth(1 if i in('gauge','towns') else 0).click()
        g.locator('dialog input[type=file]').set_input_files('/tmp/try-photo.jpg');g.wait_for_function('!document.querySelector("dialog [data-ok]").disabled&&!/처리하는/.test(document.querySelector("dialog .notes").textContent)',timeout=30000);g.wait_for_timeout(300);g.locator('dialog [data-ok]').click();g.wait_for_timeout(1800)
        d=g.evaluate(DOC,i);k=set(re.findall(r'img-[a-f0-9]{64}',json.dumps(d)));ok(f'{i} 올린 사진이 이 기기에 남음',len(k)>=1,k)
        g.reload();ready(g);g.wait_for_timeout(500);d2=g.evaluate(DOC,i);ok(f'{i} 새로고침해도 이어짐','우리 집 첫 문구' in json.dumps(d2,ensure_ascii=False) and g.locator('.toast').inner_text().startswith('지난번에'))
        g.locator('[data-tab=photos]').click();ok(f'{i} 새로고침해도 사진이 보임',g.locator('.pics small',has_text='내 사진').count()>=1)
        g.locator('.bar .go').click();ok(f'{i} 저장하기는 로그인을 부탁함','로그인' in g.locator('dialog h2').inner_text());ok(f'{i} 로그인하고 돌아올 곳',g.locator('dialog a.btnlike').first.get_attribute('href')=='/#/login' and g.evaluate('sessionStorage.getItem("gp-try-want")')==i,g.locator('dialog a.btnlike').first.get_attribute('href'))
        g.evaluate("fetch('/qa/login?who=customer').then(r=>r.json())");g.wait_for_timeout(400);g.reload();ready(g)
        ok(f'{i} 로그인하고 돌아오면 저장 창이 바로 열림','저장할게요' in g.locator('dialog h2').inner_text());f=g.locator('dialog form')
        f.locator('[name=shop]').fill('');f.locator('.go').click();ok(f'{i} 업체 이름 없이는 저장하지 않음','업체 이름' in g.locator('.toast').inner_text())
        f.locator('[name=shop]').fill('바람결상회');f.locator('[name=phone]').fill('032-555-0101');f.locator('.go').click();g.wait_for_function('location.hash.startsWith("#/edit/")',timeout=30000);g.wait_for_selector('.ed:not(.try) .frame');g.wait_for_timeout(2500)
        site=g.evaluate('location.hash.slice(7)');o=g.evaluate("id=>fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.open',id})}).then(r=>r.json())",site);t=json.dumps(o['draft'],ensure_ascii=False)
        ok(f'{i} 고친 문구가 내 홈페이지로 옮겨짐','우리 집 첫 문구' in t);ok(f'{i} 업체 이름과 연락처',o['draft']['info'].get('shop')=='바람결상회' and '0101' in o['draft']['info'].get('phone',''));ok(f'{i} 견본 주소는 옮기지 않음','세종대로' not in json.dumps(o['draft']['info'],ensure_ascii=False),o['draft']['info'])
        ks=set(re.findall(r'img-[a-f0-9]{64}',t));ok(f'{i} 사진이 내 계정에 올라감',len(ks)>=1 and all(g.evaluate("k=>fetch('/api/studio?id='+k).then(r=>r.status)",k)==200 for k in ks),ks)
        ok(f'{i} 이 기기 보관분은 비움',g.evaluate(DOC,i) is None);ok(f'{i} 게시 단추로 바뀜',g.locator('.bar .go').inner_text()=='게시');ok(f'{i} 오류 없음',not e,e)
        s=g.evaluate("()=>fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.list'})}).then(r=>r.json())")['sites'];ok(f'{i} 홈페이지는 하나, 99,000원',len(s)==1 and s[0]['price']==99000,s)
        if shots:g.screenshot(path=f'{shots}/saved-{i}.png')
        c.close()
    b.close()
print('실패',bad);sys.exit(bool(bad))
