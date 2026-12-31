// 구조픽 블로그. 글은 저장소에 미리 준비되어 있고, 정해 둔 시각이 지난 것만 보인다(blog/posts.mjs 의 schedule). 외부 서비스를 쓰지 않아 비용이 없다.
import {live,has,CATS} from '../blog/posts.mjs'
import {listPage,postPage,rss,sitemap,O} from '../blog/page.mjs'
import {announce,announceProfiles} from '../seo/announce.mjs'
// 이 작업은 이미 공개된 주소를 검색 회사에 알리기만 한다. 저장하거나 지우는 일이 없어서, CRON_SECRET 을 아직 넣지 않은 동안에는 Vercel 예약 실행의 이름표만 확인하고 십 분에 한 번으로 제한한다.
const last={}
const byCron=h=>process.env.CRON_SECRET?h.authorization==='Bearer '+process.env.CRON_SECRET:/^vercel-cron\//.test(h['user-agent']||'')
export default async function handler(req,res){
 const q=req.query||{}
 if(q.ping){
  res.setHeader('Cache-Control','no-store')
  if(!byCron(req.headers))return res.status(403).end()
  const kind=q.ping==='me'?'me':'blog'
  if(Date.now()-(last[kind]||0)<600000)return res.status(200).json({ok:true,sent:0,wait:true})
  last[kind]=Date.now()
  try{const r=await (kind==='me'?announceProfiles():announce(live()));console.log('indexnow '+kind,JSON.stringify(r));return res.status(200).json(r)}catch(e){console.error('indexnow',String(e.message).slice(0,120));return res.status(502).json({ok:false})}
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return res.status(405).end()
 // 새 글은 정한 시각에서 늦어도 10분 안에 보인다
 res.setHeader('Cache-Control','public, max-age=0, s-maxage=600, stale-while-revalidate=86400')
 res.setHeader('X-Content-Type-Options','nosniff')
 // 미리보기에서만 앞으로 올라갈 글을 볼 수 있다
 const now=process.env.VERCEL_ENV!=='production'&&/^\d{4}-\d\d-\d\d$/.test(q.on||'')?Date.parse(q.on+'T23:59:00+09:00'):Date.now(),all=live(now)
 const send=(type,body)=>{res.setHeader('Content-Type',type+'; charset=utf-8');return res.status(200).send(body)}
 if(q.file==='rss')return send('application/rss+xml',rss(all))
 if(q.file==='sitemap')return send('application/xml',sitemap(all))
 if(q.slug){
  const x=all.find(y=>y.slug===q.slug)
  if(x)return send('text/html',postPage(x,all))
  res.setHeader('Cache-Control','public, max-age=0, s-maxage=60')
  res.setHeader('X-Robots-Tag','noindex')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.status(404).send('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>글을 찾을 수 없어요 | 구조픽</title><meta name="robots" content="noindex"><body style="margin:0;font:17px/1.7 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center"><div><h1 style="font-size:28px">글을 찾을 수 없어요</h1><p>주소가 바뀌었거나 아직 올라오지 않은 글입니다.</p><p><a href="/blog">블로그로 가기</a></p></div></body></html>')
 }
 return send('text/html',listPage(all,{page:Number(q.page)||1,cat:Object.hasOwn(CATS,q.cat||'')?q.cat:''}))
}
