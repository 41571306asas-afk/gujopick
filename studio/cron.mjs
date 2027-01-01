// 매일 도는 작업의 문. Vercel 일정(vercel.json 의 crons)이 부른 것만 통과시킨다.
// CRON_SECRET 을 넣어 두면 그 값으로 확인한다. 없으면 예전에는 모든 작업이 조용히 막혔다(2026-12-31 확인).
// 그래서 값이 없을 때는 정해진 시각 뒤 한 시간 안에, 회차마다 딱 한 번만 돌린다. 남이 흉내 내어 불러도 원래 돌 일이 조금 먼저 돌 뿐이다.
import {change} from './database.mjs'
import {digest} from './workflow.mjs'
import {timingSafeEqual} from 'node:crypto'
// 시각은 vercel.json 과 같은 UTC. 시험(studio/cron-test.mjs)이 두 곳이 같은지 확인한다
export const TIMES={retention:['18:00'],pay:['01:00'],settle:['01:10','04:10','08:10'],hub:['15:05'],trial:Array.from({length:24},(_,h)=>String(h).padStart(2,'0')+':40')}
const HOUR=36e5,same=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export function slot(name,now=Date.now()){
 // 매시간 도는 작업은 앞뒤 회차가 맞닿는다. 가장 가까운 회차로 본다
 let best=null
 for(const t of TIMES[name]||[]){const [h,m]=t.split(':').map(Number),d=new Date(now);d.setUTCHours(h,m,0,0);const gap=now-d.getTime();if(gap>=-6e4&&gap<HOUR&&(!best||Math.abs(gap)<Math.abs(now-best)))best=d}
 return best?best.toISOString():''
}
export async function cronOk(req,name,{now=Date.now(),env=process.env,save=change}={}){
 if(req.method!=='GET')return false
 if(env.CRON_SECRET)return same(req.headers.authorization,'Bearer '+env.CRON_SECRET)
 if(env.VERCEL_ENV!=='production'||!/^vercel-cron\//.test(String(req.headers['user-agent']||'')))return false
 const s=slot(name,now);if(!s)return false
 let mine=false;await save(v=>{mine=v?.slot!==s;return {value:mine?{slot:s,at:new Date(now).toISOString()}:v}},'doc-'+digest('cron|'+name));return mine
}
