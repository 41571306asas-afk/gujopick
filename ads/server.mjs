// 이벤트 추적 링크. gujo.me/2027/i(인스타), /2027/t(쓰레드)로 들어온 사람을 쿠키로 알아보고, 주소창에는 그 사람만의 공유 번호(?e=)를 붙인다.
// 공유 번호가 붙은 주소를 다른 사람이 열면 '공유받아 들어옴'으로 따로 센다. 전체 주소, 검색어, IP는 저장하지 않는다.
// 프리뷰에서는 운영 DB에 연결하지 않는다. 배너와 화면만 움직이고, 성과는 예시로 보여 준다.
import {createHmac} from 'node:crypto'
import {getVercelOidcToken} from '@vercel/oidc'
import {preview} from '../studio/database.mjs'
import {detect} from '../sales/source.mjs'
const endpoint='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-ads'
const name='__Host-gpad',mark='gp2027',hex=/^[a-f0-9]{64}$/,DAYS=90
const pick=(req,key)=>(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||''
const ticket=req=>{const v=pick(req,name);return hex.test(v)?v:''},session=req=>{const v=pick(req,'__Host-gp');return hex.test(v)?v:''}
const quiet=req=>req.headers.dnt==='1'||req.headers['sec-gpc']==='1'
const robot=req=>/bot\b|bot\/|crawler|spider|preview|scrap|facebookexternalhit|facebookcatalog|meta-external|headless|slurp|lighthouse/i.test(req.headers['user-agent']||'')||/prefetch/i.test([req.headers.purpose,req.headers['sec-purpose']].join(' '))
// 화면이 이벤트 손님인지 알아보는 표시(gp2027)는 혜택과 관계없다. 혜택은 언제나 서버가 쿠키 값과 로그인으로 다시 확인한다.
const cookies=t=>[...(t?[name+'='+t+'; Path=/; Max-Age='+DAYS*86400+'; Secure; HttpOnly; SameSite=Lax']:[]),mark+'=1; Path=/; Max-Age='+DAYS*86400+'; Secure; SameSite=Lax']
const add=(res,list)=>res.setHeader('Set-Cookie',[res.getHeader('Set-Cookie')||[]].flat().concat(list))
async function rpc(op,p,sid='',ms=8000){
 if(preview)return (await import('./sample.mjs')).answer(op,p)
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await getVercelOidcToken()},body:JSON.stringify({op,p,sid}),redirect:'error',signal:AbortSignal.timeout(ms)})
 const d=await r.json().catch(()=>({}))
 if(!r.ok&&!d.error)throw Error('ads')
 return d
}
// 어디에서, 무엇으로 열었는지. 추적 거부를 켠 사람은 혜택만 주고 경로는 남기지 않는다.
export function trace(req,meta=false){
 if(quiet(req))return {source:'direct',host:'',device:'',net:''}
 const ua=String(req.headers['user-agent']||''),{source,host}=detect(req.headers),ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'').split(',')[0].trim()
 const device=/iPhone|iPad|iPod/.test(ua)?'ios':/Android/.test(ua)?'android':'pc'
 // 회선 구분 값: 날짜와 서버만 아는 값을 섞은 해시. DB에서 하루 뒤 지운다. 섞을 값이 없으면 만들지 않는다.
 const salt=process.env.CRON_SECRET||'',net=ip&&salt?createHmac('sha256',salt).update('gp-ad-net|'+new Date(Date.now()+32400000).toISOString().slice(0,10)+'|'+ip).digest('hex'):''
 return {source,host,device,net,...(meta?{meta:true}:{})}
}
// GET /2027/i, /2027/t: 추적 링크. 기록에 실패해도 메인은 그대로 연다.
export async function adVisit(req,res){
 res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Referrer-Policy','no-referrer')
 const code=String(req.query.ad||'').toLowerCase()
 if(robot(req)&&!preview){res.setHeader('Location','/2027.html');return res.status(302).end()} // 카톡, 인스타 미리보기에는 이벤트 그림이 나오게 한다
 let to='/'
 if(/^[a-z0-9]{1,12}$/.test(code)){
  try{const d=await rpc('enter',{link:code,ticket:ticket(req),...trace(req,!!req.query.fbclid)},session(req),4000)
   if(d.code&&d.live){add(res,cookies(hex.test(d.ticket||'')?d.ticket:''));to='/?e='+d.code}}catch{console.warn('ad link unavailable')}
 }
 res.setHeader('Location',to);return res.status(302).end()
}
// 가입이나 로그인이 끝난 직후. 링크로 온 사람이면 회원에게 혜택을 연결한다. 실패해도 로그인은 그대로 된다.
export async function adFollow(req,sid){
 const t=ticket(req);if(preview||!t||!hex.test(sid||''))return
 try{await rpc('bind',{ticket:t},sid,3000)}catch{console.warn('ad bind unavailable')}
}
export const adGuest=req=>!!ticket(req)
// 홈페이지 편집기에서 쓰는 두 가지: 혜택이 있는지 묻기, 이 홈페이지에 적용하기
export const adGift=req=>({
 ask:async site=>{try{return await rpc('mine',{ticket:ticket(req),site},session(req),4000)}catch{return {gift:false}}},
 claim:site=>rpc('claim',{ticket:ticket(req),site},session(req)),
 done:site=>rpc('done',{site},session(req)).catch(()=>{console.warn('ad done unavailable')})
})
export async function ads(req,res,op,p){
 // 이벤트 손님 화면: 배너를 보일지, 주소에 붙일 공유 번호
 if(op==='me'){
  const share=/^[a-hj-kmnp-z2-9]{8}$/.test(p.e||'')?p.e:'',t=ticket(req)
  if(!t&&!share||robot(req)&&!preview)return res.json({})
  const from=trace(req);if(typeof p.ref==='string'&&p.ref&&!quiet(req))Object.assign(from,(({source,host})=>({source,host}))(detect({...req.headers,referer:'https://'+p.ref.replace(/[^a-z0-9.-]/gi,'').slice(0,80)+'/'})))
  const d=await rpc('enter',{ticket:t,...(share?{share}:{}),...from},session(req),5000)
  if(!d.code||!d.live)return res.json({})
  add(res,cookies(hex.test(d.ticket||'')?d.ticket:''));return res.json({code:d.code,live:true,...(d.full?{full:true}:{})})
 }
 if(op==='step'){
  if(ticket(req)&&['detail','start','share'].includes(p.step))await rpc('step',{ticket:ticket(req),step:p.step},'',4000).catch(()=>{})
  return res.json({})
 }
 if(!['report','set','link','edit','qr'].includes(op))return res.status(400).json({error:'지원하지 않는 작업입니다.'})
 if(op==='qr'){
  if(!/^[a-z0-9]{1,12}$/.test(p.code||''))return res.status(400).json({error:'링크를 확인하세요.'})
  const {default:qr}=await import('qrcode');return res.json({src:await qr.toDataURL('https://gujo.me/2027/'+p.code,{width:900,margin:3})})
 }
 const d=await rpc(op,p,session(req),20000)
 return res.status(d.auth===false?403:200).json(d.auth===false?{error:'대표 관리자 계정으로 로그인해 주세요.'}:d)
}
