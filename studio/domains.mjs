import {resolveTxt} from 'node:dns/promises'
const requireState=(ok,message)=>{if(!ok)throw Object.assign(Error(message),{status:409})}
// 고객 도메인을 받을 서버(customer-host)와 열쇠가 준비됐는지. 준비되기 전에는 화면에서 도메인 연결을 권하지 않는다
export const domainReady=(env=process.env)=>env.VERCEL_ENV==='production'?!!(env.GP_SITES_TOKEN&&env.GP_SITES_PROJECT&&env.GP_SITES_TEAM):!!env.GP_TEST_DB
export async function connectDomain(o,env=process.env,txt=resolveTxt,call=fetch){
 const {host,token}=o.custom||{}
 requireState(host&&token&&!o.custom.active&&o.status==='정식 운영'&&o.paid,'도메인 신청 상태를 확인하세요.')
 const {GP_SITES_TOKEN:key,GP_SITES_PROJECT:project,GP_SITES_TEAM:team}=env
 requireState(!o.test&&env.VERCEL_ENV==='production'&&key&&project&&team&&project!==env.VERCEL_PROJECT_ID,'실제 연결은 전용 호스팅 설정 후 운영 환경에서 가능합니다.')
 const records=await txt('_gujopick.'+host).catch(()=>[])
 requireState(records.some(v=>v.join('')===token),'도메인 소유 확인용 TXT 값이 아직 조회되지 않습니다.')
 const send=(v,suffix,body)=>call('https://api.vercel.com/v'+v+'/projects/'+encodeURIComponent(project)+'/domains'+suffix+'?teamId='+encodeURIComponent(team),{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body&&JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(8000)})
 const route='/'+host
 let r=await send(9,route)
 if(r.status===404)r=await send(10,'',{name:host})
 requireState(r.ok,'호스팅 연결 신청을 확인하세요.')
 let info=await r.json()
 if(!info.verified){
  r=await send(9,route+'/verify',{})
  requireState(r.ok,'호스팅 서비스의 도메인 인증을 확인하세요.')
  info=await r.json()
 }
 requireState(info.name===host&&info.verified===true,'호스팅 소유 인증 대기 중입니다.')
 const config=await call('https://api.vercel.com/v6/domains/'+host+'/config?teamId='+encodeURIComponent(team)+'&projectIdOrName='+encodeURIComponent(project),{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(8000)})
 requireState(config.ok&&(await config.json()).misconfigured===false,'도메인의 DNS 연결 상태를 확인하세요.')
 return {host,token}
}
// 탈퇴한 고객의 도메인을 고객 도메인 서버에서 뺀다. 이미 빠져 있으면 그대로 둔다
export async function dropDomain(host,env=process.env,call=fetch){
 if(!domainReady(env)||env.VERCEL_ENV!=='production'||!/^[a-z0-9.-]{4,253}$/.test(host))return false
 const r=await call('https://api.vercel.com/v9/projects/'+encodeURIComponent(env.GP_SITES_PROJECT)+'/domains/'+host+'?teamId='+encodeURIComponent(env.GP_SITES_TEAM),{method:'DELETE',headers:{Authorization:'Bearer '+env.GP_SITES_TOKEN},redirect:'error',signal:AbortSignal.timeout(8000)})
 if(!r.ok&&r.status!==404)throw Error('domain '+r.status);return true
}
