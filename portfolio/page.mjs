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
  {id:'g63',name:'벤츠 G 63',kind:'지바겐',sec:16,date:'2026-12-28',style:'세로형 실사 영상',text:'실제 지바겐을 찍은 공개 촬영본을 골라 편집하고, 번호판과 엔진 소리까지 새로 입혔어요.',concept:true,tall:true},
 ]},
]
export function portfolio({publish,esc,read,write,origin}){
 const asset=f=>{
  const data=fs.readFileSync('portfolio/'+f),[,name,ext]=f.match(/^(.+)\.(\w+)$/)
  const out='assets/portfolio-'+name+'-'+createHash('sha256').update(data).digest('hex').slice(0,10)+'.'+ext
  fs.writeFileSync('public/'+out,data)
  return '/'+out
 }
 const all=categories.flatMap(c=>c.items)
 for(const t of all)Object.assign(t,{video:asset(t.id+'.mp4'),preview:asset(t.id+'-preview.mp4'),poster:asset(t.id+'.webp')})
 const card=(t,i)=>`<article class="work${t.tall?' tall':''}" id="${t.id}"><div class="screen" data-video="${t.video}" data-preview="${t.preview}"><img src="${t.poster}" alt="${esc(t.name)} 영상 광고의 한 장면" width="${t.tall?720:1280}" height="${t.tall?1280:720}"${i?' loading="lazy"':' fetchpriority="high"'}><a class="play" href="${t.video}" aria-label="${esc(t.name)} 영상 광고 재생, ${t.sec}초"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2z" fill="currentColor"/></svg></a><span class="sec" aria-hidden="true">0:${String(t.sec).padStart(2,'0')}</span></div><div class="info"><h3>${esc(t.name)}</h3><span class="kind">${esc(t.kind)} · ${esc(t.style)}</span><p>${esc(t.text)}</p>${t.concept?'<span class="note">콘셉트 작업 · 공식 광고 아님</span>':'<span class="note">콘셉트 작업</span>'}</div></article>`
 const concept=all.filter(t=>t.concept).map(t=>t.name)
 const body=categories.map(c=>`<section class="cat" id="${c.id}" aria-labelledby="${c.id}-title"><div class="cat-head"><h2 id="${c.id}-title">${esc(c.name)} <b>${c.items.length}편</b></h2><p>${esc(c.lead)}</p></div><div class="works">${c.items.map(card).join('')}</div></section>`).join('')
  +`<p class="legal">${esc(concept.join(', '))} 영상은 구조픽이 스스로 기획해 만든 콘셉트 작업입니다. 해당 회사의 의뢰를 받았거나 실제로 집행한 광고가 아니며, 상표는 각 회사의 것입니다.</p>`
  +`<section class="ask"><h2>우리 가게 광고도 만들어 볼까요?</h2><p>업종과 알리고 싶은 내용을 남겨 주시면 영상 방향과 비용을 상담해 드려요. 신청만으로 결제되지 않아요.</p><a href="/#apply">영상 광고 상담 신청 ↗</a></section>`
 const title='구조픽 포트폴리오',desc='구조픽이 기획부터 편집까지 직접 만든 작업이에요. 영상 광고부터 차례로 공개합니다.'
 publish('/portfolio',title,desc,body,{photo:all[0].poster,keywords:'영상 광고 제작,광고 영상 제작,모션그래픽 제작,브랜드 영상,구조픽 포트폴리오,영상제작'})
 const videos=all.map(t=>({'@type':'VideoObject',name:t.name+' 콘셉트 영상 광고',description:t.text,thumbnailUrl:origin+t.poster,contentUrl:origin+t.video,uploadDate:t.date+'T18:00:00+09:00',duration:'PT'+t.sec+'S',inLanguage:'ko-KR'}))
 const swap=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Portfolio anchor '+a);return s.replace(a,()=>b)}
 let html=read('portfolio.html')
 html=swap(html,'/search/pages.css','/search/guide.css')
 html=swap(html,'<header><a href="/" class="">구조픽</a>','<header><a href="/" class="">구조픽</a><a href="/portfolio" class="" aria-current="page">포트폴리오</a>')
 html=swap(html,'서비스 안내</small>','포트폴리오</small>')
 html=html.replace(/(<script type="application\/ld\+json">)(.*?)(<\/script>)/s,(_,a,raw,b)=>{const g=JSON.parse(raw);g['@graph'].push(...videos);return a+JSON.stringify(g).replaceAll('<','\\u003c')+b})
 html=swap(html,'</head>','<style>'+css+'</style></head>')
 html=swap(html,'</body>','<script>('+play.toString()+')()</script></body>')
 write('portfolio.html',html)
}
const css=`
.cat{margin-top:14px}.cat-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:20px}.gp-prerender .cat-head h2{margin:0}.cat-head h2 b{font-size:17px;color:#174fd2}.cat-head p{margin:0;font-size:15px}
.works{display:grid;grid-template-columns:1fr 1fr;gap:44px 26px}.work{margin:0;padding:0;border:0}.work:first-child{grid-column:1/-1}
.screen{position:relative;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#101825;isolation:isolate}.screen img,.screen video{position:absolute;inset:0;width:100%;height:100%;margin:0;max-height:none;object-fit:cover;border-radius:0}.screen video.full{object-fit:contain;background:#000}
.gp-prerender .play{position:absolute;inset:0;display:grid;place-items:end start;padding:18px;color:#fff}.play svg{box-sizing:content-box;padding:15px 14px 15px 16px;border-radius:50%;background:#0c1220cc;box-shadow:0 0 0 1.5px #ffffff40;backdrop-filter:blur(8px);transition:transform .2s,background .2s}.play:hover svg{transform:scale(1.07);background:#174fd2}.play:focus-visible{outline:4px solid #5b8cff;outline-offset:-4px;border-radius:20px}
.work:first-child .play{padding:26px}.work:first-child .play svg{width:32px;height:32px;padding:19px 18px 19px 21px}
.sec{position:absolute;right:14px;bottom:14px;padding:3px 9px;border-radius:7px;background:#0c1220c7;color:#fff;font-size:13px;font-weight:650;letter-spacing:0;font-variant-numeric:tabular-nums;pointer-events:none}.playing .play,.playing .sec{display:none}
.tall{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:34px;align-items:end}.tall .screen{aspect-ratio:9/16}.tall .info{padding:0 0 10px}
.info{padding:18px 2px 0}.info h3{display:inline;font-size:23px}.info .kind{margin-left:11px;color:#66748a;font-size:15px}.gp-prerender .info p{font-size:16px;line-height:1.65;margin:8px 0 12px;color:#505e71;max-width:640px}.note{display:inline-block;padding:4px 11px;border-radius:20px;background:#f0f4fa;color:#4b5a70;font-size:13px;font-weight:600}
.legal{margin:44px 0 0;padding-top:22px;border-top:1px solid #e6ebf2;font-size:14px;line-height:1.7;color:#66748a;max-width:none}
.ask{margin-top:44px;padding:42px 40px;border-radius:22px;background:#edf3ff}.gp-prerender .ask h2{margin:0 0 8px}.ask p{margin:0 0 22px}.ask a{display:inline-block;padding:13px 24px;border-radius:30px;background:#174fd2;color:#fff;font-weight:700}.ask a:hover{background:#0f3fae;color:#fff}
@media(max-width:640px){.works{grid-template-columns:1fr;gap:34px}.cat-head{display:block;margin-bottom:14px}.cat-head p{margin-top:4px}.screen{border-radius:15px}.tall{display:block}.info,.tall .info{padding:13px 2px 0}.info h3{font-size:20px}.info .kind{display:block;margin:3px 0 0;font-size:14px}.gp-prerender .work .play{padding:12px}.work .play svg,.work:first-child .play svg{width:22px;height:22px;padding:13px 12px 13px 14px}.ask{padding:28px 22px}}
`
// 브라우저에서 실행: 화면에 보이면 소리 없는 미리보기, 누르면 본편 재생
function play(){
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData
 const screens=[...document.querySelectorAll('.screen')]
 const drop=s=>{s.querySelector('video.loop')?.remove()}
 if(!calm&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(list=>{for(const e of list){
   const s=e.target;let v=s.querySelector('video.loop')
   if(s.classList.contains('playing'))continue
   if(!e.isIntersecting){v?.pause();continue}
   if(!v){v=document.createElement('video');Object.assign(v,{className:'loop',src:s.dataset.preview,muted:true,loop:true,playsInline:true});v.setAttribute('aria-hidden','true');v.tabIndex=-1;v.style.opacity=0;v.onplaying=()=>{v.style.opacity=1};s.querySelector('img').after(v)}
   v.play().catch(()=>{})
  }},{threshold:.55})
  screens.forEach(s=>io.observe(s))
 }
 const stop=s=>{s.querySelector('video.full')?.remove();s.classList.remove('playing')}
 for(const s of screens)s.querySelector('.play').addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey)return
  e.preventDefault();screens.forEach(stop);drop(s)
  const v=document.createElement('video')
  Object.assign(v,{className:'full',src:s.dataset.video,controls:true,playsInline:true,autoplay:true,poster:s.querySelector('img').src})
  v.setAttribute('aria-label',s.closest('.work').querySelector('h3').textContent+' 영상 광고')
  v.addEventListener('ended',()=>{if(document.fullscreenElement!==v)stop(s)})
  s.append(v);s.classList.add('playing');v.focus({preventScroll:true});v.play().catch(()=>{})
 })
}
