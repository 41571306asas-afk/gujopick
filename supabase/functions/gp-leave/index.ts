// 회원 탈퇴. 우리 사이트 서버(Vercel)만 부를 수 있다. 자료를 지우는 규칙은 모두 db/leave-20261231.sql 에 있다
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function allowed(req:Request){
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
const env=(k:string)=>Deno.env.get(k)||''
async function db(op:string,d:any){
 const key=env('SUPABASE_SERVICE_ROLE_KEY')
 const r=await fetch(env('SUPABASE_URL')+'/rest/v1/rpc/gp_leave',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({op,d}),signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error('db '+(await r.text()).slice(0,120))
 return r.json()
}
// 카카오와 맺은 연결도 끊는다. 어드민 키(KAKAO_ADMIN_KEY)를 넣기 전에는 우리 쪽 연결만 지워진다
async function unlink(id:string){
 const r=await fetch('https://kapi.kakao.com/v1/user/unlink',{method:'POST',headers:{Authorization:'KakaoAK '+env('KAKAO_ADMIN_KEY'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({target_id_type:'user_id',target_id:id}),signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('kakao '+r.status)
}
const list=(v:unknown)=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&/^doc-[0-9a-f]{64}$/.test(x)):[]
Deno.serve(async req=>{
 const say=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>4000000||!await allowed(req))return new Response(null,{status:403})
 try{
  const {op,p={},sid='',docs,trim}=await req.json()
  if(!['look','go','sweep'].includes(op))return say({error:'잘못된 요청이에요.'})
  const r=await db(op,op==='sweep'?{}:{sid:String(sid),member:String(p.member||''),...(op==='go'?{word:String(p.word||'').slice(0,200),password:String(p.password||'').slice(0,200),why:String(p.why||'').slice(0,40),docs:list(docs),trim:list(trim)}:{})})
  if(r.kakao){if(env('KAKAO_ADMIN_KEY'))for(const k of r.kakao)await unlink(k.id).catch(e=>console.warn('unlink',e.message));delete r.kakao}
  return say(r)
 }catch(e){console.error('leave',(e as Error).message);return say({error:'지금은 처리할 수 없어요. 지운 자료는 없어요. 잠시 후 다시 해 주세요.'},503)}
})
