// 프리뷰 전용. 로그인 없이 볼 수 있는 업종별 화면을 만든다. 운영 빌드에서는 실행하지 않는다.
import fs from 'node:fs'
import {packages,latest,industries,media,styles} from '../../templates/registry.mjs'
import {compose,matchIndustry} from './model.mjs'
import {renderPage} from './render.mjs'
import {fixtures} from './fixtures.mjs'
// 견본 모양을 보여주려고 프리뷰에만 넣는 예시. 고객 홈페이지에는 들어가지 않으며 화면 위에 예시라고 적는다.
const PRICE={phone:['1,150,000원','1,050,000원','620,000원','540,000원','980,000원','410,000원','210,000원','110,000원','790,000원','190,000원','430,000원'],pet:['15,000원부터','25,000원부터','45,000원부터','50,000원부터','70,000원부터'],hair:['18,000원','8,000원','90,000원부터','110,000원부터','80,000원부터','50,000원부터'],cafe:['4,000원','5,000원','6,500원','7,000원']}
export const NOTE='견본 화면입니다. 금액, 지점, 후기 자리는 예시입니다.'
const SPOTS=[['강남점','서울'],['성수점','서울'],['인천점','인천'],['수원점','경기']],INNER={hair:['hair-studio','hair-mirror','hair-barber','hair-room'],pet:['pet-towel','pet-scissors','pet-bath','pet-corgi'],cafe:['cafe-room','cafe-bar','cafe-pour','cafe-filter'],phone:['phone-pair','phone-desk','phone-galaxy','phone-ipad'],company:['biz-room','biz-table','biz-chart','biz-sign']}
const won=n=>Math.round(n/1e4)*1e4+''
// 시험용 품목에는 사진이 없으므로 사진이 맞는 업종 기본 품목으로 보여준다.
export const shown=({items,staff,...d})=>d
export function example(doc){
 doc.data.items.forEach((x,i)=>{const v=PRICE[doc.ind.id]?.[i];if(v)x.price=v})
 if(doc.ind.id==='phone')doc.data.items.forEach(x=>{const n=+x.price.replace(/\D/g,'');x.grades=[['외관 깨끗함',1],['생활 흠집',.86],['액정 파손',.42]].map(([k,r])=>k+': '+Number(won(n*r)).toLocaleString('ko-KR')+'원').join('\n')})
 if(['wave','towns','margin'].includes(doc.tpl.id))doc.data.branches=SPOTS.map(([name,group],i)=>({name,group,address:'지점 주소가 들어갑니다',phone:'02-000-0000',hours:'매일 10:00–20:00',...(INNER[doc.ind.id]?{image:{src:'media:'+INNER[doc.ind.id][i],fx:50,fy:50,z:1}}:{})}))
 if(!doc.data.reviews.length)doc.data.reviews=['짧은 제목이 들어갑니다','사진을 함께 넣을 수 있습니다','길이가 달라도 정돈됩니다','비워 두면 이 자리는 숨습니다'].map((title,i)=>({title,body:['실제로 받은 후기를 넣으면 이 모양으로 보입니다.','손님이 보내 준 사진과 글을 그대로 옮겨 적으세요.','한두 줄이어도 괜찮고, 여러 줄로 길게 적어도 카드 높이가 함께 맞춰집니다.','후기가 없을 때는 손님에게 보이지 않으니 나중에 채워도 됩니다.'][i],from:'예시',by:'작성자'}))
 return doc
}
const MAP=[['01','phone-up.co.kr','gauge','phone'],['02','snphone.co.kr','fork','phone'],['03','repercent.com','mall','phone'],['04','kpetacademy.com','class','pet'],['05','theartpet.co.kr','wave','pet'],['06','avahair.co.kr','towns','hair'],['07','gohair.co.kr','look','hair'],['08','pschair.co.kr','margin','hair'],['09','lloydbomb.com','panels','hair']]
export function demo(out){
 if(process.env.VERCEL_ENV!=='preview')return
 fs.mkdirSync(out+'/template-demo',{recursive:true})
 for(const id of Object.keys(latest).filter(id=>packages[id+'@'+latest[id]].manifest.public!==false))for(const f of fixtures){
  const pkg=packages[id+'@'+latest[id]],doc=example(compose(pkg,matchIndustry(industries,f.industry),{label:f.industry,info:f.info,data:shown(f.data)}))
  fs.writeFileSync(`${out}/template-demo/${id}-${f.id}.html`,renderPage(doc,{css:styles[doc.tpl.style],media,note:NOTE}))
 }
 const kind=Object.fromEntries(fixtures.map(f=>[f.id,f.industry])),title=id=>packages[id+'@'+latest[id]].manifest.title
 fs.writeFileSync(out+'/template-demo.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>신규 견본 9개 | 구조픽 프리뷰</title><link rel="stylesheet" href="/maker/app/app.css"><style>.d{display:grid;grid-template-columns:repeat(3,1fr);gap:40px 26px;margin-top:30px}.d>div{min-width:0}.d img{width:100%;display:block;border:1px solid var(--l);border-radius:12px;aspect-ratio:16/10;object-fit:cover;object-position:top}.d a{color:inherit}.d .t{text-decoration:none;font-weight:700;font-size:20px;display:block}.d .t img{margin-bottom:12px}.d p{margin:3px 0 0;font-size:15px}.d p a{margin-right:10px}@media(max-width:900px){.d{grid-template-columns:1fr 1fr}}@media(max-width:560px){.d{grid-template-columns:1fr}}</style></head><body><main class="page"><h1>신규 견본 9개</h1><p>주신 링크 순서대로 하나씩입니다. 업체 정보와 금액, 지점, 후기는 예시입니다.</p><p><a class="btnlike" href="/maker.html">직접 만들어 보기</a></p><div class="d">${MAP.map(([n,site,id,ind])=>`<div><a class="t" href="/template-demo/${id}-${ind}.html"><img src="/tpl/${id}/pc.webp" alt="">${n}. ${title(id)}</a><p>참고: ${site}</p><p>${fixtures.map(f=>`<a href="/template-demo/${id}-${f.id}.html">${kind[f.id]}</a>`).join(' ')}</p></div>`).join('')}</div></main></body></html>`)
}
