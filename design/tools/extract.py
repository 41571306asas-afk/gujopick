"""견본 원본에서 고객이 바꿀 데이터를 뽑아 design/samples/<id>.json 을 만든다. 원본은 읽기만 한다.
사용: python3 design/tools/extract.py [빌드된 public 폴더]
화면형 견본 11종과 supercar는 묶음 파일(public/assets/index-e56e1dsf.js)에 있어 `node build.mjs` 뒤에 돌린다."""
import sys,os,re,json,glob,collections,threading,http.server,functools
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));os.chdir(ROOT)
PUB=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else 'public')
BUNDLE='assets/index-e56e1dsf.js'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def copyfile(s,a,b):
        try:super().copyfile(a,b)
        except ConnectionError:pass
def serve(d):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}/'
inter=json.load(open('design/interactions.json'))
js=open(PUB+'/'+BUNDLE).read()
REACT={'cinematic':'TR','car':'IR','pilates':'xR','gym':'wR','hair':'RR','nail':'UR','bakery':'PR','company':'qR','bar':'vR','restaurant':'WR','cafe':'fR'}
LOCAL={'cinematic':{'R':'숫자 띠'},'car':{'Fe':'숫자 띠','zs':'구매 후기'},'pilates':{'r':'목적별 프로그램','a':'회원 후기','n':'시간표'},'gym':{'r':'멤버십 기간','l':'지점','p':'트레이너','m':'숫자 띠'},'hair':{'r':'룩북','a':'디자이너'},'nail':{'o':'이용 순서'},'bakery':{'o':'연혁','l':'남은 수량'},'company':{'r':'첫 화면 장면','l':'숫자 띠','p':'사업 영역','H':'성공 사례','f':'뉴스','v':'연혁'},'bar':{'r':'메뉴 탭 순서'},'restaurant':{'r':'메뉴 분류 순서','m':'손님 후기'},'cafe':{'r':'메뉴 분류 순서','m':'첫 화면 배너','I':'진행 중인 이벤트','v':'매장','y':'소식'}}
PENS={f'pension-{f[8:10]}':f for f in sorted(glob.glob('pension/[01]*.html'))}
HTML={**PENS,'stay':'stay/index.html','bike':'bike/index.html','detailing':'forge13.html','fashion':'wear/mono.html','wear-hood':'wear/hood.html','wear-knit':'wear/knit.html','wear-tailor':'wear/tailor.html','wear-used':'wear/used.html','wear-denim':'wear/denim.html'}
CONST={**{p:{'ROOMS':'객실'} for p in PENS},'bike':{'BIKES':'매물','ROWS':'검수 항목','KIND':'배기량 구분','WAY':'오시는 길','HRS':'시승 예약 시각'},'supercar':{'COLORS':'차체 색과 가격'},'detailing':{'scenes':'영상 장면별 문구','colors':'색 이름','chips':'색값','jobs':'시공 항목','cases':'시공 사례','stages':'시공 과정'},
 'fashion':{'T':'첫 화면 상의','B':'첫 화면 하의','IT':'상의 순서','IB':'하의 순서'},'wear-hood':{'C':'첫 화면 색','Z':'치수'},'wear-knit':{'S0':'첫 화면 앞의 세 상품 짜임 설명','HQ':'큰 사진 연결'},'wear-denim':{'HB':'세탁 습관','CT':'색과 가격','TX':'기간별 문구'}}
