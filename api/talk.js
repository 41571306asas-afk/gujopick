// 상담 채팅. 구조픽 ME 페이지의 손님과, 상담함(/talk.html)을 쓰는 사장님이 부른다. 홈페이지의 손님은 문의 주소(/lead)로 들어온다.
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {check} from '../studio/workflow.mjs'
import {lookPics} from '../studio/talk-facts.mjs'
import {guest,meRoom,desk,shot,art,artUrl} from '../studio/talk.mjs'
import {fileOn} from '../studio/r2.mjs'
const cookie=req=>(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
export default async function handler(req,res){
 if(serviceCors(req,res,'talk'))return
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');res.setHeader('X-Content-Type-Options','nosniff')
 try{
  if(req.method==='GET'&&req.query?.me){ // ME 페이지를 열 때마다 묻는다. 1분 동안 서버 앞단에 담아 두고 나눠 준다
   const r=await meRoom(req.query.me);res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=300')
   if(r?.facts.look)r.facts.look=lookPics(r.facts.look,artUrl)
   return res.json(r?{on:true,facts:r.facts,photo:fileOn()}:{off:true})
  }
  if(req.method==='GET'&&req.query?.art){const b=await art(req.query.art);res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control','public, max-age=31536000, immutable');return res.send(b)}
  if(req.method==='GET'&&req.query?.photo){res.setHeader('Referrer-Policy','no-referrer');return res.redirect(302,await shot(cookie(req),req.query.talk,req.query.photo))}
  check(req.method==='POST','요청 경로를 확인해 주세요.',403)
  if(req.headers['content-type']?.startsWith('application/json')){ // 사장님
   check(sameOrOfficial(req,'talk'),'요청 경로를 확인해 주세요.',403)
   return res.json(await desk(cookie(req),req.body||{}))
  }
  // 손님. 대화의 열쇠를 가진 요청만 받으므로 로그인 정보는 보지 않는다
  let b;try{b=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{}
  check(b&&typeof b==='object','입력 내용을 확인해 주세요.')
  return res.json(await guest(req,b,()=>meRoom(b.me)))
 }catch(e){
  const ok=e.status>=400&&e.status<500;if(!ok)console.error('talk',String(e.message).slice(0,100))
  return res.status(ok?e.status:503).json({error:ok?e.message:'지금은 상담을 이어갈 수 없어요. 잠시 뒤 다시 해주세요.'})
 }
}
