import {span} from './site/price.mjs'
import {poweredBy} from './site/powered.mjs'
import {pickerScript} from './site-commerce-picker.mjs'
import {bookingLink} from './booking.mjs'
import {shopLink} from './shop-link.mjs'
import {businessPage,slots} from './self.mjs'
import {renderPage} from './site/render.mjs'
import {liveSite,short,siteOn} from './site/store.mjs'
import {langFor,wear} from './site/lang-store.mjs'
import {sealed,memOn} from './site/pay-clean.mjs'
import {policy} from './site/pay-offers.mjs'
import {memBar} from './site/member-bar.mjs'
import {styles as sheets,media} from '../templates/registry.mjs'
import {isOrig,sampleCount} from './site/orig-model.mjs'
import {render as renderOriginal,csp} from './site/orig-render.mjs'
import {pinned} from './site/originals.mjs'
import {payFor} from './site/pay-hooks.mjs'
import {tradeOf} from './site/trade.mjs'
import {randomUUID} from 'node:crypto'
import {expired} from './ops.mjs'
import {preview,siteOf} from './database.mjs'
import {allow,urlOf,on,base,fileOn} from './r2.mjs'
import {talkOn} from './talk.mjs'
import {kick} from './r2-photos.mjs'
import {planOf} from './site/plans.mjs'
import {filmFile} from './site/film.mjs'
import {homeUrl} from './site/address.mjs'
const h=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function live(o,at=Date.now()){
 return !!(o?.trial&&o.design&&o.status!=='취소됨'&&!expired(o,at)&&(o.paid||Date.parse(o.trial.end)>at))
}
// find 는 홈페이지 한 곳의 주문만 읽는 함수다. 주지 않으면 전체 목록에서 찾는다
export async function serveTrial(req,res,read,find){
 const key=req.query?.trial,host=req.query?.website
 res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 const missing=()=>res.status(404).send(notice('공개 중인 홈페이지가 없어요','주소를 다시 확인해 주세요.'))
 if(!host&&(typeof key!=='string'||!/^[-a-f0-9]{36}$/.test(key)))return missing()
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 const o=find?await find({key,host}):siteOf((await read()).value.orders,{key,host})
 if(!o||!o.design||o.status==='취소됨'||expired(o))return missing()
 if(o.hub){const {hubById,urlOf}=await import('../hub/server.mjs'),x=await hubById(o.hub);if(!x)return missing();res.setHeader('Location',urlOf(x));return res.status(302).end()} // 웹플랫폼 주문은 플랫폼 주소로 보낸다
 const closed=()=>res.status(410).send(notice('지금은 공개하지 않는 홈페이지예요','홈페이지 주인이라면 로그인해서 내용을 고치거나 결제할 수 있어요. 결제를 확인하면 이 주소 그대로 다시 열려요.',o.site?'/maker.html#/':'/projects.html'))
 if(!live(o))return closed()
 const active=o.profile&&o.paid&&!o.test
 const home=homeUrl(o),canonical=active?home||'https://gujo.me/site/'+o.publicKey:''
 // 아이디.gujo.me 나 내 도메인이 있으면 예전 주소로 온 사람도 그 주소로 모은다. 어디서 왔는지 세는 from 과 고른 언어는 그대로 넘긴다
 if(home&&!req.query.asset&&req.query.map!=='1'&&(!host||'https://'+host+'/'!==home)){
  const q=new URLSearchParams(['from','lang'].filter(k=>typeof req.query[k]==='string').map(k=>[k,req.query[k].slice(0,30)])).toString()
  res.setHeader('Location',home+(q?'?'+q:''));return res.status(302).end()
 }
 if(req.query.asset){
  res.setHeader('Access-Control-Allow-Origin','*')
  const slot=req.query.asset
  if(!o.profile||!(o.site?Object.hasOwn(o.images,slot):slots.includes(slot))||!o.images[slot])return missing()
  const src=(await read(o.images[slot])).value
  if(!live(o)||!/^data:image\/(jpeg|png|webp);base64,/.test(src))return missing()
  res.setHeader('Content-Type',src.slice(5,src.indexOf(';')))
  res.setHeader('X-Content-Type-Options','nosniff')
  if(o.site)res.setHeader('Cache-Control','private, max-age='+(o.paid?3600:Math.min(3600,Math.max(0,Math.floor((Date.parse(o.trial.end)-Date.now())/1000)))))
  return res.send(Buffer.from(src.split(',')[1],'base64'))
 }
 if(req.query.map==='1'){
  if(!canonical)return missing()
  res.setHeader('Content-Type','application/xml; charset=utf-8')
  return res.send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+canonical+'</loc><lastmod>'+[o.edited,o.paid,o.custom?.connected].filter(Boolean).sort().at(-1)+'</lastmod></url></urlset>')
 }
 if(canonical&&(host||key===o.publicKey))res.setHeader('X-Robots-Tag','index, follow')
 const shopButton=(await Promise.all([active?shopLink(o):'',bookingLink(o)])).join('')
 if(o.site)return await serveSite(o,res,{host,key,canonical,shopButton,req})
 const hero=o.design.hero||''
 let image=/^\/assets\/[a-z0-9.-]+$/i.test(hero)?hero:''
 if(/^img-[a-f0-9]{64}$/.test(hero)){
  const src=(await read(hero)).value
  if(/^data:image\/(png|jpeg|webp);base64,/.test(src))image=src
 }
 const nonce=randomUUID()
 res.setHeader('Content-Security-Policy',`sandbox allow-scripts; default-src 'none'; img-src 'self' data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src data: https://fonts.gstatic.com https://cdn.jsdelivr.net; script-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'`)
 const pics=Object.fromEntries(Object.keys(o.images||{}).map(k=>[k,host?'/image/'+k:'/api/projects?trial='+key+'&asset='+k]))
 const page=o.profile?businessPage(o.profile,pics,canonical,!o.paid):site(o.design,o.choice,image)
 if(!live(o))return closed()
 const timer=o.paid?'':`<script nonce="${nonce}">const until=Date.now()+${Date.parse(o.trial.end)-Date.now()};function tick(){if(Date.now()>=until){document.body.hidden=true;location.reload()}else setTimeout(tick,Math.min(60000,until-Date.now()))}tick();onpageshow=e=>{if(e.persisted)location.reload()}</script>`
 return res.send(page.replaceAll('<script defer src="/',()=>'<script nonce="'+nonce+'" defer src="/').replace(/<\/body>|(?=<\/html>)/,m=>poweredBy()+shopButton+(shopButton?pickerScript(nonce):'')+m).replace('</html>',()=>timer+'</html>'))
}
// 새 편집기로 만든 홈페이지. 고객 콘텐츠는 별도 출처로 격리(sandbox)하고, 전화·새 창 이동만 허용한다.
async function serveSite(o,res,{host,key,canonical,shopButton,req}){
 const site=siteOn()?await liveSite(o.site):{},doc=sealed(site.doc)
 if(!doc||!live(o))return res.status(410).send(notice('지금은 공개하지 않는 홈페이지예요','홈페이지 주인이라면 로그인해서 내용을 고치거나 결제할 수 있어요. 결제를 확인하면 이 주소 그대로 다시 열려요.','/maker.html#/'))
 kick(o)
 // 외국어: 켜 둔 언어가 없는 홈페이지는 한 글자도 달라지지 않는다
 const T=await langFor(req,{id:o.site,lang:site.lang,langs:planOf(o).langs}).catch(()=>null)
 const nonce=randomUUID(),page=await drawSite(o,doc,{host,key,canonical,shopButton,nonce,to:T&&T.now!=='ko'?{l:T.now,shop:(T.say(doc.info.shop||'')||'').trim()}:null})
 if(!page)return res.status(404).send('공개 중인 홈페이지가 없습니다.')
 res.setHeader('Content-Security-Policy',page.csp)
 return res.send(T?wear(page.html,{...T,url:canonical,nonce}):page.html)
}
// 게시 화면을 만든다. 번역할 글을 뽑을 때(lang-store.mjs)도 같은 화면을 쓴다. to: 외국어로 볼 때의 언어와 업체명
export async function drawSite(o,doc,{host='',key='',canonical='',shopButton='',nonce='',to={l:'',shop:'·'}}={}){
 const paid=!!o.paid,left=Date.parse(o.trial.end)-Date.now()
 const plan=planOf(o),powered=!plan.clean,talk=plan.talk&&talkOn()?{photo:fileOn()}:null,film=k=>plan.video&&on()?base()+'/'+filmFile(k):'' // 용량 플랜을 쓰는 곳은 아래 구조픽 표시를 빼고, 올린 영상을 보여 준다
 // reads: 사진의 색을 읽어 쓰는 견본(네일). 저장소가 다른 곳에서 읽기를 막아 두면 화면에는 보여도 색은 못 읽는다. 그때 쓸 우리 주소를 # 뒤에 함께 적어 둔다
 let reads=false;const mine=k=>host?'/image/'+short(k):'/api/projects?trial='+key+'&asset='+short(k),shot=k=>{const far=o.images[short(k)]&&urlOf(o,short(k));return !o.images[short(k)]?'':far?far+(reads?'#'+mine(k):''):mine(k)},lead=(host?'/lead'+(to?.l?'?l='+to.l:''):'/api/projects?lead='+key+(to?.l?'&l='+to.l:''))
 // 결제 화면은 언제나 구조픽 주소에서 연다. 고객 도메인은 페이플에 등록되어 있지 않다.
 const payBase=preview?'https://'+(process.env.VERCEL_BRANCH_URL||process.env.VERCEL_URL||'gujo.me'):'https://gujo.me'
 // 남은 시간은 서버가 정한다. 화면을 열어 둔 채 시간이 다 되면 본문을 가리고 다시 불러와 종료 화면을 보인다.
 const timer=paid?'':`<script nonce="${nonce}">(()=>{const end=performance.now()+${Math.max(0,left)},tick=()=>{const ms=end-performance.now();if(ms<=0){document.body.hidden=true;location.reload();return}const m=Math.ceil(ms/60000);document.querySelectorAll('[data-left]').forEach(x=>x.textContent=[m>59?Math.floor(m/60)+'시간':'',m%60?m%60+'분':''].filter(Boolean).join(' '));setTimeout(tick,Math.min(15000,ms))};tick();onpageshow=e=>{if(e.persisted)location.reload()}})()</script>`
 const sell=o.sell||null,mem=memOn(doc,sell),bars=P=>{const own=!!P?.own;return mem||own?memBar(o.publicKey||key||o.trial.key,payBase,nonce,{mem,sell:own?sell:null,mall:!!P?.on&&P.type==='cart'&&!own}):''}
 const legal=tpl=>({url:payBase+'/shop-terms.html?s='+encodeURIComponent(o.publicKey||key||o.trial.key),policy:policy(tpl,doc,tradeOf(doc.ind),sell),sell:sell?.k||'',mem}) // 맨 아래 약관과 정책
 const free=paid?'':`<p class="trial" style="margin:0;padding:9px 16px;background:#191f28;color:#fff;font:600 14px/1.5 system-ui,sans-serif;text-align:center;position:relative;z-index:2147483000">구조픽 무료 공개 중 · 남은 시간 <b data-left>${span(left)}</b></p>`
 if(isOrig(doc)){
  const tpl=await pinned(doc.tpl.id,doc.tpl.version);if(!tpl)return null
  reads=!!tpl.reads
  const pay=payFor(tpl,doc,tradeOf(doc.ind),{key:o.publicKey||key||o.trial.key,base:payBase,shop:doc.info.shop||'',...(o.pick?{pick:o.pick}:{})}),bar=bars(policy(tpl,doc,tradeOf(doc.ind),sell))
  const seen=to?.shop?{...doc,info:{...doc.info,alias:to.shop}}:doc
  return {tpl,doc,csp:allow(csp(tpl,nonce,host?'https://gujo.me':'')),html:renderOriginal(tpl,seen,{pay:pay&&to?.shop?{...pay,doc:{...pay.doc,info:seen.info}}:pay,terms:legal(tpl),film,nonce,canonical,powered,trial:!paid,free,lead,talk,image:shot,sample:sampleCount(doc,tpl)>0,tail:shopButton+(shopButton?pickerScript(nonce,doc.tpl.id):'')+bar+timer})}
 }
 const policyText=allow(`sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-top-navigation-to-custom-protocols; default-src 'none'; img-src 'self' data: blob: https://images.unsplash.com; media-src 'self'; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`)
 const pay=payFor(null,doc,tradeOf(doc.ind),{key:o.publicKey||key||o.trial.key,base:payBase,shop:doc.info.shop||'',...(o.pick?{pick:o.pick}:{})}),bar=bars(policy(null,doc,tradeOf(doc.ind),sell))
 const page=renderPage(pay?.doc||doc,{pay,terms:legal(null),css:sheets[doc.tpl.style]||'',media,film,paid,nonce,canonical,powered,trial:!paid,free,lead,talk,image:shot})
 return {tpl:null,doc,csp:policyText,html:page.replace('</body>',()=>shopButton+(shopButton?pickerScript(nonce,doc.tpl.id):'')+bar+timer+'</body>')}
}
// 공개하지 않는 주소에서 보이는 안내. 고객의 본문, 상호, 사진은 넣지 않는다.
const notice=(t,d,to)=>`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${t}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f8fa;color:#191f28;font:16px/1.65 -apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}main{max-width:380px;padding:32px 24px;text-align:center}h1{font-size:24px;line-height:1.4;margin:0 0 10px;letter-spacing:-.03em}p{margin:0;color:#4e5968}a{display:inline-block;margin-top:24px;padding:13px 22px;border-radius:14px;background:#2264e6;color:#fff;font-weight:700;text-decoration:none}</style></head><body><main><h1>${t}</h1><p>${d}</p>${to?`<a href="https://gujopick.com${to}">홈페이지 주인이에요</a>`:''}</main></body></html>`
function site(d,layout,image){
 const b=layout===1,c=d.color
 const points=d.detail.split('\n').map(x=>x.trim()).filter(Boolean).map((x,i)=>'<div class="point"><small>'+String(i+1).padStart(2,'0')+'</small><p>'+h(x)+'</p></div>').join('')
 return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h(d.one)}</title>
 <style>*{box-sizing:border-box}body{margin:0;font:16px/1.65 system-ui,sans-serif;color:${b?'#fff':'#161e2a'};background:${b?'#121820':'#fff'};word-break:keep-all;overflow-wrap:anywhere}nav{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:22px 6%;font-weight:800}header{display:grid;grid-template-columns:${b?'1fr':'1fr 1fr'};align-items:center;position:relative;margin:${b?'0':'2% 6%'};min-height:56vh}figure{margin:0;min-height:320px;align-self:stretch;border-radius:${b?'0':'28px'};background:linear-gradient(135deg,${c},#111924);overflow:hidden;position:${b?'absolute':'relative'};inset:0}img{position:absolute;object-fit:cover;width:100%;height:100%;inset:0}main{z-index:1;padding:${b?'12% 7%':'10% 8% 10% 0'};background:${b?'linear-gradient(90deg,#07111bd9,#07111b55)':'transparent'};align-self:stretch;display:grid;align-content:center;justify-items:start}h1{font-size:clamp(32px,5vw,76px);line-height:1.18;letter-spacing:-.05em;margin:15px 0}a{background:${b?'#fff':c};color:${b?'#151e2a':'white'};display:inline-block;border-radius:99px;text-decoration:none;font-weight:750;padding:12px 21px;margin-top:14px}section{padding:6%} .points{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:24px;margin:28px 0}.point{border-top:1px solid #8392a755;padding-top:22px}.point small{opacity:.7}.point p{font-size:19px}strong{font-size:24px}footer{padding:5% 6%;border-top:1px solid #8795a844}@media(max-width:610px){header{grid-template-columns:1fr}figure{min-height:270px}main{min-height:300px}}</style>
 <nav>${h(d.one)}<small>${h(d.price)}</small></nav><header><main><small>${h(b?d.one:d.subtitle)}</small><h1>${h(b?d.headline:d.one)}</h1><div>${h(b?d.subtitle:d.headline)}</div><a href="${h(d.target||'#info')}" rel="noreferrer">${h(d.cta)} ↗</a></main><figure>${image?'<img src="'+h(image)+'" alt="'+h(d.one)+'">':''}</figure></header>
 <section id="info"><strong>${h(d.subtitle)}</strong><div class="points">${points}</div>${h(d.price)}</section><footer>${h(d.one)}</footer></html>`
}
