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
   const {payload}=await jwtVerify(token,jwks,{issuer,audience:"https://vercel.com/itpick",subject:"owner:itpick:project:gujopick:environment:production",algorithms:["RS256"],requiredClaims:["exp","iat"]})
   if(payload.owner_id==="team_HsgS6KzU3AllegPdh6AGdhD8"&&payload.project==="gujopick"&&payload.environment==="production")return true
  }catch{}
 }
 return false
}

Deno.serve(async req=>{
 if(req.method!=='POST'||!await allowed(req))return new Response(null,{status:403})
 const {id,op,rev,data,key:site,host}=await req.json()
 if(!/^(bank|state|site|(?:img-|doc-)[0-9a-f]{64})$/.test(id)||id==='site'&&op!=='read'||!['write','read'].includes(op)&&!(op==='remove'&&id.startsWith('img-')))return new Response(null,{status:400})
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
 const reply=(v:unknown)=>Response.json(v,{headers:{"cache-control":"private,no-store"}})
 const db=createClient(Deno.env.get('SUPABASE_URL')!,key,{auth:{persistSession:false,autoRefreshToken:false}})
 if(id==='bank'&&op==='read'){
  const {data,error}=await db.from('gp_studio_live_rows').select('body').eq('category','_meta').eq('identity_key','bank').single()
  if(error)return new Response(null,{status:503})
  return reply({rev:1,data:JSON.stringify(data.body)})
 }
 // 손님이 연 홈페이지의 주문 한 건
 if(id==='site'){
  const byHost=typeof host==='string'&&/^[a-z0-9.-]{3,250}$/.test(host)
  if(!byHost&&!(typeof site==='string'&&/^[-a-f0-9]{36}$/.test(site)))return new Response(null,{status:400})
  const {data:order,error}=await db.rpc('gp_studio_site',byHost?{h:host}:{k:site})
  if(error)return new Response(null,{status:502})
  return reply({order:order??null})
 }
 if(id==='state'){
  const {data:result,error}=await db.rpc('gp_studio_live_store',{action:op,expected:rev??0,payload:op==='write'?JSON.parse(data):null})
  if(error)return new Response(null,{status:502})
  return reply(result)
 }
 // 고객 홈페이지 문서와 견본 패키지. docs.sql 을 먼저 적용해야 한다.
 if(id.startsWith('doc-')){
  if(op==='read'){
   const {data:row,error}=await db.from('gp_studio_docs').select('rev,body').eq('id',id).maybeSingle()
   if(error)return new Response(null,{status:502})
   return reply(row?{rev:row.rev,data:JSON.stringify(row.body)}:null)
  }
  if(!Number.isSafeInteger(rev)||rev<0||typeof data!=='string'||data.length>3000000)return new Response(null,{status:400})
  const {data:done,error}=await db.rpc('gp_studio_doc_write',{doc:id,expected:rev,payload:JSON.parse(data)})
  if(error)return new Response(null,{status:502})
  return reply(done===true)
 }
 if(id.startsWith('img-')){
  const name='gp-studio-live-private'
  const bucket=db.storage.from(name)
  if(op==='remove'){
   const {error}=await bucket.remove([id])
   return reply(!error)
  }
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
 }
 return new Response(null,{status:404})
})
