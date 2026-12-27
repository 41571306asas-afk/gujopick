"""Run with the local memory-only qa/maker-server.mjs on port 4173."""
import os
from playwright.sync_api import sync_playwright
B='http://localhost:'+os.getenv('QA_PORT','4173')
api="b=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json())"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'])
    g=b.new_page(viewport={'width':1440,'height':900})
    errors=[]
    g.on('pageerror',lambda e:errors.append(str(e)))
    g.set_default_timeout(10000)
    g.goto(B+'/qa/login?who=customer')
    id=g.evaluate(api,{'action':'site.create','template':'mall','industry':'중고폰 매입','info':{'shop':'시험가게','owner':'시험대표','registration':'2208110001','phone':'010-0000-0000','address':'서울 중구 세종대로 110','hours':'평일 10시'}})['id']
    url=B+'/maker.html#/edit/'+id
    g.goto(url)
    g.click('[data-tab=leads]')
    g.click('[data-form-settings]')
    g.click('[data-add-question]')
    row=g.locator('[data-list] fieldset').last
    row.locator('[data-label]').fill('상담일')
    row.locator('[data-type]').select_option('date')
    row.locator('[data-req]').check()
    row.locator('[data-up]').click()
    g.check('[name=enabled]')
    g.select_option('[name=unit]','박')
    g.fill('[name=rate]','100000')
    g.fill('[name=base]','5000')
    g.fill('[name=closed]','2099-03-05')
    g.click('.gp-questions .go')
    g.wait_for_timeout(800)
    g.wait_for_function("document.querySelector('.st').textContent==='저장됨'")
    doc=g.evaluate(api,{'action':'site.open','id':id})['draft']
    assert doc['quote']['rate']==100000 and doc['form'][3]['type']=='date',doc['form']
    print('PASS editor reorder, save, reopen')
    g.click('[data-a=publish]')
    g.check('dialog input[type=checkbox]')
    g.click('dialog .go')
    g.wait_for_selector('text=게시했습니다')
    u=g.input_value('dialog input')
    for width in [1440,390]:
        v=b.new_page(viewport={'width':width,'height':840})
        v.set_default_timeout(10000)
        v.on('pageerror',lambda e:errors.append(str(e)))
        v.goto(u)
        v.fill('[name=start]','2099-03-03')
        v.fill('[name=end]','2099-03-06')
        assert '불가능' in v.inner_text('[data-estimate]'),errors
        v.fill('[name=end]','2099-03-05')
        assert '205,000원' in v.inner_text('[data-estimate]')
        assert v.evaluate('document.documentElement.scrollWidth<=innerWidth')
        lead=v.get_attribute('form[data-lead]','data-lead')
        print('PASS quote',width)
        if width==1440:
            post="([url,b])=>fetch(url,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(b)}).then(r=>r.status)"
            body=dict(name='가상고객',phone='01000000000',answers={'q0':'액정 파손','q3':'2099-03-02'},consent=True,start='2099-03-01',end='2099-03-03',total=1)
            for patch in [dict(answers={}),dict(answers={'q0':'임의','q3':'2099-03-02'}),dict(answers={'q0':'액정 파손','q3':'2099-02-29'}),dict(end='2099-03-06')]:
                assert v.evaluate(post,[lead,{**body,**patch}])==400
            assert sorted(v.evaluate("async a=>Promise.all([0,1].map(()=>("+post+")(a)))",[lead,body]))==[200,409]
            assert v.evaluate(post,[lead,{**body,'phone':'010-0000-0000'}])==409
            print('PASS server required, choice, date, closure, concurrent duplicate')
        else:
            v.fill('form [name=name]','=ABC')
            v.fill('form [name=phone]','010-0000-0000')
            v.select_option('form [name=q0]',label='액정 파손')
            v.fill('form [name=q3]','2099-03-02')
            v.check('form [name=consent]')
            v.click('form button[type=submit]')
            v.wait_for_selector('form.sent')
        v.context.close()
    g.reload()
    g.click('[data-tab=leads]')
    g.wait_for_selector('article.lead')
    assert g.locator('article.lead').count()==2
    assert g.locator('article.lead').filter(has_text='205,000원').count()==2
    g.fill('[aria-label="문의 검색"]','ABC')
    assert g.locator('article.lead').count()==1
    with g.expect_download() as download:g.click('[data-export]')
    csv=download.value.path().read_text(encoding='utf-8-sig')
    assert "'=ABC" in csv and '가상고객' not in csv
    g.click('[data-ls="완료"]')
    g.wait_for_selector('article.lead small:text("완료")')
    g.select_option('[aria-label="문의 상태"]',label='완료')
    assert g.locator('article.lead').count()==1
    assert not errors,errors
    print('PASS mobile submission, server repricing, inbox, CSV, status')
    b.close()
