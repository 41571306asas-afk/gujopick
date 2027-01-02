// 영업 링크 접속, 가입 후 담당자 연결, 직원·관리자·파트너 화면의 요청. 프리뷰에서는 운영 DB에 연결하지 않고 예시만 보여 준다.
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
// gujo.me/r/코드 또는 /r/코드-k(보낼 곳). 기록에 실패해도 고객은 그대로 메인으로 간다.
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
// 고객별 홈페이지 화면에서 대표가 파트너로 정하거나 거둘 때. 장부(db/partners.sql)에 먼저 적고, 되면 넘기기 권한을 바꾼다.
export async function partnerSync(req,member,on){
 if(preview)return
 const d=await rpc(on?'partner.add':'partner.off',{member},read(req,'__Host-gp'));if(d.error)throw Object.assign(Error(d.error),{status:409})
}
const bank=v=>String(v||'').replace(/^(\d{3})(\d\d)(\d{5})$/,'$1-$2-$3')
async function partner(req,res,op,p,ask){
 if(op==='book'){
  const {taxBook}=await import('./tax.mjs'),d=await ask('partner.tax',p.year?{year:String(p.year)}:{month:String(p.month||'')});if(d.error)return res.status(403).json(d)
  const k=p.year?String(p.year):String(p.month);return res.json({name:'원천징수 자료_'+k+'.xlsx',data:taxBook(k,d.rows).toString('base64')})
 }
 const d=await ask('partner.'+op,p)
 if(!preview&&!d.error){
  // 넘기기 단추를 여는 명단(studio/site/partners.mjs)은 장부를 따라간다. 승인할 때 적지 못했으면 본인이 화면을 열 때 다시 맞춘다
  const who=['on','off'].includes(op)?d.member:op==='me'?d.partner&&d.uid:'',on=op==='me'?d.partner?.state==='on':op==='on'
  if(who)try{const {partnerIds,setPartner}=await import('../studio/site/partners.mjs');if((await partnerIds()).has(who)!==on)await setPartner(who,on,'owner')}catch{console.warn('partner list unavailable')}
  if(op==='save'&&d.fresh){const {tellOffice}=await import('../studio/office.mjs');await tellOffice({subject:'파트너 등록 신청 · '+String(p.name||'').slice(0,30),url:'/sales.html#partner',label:'파트너 확인하기',lines:['파트너 등록 신청이 들어왔습니다. 확인하고 승인하면 전용 링크가 만들어집니다.','이름: '+String(p.name||'').slice(0,30),'연락처: '+String(p.phone||'').slice(0,20),p.kind==='biz'?'사업자: '+String(p.bizName||'').slice(0,40)+' ('+bank(String(p.bizNo||'').replace(/\D/g,''))+')':'개인']}).catch(()=>{})}
 }
 delete d.uid;return res.json(d)
}
export async function sales(req,res,op,p){
 if(op==='qr'){
  if(!parse(p.code))return res.status(400).json({error:'링크를 확인하세요.'})
  const {default:qr}=await import('qrcode')
  return res.json({src:await qr.toDataURL('https://gujo.me/r/'+p.code.toLowerCase(),{width:900,margin:3})})
 }
 const ask=preview?async(o,q)=>(await import('./sample.mjs')).answer(o,q,req.headers.referer||''):(o,q)=>rpc(o,q,read(req,'__Host-gp'),read(req,'__Host-gptm'),28000)
 if(op.startsWith('partner.'))return partner(req,res,op.slice(8),p||{},ask)
 if(op==='xlsx'){
  const {book}=await import('./xlsx.mjs'),d=await ask(p.id?'sheet':'ledger',p)
  if(d.error)return res.status(403).json(d)
  return res.json({name:'인센티브_'+(p.id?d.label+'_'+d.period:'적립내역_'+new Date(Date.now()+32400000).toISOString().slice(0,10))+'.xlsx',data:book(p.id?d:{items:d.rows}).toString('base64')})
 }
 return res.json(await ask(op,p))
}
