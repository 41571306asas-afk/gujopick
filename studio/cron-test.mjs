import assert from 'node:assert/strict'
import fs from 'node:fs'
import {TIMES,slot,cronOk} from './cron.mjs'
const list=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url))).crons,NAME={'/api/studio-retention':'retention','/api/pay':'pay','/api/settle':'settle','/api/hub?tick=1':'hub','/api/studio-retention?job=trial':'trial'}
// 블로그 알림은 공개된 주소를 검색 회사에 알리기만 하고 스스로 문을 지킨다(api/blog.js)
const mine=list.filter(c=>!c.path.startsWith('/api/blog'));assert.equal(mine.length,5)
for(const c of mine){const [m,h]=c.schedule.split(' ');assert.deepEqual(TIMES[NAME[c.path]],(h==='*'?Array.from({length:24},(_,x)=>String(x)):h.split(',')).map(x=>x.padStart(2,'0')+':'+m.padStart(2,'0')),c.path)}
let doc=null;const save=async fn=>{doc=fn(doc).value},live={VERCEL_ENV:'production'},req=(ua,more={})=>({method:'GET',headers:{'user-agent':ua,...more}}),at=t=>Date.parse('2027-01-02T'+t+'Z')
const go=(name,t,ua='vercel-cron/1.0',env=live,more)=>cronOk(req(ua,more),name,{now:at(t),env,save})
assert.equal(await go('hub','15:05:20'),true);assert.equal(await go('hub','15:05:40'),false) // 같은 회차는 한 번만
assert.equal(await go('hub','12:00:00'),false);assert.equal(await go('hub','16:10:00'),false) // 정해진 시각이 아니면 막는다
doc=null;assert.equal(await go('settle','04:10:05','Mozilla/5.0'),false);assert.equal(await go('settle','04:10:05'),true);assert.equal(await go('settle','08:10:05'),true)
doc=null;assert.equal(await go('pay','01:00:03','vercel-cron/1.0',{VERCEL_ENV:'preview'}),false)
const S={VERCEL_ENV:'production',CRON_SECRET:'abcdefghijklmnop'};assert.equal(await go('pay','01:00:03','vercel-cron/1.0',S),false);assert.equal(await go('pay','09:00:03','x',S,{authorization:'Bearer abcdefghijklmnop'}),true)
assert.equal(await cronOk({method:'POST',headers:{'user-agent':'vercel-cron/1.0'}},'hub',{now:at('15:05:20'),env:live,save}),false)
doc=null;assert.equal(await go('trial','04:40:05'),true);assert.equal(await go('trial','04:41:05'),false);assert.equal(await go('trial','05:39:30'),true);assert.equal(await go('trial','05:40:10'),false);assert.equal(await go('trial','06:40:10'),true)
assert.equal(slot('none'),'');console.log('PASS 매일 도는 작업의 문')