CONST['pension-02']['OPTIONS']='추가 옵션';CONST['pension-04']['OPTS']='기념일 옵션';CONST['pension-05'].update(COLORS='색종이 색',items='흐르는 문구');CONST['pension-09']['DAY']='하루 일정'
CONST['pension-07']['extraNames']='추가 항목 이름';CONST['pension-08']['extraNames']='추가 항목 이름'
FRAME={**{p:p[-2:] for p in PENS},'fashion':'11','stay':'12','bike':'13','dealer-3d':'14','detailing':'15','supercar':'16'}
LIST={'menu':'상품','features':'특징','heroActions':'첫 화면 버튼'}
COLS={'BIKES':['이름','연식(년)','주행거리(km)','배기량(cc)','가격(만원)','한 줄 소개','검수 결과(ROWS 순서, 앞에 !가 있으면 손볼 곳)'],'KIND':['이름','조건식'],'WAY':['교통수단','요약','약도 경로 좌표','안내 단계 [경로 번호, 제목, 설명]'],
'scenes':['시작 시각(초)','윗줄','아랫줄','설명'],'jobs':['이름','설명','금액 [세단·쿠페, 중형, 대형](만원)','소요 시간','사진 번호(음수는 forge-stories 칸)'],'stages':['제목','설명','사진 번호'],'cases':['차량','전 사진','후 사진','차종 번호','시공 번호','설명','재료','후기'],
'T':['이름','판매가(원)','색'],'B':['이름','판매가(원)','색'],'C':['색 이름','색값'],'S0':['이름','표시 가격','설명','짧은 이름','돋보기 첫 위치 [가로, 세로]','짜임 정보 [값, 설명]'],'HB':['습관','빠지는 속도 배수'],'CT':['이름','설명','표시 가격','기간 눈금(개월)'],'TX':['시작 개월','제목','설명']}
MORE={'stay':[{'name':'1박 요금','value':520000,'label':'금·토','code':'[5,6].includes(d.getDay())?520000:390000'},{'name':'1박 요금','value':390000,'label':'일~목','code':'[5,6].includes(d.getDay())?520000:390000'},{'name':'예약 마감 예시 계산식','code':'full=d=>'},{'name':'위치(해 지는 시각 계산)','value':[37.5,127.5],'code':'la=37.5*Math.PI/180'}],
'bike':[{'name':'쉬는 요일','value':1,'label':'월요일','code':'if(d.getDay()!==1)DAYS.pus'}],'wear-tailor':[{'name':'기장 범위(cm)','value':[96,104],'code':'aria-valuemin="96" aria-valuemax="104"'},{'name':'키 범위(cm)','value':[165,181],'code':'min="165" max="181"'}],'wear-hood':[{'name':'남은 수량(예시)','value':63,'code':'left=63'},{'name':'전체 수량','value':200,'code':'length:200'},{'name':'셔터 열리는 시각','value':'24:00','code':'m.setHours(24,0,0,0)'}],
'wear-knit':[{'name':'돋보기 배율','value':2.5,'code':'Z=2.5'}],'pension-02':[{'name':'마감일 예시(오늘부터 며칠 뒤)','value':[3,4,11,18,25],'code':'[3,4,11,18,25].forEach'}],'pension-01':[{'name':'첫 화면 전환(ms)','value':5600,'code':'DUR=5600'}]}
# 한 장만 바꾸면 연출이 깨지는 사진. free가 아닌 것만 적는다. set=묶음째 교체, fixed=고객 교체 불가
LOCK={'stay':[('stay-(day|eve)|day|eve|dusk','set','낮과 저녁이 같은 구도로 겹친다')],'bike':[('ride-','fixed','시동 연출 묶음'),('moto-hero','set','조명별로 겹치는 같은 구도의 사진')],
'detailing':[('forge13-[01]\\.','set','무광·유광 비교 두 장'),('forge-|g63','fixed','여러 칸을 한 장에 모은 사진 또는 영상 첫 장면')],'supercar':[('poster','fixed','영상 첫 장면')],
'wear-hood':[('hcream|hgray|hnavy','set','색만 다른 같은 구도의 사진')],'wear-tailor':[('hc','fixed','기장별 밑단이 이어지는 묶음')],'wear-denim':[('df|ds','fixed','물 빠짐 단계가 겹치는 묶음')],'fashion':[('p/[tb]','set','허리에서 상의와 하의가 이어지는 사진')]}
def num(s,extra=''):
    """계산식에 쓰는 숫자 상수"""
    out=[]
    for m in re.finditer(r'\b((?:WEEKEND|EXTRA|EXTRA_GUEST|EXTRA_PER_PERSON|DUR))\s*=\s*([\d.]+)',s): out.append({'name':m[1],'value':float(m[2]) if '.' in m[2] else int(m[2]),'code':m[0]})
    for m in re.finditer(r'[^\n;]*?(?:\*\s?(\d{4,6})\s?\*\s?n|\*\s?(\d{4,6})\s?\*\s?nights|(?:opt|pf|bf|total)\s?\+?=\s?(\d{4,6})|\*\s?(1\.2|0\.1)\b)[^\n;]*',s):
        c=m[0].strip()
        if len(c)<170: out.append({'name':'계산식 안 숫자','value':next(float(x) if '.' in x else int(x) for x in m.groups() if x),'code':c})
    return out
