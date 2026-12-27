// 공개 견본 33~41번. templates/ 의 견본을 예시 업체 정보로 그려 /sites/<id>/ 에 만든다. 보기 전용이라 접수, 전화, 외부 이동은 되지 않는다.
import fs from 'node:fs'
import {packages,latest,industries,media,styles} from '../../templates/registry.mjs'
import {compose,matchIndustry} from './model.mjs'
import {understand} from './trade.mjs'
import {renderPage} from './render.mjs'
import {fixtures} from './fixtures.mjs'
import {example,shown,NOTE} from './demo.mjs'
const LIST=[
 ['phone-gauge','gauge','phone','오늘의 값','중고폰 · 전자제품 매입','서랍 속 기기, 값부터 확인하세요','기종을 고르면 상태별 금액이 나오는 매장','기종을 고르면 외관 상태에 따른 금액이 바로 바뀝니다. 등급별 금액표와 매장 안내까지 이어서 살펴보세요.','#c79a00','노란 바탕 앞에 놓인 아이폰 두 대','기종 선택 금액 조회형 구조'],
 ['phone-fork','fork','phone','두 갈래','중고폰 · 전자제품 매매','팔 때와 살 때, 처음부터 나눠 안내','판매와 구매를 두 버튼으로 나눈 매장','큰 제목 아래로 상품과 금액이 흐르고, 판매와 구매가 두 버튼으로 나뉩니다. 진행 과정과 시세 목록까지 확인해 보세요.','#2f6bff','연보라 바탕 앞에 놓인 갤럭시와 아이폰','판매 · 구매 갈림길형 구조'],
 ['phone-mall','mall','phone','새로고침','중고 전자제품 쇼핑몰','품목부터 고르는 중고 전자제품 매장','배너와 상품 카드가 이어지는 쇼핑몰','넘기는 배너와 품목 바로가기로 시작해 상품 카드와 흐르는 시세판이 이어집니다. 품목별로 골라 보고 검색도 해 보세요.','#0b7a55','연두색 바탕 앞에 놓인 휴대폰 세 대','배너 · 상품 진열 쇼핑몰형 구조'],
 ['pet-class','class','pet','첫 수업','애견미용 · 교육','메뉴를 눌러서 고르는 상담','빠른 메뉴가 따라다니는 애견미용실','넓은 배너 옆으로 빠른 메뉴가 따라옵니다. 미용 메뉴 카드를 보고, 필요한 항목을 눌러 상담 내용을 채워 보세요.','#2b46c0','가위로 털을 다듬고 있는 흰 강아지','빠른 메뉴 · 선택 상담형 구조'],
 ['pet-wave','wave','pet','물결','애견미용 · 여러 지점','우리 아이 성격부터 묻습니다','지점이 여러 곳인 애견미용실','물결 배너와 둥근 글씨로 시작합니다. 위쪽 지점 버튼과 지점별 안내, 아래에 고정된 예약 버튼을 확인해 보세요.','#ff5aa5','분홍 배경 앞의 강아지','물결 배너 · 지점 안내형 구조'],
 ['hair-towns','towns','hair','동네마다','헤어샵 · 여러 지점','가까운 매장부터 찾는 헤어샵','지역별 매장 안내가 중심인 헤어샵','흑백 화보와 큰 글씨로 시작해 지역별 매장 카드로 이어집니다. 지역을 눌러 매장을 골라 보세요.','#f0562a','긴 머리의 뒷모습 흑백 사진','흑백 화보 · 지역별 매장형 구조'],
 ['hair-look','look','hair','하얀 룩북','헤어샵 · 스타일 화보','사진으로 먼저 보여 주는 헤어샵','스타일 사진이 많은 헤어샵','가운데 로고 아래로 화보와 사진 격자가 이어집니다. 스타일 사진과 시술 가격표를 차례로 살펴보세요.','#1d1d1f','땋은 갈색 머리','가운데 로고 · 화보 격자형 구조'],
 ['hair-margin','margin','hair','여백','헤어샵 · 브랜드형','말수를 줄이고 사진을 크게','여백이 넓은 브랜드 헤어샵','왼쪽 세로 줄과 아래쪽 문구로 여백을 살렸습니다. 큰 사진을 넘기며 매장과 서비스를 확인해 보세요.','#5b4a86','둥근 빗과 드라이어로 머리를 말리는 모습','여백 · 큰 사진 넘김형 구조'],
 ['hair-panels','panels','hair','한 장씩','헤어샵 · 전체 화면','한 화면에 한 가지만','사진이 한 장씩 넘어가는 헤어샵','화면을 가득 채운 사진이 한 장씩 넘어갑니다. 왼쪽 세로 메뉴와 오른쪽 점으로 원하는 화면에 바로 가 보세요.','#4a3b32','갈색 머리에 컬을 넣는 모습','전체 화면 한 장씩형 구조']
]
export const siteSamples=LIST.map(([id,,,name,category,headline,sub,desc,accent,photoAlt,structureLabel])=>({id,name,category,headline,sub,desc,accent,photo:`/sites/${id}/card.webp`,photoAlt,structureLabel,layout:'site',src:`/sites/${id}/index.html`}))
const swap=(s,a,b)=>{if(!s.includes(a))throw Error('견본 문구를 찾지 못했습니다: '+a);return s.replaceAll(a,b)}
export function siteSample(id){
 const [,tpl,kind]=LIST.find(x=>x[0]===id),f=fixtures.find(x=>x.id===kind),pkg=packages[tpl+'@'+latest[tpl]]
 const info={...f.info,owner:'예시',address:'서울 중구 세종대로 110',...(kind==='phone'?{shop:'구조픽 전자'}:{})}
 // 휴대폰 견본은 최신 기종만 쓰는 새 업종 구성으로 그린다.
 const label=kind!=='phone'?f.industry:tpl==='mall'?'중고폰 판매':'중고폰 매입',pack=kind==='phone'?understand(label).pack:matchIndustry(industries,f.industry)
 const doc=example(compose(pkg,pack,{label,info,data:kind==='phone'?undefined:shown(f.data)}))
 let html=renderPage(doc,{css:styles[doc.tpl.style],media,note:NOTE})
 html=swap(html,'게시 후 접수할 수 있습니다','견본에서는 접수되지 않습니다')
 return html.replace(/<a\b[^>]*>/g,a=>/href="(?:tel:|sms:|mailto:|https?:)/.test(a)?a.replace(/href="[^"]*"/,'href="#inquiry"').replace(/ target="[^"]*"/,''):a)
}
export function writeSites(out){
 fs.mkdirSync(out+'/tpl/media',{recursive:true})
 for(const f of fs.readdirSync('templates/media'))if(f.endsWith('.webp'))fs.copyFileSync('templates/media/'+f,out+'/tpl/media/'+f)
 for(const [id] of LIST){
  fs.mkdirSync(out+'/sites/'+id,{recursive:true})
  fs.writeFileSync(out+'/sites/'+id+'/index.html',siteSample(id))
  fs.copyFileSync('site-cards/'+id+'.webp',out+'/sites/'+id+'/card.webp')
 }
}
