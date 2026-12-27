import fs from 'node:fs'
import {styles,business,businessPage,wearKeys} from '../studio/self.mjs'
import {latest,packages} from '../templates/registry.mjs'
export function pairs(samples){
 const list=[]
 for(const [id,name,industry] of styles){
  const sample=samples.find(x=>x.id===id)
  const apparel=Object.hasOwn(wearKeys,id)
  const items=id==='bike'?['도심형 | 120만원 | 출퇴근용 | 2025 | 5000 | 125 | 정상,정상,정상,80%,70%,정상,없음,양호','투어링 | 320만원 | 장거리용 | 2026 | 900 | 500']:id==='stay'?['독채 | 190000 | 1박 | 250000']:id.startsWith('pension')?['가든 | 180000 | 정원 전망 | 220000 | 2 | 4 | 15000','포레스트 | 220000 | 숲 전망 | 260000 | 2 | 6 | 20000','테라스 | 250000 | 가족 객실 | 300000 | 4 | 8 | 20000','바비큐 | 30000 | 1회','조식 | 20000 | 1회']:id==='dealer-3d'?['296 | 가격 문의 | 차량 전시 | 레드']:id==='car'?['세단 | 36000000 | 점검 예시 | 세단 | 2024 | 30000km | 전기 | 81,82,83,84,85']:apparel?Array.from({length:8},(_,i)=>name+' '+(i+1)+' | 80000 | 소재 안내 | '+(i%2?'하의':'상의')+' | S,M,L | 화이트,블랙 | 10'):Array.from({length:5},(_,i)=>industry+' '+(i+1)+' | 35,000원 | 상세 안내')
  const profile=business({template:id,industry,shop:'테스트 매장',representative:'시험대표',registration:'0000000000',phone:'01000000000',intro:'견본 비교용 가상 매장입니다.',tagline:industry,items:items.join('\n'),hours:'매일 10시 – 18시',address:'서울 강남구',highlights:'3 | 개 | 객실 수\n2 | 명 | 기준 인원\n4 | 명 | 최대 인원\n1 | 층 | 안내 데스크'})
  const pic=sample.photo||''
  const fallback=id.startsWith('pension')||id==='stay'?'/search/pension-homepage.jpg':id==='bike'?'/bike/img/moto-1.webp':({hair:'/tpl/media/hair-room.webp',cafe:'/tpl/media/cafe-room.webp',company:'/tpl/media/biz-room.webp'})[id]
  const img=[pic,fallback].find(v=>v&&v.startsWith('/')&&fs.existsSync('public'+v))||(/^https:\/\/images\.unsplash\.com\/photo-/.test(pic)?pic:'')
  fs.writeFileSync('public/compare-'+id+'.html',businessPage(profile,apparel||!img?{}:{cover:img,second:img,third:img}))
  list.push([id,name,sample.url,'/compare-'+id+'.html'])
 }
 for(const [id,version] of Object.entries(latest)){
  const m=packages[id+'@'+version].manifest
  if(!m.public)continue
  const sample=samples.find(x=>x.url.endsWith('-'+id+'/'))
  list.push([id,sample.name,sample.url,'/template-demo/'+id+'-'+({class:'pet',wave:'pet',mall:'phone',fork:'phone',gauge:'phone'}[id]||'hair')+'.html'])
 }
 for(const [id,,a,b] of list)for(const url of [a,b])if(!fs.existsSync('public'+url))throw Error('Missing comparison page: '+id+' '+url)
 fs.writeFileSync('public/qa-paths.json',JSON.stringify(list))
 fs.writeFileSync('public/comparison.html',fs.readFileSync('qa/compare.html','utf8').replace('/*PAIRS*/',()=>JSON.stringify(list).replaceAll('<','\\u003c')))
}
