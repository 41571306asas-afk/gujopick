import {createClient} from "npm:@supabase/supabase-js@2"
import {decodeBase64,encodeBase64} from "jsr:@std/encoding/base64"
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
 if(!/^(state|(?:session-|qa-|img-|gsc-)[0-9a-f]{64})$/.test(id)||!['write','read'].includes(op))return new Response(null,{status:400})
 const base=Deno.env.get("SUPABASE_URL")+"/rest/v1/gp_studio_preview_v1"
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
 const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json",Prefer:"return=representation"}
 const reply=(v:unknown)=>Response.json(v,{headers:{"cache-control":"private,no-store"}})
 const db=createClient(Deno.env.get('SUPABASE_URL')!,key,{auth:{persistSession:false,autoRefreshToken:false}})
 if(id==='state'){
  const {data:result,error}=await db.rpc('gp_studio_preview_store',{action:op,expected:rev??0,payload:op==='write'?JSON.parse(data):null})
  if(error)return new Response(null,{status:502})
  return reply(result)
 }
 if(id.startsWith('img-')){
  const name='gp-studio-preview-private'
  const bucket=db.storage.from(name)
  if(op==='write'){
   const src=JSON.parse(data)
   if(!/^data:image\/(jpeg|png);base64,/.test(src)||src.length>3400000)return new Response(null,{status:400})
   const {data:cfg}=await db.storage.getBucket(name)
   if(cfg?.public)return new Response(null,{status:403})
   if(!cfg){
    const {error}=await db.storage.createBucket(name,{public:false,fileSizeLimit:2500000,allowedMimeTypes:['image/jpeg','image/png']})
    if(error&&!(await db.storage.getBucket(name)).data)return new Response(null,{status:502})
   }
   const {error}=await bucket.upload(id,decodeBase64(src.split(',')[1]),{contentType:src.slice(5,src.indexOf(';')),upsert:false})
   return reply(!error)
  }
  const {data:file}=await bucket.download(id)
  if(file)return reply({rev:1,data:JSON.stringify('data:'+file.type+';base64,'+encodeBase64(new Uint8Array(await file.arrayBuffer())))})
  // Earlier preview orders keep their protected originals.
 }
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
