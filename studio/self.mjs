export const styles=[["cinematic", "서월주막", "한옥 주막 · 전통주", "#b23a24"], ["detailing", "포지 오토 스튜디오", "자동차 랩핑 · 세차", "#087970"], ["pilates", "숨결 필라테스", "필라테스", "#245c4d"], ["gym", "온핏 피트니스", "헬스장", "#1db954"], ["hair", "헤어살롱 온", "미용실", "#17130f"], ["nail", "온유네일", "네일샵", "#6d4fc2"], ["bakery", "빵굽는집 소담", "베이커리", "#8a3324"], ["company", "(주)노바웍스", "회사 소개", "#0a2a5e"], ["bar", "밤온도", "술집 · 바", "#c98a2d"], ["restaurant", "온밥상", "음식점", "#a63d1f"], ["cafe", "로스팅하우스 연남", "카페", "#8a5a2b"], ["supercar", "벨로라 모터스", "슈퍼카 · 자동차 브랜드", "#ff5a1a"], ["car", "한빛중고차", "중고차", "#1246a0"], ["fashion", "모노 옷장", "패션 · 의류 쇼핑몰", "#4f46e5"], ["pension-01", "숲결스테이", "펜션 · 풀빌라", "#3d5a3a"], ["pension-02", "블루아워", "펜션 · 풀빌라", "#2064e8"], ["pension-03", "담연재", "펜션 · 풀빌라", "#8a3324"], ["pension-04", "노을재", "펜션 · 풀빌라", "#d95d39"], ["pension-05", "뛰뛰하우스", "펜션 · 풀빌라", "#f59e0b"], ["pension-06", "라온하제", "펜션 · 풀빌라", "#8a6d3b"], ["pension-07", "달빛정원", "펜션 · 풀빌라", "#5b6ee1"], ["pension-08", "소요스테이", "펜션 · 풀빌라", "#2064e8"], ["pension-09", "바다숲", "펜션 · 풀빌라", "#b4552d"], ["pension-10", "청운재", "펜션 · 풀빌라", "#12332a"], ["dealer-3d", "구조픽 모터스", "중고차 · 딜러 3D 전시관", "#1f63d8"], ["bike", "구조픽 바이크", "중고 오토바이 매장", "#c4281a"], ["stay", "물낯", "펜션 · 풀빌라", "#a5622f"]]
export const wearKeys={fashion:'mono','wear-hood':'hood','wear-knit':'knit','wear-tailor':'tailor','wear-used':'used','wear-denim':'denim'}
for(const [id,name] of [['wear-hood','자정상회'],['wear-knit','한코'],['wear-tailor','가위집'],['wear-used','하나뿐인 옷'],['wear-denim','물빠짐']])styles.push([id,name,'의류 쇼핑몰','#222222'])
export const bizFields=[
 ['shop','상호명',60],['representative','대표자',35],['registration','사업자등록번호',12],['phone','공개 전화번호',18],
 ['industry','실제 업종 (예시 · 중고폰 매입)',50],['closed','휴무일',55],['address','사업장 주소',150],['hours','영업시간',100],['tagline','메인 문구',85],['intro','업체 소개',500],['items','상품명 | 가격 | 설명 (한 줄에 하나, 사진 순서대로)',700],
 ['team','담당자 · 역할 · 소개 (한 줄에 한 명, | 로 구분)',480],['place','네이버 플레이스 주소',350],['kakao','카카오톡 채널 주소',300],['instagram','인스타그램 주소',300],['email','공개 이메일',120],['highlights','숫자 애니메이션 · 줄마다 수치 | 단위 | 설명 (예시 3 | 개 | 객실 수)',320]
]
export const slots=['logo','cover','second','third','fourth','fifth','space','staff1','staff2','staff3']
export function business(input,strict=true){
 const p={template:input.template}
 if(typeof input.background==='string'&&/^#[a-f0-9]{6}$/i.test(input.background))p.background=input.background
 if(Object.hasOwn(wearKeys,p.template))p.wearVersion=2
 function need(ok,msg){if(!ok&&strict)throw Object.assign(Error(msg),{status:409})}
 if(input.kit){
  p.kit=kitParse(input.kit)
  kitCheck(new RegExp('^kit-'+p.kit.id+'@[1-9][0-9]*$').test(p.template))
  p.design=kitDesign(p.kit,input.design)
 }else need(enabled.includes(p.template)&&styles.some(x=>x[0]===p.template),'템플릿을 선택해 주세요.')
 for(const [k,label,len] of bizFields){
  p[k]=String(input[k]??'').trim().slice(0,len)
  need(String(input[k]??'').trim().length<=len,label+' 길이를 확인하세요.')
 }
 need(p.industry&&p.shop&&p.representative&&/^\d{3}-?\d{2}-?\d{5}$/.test(p.registration),'상호와 대표자, 사업자번호 10자리를 확인하세요.')
 p.registration=p.registration.replace(/-/g,'').replace(/^(\d{3})(\d{2})(\d{5})$/,'$1-$2-$3')
 need(/^[0-9 -]+$/.test(p.phone)&&/^\d{8,11}$/.test(p.phone.replace(/\D/g,'')),'전화번호를 확인하세요.')
 need(!p.email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email),'이메일을 확인하세요.')
 for(const [k,hosts] of [['place',['naver.com','naver.me']],['kakao',['kakao.com']],['instagram',['instagram.com']]]){
  if(!p[k])continue
  let url
  try{url=new URL(p[k])}catch{}
  if(!url||url.protocol!=='https:'||url.username||url.password||!hosts.some(d=>url.hostname===d||url.hostname.endsWith('.'+d))){
   need(false,'연결할 공식 HTTPS 주소를 확인하세요.');p[k]=''
  }
 }
 p.treatment={}
 for(const k of slots){
  const value=input.treatment?.[k]
  if(value&&typeof value.color==='string'&&/^[0-9a-f]{6}$/.test(value.color))p.treatment[k]={color:value.color,cut:value.cut===true}
 }
 if(['supercar','detailing'].includes(p.template))p.originalMotion=input.mediaMode==='original'||(input.mediaMode!=='company'&&/자동차|중고차|모터스|슈퍼카|세차|디테일링|랩핑/.test(p.industry))
 if(['original','company'].includes(input.mediaMode))p.mediaMode=input.mediaMode
 return p
}
export function businessPage(p,images={},canonical='',trial=true){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const name=p.shop||'우리 가게',title=[name,p.tagline].filter(Boolean).join(' | ')
 const desc=[p.intro||p.tagline||name,p.address,p.hours,p.phone].filter(Boolean).join(' · ').slice(0,165)
 const map=p.place||(p.address?'https://map.naver.com/p/search/'+encodeURIComponent(p.address):'')
 const schema={'@context':'https://schema.org','@type':'LocalBusiness',name,description:desc,telephone:p.phone,address:p.address||undefined,email:p.email||undefined,url:canonical||undefined,sameAs:[p.place,p.kakao,p.instagram].filter(Boolean),hasMap:map||undefined,...(p.items?{hasOfferCatalog:{'@type':'OfferCatalog',name:'서비스 안내',itemListElement:p.items.split('\n').filter(Boolean).map(name=>({'@type':'Service',name}))}}:{})}
 if(p.kit&&!p.design.sections.includes('items'))delete schema.hasOfferCatalog
 const frame=p.template==='dealer-3d'?'14':p.template==='detailing'?'15':p.template==='supercar'?'16':p.template==='bike'?'13':p.template==='fashion'?'11':p.template==='stay'?'12':/^pension-\d{2}$/.test(p.template)?p.template.slice(-2):null
 const bikeRide=p.template==='bike'&&/바이크|오토바이|이륜차|모터사이클/.test(p.industry)
 const hasPhotos=['cover','second','third','fourth','fifth','space'].some(k=>images[k])
 const payload=JSON.stringify({profile:p,images,trial}).replaceAll('<','\\u003c')
 const head=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
 ${canonical?'<link rel="canonical" href="'+esc(canonical)+'"><meta property="og:url" content="'+esc(canonical)+'">':'<meta name="robots" content="noindex,nofollow">'}
 <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
 `
 if(p.wearVersion===2&&Object.hasOwn(wearKeys,p.template)){
  return head+'<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"></head><body><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p><script id="gp-payload" type="application/json">'+payload+'</script><script defer src="/wear-'+wearKeys[p.template]+'.js"></script></body></html>'
 }
 if(p.kit)return head+kitBody(p,images,esc,map)
 return head+`<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Gowun+Dodum&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@500;600;700&family=Noto+Serif+KR:wght@600;700;900&display=swap">${frame?'':'<link rel="stylesheet" href="/assets/index-j7k4jy51.css">'}<style>body{margin:0;overflow-wrap:anywhere}#starting{padding:6vw}img{object-fit:cover}</style></head>
 <body><div data-generated-space-root><div id="starting"><h1>${esc(title)}</h1><p>${esc(desc)}</p><p>${esc(p.items)}</p></div></div><script id="gp-payload" type="application/json">${payload}</script>${p.originalMotion&&p.template==='supercar'?'<script defer src="/velora-libs.js"></script>':''}${hasPhotos&&!p.originalMotion?'<script defer src="/photo-motion.js"></script>':''}${!bikeRide&&!p.originalMotion&&(!hasPhotos||p.template==='dealer-3d')&&['dealer-3d','detailing','supercar','bike','cinematic'].includes(p.template)?'<script defer src="/industry-motion.js"></script>':''}${p.background?'<script defer src="/site-color.js"></script>':''}<script defer src="/${frame?'frame-'+frame:'customer-layout'}.js"></script></body></html>`
}
export const enabled=['hair','dealer-3d','detailing','supercar','nail','bar','bakery','restaurant','pilates','gym','cafe','company','cinematic','car',...Object.keys(wearKeys),'stay','bike',...styles.filter(x=>x[0].startsWith('pension-')).map(x=>x[0])]

// Catalogue schema v1. The same parser runs during import, preview and order creation.
export const kitExample={schema:1,id:'atelier',name:'아틀리에',category:'헤어샵',layout:'split',color:'#304f47',font:'serif',motion:'rise',columns:3,sections:['hero','intro','items','gallery','team','contact'],locked:['hero','contact']}
export const kitNames={hero:'첫 화면',intro:'소개',items:'상품과 서비스',gallery:'사진',team:'구성원',contact:'연락처'}
function kitCheck(ok,msg='견본 규격을 확인하세요.'){if(!ok)throw Object.assign(Error(msg),{status:409})}
export function kitParse(k){
 kitCheck(k&&k.schema===1&&Object.keys(k).sort().join()===Object.keys(kitExample).sort().join(),'규격 1 예시의 필수 항목과 키를 확인하세요.')
 kitCheck(typeof k.id==='string'&&/^[a-z][a-z0-9-]{1,39}$/.test(k.id),'id는 소문자로 시작하는 영문 소문자·숫자·하이픈 2~40자입니다.')
 for(const v of [k.name,k.category])kitCheck(typeof v==='string'&&v.trim()&&v.length<=40&&!/[<>\x00-\x1f]/.test(v),'견본명과 업종은 1~40자로 입력하세요.')
 kitCheck(['split','poster','center','reverse'].includes(k.layout)&&[1,2,3,4].includes(k.columns),'layout 또는 columns 값이 잘못됐습니다.')
 kitCheck(/^#[a-fA-F0-9]{6}$/.test(k.color)&&typeof k.color==='string'&&['sans','serif'].includes(k.font)&&['rise','zoom','none'].includes(k.motion),'색상·글꼴·모션 설정을 확인하세요.')
 for(const a of [k.sections,k.locked])kitCheck(Array.isArray(a)&&a.length===new Set(a).size&&a.every(t=>Object.keys(kitNames).includes(t))&&a.includes('hero')&&a.includes('contact'),'섹션 중복·오류 또는 필수 hero, contact 누락')
 kitCheck(k.sections[0]==='hero'&&k.sections.at(-1)==='contact'&&k.locked.every(t=>k.sections.includes(t)),'hero는 처음, contact는 마지막에 고정하세요.')
 return k
}
export function kitDesign(k,d={}){
 const out={...k}
 for(const key of ['color','font','motion','sections'])if(d?.[key]!=null)out[key]=d[key]
 kitParse(out)
 kitCheck(out.sections.filter(t=>k.locked.includes(t)).join()===k.sections.filter(t=>k.locked.includes(t)).join(),'고정 영역은 삭제하거나 순서를 바꿀 수 없습니다.')
 const button=String(d?.button||'').trim()
 kitCheck(button.length<=24)
 const link=d?.link||'phone'
 kitCheck(['phone','place','kakao','instagram'].includes(link))
 return {color:out.color,font:out.font,motion:out.motion,sections:out.sections,button,link}
}
export function kitCopy(industry){
 const x=String(industry||'').replace(/\s/g,'')
 const v=[[/중고|전자제품|노트북|스마트폰/,'취급 품목','제품 상담','모델명과 상태를 알려주시면 상담을 도와드립니다.'],[/반려|애견|펫/,'미용 프로그램','미용 예약 문의','반려동물의 나이와 원하는 스타일을 알려주세요.'],[/헤어|미용실|살롱/,'스타일 메뉴','시술 예약 문의','원하시는 스타일과 방문 희망일을 알려주세요.'],[/카페|커피|베이커리/,'메뉴','매장 문의','메뉴와 방문 관련 문의를 남겨주세요.'],[/기업|회사|컨설팅/,'사업 분야','프로젝트 문의','필요한 업무와 일정을 알려주세요.']].find(r=>r[0].test(x))
 return v?v.slice(1):['서비스 안내','문의하기','궁금한 점을 문의해 주세요.']
}
function kitBody(p,images,esc,map){
 const k=p.kit,d=p.design,[label,button,help]=kitCopy(p.industry)
 const tel='tel:'+p.phone.replace(/\D/g,''),link=(d.link==='phone'?tel:p[d.link])||tel
 const edit=(field,value)=>'<span data-edit="'+field+'">'+esc(value)+'</span>'
 const photo=(key,title)=>images[key]?'<img data-edit="'+key+'" src="'+esc(images[key])+'" alt="'+esc(title)+'">':''
 const cta='<a class="cta" data-edit="button" href="'+esc(link)+'">'+esc(d.button||button)+'</a>'
 const media=photo('cover',p.shop),banner=media?k.layout:'center'
 const rows=(key,keys)=>p[key].split('\n').filter(s=>s.trim()).map((line,i)=>{
  const [title,...rest]=line.split('|')
  return '<article>'+photo(keys[i],title)+'<div data-edit="'+key+'"><b>'+esc(title)+'</b><p>'+esc(rest.join(' · '))+'</p></div></article>'
 }).join('')
 const grid=(title,s)=>s?'<section><h2>'+esc(title)+'</h2><div class="grid">'+s+'</div></section>':''
 const parts={
 hero:'<header class="'+banner+'"><div><small>'+edit('industry',p.industry)+'</small><h1>'+edit('tagline',p.tagline||p.shop||'상호명')+'</h1><p>'+esc(help)+'</p>'+cta+'</div>'+media+'</header>',
 intro:p.intro?'<section><h2>소개</h2><p>'+edit('intro',p.intro)+'</p></section>':'',
 items:grid(label,rows('items',slots.slice(1,6))),team:grid('함께하는 사람들',rows('team',slots.slice(7))),
 gallery:grid('갤러리',slots.slice(1,7).map(key=>photo(key,p.shop)).join('')),
 contact:'<footer><h2>'+edit('shop',p.shop)+'</h2>'+['address','hours','closed','phone','email'].filter(v=>p[v]).map(v=>'<div>'+edit(v,(v==='closed'?'휴무 · ':'')+p[v])+'</div>').join('')+cta+[[map,'길찾기'],[p.kakao,'카카오톡'],[p.instagram,'인스타그램']].filter(a=>a[0]).map(([url,t])=>'<a href="'+esc(url)+'">'+t+'</a>').join('')+'<p>대표 '+edit('representative',p.representative)+' · '+edit('registration',p.registration)+'</p></footer>'
 }
 const ink=[1,3,5].reduce((sum,i,n)=>sum+[.2126,.7152,.0722][n]*Math.pow((parseInt(d.color.slice(i,i+2),16)/255+.055)/1.055,2.4),0)>.18?'#000':'#fff'
 return `<style>*{box-sizing:border-box}body{background:${p.background||"#ffffff"};margin:0;font:17px/1.65 ${d.font==='serif'?'Georgia,바탕,serif':'system-ui,sans-serif'};color:#182122;overflow-wrap:anywhere;word-break:keep-all}nav,section,footer,header>div{padding:6vw}nav{display:flex;align-items:center;gap:16px;padding-block:22px}nav img{height:40px;width:auto;max-width:45%;object-fit:contain}a{display:inline-block;margin:12px 16px 8px 0;color:inherit}header{display:grid;grid-template-columns:1fr 1fr;background:#f4f4f0;position:relative;overflow:hidden}header>div{align-self:center;z-index:1}header img{height:100%;min-height:50vh;position:absolute;right:0;width:50%}.reverse img{left:0}.reverse div{grid-column:2}.poster,.center{display:block;text-align:center}.poster img{inset:0;width:100%;min-height:100%;filter:brightness(.45)}.poster div{position:relative;color:white;padding-block:15vh}.center img{width:85%;position:static;height:52vh}h1,h2{letter-spacing:-.045em;line-height:1.2;font-size:clamp(34px,5vw,84px);margin:18px 0}h2{font-size:clamp(26px,3vw,46px)}p{white-space:pre-line}img{object-fit:cover;width:100%;display:block}.grid{display:grid;gap:24px;grid-template-columns:repeat(${k.columns},minmax(0,1fr))}.grid img{aspect-ratio:4/3;margin-bottom:16px}section{border-top:1px solid #eee}footer{background:#162020;color:white}.cta{padding:13px 25px;text-decoration:none;background:${d.color};color:${ink};border-radius:50px}
 @media(max-width:700px){header,.grid{display:block}header:not(.poster) img{position:static;width:100%;height:40vh;min-height:0}article{margin-bottom:24px}}
 @media(prefers-reduced-motion:no-preference){header img,header>div{animation:${d.motion} 1s ease-out both}@keyframes rise{from{opacity:0;transform:translateY(16px)}}@keyframes zoom{from{transform:scale(1.06)}}}</style></head><body><nav>${photo('logo','로고')}<strong>${edit('shop',p.shop)}</strong></nav>${d.sections.map(key=>parts[key]).join('')}</body></html>`
}
