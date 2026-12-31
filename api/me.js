import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {isRouteName,isReservedHandle,profileURL} from '../studio/profile-address.mjs'
import {meMarketingPaths} from '../seo/me-topics.mjs'
import {readFileSync} from 'node:fs'
import path from 'node:path'
const endpoint='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-me'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

import {account} from '../studio/auth-recovery.mjs'
function littlySource(raw){
 const m=/^(?:https:\/\/)?(?:www\.)?litt\.ly\/([a-z0-9_.-]{1,64})\/?(?:[?#][^\s]*)?$/i.exec(String(raw||'').trim())
 if(!m||!/[a-z0-9_]/i.test(m[1])||/^(?:admin|login|logout|signup|terms|privacy|api|auth|register)$/i.test(m[1]))throw Error()
 return 'https://litt.ly/'+m[1]
}
function extractProfile(doc){
 const clean=(v,n)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n)
 const name=clean(doc.querySelector('h1')?.textContent||doc.querySelector('meta[property="og:title"]')?.getAttribute('content')||doc.title,25)
 const bio=clean(doc.querySelector('meta[property="og:description"]')?.getAttribute('content')||doc.querySelector('meta[name="description"]')?.getAttribute('content')||doc.querySelector('p')?.textContent,240)
 const rows=[],used=new Set()
 for(const a of doc.querySelectorAll('a[href]')){
  if(a.closest('footer,script,style,nav,template,noscript'))continue
  let u
  try{u=new URL(a.getAttribute('href'))}catch{continue}
  if(u.protocol!=='https:'||u.username||u.password||u.href.length>500||/(^|\.)litt\.ly$/i.test(u.hostname)||used.has(u.href))continue
  used.add(u.href)
  rows.push({url:u.href,label:clean(a.textContent||a.getAttribute('aria-label')||a.querySelector('img')?.getAttribute('alt'),40)||u.hostname.slice(0,40)})
  if(rows.length>=60)break
 }
 return {name,bio,rows}
}
async function importLittly(req,res){
 if(req.body.d?.own!==true)return res.status(400).json({error:'사용 권한을 확인하세요.'})
 try{
  const source=littlySource(req.body.d.url)
  const r=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(7500),headers:{Accept:'text/html'}})
  if(!r.ok||!r.headers.get('content-type')?.includes('text/html')||Number(r.headers.get('content-length'))>2500000)throw Error()
  const data=[];let n=0
  for await(const part of r.body){n+=part.length;if(n>2500000)throw Error();data.push(part)}
  const {parseHTML}=await import('linkedom')
  const out=extractProfile(parseHTML(Buffer.concat(data).toString('utf8')).document)
  if(!out.name&&!out.bio&&!out.rows.length)throw Error()
  return res.json(out)
 }catch{return res.status(422).json({error:'공개 페이지를 읽지 못했어요. 주소를 확인하거나 원본의 링크를 복사해 붙여넣으세요.'})}
}
function publicDetails(doc,url,image){
 const titles=[...new Set((doc.blocks||[]).filter(b=>!b.hidden&&(!b.from||b.from<=Date.now())&&(!b.until||b.until>Date.now())&&['goods','digital','reservation','inquiry','vod','title','link','text','application'].includes(b.kind)&&b.label).map(b=>b.label.trim()).filter(Boolean))].slice(0,35)
 const desc=doc.config?.summary||[doc.bio,doc.job,doc.city,...titles].filter(Boolean).join(' · ').slice(0,160)||doc.name
 const data={'@context':'https://schema.org','@type':'WebPage',name:doc.config?.title||doc.name,url,description:desc,image,mainEntity:{'@type':'Thing',name:doc.name,url,image,description:desc}}
 if(titles.length)data.hasPart=titles.map(name=>({'@type':'WebPageElement',name}))
 return {desc,ld:'<script type="application/ld+json">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>',body:'<article><h1>'+esc(doc.name)+'</h1><p>'+esc([doc.job,doc.city].filter(Boolean).join(' · '))+'</p><p>'+esc(doc.bio||desc)+'</p><ul>'+titles.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></article>'}
}
async function directory(res,profilesOnly=false){
 const {ok,d}=await account({op:'meDirectory',p:{},sid:''})
 if(!ok||!Array.isArray(d?.pages))throw Error()
 const seen=new Set()
 const profiles=d.pages.flatMap(p=>{
  const handle=String(p?.handle||'').normalize('NFC').toLowerCase()
  if(!/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(handle)||seen.has(handle))return []
  seen.add(handle)
  const date=new Date(p.updated)
  return '<url><loc>'+profileURL(handle)+'</loc>'+(Number.isFinite(date.getTime())?'<lastmod>'+date.toISOString()+'</lastmod>':'')+'</url>'
 })
 const xml=(profilesOnly?[]:meMarketingPaths).map(p=>'<url><loc>https://gujo.me'+p+'</loc></url>').concat(profiles).join('')
 res.removeHeader?.('X-Robots-Tag')
 res.setHeader('Content-Type','application/xml; charset=utf-8')
 res.setHeader('Cache-Control','public, max-age=0, s-maxage=300')
 return res.status(200).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+xml+'</urlset>')
}

