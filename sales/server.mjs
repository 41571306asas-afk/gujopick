// 영업 링크 접속, 가입 후 담당자 연결, 직원·관리자 화면의 요청. 프리뷰에서는 운영 DB에 연결하지 않고 예시만 보여 준다.
import {preview} from '../studio/database.mjs'
import {detect,parse} from './source.mjs'
const endpoint='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-sales'
const name='__Host-gpsale',hex=/^[a-f0-9]{64}$/
const read=(req,key)=>{const v=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||'';return hex.test(v)?v:''}
const cookie=(v,days=0)=>name+'='+v+'; Path=/; Max-Age='+days*86400+'; Secure; HttpOnly; SameSite=Lax'
const quiet=req=>req.headers.dnt==='1'||req.headers['sec-gpc']==='1'
async function rpc(op,p,sid='',staff='',ms=15000){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p,sid,staff}),redirect:'error',signal:AbortSignal.timeout(ms)})
 const d=await r.json()
 if(!r.ok&&!d.error)throw Error('sales')
 return d
}
// gujopick.com/r/코드 또는 /r/코드-k(보낼 곳). 기록에 실패해도 고객은 그대로 메인으로 간다.
export async function visit(req,res){
 res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Referrer-Policy','no-referrer')
 const link=parse(req.query.sale)
 const robot=/bot|crawler|spider|preview|scrap|facebookexternalhit|headless|slurp/i.test(req.headers['user-agent']||'')||/prefetch/i.test([req.headers.purpose,req.headers['sec-purpose']].join(' '))
 if(!preview&&!robot&&!quiet(req)&&link){
  try{const {ticket,days}=await rpc('click',{code:link.code,ticket:read(req,name),...detect(req.headers,link.tag)},'','',3000);if(hex.test(ticket||''))res.setHeader('Set-Cookie',cookie(ticket,days))}catch{console.warn('sales link unavailable')}
 }
 res.setHeader('Location','/');return res.status(302).end()
}
// 가입이나 로그인이 끝난 직후 부른다. 유입표를 다 썼으면 지우는 쿠키를 돌려준다. 실패하면 남겨 두고 다음 로그인 때 다시 시도한다.
export async function follow(req,session){
 const ticket=read(req,name)
 if(preview||!ticket||!hex.test(session||''))return ''
 try{return (await rpc('bind',{ticket},session,'',3000)).clear?cookie(''):''}catch{console.warn('sales bind unavailable');return ''}
}
export async function followRequest(req,receipt){
 const ticket=read(req,name)
 if(preview||!ticket||typeof receipt!=='string')return
 try{await rpc('request',{ticket,receipt},'','',3000)}catch{console.warn('sales request unavailable')}
}
export async function sales(req,res,op,p){
 if(op==='qr'){
  if(!parse(p.code))return res.status(400).json({error:'링크를 확인하세요.'})
  const {default:qr}=await import('qrcode')
  return res.json({src:await qr.toDataURL('https://gujopick.com/r/'+p.code.toLowerCase(),{width:900,margin:3})})
 }
 const ask=preview?async(o,q)=>(await import('./sample.mjs')).answer(o,q,req.headers.referer||''):(o,q)=>rpc(o,q,read(req,'__Host-gp'),read(req,'__Host-gptm'),28000)
 if(op==='xlsx'){
  const {book}=await import('./xlsx.mjs'),d=await ask(p.id?'sheet':'ledger',p)
  if(d.error)return res.status(403).json(d)
  return res.json({name:'인센티브_'+(p.id?d.label+'_'+d.period:'적립내역_'+new Date(Date.now()+32400000).toISOString().slice(0,10))+'.xlsx',data:book(p.id?d:{items:d.rows}).toString('base64')})
 }
 return res.json(await ask(op,p))
}
