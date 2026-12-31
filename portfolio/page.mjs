// 포트폴리오 페이지(/portfolio). 작업을 추가하려면 portfolio/에 파일을 넣고 아래 categories에 한 줄 더한다.
// 파일 이름 규칙: <id>.mp4 본편, <id>-preview.mp4 소리 없는 6초 미리보기, <id>.webp 대표 이미지(1280x720)
// 세로 영상은 tall:true를 붙인다. 대표 이미지는 720x1280, 미리보기는 540x960
// 우리 광고처럼 콘셉트 시안이 아닌 것은 mark에 구분 이름을 적는다
import {logos} from './identity.mjs'
import {GROUPS} from '../studio/showcase.mjs'
import {sampleIndex} from '../seo/pages.mjs'
import {TAB,PLATFORMS,galleryShelf} from '../hub/site/shelf.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const categories=[
 {id:'video-ads',name:'영상 광고',lead:'화면을 누르면 소리와 함께 재생돼요.',items:[
  {id:'kakaobank',name:'카카오뱅크',kind:'모바일 은행',sec:23,date:'2026-12-27',style:'타이포그래피 모션',text:'은행 가려고 반차 내던 날과 헤어지는 이야기를 글자와 도형의 움직임만으로 풀었어요.',concept:true},
  {id:'discord',name:'디스코드',kind:'커뮤니티 메신저',sec:22,date:'2026-12-27',style:'그래픽 모션',text:'친구들이 모이는 방의 활기를 도형, 말풍선, 쏟아지는 알림으로 보여줘요.',concept:true},
  {id:'monkey',name:'몬키',kind:'중고거래 앱',sec:21,date:'2026-12-27',style:'3D 캐릭터',text:'새로 디자인한 원숭이 캐릭터가 사고파는 재미를 소개해요. 화면 속 상품과 가격은 예시예요.'},
  {id:'rolex',name:'롤렉스',kind:'손목시계',sec:16,date:'2026-12-27',style:'세로형 AI 영상',text:'어두운 성당에서 까마귀가 시계 곁을 지키는 장면을 AI로 만들고, 구조픽이 다듬고 편집했어요.',concept:true,tall:true},
  {id:'g63',name:'벤츠 G 63',kind:'지바겐',sec:16,date:'2026-12-28',style:'세로형 실사 영상',text:'실제 지바겐을 찍은 공개 촬영본을 골라 편집하고, 번호판과 엔진 소리까지 새로 입혔어요.',concept:true,tall:true},
  {id:'osaka',name:'오사카',kind:'여행',sec:17,date:'2026-12-29',style:'실사 시네마틱 영상',text:'오사카에서 찍은 공개 촬영본을 골라 밤에서 낮으로 이어지게 편집하고, 색감과 음악을 새로 입혔어요.',concept:true},
  {id:'hyundaicard',name:'현대카드',kind:'신용카드',sec:22,date:'2026-12-29',style:'세로형 실사 영상',text:'카드 크기 창에 담긴 서울의 밤이 결제하는 순간 화면 전체로 열리며 하루가 시작돼요. 공개 촬영본을 골라 편집하고, 색감과 음악을 새로 입혔어요.',concept:true,tall:true},
  {id:'gujostart',name:'구조픽',kind:'홈페이지 제작',sec:42,date:'2027-01-01',style:'세로형 화면 연출 영상',text:'시동이 걸리는 오토바이 매장부터 대문이 열리는 주막까지, 실제 구조픽 견본을 휴대폰 화면 그대로 찍어 이었어요. 음악과 효과음도 화면 움직임에 맞춰 새로 만들었어요.',mark:'구조픽 자체 광고',tall:true},
 ]},
]
// 견본 화면의 카테고리 앞에 붙는 그림글자. 표는 studio/showcase.mjs 에 있다.
const EMOJI=Object.fromEntries(GROUPS.map(g=>[g.label,g.emoji+' ']))
function galleryCard(esc){
 return w=>`<article id="${w.id}" data-type="${esc((w.groups||[w.type]).join('|'))}" data-kind="${esc(w.kind)}" data-preview="${w.preview||''}" data-url="${w.url||''}">
 <a class="tile" href="${w.url||`/portfolio/${w.id}`}" aria-label="${esc(w.name)}, ${w.type} 크게 보기"><img loading="lazy" src="${w.thumb}" alt="${esc(w.alt||'')}"><span>${esc(w.caption||w.type)}${w.sec?'　'+w.sec+'초':''}</span><h2>${esc(w.name)}</h2><i aria-hidden="true">${w.video?'▶':'↗'}</i></a>
 ${w.edit?`<a class="edit" href="${w.edit}" aria-label="${esc(w.name)} 견본 직접 수정하기">직접 수정하기</a>`:''}<p hidden>${esc(w.text)}</p></article>`
}
async function gallery(works,esc,fee,groups){
 const examples=Boolean(fee)
 const tabs=examples?['전체',...groups.filter(k=>works.some(w=>w.groups.includes(k)))]:['전체','홈페이지','상세페이지','광고영상','로고']
 const featured=examples?works.filter(w=>!w.poster.startsWith('https://')).slice(0,18):works
 const {default:sharp}=await import('sharp')
 for(const w of works){
  if(w.poster.startsWith('https://')){w.thumb=esc(w.poster);continue}
  const bytes=await sharp('public'+w.poster).resize(640,640,{position:w.id==='onda'?'top':'centre'}).webp({quality:85}).toBuffer()
  w.thumb='/assets/work-'+createHash('sha256').update(bytes).digest('hex').slice(0,12)+'.webp'
  fs.writeFileSync('public'+w.thumb,bytes)
 }
 const rails=[0,1,2].map(j=>{
  const col=featured.filter((_,i)=>i%3===j)
  const strip=col.map(w=>'<img alt="" src="'+w.thumb+'">').join('')
  return '<div class="rail"><div>'+strip+'</div><div>'+strip+'</div></div>'
 }).join('')
 const card=galleryCard(esc)
 return `<section class="intro"><div class="wrap"><div class="copy"><b>GUJOPICK　 /　 ${examples?'WEBSITE SAMPLES':'PORTFOLIO'}</b>
 <h1>${examples?'우리 가게에 맞는<br>견본을 골라보세요':'우리 브랜드에 맞는<br>디자인을 찾아보세요'}<span>.</span></h1>
 <p>${examples?`업종별 홈페이지 견본 ${works.length}종을 모았어요.<br>마음에 드는 견본을 눌러 화면 구성을 확인하세요.`:'홈페이지부터 광고영상까지, 구조픽의 콘셉트 작업을 모았어요.<br>마음에 드는 작품을 골라 제작을 문의하세요.'}</p></div>
 <div class="wall" aria-hidden="true"><div class="track">${rails}</div></div><button id="pause" aria-label="움직임 일시정지">Ⅱ</button></div></section>
 <section class="wrap" id="video-ads" aria-label="${examples?'홈페이지 견본':'포트폴리오'} 목록"><div class="filters">
 <div class="tabs${examples?' sample-tabs':''}">${tabs.map((k,i)=>`<button data-type="${esc(k)}" aria-pressed="${!i}">${EMOJI[k]||''}${k} <sup>${works.filter(w=>!i||(w.groups||[w.type]).includes(k)).length}</sup></button>`).join('').replace('</button>',x=>x+(examples?`<button data-type="${TAB}" data-plat aria-pressed="false">🤝 ${TAB} <sup>${PLATFORMS.length}</sup></button>`:''))}</div>
 <select aria-label="업종 선택"><option value="">업종 전체</option>${[...new Set(works.map(w=>w.kind))].map(k=>'<option>'+esc(k)+'</option>').join('')}</select></div>${examples?galleryShelf():''}
 <div class="grid">${works.map(card).join('')}</div><p role="status" id="empty" hidden>선택한 업종의 ${examples?'견본':'작품'}이 없습니다. <button>필터 초기화</button></p>
 <p class="legal">${examples?`${esc(fee)}　<a href="/industry-homepage">업종별 홈페이지 제작 안내 ↗</a>`:`콘셉트 시안에 표시된 가격은 예시입니다. ${esc(works.filter(v=>v.concept).map(v=>v.name).join(', '))} 영상은 해당 브랜드의 의뢰로 제작하거나 집행한 공식 광고가 아닙니다. 각 상표는 해당 회사에 귀속됩니다.`}</p>${examples?sampleIndex(esc):''}</section>
 <section class="cta"><div class="wrap">${examples?'<h2>마음에 드는 견본으로<br><em>우리 가게 홈페이지</em>를 만들어 보세요</h2><div class="asks"><a class="ask" href="/maker.html#/new">직접 만들어 보기</a><a class="ask sub" href="/contact">제작 맡기기</a></div>':'<h2>다음 포트폴리오는<br><em>당신의 브랜드</em>가 될 차례입니다</h2><div class="asks"><a class="ask" href="/contact">제작 상담 신청하기</a></div>'}</div></section>
`
}
export async function examplesPage({samples,fee,esc}){
 const works=samples.map(sample=>{
  const {id,name,category,structureLabel,desc,photo,photoAlt,url}=sample
  const mine=GROUPS.filter(g=>g.ids.includes(id)).map(g=>g.label),type=mine[0]
  return {id,name:name||category,kind:category,type,groups:mine,poster:photo,alt:photoAlt,caption:category,text:desc,
   url,edit:'/maker.html#/try/'+(/^\/sites\//.test(url)?id.split('-')[1]:id)}
 })
 const body=await gallery(works,esc,fee,GROUPS.map(g=>g.label))
 const file='public/examples.html'
 const html=fs.readFileSync(file,'utf8')
  .replace('<link rel="stylesheet" href="/search/pages.css">',()=>'<style>'+fs.readFileSync('portfolio/style.css','utf8')+'</style>')
  .replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/s,(_,open,raw,close)=>{
   const data=JSON.parse(raw)
   const list=data['@graph'].find(x=>x['@type']==='ItemList')
   list.itemListElement=works.map((w,i)=>({'@type':'ListItem',position:i+1,name:w.name+' · '+w.kind,url:new URL(w.url,'https://gujo.me').href}))
   return open+JSON.stringify(data).replaceAll('<','\\u003c')+close
  })
  .replace(/<main>[\s\S]*?<\/main>/,()=>'<main>'+body+'</main>')
  .replace('</body>',()=>'<script type="module">'+fs.readFileSync('portfolio/view.js','utf8')+'</script></body>')
 if(!html.includes('WEBSITE SAMPLES')||html.includes('/search/pages.css'))throw Error('Missing sample gallery')
 fs.writeFileSync(file,html)
}

export async function portfolio({publish,esc,read,write,origin}){
 const asset=f=>{
  const data=fs.readFileSync('portfolio/'+f),[,name,ext]=f.match(/^(.+)\.(\w+)$/)
  const out='assets/portfolio-'+name+'-'+createHash('sha256').update(data).digest('hex').slice(0,10)+'.'+ext
  fs.writeFileSync('public/'+out,data)
  return '/'+out
 }
 const all=categories.flatMap(c=>c.items)
 for(const t of all)Object.assign(t,{video:asset(t.id+'.mp4'),preview:asset(t.id+'-preview.mp4'),poster:asset(t.id+'.webp')})
 const works=[
  ['onda','온다 클리닉','상세페이지','뷰티','수영장과 코발트블루를 배경으로 부위별 프로그램과 가격을 한눈에 보여주는 프로모션 시안입니다.',asset('onda.webp')],
  ['dealer','구조픽 모터스','홈페이지','자동차','차량을 직접 돌려 보며 살펴보는 3D 전시관입니다.','/dealer/card.jpg','/dealer/'],
  ['stay','물낯','홈페이지','숙박','스크롤에 따라 낮에서 밤으로 바뀌는 풀빌라 예약 페이지입니다.','/stay/card.webp','/stay/'],
  ['bike','구조픽 바이크','홈페이지','자동차','매물과 검수 정보를 확인하고 시승을 신청하는 바이크 매장입니다.','/bike/card.webp','/bike/'],
  ['forge','포지 오토 스튜디오','홈페이지','자동차','자동차의 표면과 빛을 강조한 디테일링 스튜디오입니다.','/forge-tall.webp','/forge13.html'],
 ].map(([id,name,type,kind,text,poster,url])=>({id,name,type,kind,text,poster,url}))
 all.forEach((v,i)=>works.splice(1+i*4,0,{...v,type:'광고영상',kind:['금융','IT','IT','패션'][i]||v.kind}))
 if(logos.length!==20)throw Error("Logo gallery not ready")
 works.splice(2,0,...logos.slice(0,5))
 works.push(...logos.slice(5))
 const card=galleryCard(esc)
 const body=await gallery(works,esc)
 const form=`<h2 id="contact">제작 상담 신청</h2><form>
 <strong id="reference"></strong>
 <label>이름<input required autocomplete="name" maxlength="40" name="customer"></label>
 <label>연락처<input required type="tel" autocomplete="tel" placeholder="010-0000-0000" pattern="01[016789]-?[0-9]{3,4}-?[0-9]{4}" name="phone"></label>
 <label>업체명<input required maxlength="80" name="shop"></label>
 <label>업종<input required maxlength="50" name="industry"></label>
 <label>제작 요청사항<textarea name="note" maxlength="700" rows="3"></textarea></label>
 <label><input type="checkbox" required> 상담을 위한 <a href="/privacy" target="_blank" rel="noopener">개인정보 수집·이용</a>에 동의합니다.</label>
 <button class="primary">상담 신청하기</button></form><p role="status" id="status"></p>`

 const title='구조픽 포트폴리오',desc='홈페이지, 상세페이지, 광고영상, 로고 제작 시안을 업종별로 비교하고 원하는 스타일로 상담을 신청하세요.'
 publish('/portfolio',title,desc,body,{photo:all[0].poster,keywords:'구조픽 포트폴리오,광고 영상 제작,홈페이지 제작,상세페이지 제작,로고 디자인'})
 const videos=all.map(t=>({'@type':'VideoObject',name:t.name+(t.mark?' 광고 영상':' 콘셉트 영상 광고'),description:t.text,thumbnailUrl:origin+t.poster,contentUrl:origin+t.video,uploadDate:t.date+'T18:00:00+09:00',duration:'PT'+t.sec+'S',inLanguage:'ko-KR'}))
 const swap=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Portfolio anchor '+a);return s.replace(a,()=>b)}
 let html=read('portfolio.html')
 html=swap(html,'<link rel="stylesheet" href="/search/pages.css">','<style>'+fs.readFileSync('portfolio/style.css','utf8')+'</style>')
 html=html.replace(/<header>[\s\S]*?<section class="intro">/,'<header><a href="/" class="brand"><img width="30" height="30" src="/brand/mark.webp?v=1" alt=""> 구조픽</a><a href="/portfolio" aria-current="page">포트폴리오</a><a href="/examples">홈페이지 견본</a><a href="/" class="home">구조픽 홈</a><a href="/contact" id="topAsk">제작 상담 ↗</a></header><main><section class="intro">')
 if(!html.includes('id="topAsk"'))throw Error('Portfolio header missing')
 html=swap(html,'</div></main>','</main>')
 html=html.replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/s,(_,a,raw,b)=>{const g=JSON.parse(raw);g['@graph'].push(...videos);return a+JSON.stringify(g).replaceAll('<','\\u003c')+b})
 write('portfolio.html',swap(html,'</body>','<script type="module">'+fs.readFileSync('portfolio/view.js','utf8')+'</script></body>'))
 const nav=html.slice(html.indexOf('<header>'),html.indexOf('<main>'))
 function page(path,name,summary,markup,photo,script='',video){
  publish(path,name,summary,markup,{photo,group:path.startsWith('/portfolio/')?['/portfolio','포트폴리오']:null})
  const file=path.slice(1)+'.html'
  let site=read(file).replace('<link rel="stylesheet" href="/search/pages.css">','<style>'+fs.readFileSync('portfolio/style.css','utf8')+'</style>')
   .replace(/<header>[\s\S]*?<p class="lead">[\s\S]*?<\/p>/,()=>(path.startsWith('/portfolio/')?nav:nav.replace(' aria-current="page"',''))+'<main><div class="project">')
   .replace('</body>',()=>script+'</body>')
  if(!site.includes('class="project"'))throw Error(file)
  if(video)site=site.replace('</head>',()=>'<script type="application/ld+json">'+JSON.stringify(video)+'</script></head>')
  write(file,site)
 }
 for(const [i,w] of works.entries()){
  if(w.url)continue
  const next=works.slice(i+1).concat(works.slice(0,i)).slice(0,4)
  const media=w.story?'<div style="overflow:hidden">'+w.story+'</div>':w.video?`<video controls playsinline preload="metadata" poster="${w.poster}" aria-label="${w.name} 광고" src="${w.video}"></video>`:`<img src="${w.poster}" alt="${esc(w.name)} ${w.type} 전체 시안">`
  page('/portfolio/'+w.id,w.name+' '+w.type+' 시안',w.text,`
   <div class="case wrap"><aside><a href="/portfolio">← 포트폴리오</a>　/　${w.type}
   <h1>${esc(w.name)}<span>.</span></h1><p>${esc(w.text)}</p>
   <dl><dt>업종</dt><dd>${w.kind}</dd><dt>제작 분야</dt><dd>${w.type}${w.style?' · '+w.style:''}</dd>
   <dt>구분</dt><dd>${w.mark||'콘셉트 시안'}${w.sec?' · '+w.sec+'초':''}</dd></dl>
   <a class="primary" href="/contact?work=${w.id}">이 스타일로 제작 문의 ↗</a>
   <small>${w.concept?'해당 브랜드가 의뢰하거나 집행한 공식 광고가 아닙니다.':w.id==='onda'?'시안에 표시된 병원명과 가격은 예시입니다.':''}</small></aside>
   <div class="piece">${media}</div></div>
   <section class="wrap more"><h2>다른 작품 보기<span>.</span></h2><div class="grid">${next.map(card).join('')}</div><a href="/portfolio">전체 목록으로 돌아가기 →</a></section>`,w.thumb,'',videos.find(v=>v.contentUrl===origin+w.video))
 }
 const catalog=Object.fromEntries(works.map(w=>[w.id,{name:w.name,type:w.type}]))
 page('/contact','제작 상담 신청','원하는 작업과 연락처를 남겨 주세요.',`<div class="wrap contact"><div><b>GUJOPICK　 /　 CONTACT</b><h1>어떤 작업이<br>필요하세요<span>?</span></h1><p>신청만으로 결제되지 않아요.</p><a href="tel:07080271512">070-8027-1512 ↗</a></div><div class="panel">${form}</div>`,null,`<script src="/members.js"></script><script src="/delivery.js"></script><script type="module">const catalog=${JSON.stringify(catalog)};\n${fs.readFileSync('portfolio/contact.js','utf8')}</script>`)
 page('/diagnosis','AI 검색 무료 진단','홈페이지의 검색 수집과 정보 구조를 공개 신호 12개로 확인하세요.',fs.readFileSync('experience/diagnosis.html','utf8'),null,'<script type="module">'+fs.readFileSync('experience/diagnosis.js','utf8')+'</script>')
}
