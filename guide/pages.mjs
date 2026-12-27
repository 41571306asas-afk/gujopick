import fs from 'node:fs'
import sharp from 'sharp'
import {topics,valid,norm} from './topics.mjs'
export let homeGuides
export async function guides({publish,esc,write}){
 const list=JSON.parse(fs.readFileSync('seo/articles.json')).filter(t=>t.status==='approved').map(valid).sort((a,b)=>b.date.localeCompare(a.date))
 for(const key of ['slug','title','summary'])if(new Set(list.map(t=>norm(t[key]))).size!==list.length)throw Error('Duplicate '+key)
 const url=t=>'/insights/'+t.slug, cat=t=>topics[t.topic][0]
 const count=t=>Math.ceil([t.summary,...t.sections.flat(),...t.faq.flat()].join('').length/450)
 const extra=new Map([
  ['detail-price',['detail-product','상품 상세페이지 예시']],['compare-quotes',['company-hero','기업 홈페이지 제작 예시']],
  ['free-site',['brand-card-green','링크페이지 디자인 예시']],['place-search',['cafe-space','매장 공간 사진']],
  ['agency-questions',['company-ceo','회사 소개 예시']],['link-page-move',['brand-insta-blue','프로필 디자인 예시']]
 ])
 const cover=t=>extra.get(t.slug)||topics[t.topic].slice(1,3)
 const image=t=>'/search/guide-'+cover(t)[0]+'.webp'
 for(const key of new Set(list.map(t=>cover(t)[0]))){
  const asset=fs.readdirSync('public/assets').find(x=>x.startsWith(key+'-')&&x.endsWith('.jpg'))
  if(!asset)throw Error('Missing photo '+key)
  await sharp('public/assets/'+asset).resize(1040,650,{fit:'cover'}).webp({quality:81}).toFile('public/search/guide-'+key+'.webp')
 }
 for(const file of ['guide.css','browse.js'])write('search/'+file,fs.readFileSync('guide/'+file,'utf8'))
 const photo=(t,lazy=true)=>`<img src="${image(t)}" alt="${esc(cover(t)[1])}" width="1040" height="650" ${lazy?'loading="lazy"':'fetchpriority="high"'}>`
 const meta=t=>`<small><b>${cat(t)}</b> · <time datetime="${t.date}">${t.date.replaceAll('-','.')}</time> · ${count(t)}분 읽기</small>`
 const cards=arr=>arr.map(t=>`<a class="story" href="${url(t)}" data-topic="${t.topic}" data-words="${esc([t.title,t.summary,cat(t),...t.sections.map(x=>x[0]),...(t.keywords||[])].join(' '))}">${photo(t)}${meta(t)}<h3>${esc(t.title)}</h3><p>${esc(t.summary)}</p></a>`).join('')
 // Keep a diverse set of recent topics, including newly approved articles.
 const distinct=list.filter((t,i)=>list.findIndex(a=>a.topic===t.topic)===i)
 const four=[...distinct,...list.filter(t=>!distinct.includes(t))].slice(0,4)
 const teaser=t=>`<a href="${url(t)}">${t.slug==='first-year-cost'?'<img src="/search/guide-feature.webp" width="880" height="1172" loading="lazy" alt="">':photo(t)}<div><small>${cat(t)} · ${count(t)}분 읽기</small><strong>${esc(t.title)}</strong></div></a>`
 homeGuides=`<div class="gh-wrap"><div class="gh-head"><h2 id="gp-home-guide-title">구조픽 가이드</h2><a href="/insights">전체보기 →</a></div><div class="gh-grid"><div class="gh-cards">${four.slice(0,2).map(teaser).join('')}</div><div class="gh-rows">${four.slice(2).map(teaser).join('')}</div></div></div>`
 const hero=fs.readdirSync('public/assets').find(x=>x.startsWith('homepage-laptop-')&&x.endsWith('.jpg'))
 await sharp('public/assets/'+hero).resize({width:880,withoutEnlargement:true}).webp({quality:84}).toFile('public/search/guide-feature.webp')
 const featured=list.find(t=>t.slug==='first-year-cost')||list[0]
 const entry=t=>({url:url(t),label:t.title})
 const popular=fs.existsSync('guide/popular.json')?JSON.parse(fs.readFileSync('guide/popular.json')):{}
 const top=list.filter(t=>Number(popular[t.slug])>0).sort((a,b)=>popular[b.slug]-popular[a.slug]).slice(0,3)
 const picks=top.length?top:list.filter(t=>t!==featured).slice(0,3)
 const chips=['전체',...topics.map(t=>t[0])].map((c,i)=>`<button type="button" aria-pressed="${i===0}" data-id="${i-1}">${c}</button>`).join('')
 const form='<dialog aria-label="홈페이지 시안 신청"><button type="button" id="closeApply">닫기 ×</button><iframe title="시안 신청서"></iframe></dialog>'
 const apply='<a data-apply href="/order.html#apply">홈페이지 무료 시안 신청 ↗</a>'
 const title='구조픽 가이드'
 publish('/insights',title,'가게를 알리고 예약과 주문을 늘리는 데 필요한 홈페이지, 플레이스, 광고 운영 방법을 살펴보세요.',`
 <section class="spot"><a class="heroGuide" href="${url(featured)}"><img src="/search/guide-feature.webp" alt="" width="880" height="1172" fetchpriority="high"><div><b>추천 가이드</b><h2>${esc(featured.title)}</h2><strong>가이드 읽기 <span aria-hidden="true">↗</span></strong></div></a>
 <aside><h2>${top.length?'인기':'추천'} 가이드</h2>${picks.map((t,i)=>`<a href="${url(t)}"><b>0${i+1}</b>${esc(t.title)}</a>`).join('')}</aside></section>
 <section id="library"><div class="toolbar"><h2>최신 가이드 <b id="total" aria-live="polite">${list.length}편</b></h2><input aria-label="가이드 검색" type="search" placeholder="궁금한 주제를 검색하세요"></div>
 <div class="chips" aria-label="카테고리">${chips}</div><div class="grid">${cards(list)}</div><div id="empty" hidden><p>조건에 맞는 글이 없어요.</p><button id="reset">전체 가이드 보기</button></div><button id="more" hidden>더 보기 ↓</button></section>`,
 {items:list.map(entry),photo:image(featured),guide:true})
 for(const t of list){
  const [service,label]=({'detail-price':['/services/detail-page','상세페이지 견적 보기'],'free-site':['/me','구조픽 ME 시작하기']})[t.slug]||topics[t.topic].slice(3)
  const related=list.filter(x=>x!==t).sort((a,b)=>Number(b.topic===t.topic)-Number(a.topic===t.topic)).slice(0,3)
  publish(url(t),t.title,t.summary,`<article>${meta(t)}${photo(t,false)}
  <nav class="toc" aria-label="목차"><strong>이 글의 순서</strong>${t.sections.map(([q],i)=>`<a href="#part-${i}">${i+1}. ${esc(q)}</a>`).join('')}</nav>
  ${t.sections.map(([q,r],i)=>`<h2 id="part-${i}">${esc(q)}</h2><p>${esc(r)}</p>`).join('')}
  <h2>자주 묻는 질문</h2>${t.faq.map(([q,r])=>`<details><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}
  <h2>참고 자료</h2>${t.sources.map(([n,u])=>`<a class="ref" href="${esc(u)}">${esc(n)} ↗</a>`).join('')}
  <div class="action"><h2>${t.topic===0?'우리 가게 시안을 먼저 확인해 보세요':'직접 적용해 보세요'}</h2>${service==='/order.html'?apply+'<a href="/examples">업종별 견본 보기</a>':'<a href="'+service+'">'+label+' ↗</a>'+apply}</div></article>${form}
  <h2>관련 가이드</h2><div class="grid">${cards(related)}</div><a class="all" href="/insights">← 전체 가이드 보기</a>`,
  {group:['/insights',title],guide:true,post:t,photo:image(t),questions:t.faq,keywords:[cat(t),...(t.keywords||[]),t.title].join(', ')})
 }
}