def order():
    i=js.index('var Ce=[');return i
def fin(v,imgs):
    """묶음 안 이름을 실제 파일 주소로"""
    if isinstance(v,str):
        m=re.fullmatch(r'<([A-Za-z_$][\w$]*)>',v)
        if m and m[1] in imgs:return imgs[m[1]]
        return v
    if isinstance(v,list):return [fin(x,imgs) for x in v]
    if isinstance(v,dict):return {k:fin(x,imgs) for k,x in v.items()}
    return v
imgs={m[1]:m[2] for m in re.finditer(r'\b([A-Za-z_$][\w$]{0,3})="(?:\.)?(/assets/[^"]+\.(?:jpg|jpeg|webp|png|svg|mp4))"',js)}
def shape(rows):
    r=rows[0] if isinstance(rows,list) and rows else rows
    if isinstance(rows,dict) and rows and all(isinstance(x,dict) for x in rows.values()): r=next(iter(rows.values()))
    t=lambda x:'number' if isinstance(x,(int,float)) and not isinstance(x,bool) else 'boolean' if isinstance(x,bool) else 'list' if isinstance(x,list) else 'object' if isinstance(x,dict) else 'image' if isinstance(x,str) and re.search(r'\.(jpg|jpeg|webp|png)(\?|$)|images\.unsplash',x) else 'text'
    return {k:t(x) for k,x in r.items()} if isinstance(r,dict) else None
