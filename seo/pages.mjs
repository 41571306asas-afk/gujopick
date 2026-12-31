// 검색에서 찾아 들어오는 안내 페이지: 견본마다 한 쪽(/examples/<번호>), 업종마다 한 쪽(/homepage/<업종>), 많이 찾는 말마다 한 쪽.
// 견본은 studio/showcase.mjs, 업종은 studio/site/trade.mjs 를 그대로 읽으므로 새로 등록하면 저절로 늘어난다.
import {SAMPLES,CARDS,GROUPS,groupOf,makerId} from '../studio/showcase.mjs'
import {stockUrl,stockAlt,creditOf} from '../studio/site/photos.mjs'
import {wordsOf,samplesFor} from './words.mjs'
import {facts,pcShot} from './facts.mjs'
import {tradeIds,pageOf,said,allTrades,kinOf,OWN_PAGE,j} from './trades.mjs'
import {keywordPages} from './keyword-pages.mjs'
export const demoURL=id=>{const s=CARDS[makerId(id)]?.src;return (s||({fashion:'/wear/mono.html',detailing:'/forge13.html'})[id]||'/demo-'+id+'.html').replace(/index\.html$/,'')}
export const pic=id=>pcShot(makerId(id))||pcShot(id)||CARDS[makerId(id)].photo
export const phonePic=id=>CARDS[makerId(id)].phone
export const sampleTitle=id=>{const w=wordsOf(id);return w.main+' 홈페이지 제작 시안 · '+CARDS[makerId(id)].name}
const local=u=>/^\//.test(u)?u:''
export function morePages({publish,esc,fee}){
 const a=(u,t,c='')=>'<a href="'+esc(u)+'"'+(c?' class="'+c+'"':'')+'>'+esc(t)+'</a>'
 const frame=(id,alt,eager)=>'<figure class="shot"><img class="pc" src="'+esc(pic(id))+'" alt="'+esc(alt)+' PC 화면" width="880" height="660" '+(eager?'fetchpriority="high"':'loading="lazy"')+'><img class="ph" src="'+esc(phonePic(id))+'" alt="'+esc(alt)+' 휴대폰 화면" width="260" height="520" loading="lazy"></figure>'
 const design=id=>{const w=wordsOf(id),c=CARDS[makerId(id)];return '<a class="ds" href="/examples/'+id+'"><img src="'+esc(pic(id))+'" alt="'+esc(w.main+' 홈페이지 시안 '+c.name)+'" width="880" height="660" loading="lazy"><b>'+esc(w.main+' 홈페이지 시안')+'</b><span>'+esc(c.name+', '+c.type)+'</span></a>'}
 const qa=L=>'<div class="qa">'+L.map(([q,r])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(r)+'</p></details>').join('')+'</div>'
 const crumb=L=>'<nav class="cr" aria-label="현재 위치">'+L.map(([u,t])=>u?a(u,t):'<span>'+esc(t)+'</span>').join('')+'</nav>'
 const cost='<section class="cost"><h2>비용은 한 번, 99,000원</h2><p>업종을 적거나 시안을 골라 만들면 99,000원, 참고 사이트 주소로 만들면 총 199,000원입니다. 월 이용료는 없고, 새 도메인을 살 때만 도메인 대행(연 29,000원)을 고릅니다. 만들기와 고치기는 무료이고 처음 공개한 때부터 하루 동안도 무료로 열립니다.</p></section>'
 const pay=['비용은 얼마인가요?','기본 제작비 99,000원을 한 번 내고, 월 이용료는 없습니다. 만들고 고치는 동안은 무료이고 계속 운영할 때 결제합니다.']
 // ---- 견본
 for(const id of SAMPLES){
  const f=facts(id),w=wordsOf(id),c=CARDS[makerId(id)],url='/examples/'+id,title=sampleTitle(id),T=w.trade&&pageOf(w.trade)
  const S=samplesFor(w.trade),same=[...S.own.filter(x=>x!==id),...S.near.filter(x=>x!==id)],kin=SAMPLES.filter(x=>x!==id&&!same.includes(x)&&c.groups.some(g=>g!=='lead'&&g!=='site'&&CARDS[makerId(x)].groups.includes(g)))
  const at=SAMPLES.indexOf(id)%Math.max(1,kin.length),me=SAMPLES.indexOf(id)%Math.max(1,S.own.length-1),own=S.own.filter(x=>x!==id),next=[...new Set([...own.slice(me),...own.slice(0,me),...same,...kin.slice(at),...kin.slice(0,at),...SAMPLES.filter(x=>x!==id)])].slice(0,3)
  const has=[f.texts?'글자 '+f.texts+'곳':'',f.photos?'사진 '+f.photos+'장':'',f.colors?'색 '+f.colors+'가지':''].filter(Boolean).join(', ')
  const L=f.lists.filter(l=>l.names.length>1&&!/자주 묻는|오시는/.test(l.label)&&!l.names.some(n=>/^(?:주소|전화|문의)$/.test(n))).slice(0,6)
  const ask=[[w.main+' 홈페이지 제작 '+pay[0],pay[1]],['이 시안을 다른 업종에도 쓸 수 있나요?','네. 만들기 화면에서 업종을 적으면 사진과 글이 그 업종으로 바뀌고, 디자인은 그대로 남습니다.']]
  const body=crumb([['/','구조픽'],['/examples','홈페이지 견본'],['',w.main]])+
   '<section class="top"><div><h1>'+esc(w.main)+' 홈페이지 제작 시안<span>'+esc(f.name)+'</span></h1><p class="lead">'+esc(f.desc)+'</p><p class="go">'+a(demoURL(id),'시안 화면 열어보기','cta')+a('/maker.html#/new/'+makerId(id),'이 디자인으로 만들기','alt')+'</p></div>'+frame(id,w.main+' 홈페이지 시안 '+f.name,true)+'</section>'+
   '<section class="two"><div><h2>'+esc(j(f.name,'은/는'))+' 이런 화면입니다</h2><p>'+esc((f.sub&&f.sub!==f.desc?f.sub.replace(/[.]$/,'')+'. ':'')+w.main+' 홈페이지를 찾는 분께 보여 드리려고 구조픽이 만든 예시입니다. 상호와 가격, 연락처는 지어낸 것이고, 만들기를 시작하면 우리 가게 내용으로 바뀝니다.')+'</p></div>'+
   (f.sections.length?'<div><h3>화면 순서</h3><ol>'+f.sections.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></div>':'')+'</section>'+
   (L.length?'<section><h2>화면에 들어 있는 내용</h2><dl class="in">'+L.map(l=>'<div><dt>'+esc(l.label)+'</dt><dd>'+esc(l.names.slice(0,5).join(', '))+(l.n>l.names.slice(0,5).length?' 등 '+l.n+'가지':'')+'</dd></div>').join('')+'</dl></section>':'')+
   '<section class="two"><div><h2>내 가게로 바꾸는 방법</h2><p>업종을 적으면 사진과 글이 그 업종으로 먼저 바뀝니다. '+esc(has?'이 시안에서는 '+j(has,'을/를')+' 직접 고칠 수 있고, ':'글자와 사진을 눌러 직접 고칠 수 있고, ')+'목록은 줄을 더하거나 뺄 수 있습니다.</p></div><div><h3>이런 곳에 어울려요</h3><p>'+esc([w.main,...w.also].join(', '))+esc('처럼 '+(c.type||'').replace(/ 구조$|형$/,'')+' 방식이 맞는 곳에 어울립니다. 업종이 달라도 같은 디자인으로 시작할 수 있습니다.')+'</p></div></section>'+
   (f.faq.length?'<section><h2>시안에 적어 둔 질문과 답</h2><p class="nt">예시 문구입니다. 우리 가게에 맞게 고쳐 쓰세요.</p>'+qa(f.faq)+'</section>':'')+cost+'<section><h2>만들기 전에 많이 묻는 것</h2>'+qa(ask)+'</section>'+
   '<section><h2>함께 볼 시안</h2><div class="dg">'+next.map(design).join('')+'</div><p class="go">'+(T?a(T.url,T.short+' 홈페이지 제작 안내','alt'):'')+a('/examples','견본 '+SAMPLES.length+'종 모두 보기','alt')+'</p></section>'
  publish(url,title,(w.main+' 홈페이지 제작 시안입니다. '+f.desc+' '+(w.also.length?w.also.slice(0,3).join(', ')+' 사이트에도 맞습니다.':'')).slice(0,155),body,{raw:true,group:['/examples','홈페이지 견본'],photo:local(pic(id)),work:{name:f.name+' 홈페이지 시안',about:w.main,url:demoURL(id)},keywords:[w.main,...w.also].flatMap(x=>[x+' 홈페이지 제작',x+' 사이트']).slice(0,12).join(',')+',홈페이지 제작,사이트 제작,구조픽',questions:ask,quietFaq:true})
 }
 // ---- 업종
  // 내용이 서로 거의 같은 업종 페이지까지 검색에 내면 사이트 전체가 손해를 본다. 이미 낸 페이지와 4분의 3 넘게 겹치면 손님은 볼 수 있게 두고 검색에서만 뺀다. 업종 자료가 채워지면 저절로 다시 나온다.
 const seen=[],bits=t=>{t=t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');const s=new Set();for(let i=0;i<t.length-14;i++)s.add(t.slice(i,i+14));return s},over=(x,y)=>{const [m,n]=x.size<y.size?[x,y]:[y,x];let k=0;for(const v of m)if(n.has(v))k++;return k/m.size}
 const list=tradeIds(),first=new Set(list.filter(id=>said(id)||pageOf(id).own.length));let held=0
 for(const id of [...first,...list.filter(id=>!first.has(id))]){
  const x=pageOf(id),{p,k,say,short,phrase}=x,title=say+' 홈페이지 제작 · '+phrase
  const shots=[...(p.shots.h||[]),...(p.shots.g||[]),...(p.shots.i||[])].filter(n=>n&&!creditOf(n)&&stockUrl(n,720)),hero=shots[0],side=[...new Set(shots.slice(1))].slice(0,4)
  const near=kinOf(id)
  const items=p.items.slice(0,6),ask2=[[short+' 홈페이지 제작 비용은 얼마인가요?',pay[1]],[short+' 홈페이지는 얼마나 걸리나요?','업종을 적으면 사진과 글, 문의 양식이 채워진 첫 화면이 바로 나옵니다. 그 뒤 사진과 가격을 우리 가게 것으로 바꾸는 시간만 더 듭니다.']]
  const body=crumb([['/','구조픽'],['/industry-homepage','업종별 홈페이지 제작'],['',short]])+
   '<section class="top"><div><h1>'+esc(say)+' 홈페이지 제작<span>'+esc(phrase)+'</span></h1><p class="lead">'+esc(short+' 홈페이지가 할 일은 '+k.aim+'입니다. '+j(p.vocab.items||'상품','과/와')+' 문의 양식까지 채워진 화면을 먼저 만들어 보고, 마음에 들 때 결제하세요.')+'</p><p class="go">'+a(x.start,short+' 홈페이지 만들어 보기','cta')+a('/examples','견본 먼저 보기','alt')+'</p></div>'+
   (hero?'<figure class="ph1"><img src="'+esc(stockUrl(hero,960))+'" alt="'+esc(stockAlt(hero)||short)+'" width="960" height="720" fetchpriority="high"></figure>':'')+'</section>'+
   '<section class="two"><div><h2>'+esc(p.guest==='손님'||!p.guest?'손님이':p.guest+(/[가-힣]$/.test(p.guest)&&(p.guest.charCodeAt(p.guest.length-1)-44032)%28?'이':'가'))+' 먼저 보는 것</h2><p>'+esc(k.why)+'</p><p>'+esc(k.tip)+'</p></div><dl class="in">'+p.feats.slice(0,4).map(([t,d])=>'<div><dt>'+esc(t)+'</dt><dd>'+esc(d)+'</dd></div>').join('')+'</dl></section>'+
   '<section><h2>'+esc(short)+' 홈페이지에 어울리는 시안</h2><div class="dg">'+x.designs.map(design).join('')+'</div></section>'+
   '<section class="two"><div><h2>들어가는 화면</h2><ul>'+x.modules.map(m=>'<li>'+esc(m)+'</li>').join('')+'<li>자주 묻는 질문</li></ul></div>'+
   (x.form.length?'<div class="fm"><b>'+esc(p.vocab.inquiry||'문의')+'</b>'+x.form.map(f=>'<p><i>'+esc(f.label)+(f.req?' <em>필수</em>':'')+'</i><span>'+esc(f.type==='date'?'날짜 고르기':f.type==='photos'?'사진 올리기':f.opts.join(' / ')||'직접 적기')+'</span></p>').join('')+'</div>':'')+'</section>'+
   '<section><h2>'+esc((p.vocab.items||'상품')+' 적는 예시')+'</h2><p class="nt">처음 화면에 이렇게 채워져 있고, 이름과 가격을 눌러 바꿉니다.</p><dl class="in">'+items.map(i=>'<div><dt>'+esc(i.name)+(i.price&&i.price!=='문의'?'<em>'+esc(i.price)+'</em>':'')+'</dt><dd>'+esc(i.desc||'')+'</dd></div>').join('')+'</dl></section>'+
   '<section><h2>첫 화면 제목 예시</h2><ul class="hd">'+p.heads.slice(0,3).map(h=>'<li>'+esc([].concat(h).join(' '))+'</li>').join('')+'</ul></section>'+
   (side.length>3?'<section class="gal">'+side.map(n=>'<img src="'+esc(stockUrl(n,480))+'" alt="'+esc(stockAlt(n)||short)+'" width="480" height="360" loading="lazy">').join('')+'</section>':'')+
   '<section><h2>'+esc((p.vocab.steps||'진행 순서'))+' 안내 예시</h2><ol class="st">'+p.steps.slice(0,4).map(s=>'<li><b>'+esc(s.title)+'</b><span>'+esc(s.body)+'</span></li>').join('')+'</ol></section>'+
   '<section class="two"><div><h2>미리 준비하면 좋은 것</h2><ul>'+x.ask.map(t=>'<li>'+esc(t)+'</li>').join('')+'<li>대표 사진 3~5장</li></ul></div><div><h3>'+esc(short)+' 손님이 자주 묻는 질문</h3>'+qa(p.faq.filter(f=>!/\{/.test(f.body)).slice(0,4).map(f=>[f.title,f.body]))+'</div></section>'+cost+'<section><h2>만들기 전에 많이 묻는 것</h2>'+qa(ask2)+'</section>'+
   '<section><h2>다른 업종</h2><p class="tags">'+near.map(t=>a(OWN_PAGE[t.id]||'/homepage/'+t.id,t.label+' 홈페이지')).join('')+a('/industry-homepage','업종 전체 보기')+'</p></section>'
  const mine=bits(body),hold=!first.has(id)&&seen.some(b=>over(mine,b)>.75);if(hold)held++;else seen.push(mine)
  const words=[say.split(' · ')[0],...x.also]
  publish('/homepage/'+id,title,(say+' 홈페이지 제작 99,000원. '+p.feats.slice(0,2).map(f=>f[0]).join(', ')+' 안내와 '+(x.form.slice(0,2).map(f=>f.label.replace(/ · /g,'·')).join(', ')||'연락처')+'까지 받는 문의 양식을 갖춘 '+j(phrase,'을/를')+' 먼저 만들어 보고 결제하세요.').slice(0,155),body,{raw:true,quiet:true,hold,group:['/industry-homepage','업종별 홈페이지 제작'],photo:local(pic(x.designs[0])),service:{label:short+' 홈페이지 제작',price:'99,000원'},keywords:words.flatMap(t=>[t+' 홈페이지 제작',t+' 사이트 제작']).slice(0,12).join(',')+',홈페이지 만들기,웹제작,구조픽',questions:ask2,quietFaq:true})
 }
 console.log('업종 안내 '+list.length+'쪽, 검색에 내는 것 '+(list.length-held)+'쪽')
 keywordPages({publish,esc,a,crumb,frame,design,qa,cost,pay,fee})
}
// 업종별 안내 첫 페이지에 넣는 전체 업종 목록
export function tradeIndex(esc){
 const N={buy:'매입 · 견적비교',shop:'매장 · 쇼핑몰',stay:'숙소 · 공간',book:'예약 업종',food:'음식점 · 카페',quote:'시공 · 출장 서비스',class:'학원 · 운동',b2b:'회사 · 전문직'}
 return Object.entries(N).map(([k,t])=>'<h3>'+t+'</h3><p class="tags">'+allTrades().filter(x=>x.kind===k).map(x=>'<a href="'+(OWN_PAGE[x.id]||'/homepage/'+x.id)+'">'+esc(x.label)+' 홈페이지</a>').join('')+'</p>').join('')
}
// 견본 화면 아래의 시안 목록. 평소에는 한 줄로 접혀 있고, 누르면 업종별로 묶여 나온다. 접혀 있어도 링크는 문서에 그대로 있다
export const sampleIndex=esc=>'<details class="sample-index"><summary><h2>시안별 자세한 설명</h2><span>'+SAMPLES.length+'개</span></summary><div>'+GROUPS.map(g=>[g,SAMPLES.filter(id=>groupOf(id)===g)]).filter(([,ids])=>ids.length).map(([g,ids])=>'<section><h3>'+g.label+'</h3><ul>'+ids.map(id=>'<li><a href="/examples/'+id+'">'+esc(wordsOf(id).main+' 홈페이지')+' <span>'+esc(CARDS[makerId(id)].name)+'</span></a></li>').join('')+'</ul></section>').join('')+'</div></details>'
