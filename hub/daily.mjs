// 매일 아침 한 번. 끝내지 않은 거래와 지난 요청을 정리하고, 수수료를 청구하고, 돌려주지 못한 돈을 다시 돌려준다.
import {run} from './store.mjs'
import {act,stateOf} from './server.mjs'
import {sweep} from './pay.mjs'
import {cronOk} from '../studio/cron.mjs'
import * as biz from './biz.mjs'
export async function sweepAll(){
 const {r:L}=await run('_',db=>db.list('hubs',{},{n:1000})),out={hubs:0,failed:0,did:{}},until=Date.now()+240000
 for(const h of L){
  if(Date.now()>until){out.left=true;break}
  try{const s=await stateOf(h);if(!s.open)continue;const d=await act(h,'tick',{sys:true},{});for(const k in d)out.did[k]=(out.did[k]||0)+d[k];await sweep(h);await tidy(h);await closed(h).catch(e=>console.warn('nts',String(e.message).slice(0,60)));out.hubs++}catch(e){out.failed++;console.error('hub daily',h.id,String(e.message).slice(0,120))}
 }
 return out
}
// 일주일에 한 번(월요일) 활동 중인 업체가 문을 닫지 않았는지 국세청에 다시 묻는다. 저절로 멈추지는 않고 운영자에게 알린다
export async function closed(h,now=Date.now(),force=false){
 if(!biz.on()||!force&&new Date(now+324e5).getUTCDay()!==1)return 0
 const {r:L}=await run(h.id,db=>db.list('vendors',{state:'ok'},{n:1000})),on=L.filter(v=>v.biz);if(!on.length)return 0
 const S=await biz.states(on.map(v=>v.biz));let n=0;for(const v of on)if(S[v.biz]!==undefined&&S[v.biz]!==(v.nts?.s??'01')){await act(h,'ntsSet',{sys:true},{id:v.id,nts:{...v.nts,s:S[v.biz],at:now}});n++}
 return n
}
// 다 쓴 줄 지우기: 지난 로그인, 인증번호, 횟수 세는 줄, 석 달 지난 알림
async function tidy(h){
 const now=Date.now(),old={sess:x=>!(x.until>now),pend:x=>!(x.until>now),codes:x=>now-x.at>864e5,rate:x=>now-x.at>1728e5,notices:x=>now-x.at>90*864e5}
 for(const t in old)await run(h.id,async db=>{for(const x of await db.list(t,{},{n:500,asc:true}))if(old[t](x))await db.del(t,x.id)})
}
export async function daily(req,res){
 if(!await cronOk(req,'hub'))return res.status(401).end()
 return res.json(await sweepAll())
}
