import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {randomBytes,createHash} from 'node:crypto'
import {follow} from '../sales/server.mjs'
import {visitor} from '../studio/visitor.mjs'
const legacyHost='gujopick.com',primaryHost='gujo.me'
// c17e6e: gujo.me 에서 시작해 gujo.me 로 바로 돌아오는 로그인. a17e6e: 예전 주소(gujopick.com)를 거쳐 오던 로그인. 토큰을 바꿀 때 처음 보낸 주소와 같은 주소를 알려야 해서 구분한다.
const primaryStatePrefix='a17e6e',directPrefix='c17e6e'
const direct=state=>typeof state==='string'&&state.startsWith(directPrefix)
const hosts=new Set([legacyHost,primaryHost])
const newState=host=>(host===primaryHost?directPrefix:'b17e6e')+randomBytes(29).toString('hex')
const endpoint='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-kakao'
const cookie=(key,value,seconds=0)=>'__Host-'+key+'='+value+'; Path=/; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=Lax'
const valid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const hash=s=>createHash('sha256').update(s).digest('hex')
async function exchange(body,who=null){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...who?.headers},body:JSON.stringify(who?{...body,ip:who.ip}:body),signal:AbortSignal.timeout(20000),redirect:'error'})
 const d=await r.json()
 return r.ok?d:{error:d.error||'unavailable'}
}
export default async function kakao(req,res){
 if(serviceCors(req,res,'kakao'))return
 res.setHeader('Cache-Control','no-store, private')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Robots-Tag','noindex')
 const get=req.method==='GET'
 const status=get&&req.query.status==='1'
 const host=req.headers.host
 if(!hosts.has(host)||process.env.VERCEL_ENV!=='production')return status?res.json({enabled:false}):res.status(403).json({error:'disabled'})
 const read=key=>(req.headers.cookie||'').split(/;\s*/).find(v=>v.startsWith('__Host-'+key+'='))?.split('=')[1]||''
 const sid=read('gp'),pending=read('gp-k-signup')
 const cookies=[]
 const reply=(v,code=200)=>{if(cookies.length)res.setHeader('Set-Cookie',cookies);return res.status(code).json(v)}
 const back=(flag,route='login')=>{
  if(cookies.length)res.setHeader('Set-Cookie',cookies)
  res.setHeader('Location','/'+(flag?'?kakao='+encodeURIComponent(flag):'')+'#/'+route)
  return res.status(303).end()
 }
 try{
  if(status){const s=await exchange({intent:'status',sid:valid(sid)?sid:''});return reply({enabled:s.enabled===true,pending:valid(pending),linked:s.linked===true})}
  if(get){
   const [nonce,intent,binding]=read('gp-k-state').split('.')
   const {state,code,error}=req.query
   // Logins started before the direct callback return to the old domain. Only forward a new-host
   // state to the fixed primary callback; the new host must still validate its own
   // HttpOnly state cookie and session binding before the existing token exchange.
   if(host===legacyHost&&valid(state)&&state.startsWith(primaryStatePrefix)&&read('gp-k-state').split('.')[0]!==state){
    const q=new URLSearchParams({state})
    if(typeof code==='string'&&code.length<=2048)q.set('code',code)
    if(typeof error==='string'&&error.length<=256)q.set('error',error)
    res.setHeader('Location','https://'+primaryHost+'/api/kakao?'+q)
    return res.status(303).end()
   }
   cookies.push(cookie('gp-k-state',''))
   if(!valid(nonce)||nonce!==state||!['login','link'].includes(intent)||binding!==hash(sid))return back('state')
   if(error||!code||typeof code!=='string'||code.length>2048)return back('cancel',intent==='link'?'mypage':'login')
   const d=await exchange({intent,code,home:direct(state),sid:intent==='link'?sid:''})
   if(d.linked&&intent==='link')return back('linked','mypage')
   if(intent==='link')return back('conflict','mypage')
   if(valid(d.session)){
    cookies.push(cookie('gp',d.session,604800),cookie('gp-k-signup',''),cookie('mevia',''),...[await follow(req,d.session)].filter(Boolean))
    return back('','mypage')
   }
   if(valid(d.ticket)){cookies.push(cookie('gp-k-signup',d.ticket,600));return back('signup','signup')}
   return back(['existing','email','blocked','conflict'].includes(d.error)?d.error:'unavailable')
  }
  if(req.method!=='POST'||!sameOrOfficial(req,'kakao')||!req.headers['content-type']?.startsWith('application/json'))return reply({error:'origin'},403)
  const b=req.body||{}
  if(b.intent==='signup'){
   if(!valid(pending))return reply({error:'expired'},400)
   const {name,phone,shopName,discoverySource,agree}=b
   const referral=req.headers.dnt==='1'||req.headers['sec-gpc']==='1'?'':read('mevia')
   const d=await exchange({intent:'signup',details:{name,phone,shopName,discoverySource,agree:agree===true,ticket:pending},referral},await visitor(req))
   if(!valid(d.session))return reply({error:d.error||'unavailable'},400)
   cookies.push(cookie('gp',d.session,604800),cookie('gp-k-signup',''),cookie('mevia',''),...[await follow(req,d.session)].filter(Boolean))
   return reply({success:true})
  }
  if(!['login','link'].includes(b.intent)||b.intent==='link'&&!valid(sid))return reply({error:'invalid'},400)
  const state=newState(host)
  const {url}=await exchange({intent:'start',state,home:direct(state)})
  if(!url||new URL(url).origin!=='https://kauth.kakao.com')return reply({error:'disabled'},503)
  cookies.push(cookie('gp-k-state',[state,b.intent,hash(sid)].join('.'),600),cookie('gp-k-signup',''))
  return reply({url})
 }catch{return get&&!status?back('unavailable'):reply({enabled:false,error:'unavailable'},503)}
}
