import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
    for width, owner in [(360,False),(1280,True)]:
        messages=[dict(seq=1,phone='01000000000',actor=None,state='수신',body='<b>고객 문의</b>')]
        def mock(route):
            url=route.request.url
            if '/api/' not in url:
                return route.fulfill(path=Path('public')/url.split('/')[-1].split('?')[0])
            req=route.request.post_data_json
            if req['op']=='mailReply':
                assert req['p']==dict(id=1,body='접수했습니다')
                messages.insert(0,dict(seq=2,phone='01000000000',actor='대표' if owner else '유상덕',body=req['p']['body'],state='접수'))
                return route.fulfill(json=dict(state='접수'))
            if req['op']=='mailList':
                return route.fulfill(json=dict(line='15550000',rows=messages))
            route.fulfill(json=dict(who='대표' if owner else '유상덕',owner=owner,inbox='15550000',rows=[],log={}))
        page=browser.new_page(viewport=dict(width=width,height=780))
        page.set_default_timeout(3000)
        page.route('https://test.invalid/**',mock)
        page.on('dialog',lambda dialog:dialog.accept())
        page.goto('https://test.invalid/tm.html')
        page.click('#inbox')
        assert '<b>고객 문의</b>' in page.inner_text('#mail')
        page.click('#mail button')
        page.fill('textarea','접수했습니다')
        page.click('form button')
        page.wait_for_selector('#mailNotice:text("답장을 접수")')
        assert not page.query_selector('textarea')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.click('#return')
        page.wait_for_selector('#mail button')
        print(width,'inbox OK')
    browser.close()
