"""Isolated full catalogue. A new in-memory API per group avoids the daily trial limit."""
from pathlib import Path
import uuid,os
exec(Path(__file__).with_name('self.py').read_text().split('with sync_playwright()')[0])
def session():
 return subprocess.Popen(['node','qa/isolated-desk.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
def act(action,**data):
 out=call('customer',dict(action=action,token=str(uuid.uuid4()),**data))
 assert out['status']==200,(action,out)
 return out['d']
def browser(pw):
 return pw.chromium.launch(executable_path=os.environ.get('TEST_CHROME','/tmp/chromium'),args=['--no-sandbox','--disable-webgl'])
names=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {styles} from './studio/self.mjs';console.log(JSON.stringify(styles.map(t=>t[0])))"]))
wear=['fashion']+[n for n in names if n.startswith('wear-')]
assert len(names)==len(set(names))==32
with sync_playwright() as pw:
 for i,t in enumerate(wear+[n for n in names if n not in wear]):
  if i%4==0:
   node.terminate();node=session();b=browser(pw)
  p=dict(template=t,registration=str(1000000000+i),shop='테스트상점',phone='01000000000',industry='의류' if t in wear else '중고폰 매입',representative='테스트',items='상의 | 45000 | 설명\n하의 | 36000 | 설명',intro='고객 소개',tagline='최초 제목',background='#e1efec')
  act('selfPublish',profile=p,consent=True)
  o=act('list')['rows'][0];key=o['trial']['key']
  p['tagline']='수정된 제목'
  act('selfEdit',profile=p,consent=True,id=o['receipt'],version=o['version'])
  assert act('list')['rows'][0]['trial']['key']==key
  for w in [390,1440]:
   c=b.new_context(viewport={'width':w,'height':884},reduced_motion='reduce')
   v=c.new_page();v.set_default_timeout(9000);v.on('pageerror',lambda e:errors.append((t,w,str(e)[:140])))
   c.route('**/*',lambda r:route(r,'anonymous'))
   try:
    res=v.goto('https://desk.local/api/projects?trial='+key,wait_until='domcontentloaded')
    assert res.status==200 and '수정된 제목' in v.title()
    if t in wear:
     v.wait_for_function('globalThis.READY===1')
     assert v.locator('#shop').inner_text().find('상의')>=0
     assert '테스트상점' in v.locator('#shopend').inner_text()
     if t=='wear-knit':
      v.locator('#tb button').last.click()
      assert v.locator('#nm').inner_text()=='하의'
     if t=='fashion':v.locator('#go').click()
     if t=='wear-used':assert v.locator('.c').count()>=1
     if t=='wear-denim':v.locator('#cut button').last.click()
    else:
     v.wait_for_function("!document.querySelector('#starting') && document.body.innerText.length>10")
    v.wait_for_timeout(100)
   except Exception as e:errors.append((t,w,str(e)[:100]))
   c.close()
  print(t,[e for e in errors if e[0]==t] or 'PASS',flush=True)
  if i%4==3:b.close()
 node.terminate()
 assert not errors,errors

