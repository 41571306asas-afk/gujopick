import {gateway} from './sms.js'
import {setup,notice} from './talk.js'
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function ours(req:Request){
 const token=req.headers.get("authorization")?.replace(/^Bearer /,"")||""
 if(!token||token.length>8192)return false
 for(const {issuer,jwks} of issuers){
  try{
   const {payload}=await jwtVerify(token,jwks,{issuer,audience:"https://vercel.com/itpick",subject:"owner:itpick:project:gujopick:environment:production",algorithms:["RS256"],requiredClaims:["exp","iat"]})
   if(payload.owner_id==="team_HsgS6KzU3AllegPdh6AGdhD8"&&payload.project==="gujopick"&&payload.environment==="production")return true
  }catch{}
 }
 return false
}
Deno.serve(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST')return reply({},405)
 try{
  const {op,p,sid,staff}=await req.json() as any
  if(typeof op!=='string'||!p||typeof p!=='object'||JSON.stringify(p).length>12000||
   ![sid,staff].every(x=>typeof x==='string'&&/^(?:[a-f0-9]{64})?$/.test(x)))return reply({},400)
  // All authorization (including expiring owner sessions) is enforced by the RPC.
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  // 구조픽 카톡 안내. 설정은 대표만(SQL 이 다시 확인), 보내기는 우리 사이트 서버만 부를 수 있다
  if(['talkLook','talkLink','talkSwitch','talkSend'].includes(op)){
   if(op==='talkSend'&&!await ours(req))return reply({},403)
   const db=async(action:string,d:unknown)=>{
    const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_notice_kakao',{method:'POST',
     headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
     body:JSON.stringify({op:action,d,sid})})
    if(!r.ok)throw Error()
    return r.json()
   }
   return reply(op==='talkSend'?await notice(p,db):await setup(op,p,db))
  }
  if(['smsSetup','smsSend','smsOverview','smsStatus'].includes(op)){
   const db=async(action:string,d:unknown)=>{
    const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_sms_private',{method:'POST',
     headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
     body:JSON.stringify({action,d,sid,staff})})
    if(!r.ok)throw Error()
    return r.json()
   }
   // 저장해 둔 상태만 바로 답한다. 솔라피 수신거부 조회(smsOverview)는 몇 초 걸려서 화면이 뜬 뒤에 따로 부른다
   if(op==='smsStatus')return reply(await db('overview',{}))
   if(op==='smsSetup'){
    const auth=await db('overview',{})
    if(!auth.owner)return reply({error:'대표 전용입니다.'})
   }
   return reply(await gateway(op,p,db))
  }
  if(['config','sent'].includes(op))return reply({error:'최신 영업관리 화면을 이용하세요.'})
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_tm_v1',{method:'POST',
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({op,p,sid,staff})})
  if(r.ok)return reply(await r.json())
 }catch{}
 return reply({error:'요청을 확인해 주세요.'},400)
})