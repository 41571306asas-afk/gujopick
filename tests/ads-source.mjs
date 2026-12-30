// 어디에서 눌렀는지 읽는 부분. 앱마다 실제로 보내는 모양으로 확인한다.
import assert from 'node:assert/strict'
process.env.CRON_SECRET='test'
const {trace}=await import('../ads/server.mjs')
const ask=(ua,referer='',more={})=>trace({headers:{'user-agent':ua,referer,'x-real-ip':'203.0.113.7',...more}})
const ios='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ',and='Mozilla/5.0 (Linux; Android 15; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 '
for(const [ua,ref,source,device] of [
 [ios+'Mobile/15E148 Instagram 360.0.0.30.109 (iPhone16,1; iOS 18_2)','','instagram','ios'],[and+'Instagram 360.0.0.52.192 Android','https://l.instagram.com/','instagram','android'],
 [ios+'Mobile/15E148 Barcelona 360.0.0.30.109','','threads','ios'],[and+'Barcelona 360.0.0.52.192 Android','https://l.threads.com/','threads','android'],
 [ios+'Mobile/15E148 KAKAOTALK/25.1.0 (INAPP)','','kakao','ios'],[and+';KAKAOTALK 2511000','','kakao','android'],
 [ios+'Version/18.2 Mobile/15E148 Safari/604.1','','direct','ios'],['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36','https://blog.naver.com/x/1','blog','pc'],
 [and,'https://gujo.me/','direct','android']]){const t=ask(ua,ref);assert.equal(t.source,source,ua+ref);assert.equal(t.device,device,ua);assert.match(t.net,/^[a-f0-9]{64}$/)}
assert.notEqual(ask(ios).net,trace({headers:{'user-agent':ios,'x-real-ip':'203.0.113.8'}}).net)
assert.deepEqual(ask(ios+'Instagram','',{dnt:'1'}),{source:'direct',host:'',device:'',net:''}) // 추적 거부를 켜면 경로를 남기지 않는다
console.log('PASS 누른 앱 읽기')
