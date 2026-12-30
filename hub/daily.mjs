// 매일 아침 한 번. 끝내지 않은 거래와 지난 요청을 정리하고, 수수료를 청구하고, 돌려주지 못한 돈을 다시 돌려준다.
import {run} from './store.mjs'
import {act,stateOf} from './server.mjs'
import {sweep} from './pay.mjs'
export async function sweepAll(){
 const {r:L}=await run('_',db=>db.list('hubs',{},{n:1000})),out={hubs:0,failed:0,did:{}},until=Date.now()+240000
 for(const h of L){
  if(Date.now()>until){out.left=true;break}
  try{const s=await stateOf(h);if(!s.open)continue;const d=await act(h,'tick',{sys:true},{});for(const k in d)out.did[k]=(out.did[k]||0)+d[k];await sweep(h);await tidy(h);out.hubs++}catch(e){out.failed++;console.error('hub daily',h.id,String(e.message).slice(0,120))}
 }
 return out
}
// 다 쓴 줄 지우기: 지난 로그인, 인증번호, 횟수 세는 줄, 석 달 지난 알림
async function tidy(h){
 const now=Date.now(),old={sess:x=>!(x.until>now),pend:x=>!(x.until>now),codes:x=>now-x.at>864e5,rate:x=>now-x.at>1728e5,notices:x=>now-x.at>90*864e5}
 for(const t in old)await run(h.id,async db=>{for(const x of await db.list(t,{},{n:500,asc:true}))if(old[t](x))await db.del(t,x.id)})
}
export async function daily(req,res){
 if(req.headers.authorization!=='Bearer '+process.env.CRON_SECRET||!process.env.CRON_SECRET)return res.status(401).end()
 return res.json(await sweepAll())
}
