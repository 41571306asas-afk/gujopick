import os
from playwright.sync_api import sync_playwright
from pathlib import Path
def mock(route):
    global rows,logged
    url=route.request.url
    if '/api/' not in url:
        route.fulfill(path=Path('public')/url.split('/')[-1].split('?')[0]);return
    data=route.request.post_data_json
    op=data['op']; p=data.get('p',{})
    if op=='login': logged=True
    if op=='save': rows=[dict(id='one',data=p['data'],version=1)]
    if op=='smsSend':rows[0]['data']['sms']='미동의'; rows[0]['data']['proof']=''
    route.fulfill(json=dict(enabled=True,state='접수',used=0,month='2026-12',log={'one':{'state':'접수'}},id='one',who='유상덕',owner=False,events=[],rows=rows,sender='01000000000',optout='0800000000') if logged else dict(auth=False))
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
    for width in [360,1280]:
        rows=[];logged=False
        a=b.new_page(viewport=dict(width=width,height=800))
        a.set_default_timeout(2500);a.route('https://test.invalid/**',mock)
        a.on('pageerror',lambda e: print(e));a.on('dialog',lambda d:d.accept())
        a.goto('https://test.invalid/tm.html')
        def fill(k,v):a.fill('[name='+k+']',v)
        fill('id','7127');fill('password','mock-only-credential')
        a.click('.primary');a.click('#new')
        for k,v in dict(name='샘플 <업체>',source='자체 신청',phone='01000000000',next='2026-12-28T12:00',amount='99000',proof='요청 12/27').items():fill(k,v)
        for k,v in dict(deal='계약',call='재통화',sms='1회 동의').items():a.select_option('[name='+k+']',label=v)
        assert a.is_checked('#auto')
        a.click('.primary')
        a.wait_for_selector('#error:text("저장 완료 · 문자 접수")')
        assert not a.is_checked('#auto')
        a.click('#back');a.wait_for_selector('.line')
        assert '접수' in a.inner_text('.line') and '99,000원' in a.inner_text('.line')
        assert not a.query_selector('#issue')
        assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
        a.click('.line');a.select_option('[name=call]',label='수신거부')
        assert not a.query_selector('#draft')
        print(width,'OK')
    b.close()