import {readFileSync} from 'node:fs'
import path from 'node:path'
const endpoint='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-me'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
async function publicSite(req,res){
 const photo=typeof req.query.portrait==='string'
 const h=String(photo?req.query.portrait:req.query.mehandle||'').normalize('NFC').toLowerCase()
 if(!/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(h))return res.status(404).end()
 const sample=h==='demo'
 let doc
 if(!sample){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'read',sid:'',h}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(data.error)throw Error()
 doc=data.doc
 }
 if(photo){
 if(!doc?.photo)return res.status(404).end()
 res.setHeader('Content-Type','image/jpeg')
 res.setHeader('X-Content-Type-Options','nosniff')
 return res.end(Buffer.from(doc.photo.slice(doc.photo.indexOf(',')+1),'base64'))
 }
 const cfg=doc?.config||{}
 const index=doc&&cfg.index===true
 const robot=index?'index,follow,max-image-preview:large':'noindex,follow'
 const title=esc(cfg.title||((doc?.name||'개인 홈페이지')+' · 구조픽 ME'))
 const desc=esc(cfg.summary||doc?.bio||doc?.job||'구조픽 ME에서 만든 개인 홈페이지예요.')
 const url='https://gujopick.com/@'+encodeURIComponent(h)
 const image=doc?'https://gujopick.com/api/me?portrait='+encodeURIComponent(h):'https://gujopick.com/search/me.jpg'
 const markup='<title>'+title+'</title><link rel="canonical" href="'+url+'"><meta name="robots" content="'+robot+'"><meta name="description" content="'+desc+'"><meta property="og:title" content="'+title+'"><meta property="og:type" content="profile"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+image+'"><meta name="twitter:card" content="summary_large_image">'
 let html=readFileSync(path.join(process.cwd(),'me.html'),'utf8').replace('<title>구조픽 ME</title>',()=>markup).replace('<body>','<body class="public">')
 if(sample&&process.env.VERCEL_ENV==='preview')html=html.replace('</body>','<a href="/menu-photo#/me-checkout" style="position:fixed;z-index:100;bottom:18px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#1462eb;color:white;padding:14px 22px;border-radius:24px;font-weight:bold">국내 결제 테스트</a></body>')
 if(doc)html=html.replace('<div id="screen"></div>',()=>'<div id="screen"><article><h1>'+title+'</h1><p>'+desc+'</p></article></div><script type="application/json" id="gpDocument">'+JSON.stringify(doc).replaceAll('<','\\u003c')+'</script>')
 res.setHeader('X-Robots-Tag',robot);res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.status((doc||sample)?200:404).send(html)
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex')
 if(req.method==='GET'||req.method==='HEAD'){
 try{return await publicSite(req,res)}catch{return res.status(503).send('잠시 후 다시 시도해 주세요.')}
 }
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||req.headers.origin!=='https://'+req.headers.host)return res.status(403).json({error:'잘못된 접근입니다.'})
 const {op,h,d,v}=req.body||{}
 if(op==='qr'&&typeof h==='string'&&/^[a-z0-9가-힣_-]{2,20}$/i.test(h)){
  const {default:qr}=await import('qrcode')
  return res.json({src:await qr.toDataURL('https://gujopick.com/@'+encodeURIComponent(h),{width:1080,margin:4})})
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
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,h,d,v,sid}),signal:AbortSignal.timeout(15000)})
  if(r.ok)return res.json(await r.json())
 }catch{}
 return res.status(503).json({error:'저장소에 연결하지 못했어요. 다시 시도해 주세요.'})
}