// 구조픽이 직접 만들어 둔 예시 페이지. 회원 페이지와 같은 주소로 열린다
let samples
function show(h){
 // 예시를 못 읽어도 회원 페이지는 열려야 한다
 if(!samples)try{const box={};new Function('window',readFileSync(path.join(process.cwd(),'me-show.js'),'utf8'))(box);samples=box.GP_ME_SHOW||{}}catch(e){console.error('me-show',e.message);samples={}}
 return Object.hasOwn(samples,h)?samples[h]:null
}
async function publicSite(req,res){
 const photo=typeof req.query.portrait==='string'
 const h=String(photo?req.query.portrait:req.query.mehandle||'').normalize('NFC').toLowerCase()
 if(!/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(h))return res.status(404).end()
 const sample=h==='demo'
 const own=show(h)
 let doc=own
 if(own&&photo){res.setHeader('Location',own.photo);return res.status(302).end()}
 if(!sample&&!own){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'read',sid:'',h}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(data.error)throw Error()
 doc=data.doc
 }
 // 상품 주소(?item=)로 들어오면 공유 미리보기에 그 상품의 이름, 가격, 사진을 보인다
 const item=/^b[a-f0-9]{12}$/.test(String(req.query.item||''))&&doc?.blocks?.find(b=>b.id===req.query.item&&!b.hidden&&['goods','digital','vod','reservation'].includes(b.kind)&&b.label)||null
 if(photo){
 if(item?.data?.photo)doc={photo:item.data.photo}
 if(!doc?.photo)return res.status(404).end()
 res.setHeader('Content-Type','image/jpeg')
 res.setHeader('X-Content-Type-Options','nosniff')
 return res.end(Buffer.from(doc.photo.slice(doc.photo.indexOf(',')+1),'base64'))
 }
 if((doc||sample)&&req.query.legacy==='1'&&req.headers.host==='gujo.me'&&!isRouteName(h)){
  const query=new URLSearchParams(Object.entries(req.query).filter(([k])=>!['legacy','mehandle'].includes(k)).flatMap(([k,v])=>Array.isArray(v)?v.map(x=>[k,x]):[[k,v]]))
  res.setHeader('Location',profileURL(h)+(query.size?'?'+query:''));return res.status(308).end()
 }
 const cfg=doc?.config||{}
 const index=doc&&cfg.index===true
 const robot=index?'index,follow,max-image-preview:large':'noindex,follow'
 const title=item?esc(item.label+' · '+doc.name):esc(cfg.title||([doc?.name||'개인 홈페이지',doc?.job,doc?.city,'구조픽 ME'].filter(Boolean).join(' · ')))
 const url=profileURL(h)
 const image=own?'https://gujo.me'+own.photo:doc?'https://gujo.me/api/me?portrait='+encodeURIComponent(h)+(item?.data?.photo?'&item='+item.id:''):'https://gujo.me/search/me.jpg'
 const details=index?publicDetails(doc,url,image):null
 const desc=item?esc([item.data?.price?Number(item.data.price).toLocaleString('ko-KR')+'원':'',item.data?.description].filter(Boolean).join(' · ').slice(0,160)||doc.name+'에서 판매해요.'):esc(details?.desc||cfg.summary||doc?.bio||doc?.job||'구조픽 ME에서 만든 개인 홈페이지예요.')
 const markup=(details?.ld||'')+'<title>'+title+'</title><link rel="canonical" href="'+url+'"><meta name="robots" content="'+robot+'"><meta name="description" content="'+desc+'"><meta property="og:title" content="'+title+'"><meta property="og:type" content="profile"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+(item?'?item='+item.id:'')+'"><meta property="og:image" content="'+image+'"><meta name="twitter:card" content="summary_large_image">'
 let html=readFileSync(path.join(process.cwd(),'me.html'),'utf8').replace('<title>구조픽 ME</title>',()=>markup).replace('<body>','<body class="public">')
 if(doc)html=html.replace('<div id="screen"></div>',()=>'<div id="screen">'+(details?.body||'<article><h1>'+title+'</h1><p>'+desc+'</p></article>')+'</div><script type="application/json" id="gpDocument"'+(own?' data-show':'')+'>'+JSON.stringify(doc).replaceAll('<','\\u003c')+'</script>')
 if(doc?.style?.look?.act)html=html.replace('<script src="/me-look.js',()=>'<script src="/me-acts.js?v=8"></script><script src="/me-look.js')
 res.setHeader('X-Robots-Tag',robot);res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.status((doc||sample)?200:404).send(html)
}
export default async function handler(req,res){
 if(serviceCors(req,res,'me'))return
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex')
 if(req.method==='GET'||req.method==='HEAD'){
 try{if(req.query.directory==="1"&&!req.query.mehandle)return await directory(res,req.query.profiles==='1');return await publicSite(req,res)}catch{return res.status(503).send('잠시 후 다시 시도해 주세요.')}
 }
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||!sameOrOfficial(req,'me'))return res.status(403).json({error:'잘못된 접근입니다.'})
 const {op,h,d,v}=req.body||{}
 // 공식 주소는 새로 가질 수 없다. 이미 발급된 전용 명함(cards)의 주인이 고치는 저장(v>0)만 지나간다
 if(op==='check'&&isReservedHandle(h))return res.json({available:false})
 if(op==='save'&&isReservedHandle(h)&&!(v>0))return res.status(400).json({error:'공식 서비스에서 사용하는 주소예요. 다른 이름을 선택해 주세요.'})
 const payload=['igStart','billingStart','billingManage'].includes(op)?{...(d||{}),platformHost:req.headers.host==='gujo.me'?'gujo.me':'gujopick.com'}:d
 if(op==='domainSet'&&/(^|\.)(gujo\.me|gujopick\.com)$/i.test(String(d?.host||'').trim().replace(/\.$/,'')))return res.status(400).json({error:'구조픽 공식 도메인은 개인 페이지에 연결할 수 없어요.'})
 if(op==='importLittly')return importLittly(req,res)
 if(op==='qr'&&typeof h==='string'&&/^[a-z0-9가-힣_-]{2,20}$/i.test(h)){
  const {default:qr}=await import('qrcode')
  return res.json({src:await qr.toDataURL(profileURL(h),{width:1080,margin:4})})
 }
 if(op==='view'&&d&&typeof d==='object'){
  d.country=req.headers['x-vercel-ip-country']||''
  d.city=''
  try{d.city=decodeURIComponent(req.headers['x-vercel-ip-city']||'').trim().slice(0,60)}catch{}
  const ua=req.headers['user-agent']||''
  d.device=/bot|crawler|spider|preview/i.test(ua)?'로봇':/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?'태블릿':/Mobile|iPhone|Android/i.test(ua)?'모바일':/Windows|Macintosh|Linux|CrOS/i.test(ua)?'PC':'미상'
 }
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
 try{
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,h,d:payload,v,sid}),signal:AbortSignal.timeout(15000)})
  if(r.ok)return res.json(await r.json())
 }catch{}
 return res.status(503).json({error:'저장소에 연결하지 못했어요. 다시 시도해 주세요.'})
}
