errors=[]
from playwright.sync_api import sync_playwright
import subprocess,json,pathlib,sys
node=subprocess.Popen(['node','qa/isolated-desk.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
def call(w,b):
 node.stdin.write(json.dumps({'who':w,'b':b})+'\n');node.stdin.flush()
 return json.loads(node.stdout.readline())
assert call('other',dict(op='list'))['status']==403
assert call('owner',dict(op='smsSend'))['status']==400
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').getenv('TEST_CHROME'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':850})
 p.set_default_timeout(3500)
 def route(r):
  f=r.request.url.split('desk.local/')[-1].split('?')[0]
  if f=='api/tm':
   d=call('owner',r.request.post_data_json)
   return r.fulfill(status=d['status'],json=d['d'])
  if f in ('tm.js','tm.html'):return r.fulfill(path='public/'+f)
  r.abort()
 p.route('**/*',route)
 p.on('dialog',lambda d:d.accept())
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('https://desk.local/tm.html')
 p.get_by_text('Excel용 CSV',exact=False).first.click()
 data='업체명,전화번호,출처,업종,지역\n"테,스트",01000000001,시험,카페,서울\n중복,01000000001,시험,카페,서울\n누락,,시험,카페,서울'
 p.locator('input[type=file]').set_input_files(dict(name='a.csv',mimeType='text/csv',buffer=data.encode()))
 p.get_by_text('등록 예정 1건',exact=False).wait_for()
 p.click('#commitBatch')
 p.locator('[data-row]').first.wait_for()
 assert len(call('owner',dict(op='list'))['d']['rows'])==1
 print('PASS TM duplicate filter, upload, staff restriction and SMS block',errors)
 assert not errors
node.terminate()
