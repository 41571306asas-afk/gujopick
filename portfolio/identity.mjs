import fs from 'node:fs'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const {parseExpressionAt}=createRequire(import.meta.url)('next/dist/compiled/acorn')
const additions=[
 [
  "bunjive",
  "번자이브",
  "BUNJIVE",
  "음식점",
  "레트로 버거 캐릭터",
  "#b00808",
  "#fff1d3",
  "성큼 걷는 버거와 둥근 글자로 스매시 버거 가게의 경쾌한 분위기를 담았습니다.",
  1,
  514
 ],
 [
  "loopla",
  "루플라",
  "Loopla",
  "카페",
  "프로즌 요거트 레터링",
  "#780020",
  "#ffe0e6",
  "소프트아이스크림처럼 말아 올린 L과 한 획으로 연결한 두 개의 o가 특징입니다.",
  2,
  422
 ],
 [
  "mongreek",
  "몽그릭",
  "MONGREEK",
  "카페",
  "그릭요거트 캐릭터",
  "#082c88",
  "#fff2bf",
  "요거트 한 스푼에서 떠올린 양의 곱슬털을 둥근 한글과 연결했습니다.",
  5,
  510
 ],
 [
  "ongyeol",
  "온결치과",
  "ONGYEOL DENTAL",
  "치과",
  "치아를 감싼 두 손",
  "#003e41",
  "#578775",
  "두 손이 포개지는 빈 공간에 치아의 윤곽이 드러납니다.",
  3,
  410
 ],
 [
  "gyeolseung",
  "결승태권도",
  "GYEOLSEUNG TAEKWONDO",
  "태권도",
  "발차기와 붉은 띠",
  "#100e0b",
  "#a60000",
  "결승의 첫 자음과 발차기 실루엣을 붉은 띠로 연결했습니다.",
  4,
  540
 ]
]
const concepts={
 "deungbul": [
  "골목 끝에서 새어 나오는 불빛",
  "얇은 금빛 선을 촘촘히 쌓아 등갓을 그렸습니다. 검은 바탕 한가운데에 따뜻한 빛을 모으고, 상호 옆에는 작은 붉은 낙관을 찍었습니다.",
  "돌출 간판과 메뉴판, 술잔, 앞치마와 젓가락집에 적용한 등불"
 ],
 "janwol": [
  "잔에 떠오른 달",
  "와인잔의 윗선을 둥글게 닫아 보름달을 만들었습니다. 잔 속 와인이 살짝 기울어진 순간을 금빛 곡선 하나로 남겼습니다.",
  "와인바 간판과 메뉴, 잔과 병에 새긴 달 모양"
 ],
 "bombox": [
  "상자를 여는 사선 한 획",
  "두 번 반복되는 bo의 둥근 모양에 맞춰 소문자를 두껍게 그렸습니다. 이름 끝의 주황색 사선은 상자를 여는 테이프와 파우치 손잡이에도 이어집니다.",
  "화장품 상자와 봉인 스티커, 쇼핑백, 파우치와 쇼룸"
 ],
 "taegun": [
  "두 글자로 세운 건물",
  "태건의 영문 첫 글자 T와 G를 건물의 두 벽면처럼 맞붙였습니다. 남색 벽 위에는 주황색 지붕을 얹어 멀리서도 건물의 윤곽이 읽히도록 했습니다.",
  "외벽과 안전모, 현장 작업복과 회사 인쇄물"
 ],
 "teum": [
  "두 벽 사이의 작은 틈",
  "높이가 다른 두 기둥 사이에 작은 파란 점을 놓았습니다. 벽보다 그 사이의 공간을 먼저 보게 하는 건축사무소의 표식입니다.",
  "건축사무소의 간판과 도면, 명함과 출입문"
 ],
 "moa": [
  "이름 속에 들어온 동전",
  "moa의 가운데 o를 파란 동전처럼 그려 글자 기준선보다 살짝 올렸습니다. 결제 화면처럼 작은 공간에서도 파란 원이 먼저 보입니다.",
  "결제 카드와 모바일 화면, 단말기와 사원증"
 ],
 "mieline": [
  "빵 상자에 찍는 작은 서명",
  "타원 안에 펜으로 서명하듯 Mieline을 써 넣었습니다. 크림색 종이와 가는 남색 선의 조합을 빵 봉투부터 선물 상자까지 이어갔습니다.",
  "베이커리 간판과 빵 봉투, 선물 상자와 컵"
 ],
 "shim": [
  "잠깐 쉬어 가는 커피 한 잔",
  "위에서 내려다본 커피잔에 꼬리를 달아 쉼표를 만들었습니다. 잔 안에 흐르는 물결을 그리고, 파란색의 농도를 달리해 잔과 여백을 구분했습니다.",
  "쉼표커피 매장과 라테 잔, 원두 포장, 테이블 사인, 앞치마와 컵"
 ],
 "cheongchun": [
  "찻잔 위로 떠오르는 해",
  "옛 다방의 잔 받침처럼 둥근 테두리를 두르고 찻잔 위에는 붉은 해를 올렸습니다. 한글과 영문은 원을 따라 안쪽에 나란히 담았습니다.",
  "원형 카페 간판과 찻잔, 패키지와 유니폼"
 ],
 "bullfit": [
  "정면을 향한 황소의 뿔",
  "넓게 벌어진 뿔에서 턱으로 모이는 선을 좌우 대칭으로 그렸습니다. 폭이 좁고 두꺼운 영문을 아래에 배치해 운동복에서도 힘이 느껴지도록 했습니다.",
  "체육관 벽과 운동복, 셰이커와 짐백"
 ],
 "runday": [
  "출발선을 밀고 나가는 글자",
  "앞으로 기울인 글자 옆에 길이가 다른 세 줄을 그었습니다. 밝은 연두색으로 DAY를 강조해 달리는 사람의 등에서도 이름이 읽히도록 했습니다.",
  "러닝 셔츠와 모자, 배번호와 러닝 용품"
 ],
 "cheongsu": [
  "한 젓가락에 담은 면옥",
  "젓가락 끝에서 그릇까지 가느다란 면발을 이었습니다. 둥근 테두리 아래에는 한글 간격을 넓혀 정갈한 한 상을 표현했습니다.",
  "면옥 간판과 메뉴판, 젓가락집과 그릇"
 ],
 "deundeun": [
  "두 번 쌓은 든든함",
  "같은 소리가 반복되는 이름을 살려 두 개의 ‘든’을 세로로 쌓았습니다. 타원 테두리 곁에 붉은 낙관을 찍어 포장 용기에도 작은 인장처럼 남습니다.",
  "식당 간판과 국밥 용기, 포장 봉투와 앞치마"
 ],
 "hongyeon": [
  "붉은 바탕에 피어난 연꽃",
  "가운데 꽃잎에서 바깥쪽으로 금빛 선을 한 겹씩 펼쳤습니다. 둥근 문양과 간결한 두 글자가 메뉴 표지와 선물 상자에 함께 놓입니다.",
  "중식당의 간판과 메뉴판, 식기와 선물 상자"
 ],
 "onepercent": [
  "한 잔의 차이를 만드는 1%",
  "숫자 1 옆에 원두 두 알을 놓아 퍼센트 기호를 만들었습니다. 짙은 녹색과 아이보리 두 색만 사용해 간판에서 작은 컵까지 같은 인상을 남깁니다.",
  "일퍼센트 매장 간판과 커피 컵, 원두 패키지와 앞치마"
 ],
 "bunjive": [
  "걸음마다 리듬을 담은 버거",
  "성큼 걷는 버거의 보폭에 맞춰 글자의 높낮이를 달리했습니다. 둥근 번과 흘러내리는 치즈의 곡선을 글자 끝에도 담았습니다.",
  "버거 간판과 포장지, 음료 컵, 유니폼과 포장 상자"
 ],
 "loopla": [
  "한 번 더, 부드럽게 이어지는 맛",
  "첫 글자 L에는 요거트가 봉긋하게 쌓이는 모습을 담았습니다. 두 개의 o를 한 획으로 이어 한 스푼 더 떠먹고 싶은 마음을 표현했습니다.",
  "루플라 유리창과 요거트 컵, 캐리어, 냅킨, 모자와 간판"
 ],
 "mongreek": [
  "한 스푼에 담긴 포근함",
  "꾸덕한 그릭요거트를 숟가락으로 뜬 모양에서 양의 곱슬털을 떠올렸습니다. 양이 두 앞발을 올린 한글도 모서리를 둥글게 다듬었습니다.",
  "몽그릭 요거트 용기와 가방, 입간판, 스티커, 보냉 상자와 앞치마"
 ],
 "ongyeol": [
  "치아를 감싸는 두 손",
  "두 손을 포개듯 곡선을 겹쳐 그 사이에 치아 모양을 남겼습니다. 간판과 진료복에서 모두 선명하게 보이도록 잔선을 덜어냈습니다.",
  "온결치과 야간 외벽 간판과 진료복, 접수대, 명함, 구강 관리 키트와 출입문"
 ]
}
const excluded={12:'limit',13:'him',17:'onsot',19:'hophouse',20:'barrel'}
export const logos=[]
const number=n=>String(n).padStart(2,'0')
const img=(src,alt)=>'<img style="display:block;width:100%;height:auto;margin:0" src="'+src+'" alt="'+alt+'" loading="lazy">'
function story(w,i){
 if(w.full)return img(w.full,w.name+' 로고 제작 의도와 색상, 활용 목업')
 const [title,body,alt]=concepts[w.id]
 const colors=[w.fg,w.accent,w.paper||'#f6f3ec'].map(x=>'<div style="flex:1"><div style="height:54px;background:'+x+'"></div><div style="font-size:12px;font-weight:700;letter-spacing:.05em;margin-top:9px">'+x.toUpperCase()+'</div></div>').join('')
 return '<section style="background:#fff;color:#191918;text-align:left;letter-spacing:-.02em;word-break:keep-all"><div style="padding:18px 5%;font-size:11px;font-weight:800;letter-spacing:.14em;display:flex;justify-content:space-between"><span>GUJOPICK</span><span>CONCEPT PROJECT　'+number(i+1)+'</span></div>'+img(w.hero||w.image,w.heroAlt||w.alt)+'<div style="padding:8% 6%"><div style="font:700 11px Arial;letter-spacing:.15em">'+w.en+'　 /　 IDENTITY</div><div style="font-size:clamp(22px,3vw,35px);line-height:1.3;font-weight:850;margin:16px 0">'+title+'</div><div style="font-size:clamp(15px,1.5vw,18px);line-height:1.8;color:#444">'+body+'</div><div style="display:flex;gap:6px;margin:32px 0">'+colors+'</div><div style="border-top:1px solid #ddd;padding-top:19px;font-size:12px;font-weight:750;letter-spacing:.1em">응용 시안　 /　 '+w.name+'</div></div>'+img(w.mock,alt)+'<div style="padding:23px;text-align:center;font:bold 12px Arial;letter-spacing:.3em">GUJOPICK</div></section>'
}
export async function install(file){
 let js=fs.readFileSync(file,'utf8')
 const start=js.indexOf('_i=[{id:"deungbul"')+3,end=js.indexOf('],iy=',start)+1
 if(start<3||end<start)throw Error('Missing logo data')
 const arr=parseExpressionAt(js.slice(start,end),0,{ecmaVersion:'latest'}).elements
 const old=arr.map(row=>Object.fromEntries(row.properties.map(({key,value})=>{
  if(value.type==='Literal')return [key.name,value.value]
  const path=js.match(new RegExp('var '+value.name.replaceAll('$','\\$')+'="(\\./assets/[^"]+)"'))?.[1]
  if(key.name!=='image'||!path)throw Error('logo image '+value.name)
  return ['image',path.slice(1)]
 })))
 if(old.length!==20||Object.entries(excluded).some(([k,id])=>old[k-1].id!==id))throw Error('Review original numbers')
 const save=async(id,pipeline)=>{
  const data=await pipeline.webp({quality:91}).toBuffer()
  const path='/assets/identity-'+id+'-'+createHash('sha256').update(data).digest('hex').slice(0,10)+'.webp'
  fs.writeFileSync('public'+path,data)
  return path
 }
 // Source rectangles in the original portfolio boards. Keep the clean hero separate from card photography.
 const panels={
  bunjive:[1169,2111,'#452414'],loopla:[982,2125,'#ffffff'],
  mongreek:[1092,2125,'#ffffff'],ongyeol:[985,2122,'#ffffff']
 }
 const covers={
  ongyeol:[172,986,355,355,'온결치과 야간 외벽 간판'],
  gyeolseung:[421,1880,239,239,'결승태권도 원목 안내 데스크'],
  deungbul:[516,516,504,504,'등불 검정 앞치마 자수'],
  taegun:[4,4,504,504,'태건건설 외벽 입체 간판'],
  deundeun:[4,4,504,504,'든든국밥 입구 가림막'],
  hongyeon:[4,4,504,504,'홍연 원형 돌출 간판'],
  bullfit:[4,4,504,504,'불핏 체육관 벽면 로고']
 }
 const source=id=>'portfolio/identity/'+id+'.png'
 async function card(w){
  if(!covers[w.id])return
  const [left,top,width,height,alt]=covers[w.id]
  w.heroAlt=w.alt
  w.alt=alt
  w.image=await save(w.id+'-cover',sharp(source(w.id)).extract({left,top,width,height}))
 }
 async function panel(w,start,end,top,bottom){
  const file=source(w.id)
  const {width,height}=await sharp(file).metadata()
  const band=(y,limit)=>sharp(file).extract({left:0,top:y,width,height:limit-y})
  w.hero=await save(w.id+'-hero',band(start,end))
  w.mock=await save(w.id+'-mock',band(top,bottom||height))
  const [r,g,b]=await sharp(file).extract({left:3,top:start,width:1,height:1}).removeAlpha().raw().toBuffer()
  const extra=(width-end+start)/2
  w.image=await save(w.id+'-card',band(start,end).extend({top:Math.ceil(extra),bottom:Math.floor(extra),left:0,right:0,background:{r,g,b}}))
 }
 for(const [id,name,en,category,style,fg,accent,text,n,h] of additions){
  const w={id,name,en,category,style,fg,accent,text,alt:name+' '+style+' 로고'}
  if(panels[id]){
   const [top,bottom,paper]=panels[id]
   w.paper=paper
   await panel(w,52,h,top,bottom)
  }else w.full=await save(id,sharp(source(id)))
  await card(w)
  logos.push(w)
 }
 for(const [i,w] of old.entries()){
  if(excluded[i+1])continue
  if(w.id==='yeou'){
   Object.assign(w,{id:'onepercent',name:'일퍼센트',en:'ONE PERCENT COFFEE',style:'원두 두 알과 1% 심볼',fg:'#103e2b',accent:'#f7f0dc',paper:'#ffffff',alt:'일퍼센트 커피 원두 심볼'})
   await panel(w,0,502,507)
  }else if(w.id==='shim'){
   Object.assign(w,{style:'커피잔을 담은 파란 쉼표',fg:'#00299f',accent:'#cceaff',paper:'#ffffff',alt:'커피잔과 쉼표를 결합한 쉼표커피 로고'})
   await panel(w,0,464,469)
  }else{
   if(!fs.existsSync('public'+w.image))throw Error(w.id)
   w.hero=w.image
   w.mock=await save(w.id,sharp(source(w.id)).resize({width:1024,withoutEnlargement:true}))
   await card(w)
  }
  w.text=concepts[w.id][1]
  logos.push(w)
 }
 if(new Set(logos.map(w=>w.id)).size!==20)throw Error('Logo count')
 logos.forEach((w,i)=>{w.story=story(w,i);w.type='로고';w.kind=w.category;w.poster=w.image})
 js=js.slice(0,start)+JSON.stringify(logos)+js.slice(end)
 function edit(a,b){
  if(js.split(a).length!==2)throw Error('Logo view '+a)
  js=js.replace(a,()=>b)
 }
 edit('iy=["전체","회사","카페","헬스·짐","음식점","술집"],cy={','iy=["전체","회사","카페","헬스·짐","음식점","술집","치과","태권도"],cy={"치과":["외벽 간판","진료복","구강 관리 키트"],"태권도":["도복","도장 간판","검은 띠"],')
 edit('className:"sheet-up max-h-[92dvh] w-full max-w-2xl overflow-y-auto','key:p.id,className:"sheet-up max-h-[92dvh] w-full max-w-2xl overflow-y-auto')
 edit('className:"relative aspect-[4/3.3] overflow-hidden [container-type:inline-size]",children:[s("img",{src:p.image,alt:p.alt,className:"absolute inset-0 h-full w-full object-cover"})','className:"relative",children:[s("div",{dangerouslySetInnerHTML:{__html:p.story}})')
 edit('className:"absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-extrabold tracking-wide text-white backdrop-blur-sm",children:["콘셉트 포트폴리오 · "','className:"sr-only",children:["콘셉트 포트폴리오 · "')
 fs.writeFileSync(file,js)
}
