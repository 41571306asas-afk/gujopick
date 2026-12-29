// 고객 홈페이지의 주문 안내 이메일. 운영 배포가 가진 서명(OIDC)만 받는다. 발송 키와 보내는 주소는 비밀번호 재설정 메일과 같은 것을 쓴다.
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
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const line=(v:unknown,n:number)=>String(v??'').replace(/[\r\n\u0000-\u001f]+/g,' ').trim().slice(0,n)
const isMail=(v:string)=>/^[^\s@"'<>()\\,;:]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v)&&v.length<=120
Deno.serve(async req=>{
 const say=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private,no-store'}})
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>12000||!await allowed(req))return new Response(null,{status:403})
 try{
  if(!env('RESEND_API_KEY')||!isMail(env('ME_MAIL_FROM')))return say({ok:false,offline:true})
  const b=await req.json(),to=line(b.to,120),subject=line(b.subject,120),lines=(Array.isArray(b.lines)?b.lines:[]).slice(0,14).map((x:unknown)=>line(x,400)).filter(Boolean),name=line(b.name,30).replace(/["<>@,;:\\]/g,'')
  let link='';try{const u=new URL(String(b.link||''));if(u.protocol==='https:'&&u.hostname==='gujo.me')link=u.href}catch{}
  if(!isMail(to)||!subject||!lines.length)return say({ok:false},400)
  const label=line(b.label,20)||'열어 보기',foot='구조픽으로 만든 홈페이지에서 보내는 안내 메일입니다.'
  const html='<div style="max-width:520px;margin:0 auto;padding:28px 20px;font:16px/1.7 -apple-system,\'Apple SD Gothic Neo\',\'Noto Sans KR\',sans-serif;color:#191f28;word-break:keep-all">'+lines.map((x:string)=>'<p style="margin:0 0 8px">'+esc(x)+'</p>').join('')+(link?'<p style="margin:22px 0 0"><a href="'+esc(link)+'" style="display:inline-block;padding:13px 22px;border-radius:12px;background:#1f62f2;color:#fff;font-weight:700;text-decoration:none">'+esc(label)+'</a></p>':'')+'<p style="margin:30px 0 0;color:#6b7684;font-size:14px">'+foot+'</p></div>'
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json'},body:JSON.stringify({from:(name&&name!=='구조픽'?name+' (구조픽)':'구조픽')+' <'+env('ME_MAIL_FROM')+'>',to:[to],subject,text:lines.join('\n')+(link?'\n\n'+link:'')+'\n\n'+foot,html,...(isMail(line(b.reply,120))?{reply_to:line(b.reply,120)}:{})}),signal:AbortSignal.timeout(8000)})
  if(!r.ok)console.warn('mail',r.status)
  return say({ok:r.ok})
 }catch(e){console.error('mail',(e as Error).message);return say({ok:false},503)}
})
