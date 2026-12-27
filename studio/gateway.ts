import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function allowed(req:Request) {
 const token=req.headers.get("authorization")?.replace(/^Bearer /,"")||""
 if(!token||token.length>8192)return false
 for(const {issuer,jwks} of issuers){
  try{
   const {payload}=await jwtVerify(token,jwks,{issuer,audience:"https://vercel.com/itpick",subject:"owner:itpick:project:gujopick:environment:preview",algorithms:["RS256"],requiredClaims:["exp","iat"]})
   if(payload.owner_id==="team_HsgS6KzU3AllegPdh6AGdhD8"&&payload.project==="gujopick"&&payload.environment==="preview")return true
  }catch{}
 }
 return false
}

Deno.serve(async req=>{
 if(req.method!=='POST'||!await allowed(req))return new Response(null,{status:403})
 const {id,op,rev,data}=await req.json()
 if(!/^(state|(?:session-|qa-|img-)[0-9a-f]{64})$/.test(id)||!['write','read'].includes(op))return new Response(null,{status:400})
 const base=Deno.env.get("SUPABASE_URL")+"/rest/v1/gp_studio_preview_v1"
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
 const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json",Prefer:"return=representation"}
 const reply=(v:unknown)=>Response.json(v,{headers:{"cache-control":"private,no-store"}})
 if(op==="read"){
  const r=await fetch(base+"?select=rev,data&id=eq."+id,{headers})
  if(!r.ok)return new Response(null,{status:502})
  return reply((await r.json())[0]??null)
 }
 if(!Number.isSafeInteger(rev)||rev<0||typeof data!=="string"||data.length>3500000)return new Response(null,{status:400})
 const r=await fetch(base+(rev?"?id=eq."+id+"&rev=eq."+rev:""),{headers,method:rev?"PATCH":"POST",body:JSON.stringify({id,data,rev:rev+1,updated_at:new Date().toISOString()})})
 if(r.status===409)return reply(false)
 if(!r.ok)return new Response(null,{status:502})
 return reply((await r.json()).length===1)
})