def col(label,rows,where,**k):
    o={'label':label,'where':where,'count':len(rows) if isinstance(rows,(list,dict)) else 1}
    f=shape(rows)
    if f:o['fields']=f
    o.update(k);o['rows']=rows;return o
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader']);src=serve(ROOT);p=b.new_page();p.goto(src+'design/interactions.json');p.add_script_tag(path='design/tools/extract.js')
    # 화면형 견본의 기본 데이터
    i=js.index('var Ce=');raw=p.evaluate("([s])=>gpRaw(' '+s.slice(4),'Ce')",[js[i:i+140000]]);Ce=p.evaluate('c=>gpEval(c)',raw);assert isinstance(Ce,list),Ce
    push=[]
    for m in re.finditer(r'Ce\.push\(',js):
        j=m.end();a=js[j:j+400000]
        spread=a.startswith('...');a=a[3:] if spread else a
        c=p.evaluate("s=>gpRaw(' x='+s,'x')",a[:400000]);v=p.evaluate('c=>gpEval(c)',c);push+=v if spread else [v]
    allS=Ce+push;allS[1],allS[12]=allS[12],allS[1];assert len(allS)==32,len(allS)
    # 렌더링한 화면에서 사진 칸 비율과 색 변수를 잰다
    def measure(url,paths):
        out={}
        for w,h,k in((412,860,'mobile'),(1440,900,'pc')):
            q=b.new_page(viewport={'width':w,'height':h})
            try:
                q.goto(url,wait_until='domcontentloaded',timeout=20000);q.wait_for_timeout(900)
                out[k]=q.evaluate("P=>P.map(s=>{try{const e=document.querySelector(s);if(!e)return null;const w=e.offsetWidth,h=e.offsetHeight;return w>8&&h>8?[w,h]:null}catch{return null}})",paths)
                if k=='pc': out['vars']=q.evaluate("""()=>{const o={};for(const s of document.styleSheets){let r;try{r=s.cssRules}catch{continue}for(const x of r)if(x.selectorText&&/(^|,)\\s*(:root|html)\\s*(,|$)/.test(x.selectorText))for(const n of x.style)if(n.startsWith('--')){const v=x.style.getPropertyValue(n).trim();if(/^(#|rgb|hsl)/.test(v))o[n]=v}}return o}""")
            except Exception as e: out.setdefault('error',str(e)[:80])
            q.close()
        return out
    for no,s in enumerate(allS,1):
        id=s['id'];base={k:fin(s.get(k),imgs) for k in s};o={'contract':1,'id':id,'no':no,'name':s['name'],'category':s['category'],'structure':s['structureLabel']}
        if id in REACT:
            fn=REACT[id];a=js.rindex('function '+fn+'({sample:e');e=re.compile(r'\}function [A-Za-z$]+\(').search(js,a+20).start()+1;code=js[a:e]
            o['source']={'kind':'component','file':'public/'+BUNDLE,'component':fn,'data':f'Ce[id={id}]','note':'묶음 파일은 저장소에 samples*.tar로 들어 있고 빌드 때 풀린다. 이름이 짧게 줄어 있으니 함수 이름이 아니라 견본 id와 문구로 찾는다.'}
            o['business']={k:base[k] for k in('name','address','hours','closed')};o['theme']=[{'key':k,'value':base[k],'at':f'Ce[id={id}].{k}'} for k in('accent','accentSoft')]
            T=[]
            def add(k,v):
                if isinstance(v,str) and v: T.append({'key':k,'value':v,'at':f'Ce[id={id}].{k}'})
            for k in('headline','sub','aboutTitle','about','menuTitle','menuSub','cardAction','cta'):add(k,base.get(k))
            for k in('navLabel','eyebrow','title','desc','cta','subCta'):add('quote.'+k,base['quote'].get(k))
            C={k:col(LIST[k],base[k],f'Ce[id={id}].{k}') for k in LIST if base.get(k)};C['steps']=col('진행 과정',base['quote']['steps'],f'Ce[id={id}].quote.steps')
            skip=[]
            for v,l in LOCAL[id].items():
                r=p.evaluate("([s,n])=>gpRaw(s,n)",[code,v]);assert r,(id,v);skip.append(r)
                rows=fin(p.evaluate("([c,k])=>gpEval(c,k)",[r,{'e':{k:base[k] for k in('photo','detailPhoto','spacePhoto','photoAlt','detailAlt','spaceAlt','name')}}]),imgs);assert not(isinstance(rows,dict) and 'error' in rows),(id,v,rows)
                C[v]=col(l,rows,f'{fn} 안의 배열 {v}',hardcoded=True)
            whole=code
            for c in set(re.findall(r'[sc]\(([A-Za-z$]{1,3}),\{[^{}]*sample:e',code)):
                q=js.rfind('function '+c+'({sample:e')
                if q>=0:whole+=js[q:re.compile(r'\}function [A-Za-z$]+\(').search(js,q+20).start()+1]
            for t in T:
                f=t['key'].split('.');t['used']=('e.'+t['key'] in whole) or f[0]=='quote' and ('e.quote.'+f[1] in whole or '=e.quote' in whole)
            o['text']=T;o['fixedText']=p.evaluate("([c,k])=>gpWords(c,k)",[code,skip])
            o['images']=[{'key':k,'src':base[k],'alt':base.get(k.replace('Photo','Alt') if k!='photo' else 'photoAlt',''),'at':f'Ce[id={id}].{k}'} for k in('photo','detailPhoto','spacePhoto')]
            o['images']+=[{'key':'code.image%d'%(n+1),'src':imgs[x],'alt':'','at':fn+' 안의 '+x,'hardcoded':True} for n,x in enumerate(dict.fromkeys(re.findall(r'(?:src|photo):([A-Za-z_$][\w$]{0,2})\b(?![.(])',code.replace(''.join([]),'')))) if x in imgs]
            o['videos']=[];o['collections']=C;o['rules']=[]
        elif id=='dealer-3d':
            q=b.new_page();q.goto(src+'design/interactions.json')
            d=q.evaluate("async()=>{const m=await import('/dealer/js/presets.js'),s=await import('/dealer/js/schema.js'),c=m.compose('import');for(const x of c.cars){delete x.reportDate;delete x.created}return{shop:c.shop[0],cars:c.cars,types:m.TYPES,models:s.MODELS,paints:s.PAINTS,walls:s.WALLS,bodies:s.BODIES,fuels:s.FUELS,gears:s.GEARS,status:s.STATUS,fees:s.FEES,empty:s.EMPTY_SHOP}}");q.close()
            sh=d['shop'];h=p.evaluate('s=>gpHtml(s)',open('dealer/index.html').read())
            o['source']={'kind':'app','file':'dealer/index.html','data':'dealer/js/presets.js compose(type)','schema':'dealer/js/schema.js','note':'매물 입력 규격과 법정 표시 점검이 이미 schema.js에 있다. 자체 관리 화면(admin.js)과 저장(store.js, localStorage)은 체험용이다.'}
            o['business']={k:sh[k] for k in('name','phone','kakao','address','hours','ceo','bizno','union','unionPhone')};o['theme']=[{'key':'accent','value':sh['accent'],'at':'shop.accent'}]
            o['text']=[{'key':'shop.'+k,'value':sh[k],'at':'shop.'+k} for k in('sign','line','intro')];o['fixedText']=h['text'];o['images']=h['images'];o['videos']=[]
            o['collections']={'cars':col('매물(수입차 예시)',d['cars'],'compose("import").cars',max=300,omitted=['reportDate(점검일)','created(등록 시각)'],price='만원 단위 숫자'),'staff':col('종사원',sh['staff'],'shop.staff'),'types':col('업체 유형 네 가지',d['types'],'TYPES'),'models':col('전시관 모델',d['models'],'schema.js MODELS',adminOnly=True)}
            o['options']={k:d[k] for k in('paints','walls','bodies','fuels','gears','status','fees')};o['rules']=[{'name':'총비용','code':'price*10000 + fees 합계','where':'schema.js total()'}]
        else:
            if id=='supercar':
                a=js.index('var Hg=`')+7;z=js.index('`',js.index('</html>',a))+1;html=p.evaluate('c=>gpEval(c)',js[a:z]);file='public/'+BUNDLE;url=None;o['source']={'kind':'html-in-bundle','file':file,'data':'Hg(문자열로 든 HTML)'}
            else:
                file=HTML[id];html=open(file).read();o['source']={'kind':'html','file':file,'url':'/'+file}
            h=p.evaluate('s=>gpHtml(s)',html);sc='\n'.join(re.findall(r'<script(?![^>]*(?:ld\+json|src=))[^>]*>(.*?)</script>',html,re.S))
            C={}
            for v,l in CONST.get(id,{}).items():
                rows=p.evaluate("([s,n])=>gpLit(s,n)",[sc,v])
                if rows is None:
                    raise SystemExit((id,v))
                assert not(isinstance(rows,dict) and 'error' in rows),(id,v,rows)
                k={}
                names=[r.get('name') for r in (rows.values() if isinstance(rows,dict) else rows) if isinstance(r,dict) and r.get('name')]
                if v=='ROOMS':
                    body=re.sub(r'<script.*?</script>','',html,flags=re.S);k['alsoInHtml']={n:body.count(n) for n in names if body.count(n)}
                if v in COLS:k['columns']=COLS[v]
                C[v]=col(l,rows,f'{file}의 {v}',**k)
            if 'globalThis.STORE=' in html:
                st=json.loads(re.search(r'globalThis\.STORE=(\{.*?\})</script>',html,re.S)[1]);C['STORE']={'label':'쇼핑몰 설정과 상품','where':file+'의 globalThis.STORE','count':len(st['items']),'fields':{'n':'이름','p':'정가(원, 숫자)','s':'할인율(%)','c':'분류','v':'색 목록 [이름, 색값, 사진 키]','z':'치수표 종류 top|pant|set|one','zs':'사이즈 목록(선택)','d':'설명','m':'소재와 세탁','t':'꼬리표','o':'사이즈 또는 짧은 안내'},'price':'판매가 = 정가×(1-할인율) 후 100원 단위 반올림','rows':st['items'],'settings':{k:v for k,v in st.items() if k!='items'}}
                o['shared']='design/samples/_shop.json'
            o['business']={};
            for t in h['text']:
                if t.get('business') and t['business'] not in o['business']:o['business'][t['business']]=t['value']
            o['business']['name']=s['name'];o['text']=h['text']
            cssimg=[{'key':f'css.image{n+1}','src':u,'alt':'','at':'<style> 안의 배경','css':True} for n,u in enumerate(dict.fromkeys(u for u in re.findall(r'url\([\'"]?([^\'")]+)',''.join(re.findall(r'<style.*?</style>',html,re.S))) if re.search(r'\.(webp|jpg|jpeg|png)|unsplash',u)))]
            jsimg=[{'key':f'script.image{n+1}','src':u,'alt':'','at':'<script> 안','hardcoded':True} for n,u in enumerate(dict.fromkeys(re.findall(r'[\'"`]((?:img/|p/|https://images\.unsplash|assets/)[^\'"`]+)[\'"`]',sc))) if not re.search(r'\.(mp4|glb)',u)]
            o['images']=h['images']+cssimg+jsimg;o['videos']=h['videos'];o['collections']=C
            o['videos']+=[{'key':f'script.video{n+1}','sources':[u],'at':'<script> 안'} for n,u in enumerate(dict.fromkeys(re.findall(r'[\'"`]([^\'"`\s]+\.mp4)[\'"`]',sc)))]
            o['rules']=(num(sc) if id!='supercar' else [])+[x for x in MORE.get(id,[]) if x['code']!='DUR=5600' or 'DUR' not in str(num(sc))]
            for x in MORE.get(id,[]):assert x['code'] in html,(id,x['code'])
            o['palette']=[k for k,_ in collections.Counter(c.lower() for c in re.findall(r'#[0-9a-fA-F]{6}\b',''.join(re.findall(r'<style.*?</style>',html,re.S)))).most_common(8)]
            if h['inputs']:o['rules']+=[{'name':'옵션 금액(HTML value)','value':int(x['value']),'label':x.get('label') or x.get('near'),'at':x['at']} for x in h['inputs']]
            m=measure(src+file,[x['at'] for x in h['images']]) if id!='supercar' else {}
            for n,x in enumerate(h['images']):
                for k in('mobile','pc'):
                    v=(m.get(k) or [None]*999)[n]
                    if v:x[k]=v
            o['theme']=[{'key':k,'value':v,'at':':root '+k} for k,v in (m.get('vars') or {}).items()]
            if id=='supercar':o['theme']=[{'key':m[1],'value':m[2],'at':':root '+m[1]} for m in re.finditer(r'(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})',html[:20000])]
        o['videos']=o['videos']
        for x in o['images']:
            for r,m,w in LOCK.get(id,[]):
                if x['src'] and re.search(r,x['src'].split('/')[-1] if '/[' not in r else x['src']):x['replace']=m;x['why']=w;break
        for t in o['text']:t['max']=max(len(t['value'])+4,round(len(t['value'])*1.25))
        o['interactions']=inter[id];o['engine']={'template-core':{'template':id if not id.startswith('wear-') else None,'renderer':('frame-'+FRAME[id]) if id in FRAME else 'customer-layout' if id in REACT else None}}
        json.dump(o,open(f'design/samples/{id}.json','w'),ensure_ascii=False,indent=1);print(no,id,'문구',len(o['text']),'고정문구',len(o.get('fixedText',[])),'사진',len(o['images']),'영상',len(o['videos']),'목록',{k:v['count'] for k,v in o['collections'].items()},'규칙',len(o['rules']),'색',len(o['theme']))
    # 저장소 안 견본 사진·영상의 실제 크기
    A={}
    q=b.new_page();q.goto(src+'design/interactions.json')
    for f in sorted(sum((glob.glob(g) for g in('bike/img/*','stay/img/*','wear/p/*','wear/card*','bike/card*','stay/card*','forge13*.webp','forge-*.webp','g63-*')),[])):
        if f.endswith('.html'):continue
        v={'bytes':os.path.getsize(f)}
        if re.search(r'\.(webp|jpg|png)$',f):v['size']=q.evaluate("async u=>{const i=new Image;i.src='/'+u;await i.decode();return[i.naturalWidth,i.naturalHeight]}",f)
        A[f]=v
    json.dump(A,open('design/samples/_files.json','w'),ensure_ascii=False,indent=0);print('_files',len(A))
    # 의류 6종이 함께 쓰는 쇼핑몰 화면의 고정 문구와 치수
    sj=open('wear/shop.js').read()
    shop={'contract':1,'id':'_shop','label':'의류 쇼핑몰 6종 공용(shop.js)','sizes':p.evaluate("s=>gpLit(s,'SZ')",sj),'sizeTables':p.evaluate("s=>gpLit(s,'TB')",sj),'photoLinks':p.evaluate("s=>gpLit(s,'ALT')",sj),'fixedText':p.evaluate("s=>gpWords(s)",sj),'overrides':'글자, 색, 상품은 STORE를 바꾸면 반영된다. 하단 사업자 정보는 STORE.biz(owner, num, mail, addr, tel, hour)가 있으면 그 값을 쓴다.'}
    json.dump(shop,open('design/samples/_shop.json','w'),ensure_ascii=False,indent=1);print('_shop',len(shop['fixedText']))
