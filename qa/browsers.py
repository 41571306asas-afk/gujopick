# 새 문의 알림이 브라우저마다 맞게 안내되는지 본다. 크롬으로 각 브라우저의 이름표와 기능 차이를 흉내 내므로, 실제 기기의 도착 시험을 대신하지는 않는다.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  python3 qa/browsers.py [그림 폴더]
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:4173';shots=sys.argv[1] if len(sys.argv)>1 else '';bad=0
A='Mozilla/5.0 (Linux; Android 16; SM-S938N) AppleWebKit/537.36 (KHTML, like Gecko) ';W='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';I='Mozilla/5.0 (iPhone; CPU iPhone OS %s like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
G='https://fcm.googleapis.com/fcm/send/qa-token-1234567890'
# 이름, 이름표, 휴대폰인지, 알림 기능이 있는지, 홈 화면 앱인지, 알림 주소, 보여야 하는 말
L=[('크롬 PC',W,0,1,0,G,'시험 알림 보내기'),('엣지 PC',W+' Edg/159.0.0.0',0,1,0,'https://wns2-pn1p.notify.windows.com/w/?token=qa1234567','시험 알림 보내기'),('오페라 PC',W+' OPR/131.0.0.0',0,1,0,G,'시험 알림 보내기'),('웨일 PC',W.replace('Safari','Whale/4.35.0.0 Safari'),0,1,0,G,'시험 알림 보내기'),
('파이어폭스 PC','Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:152.0) Gecko/20100101 Firefox/152.0',0,1,0,'https://updates.push.services.mozilla.com/wpush/v2/qa1234567890','시험 알림 보내기'),('사파리 맥','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',0,1,0,'https://web.push.apple.com/QA1234567890','시험 알림 보내기'),
('크롬 안드로이드',A+'Chrome/159.0.0.0 Mobile Safari/537.36',1,1,0,G,'시험 알림 보내기'),('삼성 인터넷',A+'SamsungBrowser/30.0 Chrome/146.0.0.0 Mobile Safari/537.36',1,1,0,G,'시험 알림 보내기'),('오페라 안드로이드',A+'Chrome/150.0.0.0 Mobile Safari/537.36 OPR/92.0.0.0',1,1,0,G,'시험 알림 보내기'),('웨일 안드로이드',A+'Chrome/150.0.0.0 Whale/3.6.0.0 Mobile Safari/537.36',1,1,0,G,'시험 알림 보내기'),
('네이버 앱 안드로이드',A+'Version/4.0 Chrome/150.0.0.0 Whale/1.0.0.0 Crosswalk/29.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.18.1)',1,0,0,'','네이버 앱 안에서'),('카카오톡 안드로이드',A.replace('SM-S938N','SM-S938N; wv')+'Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36;KAKAOTALK 26.1.0',1,0,0,'','카카오톡 안에서'),('기타 앱 안드로이드',A.replace('SM-S938N','SM-S938N; wv')+'Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36',1,0,0,'','앱 안에서 연 화면'),
('사파리 아이폰',I%'18_6'+'Version/26.0 Mobile/15E148 Safari/604.1',1,0,0,'','홈 화면에 추가'),('크롬 아이폰',I%'18_6'+'CriOS/159.0 Mobile/15E148 Safari/604.1',1,0,0,'','홈 화면에 추가'),('아이폰 홈 화면 앱',I%'18_6'+'Mobile/15E148',1,1,1,'https://web.push.apple.com/QA1234567890','시험 알림 보내기'),('구형 아이폰',I%'15_8'+'Version/15.6 Mobile/15E148 Safari/604.1',1,0,0,'','iOS 16.4'),('네이버 앱 아이폰',I%'18_6'+'Mobile/15E148 NAVER(inapp; search; 2000; 12.18.1)',1,0,0,'','사파리'),('카카오톡 아이폰',I%'18_6'+'Mobile/15E148 KAKAOTALK 26.1.0',1,0,0,'','사파리')]
OFF='delete window.Notification;delete window.PushManager;'
ON='''Object.defineProperty(Notification,'permission',{get:()=>'granted'});Notification.requestPermission=async()=>'granted';let S=null;const k=async()=>{const p=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);return new Uint8Array(await crypto.subtle.exportKey('raw',p.publicKey))},b=b=>btoa(String.fromCharCode(...b)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
PushManager.prototype.getSubscription=async()=>S;PushManager.prototype.subscribe=async o=>{const p=await k(),a=crypto.getRandomValues(new Uint8Array(16));return S={endpoint:'%s',options:o,unsubscribe:async()=>{S=null;return true},toJSON:()=>({endpoint:'%s',keys:{p256dh:b(p),auth:b(a)}})}};'''
HOME="Object.defineProperty(navigator,'standalone',{get:()=>true});"
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,ua,m,push,home,url,want in L:
        c=b.new_context(viewport={'width':390,'height':844} if m else {'width':1440,'height':900},is_mobile=bool(m),has_touch=bool(m),user_agent=ua);c.add_init_script((ON%(url,url) if push else OFF)+(HOME if home else ''));g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]))
        g.goto(B+'/maker.html');g.evaluate("fetch('/qa/login?who=customer').then(r=>r.json())");s=g.evaluate("fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.create',way:'sample',asis:true,template:'cafe',industry:'카페',info:{shop:'시험가게',phone:'032-555-0101'}})}).then(r=>r.json())")['id']
        g.goto('about:blank');g.goto(f'{B}/maker.html#/edit/{s}');g.wait_for_selector('.ed .frame',timeout=30000);g.wait_for_timeout(1200);g.locator('[data-tab=ops]').click();g.wait_for_timeout(700);t=g.locator('[data-bell]').first
        if push:g.locator('[data-bell1]').first.click();g.wait_for_timeout(1500)
        x=t.inner_text().replace('\n',' ');v=want in x and not e;bad+=not v;print('PASS' if v else 'FAIL',name,'|',x[:150],e or '',flush=True)
        if push:g.locator('[data-bell0]').first.click();g.wait_for_timeout(700);off='알림 켜기' in t.inner_text();bad+=not off;print('PASS' if off else 'FAIL',name,'끄기')
        elif shots:t.scroll_into_view_if_needed();g.wait_for_timeout(200);g.screenshot(path=f'{shots}/{name}.png')
        c.close()
print('실패',bad);sys.exit(bool(bad))
