export const styles=[["cinematic", "서월주막", "한옥 주막 · 전통주", "#b23a24"], ["detailing", "포지 오토 스튜디오", "자동차 랩핑 · 세차", "#087970"], ["pilates", "숨결 필라테스", "필라테스", "#245c4d"], ["gym", "온핏 피트니스", "헬스장", "#1db954"], ["hair", "헤어살롱 온", "미용실", "#17130f"], ["nail", "온유네일", "네일샵", "#6d4fc2"], ["bakery", "빵굽는집 소담", "베이커리", "#8a3324"], ["company", "(주)노바웍스", "회사 소개", "#0a2a5e"], ["bar", "밤온도", "술집 · 바", "#c98a2d"], ["restaurant", "온밥상", "음식점", "#a63d1f"], ["cafe", "로스팅하우스 연남", "카페", "#8a5a2b"], ["supercar", "벨로라 모터스", "슈퍼카 · 자동차 브랜드", "#ff5a1a"], ["car", "한빛중고차", "중고차", "#1246a0"], ["fashion", "모노 옷장", "패션 · 의류 쇼핑몰", "#4f46e5"], ["pension-01", "숲결스테이", "펜션 · 풀빌라", "#3d5a3a"], ["pension-02", "블루아워", "펜션 · 풀빌라", "#2064e8"], ["pension-03", "담연재", "펜션 · 풀빌라", "#8a3324"], ["pension-04", "노을재", "펜션 · 풀빌라", "#d95d39"], ["pension-05", "뛰뛰하우스", "펜션 · 풀빌라", "#f59e0b"], ["pension-06", "라온하제", "펜션 · 풀빌라", "#8a6d3b"], ["pension-07", "달빛정원", "펜션 · 풀빌라", "#5b6ee1"], ["pension-08", "소요스테이", "펜션 · 풀빌라", "#2064e8"], ["pension-09", "바다숲", "펜션 · 풀빌라", "#b4552d"], ["pension-10", "청운재", "펜션 · 풀빌라", "#12332a"], ["dealer-3d", "구조픽 모터스", "중고차 · 딜러 3D 전시관", "#1f63d8"], ["bike", "구조픽 바이크", "중고 오토바이 매장", "#c4281a"], ["stay", "물낯", "펜션 · 풀빌라", "#a5622f"]]
export const bizFields=[
 ['shop','상호명',60],['representative','대표자',35],['registration','사업자등록번호 (개인은 비워 두기)',12],['phone','공개 전화번호',18],
 ['industry','실제 업종 (예시 · 중고폰 매입)',50],['closed','휴무일',55],['address','사업장 주소',150],['hours','영업시간',100],['tagline','메인 문구',85],['intro','업체 소개',500],['items','상품명 | 가격 | 설명 (한 줄에 하나, 사진 순서대로)',700],
 ['team','담당자 · 역할 · 소개 (한 줄에 한 명, | 로 구분)',480],['place','네이버 플레이스 주소',350],['kakao','카카오톡 채널 주소',300],['instagram','인스타그램 주소',300],['email','공개 이메일',120]
]
export const slots=['logo','cover','second','third','fourth','fifth','space','staff1','staff2','staff3']
export function business(input,strict=true){
 const p={template:input.template}
 function need(ok,msg){if(!ok&&strict)throw Object.assign(Error(msg),{status:409})}
 need(enabled.includes(p.template)&&styles.some(x=>x[0]===p.template),'템플릿을 선택해 주세요.')
 for(const [k,label,len] of bizFields){
  p[k]=String(input[k]??'').trim().slice(0,len)
  need(String(input[k]??'').trim().length<=len,label+' 길이를 확인하세요.')
 }
 need(p.industry&&p.shop&&p.representative,'상호와 대표자를 확인하세요.')
 need(!p.registration||/^\d{3}-?\d{2}-?\d{5}$/.test(p.registration),'사업자번호 10자리를 확인하세요. 개인은 비워 두면 됩니다.')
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
 return p
}
export function businessPage(p,images={},canonical='',trial=true){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const name=p.shop||'우리 가게',title=[name,p.tagline].filter(Boolean).join(' | ')
 const desc=[p.intro||p.tagline||name,p.address,p.hours,p.phone].filter(Boolean).join(' · ').slice(0,165)
 const map=p.place||(p.address?'https://map.naver.com/p/search/'+encodeURIComponent(p.address):'')
 const schema={'@context':'https://schema.org','@type':'LocalBusiness',name,description:desc,telephone:p.phone,address:p.address||undefined,email:p.email||undefined,url:canonical||undefined,sameAs:[p.place,p.kakao,p.instagram].filter(Boolean),hasMap:map||undefined,...(p.items?{hasOfferCatalog:{'@type':'OfferCatalog',name:'서비스 안내',itemListElement:p.items.split('\n').filter(Boolean).map(name=>({'@type':'Service',name}))}}:{})}
 const frame=p.template==='dealer-3d'?'14':p.template==='detailing'?'15':p.template==='supercar'?'16':p.template==='bike'?'13':p.template==='fashion'?'11':p.template==='stay'?'12':/^pension-\d{2}$/.test(p.template)?p.template.slice(-2):null
 const hasPhotos=['cover','second','third','fourth','fifth','space'].some(k=>images[k])
 const payload=JSON.stringify({profile:p,images,trial}).replaceAll('<','\\u003c')
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
 ${canonical?'<link rel="canonical" href="'+esc(canonical)+'"><meta property="og:url" content="'+esc(canonical)+'">':'<meta name="robots" content="noindex,nofollow">'}
 <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
 <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Gowun+Dodum&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@500;600;700&family=Noto+Serif+KR:wght@600;700;900&display=swap">${frame?'':'<link rel="stylesheet" href="/assets/index-j7k4jy51.css">'}<style>body{margin:0;overflow-wrap:anywhere}#starting{padding:6vw}img{object-fit:cover}</style></head>
 <body><div data-generated-space-root><div id="starting"><h1>${esc(title)}</h1><p>${esc(desc)}</p><p>${esc(p.items)}</p></div></div><script id="gp-payload" type="application/json">${payload}</script>${hasPhotos?'<script defer src="/photo-motion.js"></script>':''}${(!hasPhotos||p.template==='dealer-3d')&&['dealer-3d','detailing','supercar','bike','cinematic'].includes(p.template)?'<script defer src="/industry-motion.js"></script>':''}<script defer src="/${frame?'frame-'+frame:'customer-layout'}.js"></script></body></html>`
}
export const enabled=['hair','dealer-3d','detailing','supercar','nail','bar','bakery','restaurant','pilates','gym','cafe','company','cinematic','car','fashion','stay','bike',...styles.filter(x=>x[0].startsWith('pension-')).map(x=>x[0])]
