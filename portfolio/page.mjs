// 포트폴리오 페이지(/portfolio). 작업을 추가하려면 portfolio/에 파일을 넣고 아래 categories에 한 줄 더한다.
// 파일 이름 규칙: <id>.mp4 본편, <id>-preview.mp4 소리 없는 6초 미리보기, <id>.webp 대표 이미지(1280x720)
// 세로 영상은 tall:true를 붙인다. 대표 이미지는 720x1280, 미리보기는 540x960
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const categories=[
 {id:'video-ads',name:'영상 광고',lead:'화면을 누르면 소리와 함께 재생돼요.',items:[
  {id:'kakaobank',name:'카카오뱅크',kind:'모바일 은행',sec:23,date:'2026-12-27',style:'타이포그래피 모션',text:'은행 가려고 반차 내던 날과 헤어지는 이야기를 글자와 도형의 움직임만으로 풀었어요.',concept:true},
  {id:'discord',name:'디스코드',kind:'커뮤니티 메신저',sec:22,date:'2026-12-27',style:'그래픽 모션',text:'친구들이 모이는 방의 활기를 도형, 말풍선, 쏟아지는 알림으로 보여줘요.',concept:true},
  {id:'monkey',name:'몬키',kind:'중고거래 앱',sec:21,date:'2026-12-27',style:'3D 캐릭터',text:'새로 디자인한 원숭이 캐릭터가 사고파는 재미를 소개해요. 화면 속 상품과 가격은 예시예요.'},
  {id:'rolex',name:'롤렉스',kind:'손목시계',sec:16,date:'2026-12-27',style:'세로형 AI 영상',text:'어두운 성당에서 까마귀가 시계 곁을 지키는 장면을 AI로 만들고, 구조픽이 다듬고 편집했어요.',concept:true,tall:true},
 ]},
]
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
  ['yeou','여우커피','로고','카페','간판과 컵에 사용할 수 있는 카페 심벌입니다.','/assets/logo-yeou-2612.jpg'],
  ['cake','케이크','SNS','카페','디저트의 질감과 색을 살린 인스타그램 피드용 사진입니다.','/assets/insta-cake-53rp2a1c.jpg'],
  ['stay','물낯','홈페이지','숙박','스크롤에 따라 낮에서 밤으로 바뀌는 풀빌라 예약 페이지입니다.','/stay/card.webp','/stay/'],
  ['hongyeon','홍연','로고','음식점','매장 이름을 중심에 놓은 음식점 브랜드 디자인입니다.','/assets/logo-hongyeon-2612.jpg'],
  ['latte','라테','SNS','카페','커피 한 잔을 주인공으로 담은 메뉴 소개용 피드입니다.','/assets/insta-latte-h0jc65fv.jpg'],
  ['bike','구조픽 바이크','홈페이지','자동차','매물과 검수 정보를 확인하고 시승을 신청하는 바이크 매장입니다.','/bike/card.webp','/bike/'],
  ['him','힘짐','로고','스포츠','한글 자모를 바벨 형태로 조합한 피트니스 센터 간판입니다.','/assets/logo-him-2612.jpg'],
  ['forge','포지 오토 스튜디오','홈페이지','자동차','자동차의 표면과 빛을 강조한 디테일링 스튜디오입니다.','/forge-tall.webp','/forge13.html'],
  ['dessert','디저트','SNS','카페','디저트 메뉴를 소개하는 카페 피드용 사진입니다.','/assets/insta-dessert-xnmrh7vv.jpg'],
  ['barrel','배럴노트','로고','음식점','매장 분위기를 담은 바 브랜드 로고입니다.','/assets/logo-barrel-2612.jpg']
 ].map(([id,name,type,kind,text,poster,url])=>({id,name,type,kind,text,poster,url}))
 all.forEach((v,i)=>works.splice(1+i*4,0,{...v,type:'광고영상',kind:['금융','IT','IT','패션'][i]||v.kind}))
 const {default:sharp}=await import('sharp')
 for(const w of works){
  const bytes=await sharp('public'+w.poster).resize(640,640,{position:w.id==='onda'?'top':'centre'}).webp({quality:85}).toBuffer()
  w.thumb='/assets/work-'+createHash('sha256').update(bytes).digest('hex').slice(0,12)+'.webp'
  fs.writeFileSync('public'+w.thumb,bytes)
 }
 const rails=[0,1,2].map(j=>{
  const col=works.filter((_,i)=>i%3===j)
  const strip=col.map(w=>'<img alt="" src="'+w.thumb+'">').join('')
  return '<div class="rail"><div>'+strip+'</div><div>'+strip+'</div></div>'
 }).join('')
 const card=w=>`<article id="${w.id}" data-type="${w.type}" data-kind="${esc(w.kind)}" data-preview="${w.preview||''}" data-url="${w.url||''}">
 <a class="tile" href="${w.video||w.poster}" aria-label="${esc(w.name)} ${w.type} 크게 보기"><img loading="lazy" src="${w.thumb}" alt=""><span>${w.type}${w.sec?'　'+w.sec+'초':''}</span><h2>${esc(w.name)}</h2><i aria-hidden="true">${w.video?'▶':'↗'}</i></a>
 <p hidden>${esc(w.text)}</p></article>`
 const body=`<section class="intro"><div class="wrap"><div class="copy"><b>GUJOPICK　 /　 PORTFOLIO</b>
 <h1>우리 브랜드에 맞는<br>디자인을 찾아보세요<span>.</span></h1>
 <p>홈페이지부터 광고영상까지, 구조픽의 콘셉트 작업을 모았어요.<br>마음에 드는 작품을 골라 제작을 문의하세요.</p></div>
 <div class="wall" aria-hidden="true"><div class="track">${rails}</div></div><button id="pause" aria-label="움직임 일시정지">Ⅱ</button></div></section>
 <section class="wrap" id="video-ads" aria-label="포트폴리오 목록"><div class="filters">
 <div class="tabs">${['전체','홈페이지','상세페이지','광고영상','로고','SNS'].map((k,i)=>`<button aria-pressed="${!i}">${k} <sup>${works.filter(w=>!i||w.type===k).length}</sup></button>`).join('')}</div>
 <select aria-label="업종 선택"><option value="">업종 전체</option>${[...new Set(works.map(w=>w.kind))].map(k=>'<option>'+esc(k)+'</option>').join('')}</select></div>
 <div class="grid">${works.map(card).join('')}</div><p role="status" id="empty" hidden>선택한 업종의 작품이 없습니다. <button>필터 초기화</button></p>
 <p class="legal">콘셉트 시안에 표시된 가격은 예시입니다. ${esc(all.filter(v=>v.concept).map(v=>v.name).join(', '))} 영상은 해당 브랜드의 의뢰로 제작하거나 집행한 공식 광고가 아닙니다. 각 상표는 해당 회사에 귀속됩니다.</p></section>
 <section class="cta"><div class="wrap"><h2>다음 포트폴리오는<br><em>당신의 브랜드</em>가 될 차례입니다.</h2><button id="ask">제작 상담 신청하기 <i>↗</i></button></div></section>
 <dialog id="detail" aria-labelledby="title"><button class="close" aria-label="닫기">×</button><div id="media"></div><div class="panel"><small id="meta"></small><h2 id="title"></h2><p id="description"></p><a id="visit" target="_blank" rel="noopener">홈페이지 견본 열기 ↗</a><button class="primary" id="choose">이 스타일로 제작 신청 ↗</button></div></dialog>
 <dialog id="request" aria-labelledby="contact"><button class="close" aria-label="닫기">×</button><div class="panel"><h2 id="contact">제작 상담 신청</h2><form>
 <strong id="reference"></strong>
 <label>이름<input required autocomplete="name" maxlength="40" name="customer"></label>
 <label>연락처<input required type="tel" autocomplete="tel" placeholder="010-0000-0000" pattern="01[016789]-?[0-9]{3,4}-?[0-9]{4}" name="phone"></label>
 <label>업체명<input required maxlength="80" name="shop"></label>
 <label>업종<input required maxlength="50" name="industry"></label>
 <label>제작 요청사항<textarea name="note" maxlength="700" rows="3"></textarea></label>
 <label><input type="checkbox" required> 상담을 위한 <a href="/privacy" target="_blank" rel="noopener">개인정보 수집·이용</a>에 동의합니다.</label>
 <button class="primary">상담 신청하기</button></form><p role="status" id="status"></p></div></dialog>`
 const title='구조픽 포트폴리오',desc='홈페이지, 상세페이지, 광고영상, 로고, SNS 제작 시안을 업종별로 비교하고 원하는 스타일로 상담을 신청하세요.'
 publish('/portfolio',title,desc,body,{photo:all[0].poster,keywords:'구조픽 포트폴리오,광고 영상 제작,홈페이지 제작,상세페이지 제작,로고 디자인,SNS 콘텐츠'})
 const videos=all.map(t=>({'@type':'VideoObject',name:t.name+' 콘셉트 영상 광고',description:t.text,thumbnailUrl:origin+t.poster,contentUrl:origin+t.video,uploadDate:t.date+'T18:00:00+09:00',duration:'PT'+t.sec+'S',inLanguage:'ko-KR'}))
 const swap=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Portfolio anchor '+a);return s.replace(a,()=>b)}
 let html=read('portfolio.html')
 html=swap(html,'<link rel="stylesheet" href="/search/pages.css">','<style>'+fs.readFileSync('portfolio/style.css','utf8')+'</style>')
 html=html.replace(/<header>[\s\S]*?<section class="intro">/,'<header><a href="/" class="brand"><span>✣</span> 구조픽</a><a href="/portfolio" aria-current="page">포트폴리오</a><a href="/examples">홈페이지 견본</a><a href="/" class="home">구조픽 홈</a><a href="/#apply" id="topAsk">제작 상담 ↗</a></header><main><section class="intro">')
 if(!html.includes('id="topAsk"'))throw Error('Portfolio header missing')
 html=swap(html,'</div></main>','</main>')
 html=html.replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/s,(_,a,raw,b)=>{const g=JSON.parse(raw);g['@graph'].push(...videos);return a+JSON.stringify(g).replaceAll('<','\\u003c')+b})
 write('portfolio.html',swap(html,'</body>','<script src="/members.js"></script><script src="/delivery.js"></script><script type="module">'+fs.readFileSync('portfolio/view.js','utf8')+'</script></body>'))
}
