import {createClient} from "npm:@supabase/supabase-js@2"
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function allowed(req:Request) {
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
 if(req.method!=='POST'||!await allowed(req))return new Response(null,{status:403})
 try {
  const {sid,p}=await req.json()
  if(typeof sid!=='string'||!p||JSON.stringify(p).length>15000)return new Response(null,{status:400})
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
  const managed=['list','sellerAccept','sellerReject','sellerShip','sellerComplete'].includes(p.op)
  const commerce=['list','refundRequest','refundDecision'].includes(p.op)
  let {data,error}=await db.rpc(commerce?'gp_checkout_commerce_v1':managed?'gp_checkout_manage_v1':'gp_checkout_v2',{sid,p})
  if(p.op==='list'&&error&&['PGRST202','42883'].includes(error.code)){({data,error}=await db.rpc('gp_checkout_manage_v1',{sid,p}))}
  if(p.op==='list'&&error&&['PGRST202','42883'].includes(error.code)){({data,error}=await db.rpc('gp_checkout_v2',{sid,p}))}
  return Response.json(error?{error:'상품이나 신청 상태가 변경됐습니다. 다시 확인해 주세요.'}:data,{status:error?409:200,headers:{'Cache-Control':'private,no-store'}})
 }catch{return new Response(null,{status:503})}
})
