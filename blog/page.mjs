// 블로그 화면. api/blog.js 가 부른다. 글 내용은 posts.mjs, 꾸밈은 blog.css.
import {CARDS,SAMPLES,makerId} from '../studio/showcase.mjs'
import {wordsOf} from '../seo/words.mjs'
import {pcShot} from '../seo/facts.mjs'
import {post,CATS,near} from './posts.mjs'
import {companyFooter,css,footScript} from '../seo/business.mjs'
export const O='https://gujo.me'
export const X=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const full=u=>/^https?:/.test(u)?u:O+u
const pc=id=>pcShot(makerId(id))||pcShot(id)||CARDS[makerId(id)].photo,ph=id=>CARDS[makerId(id)].phone
export const cover=p=>p.img||pc(p.i)
const alt=p=>p.alt||wordsOf(p.i).main+' 홈페이지 시안 '+CARDS[makerId(p.i)].name
const kst=t=>new Date(t+32400000).toISOString(),day=t=>kst(t).slice(0,10).replaceAll('-','.')
const iso=t=>kst(t).slice(0,19)+'+09:00',mins=p=>Math.max(1,Math.round(p.words/500))
const V=(process.env.VERCEL_GIT_COMMIT_SHA||'0').slice(0,10)
const org={'@type':'Organization','@id':O+'/#organization',name:'구조픽',alternateName:'GUJOPICK',url:O+'/',logo:{'@type':'ImageObject',url:O+'/brand/logo.png',width:1024,height:1024}}
const FOOT=[['/','구조픽 홈'],['/blog','블로그'],['/examples','홈페이지 견본'],['/homepage-maker','홈페이지 만들기'],['/ai-homepage','AI 사이트 제작'],['/platform-making','플랫폼 제작'],['/video-making','영상제작'],['/industry-homepage','업종별 제작 안내'],['/web-design','웹제작 안내'],['/pricing','가격표'],['/insights','구조픽 가이드'],['/faq','자주 묻는 질문'],['/terms','이용약관'],['/privacy','개인정보처리방침']]
function shell({title,desc,url,img,robots='index,follow,max-image-preview:large',type='website',ld,body,extra=''}){
 return '<!doctype html><html lang="ko"><head><script src="/service-domains.js?v='+V+'"></script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+X(title)+'</title><meta name="description" content="'+X(desc)+'"><meta name="robots" content="'+robots+'"><meta name="author" content="구조픽"><meta name="theme-color" content="#1b4fce"><link rel="canonical" href="'+X(url)+'"><link rel="alternate" type="application/rss+xml" title="구조픽 블로그" href="'+O+'/blog/rss.xml">'+
 '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/site.webmanifest">'+
 '<meta property="og:type" content="'+type+'"><meta property="og:site_name" content="구조픽"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="'+X(url)+'"><meta property="og:title" content="'+X(title)+'"><meta property="og:description" content="'+X(desc)+'"><meta property="og:image" content="'+X(full(img))+'"><meta name="twitter:card" content="summary_large_image">'+extra+
 '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':ld}).replaceAll('<','\\u003c')+'</script>'+
 '<link rel="stylesheet" href="/blog-assets/blog.css?v='+V+'"><link rel="stylesheet" href="/blog-assets/ui.css?v='+V+'"><script defer src="/blog-assets/ui.js?v='+V+'"></script><script defer src="/site-visits.js"></script>'+css+footScript+'</head>'+
 '<body data-gp-layout="simple"><header><a href="/">구조픽</a><a href="/blog">블로그</a><a href="/maker.html#/new">홈페이지 만들기</a></header><main class="bl">'+body+'</main><footer class="bf"><nav aria-label="구조픽 전체 서비스">'+FOOT.map(([u,t])=>'<a href="'+u+'">'+t+'</a>').join('')+'</nav>'+companyFooter+'</footer></body></html>'
}
const img=(src,a,c='',eager)=>'<img'+(c?' class="'+c+'"':'')+' src="'+X(src)+'" alt="'+X(a)+'" width="880" height="660" '+(eager?'fetchpriority="high"':'loading="lazy"')+'>'
const frame=(id,eager)=>{const a=wordsOf(id).main+' 홈페이지 시안 '+CARDS[makerId(id)].name;return '<figure class="shot">'+img(pc(id),a+' PC 화면','pc',eager)+'<img class="ph" src="'+X(ph(id))+'" alt="'+X(a)+' 휴대폰 화면" width="260" height="520" loading="lazy"><figcaption>'+X(a)+'. 상호와 가격은 예시입니다.</figcaption></figure>'}
const card=(x,h='h3')=>{const p=post(x.slug);return '<a class="pc" href="/blog/'+x.slug+'">'+img(cover(p),alt(p))+'<small>'+CATS[p.cat]+'<time datetime="'+iso(x.at)+'">'+day(x.at)+'</time></small><'+h+'>'+X(p.title)+'</'+h+'><p>'+X(p.desc)+'</p></a>'}
const crumb=L=>'<nav class="cr" aria-label="현재 위치">'+L.map(([u,t])=>u?'<a href="'+u+'">'+X(t)+'</a>':'<span>'+X(t)+'</span>').join('')+'</nav>'
const crumbLD=L=>({'@type':'BreadcrumbList',itemListElement:L.map(([u,t],i)=>({'@type':'ListItem',position:i+1,name:t,item:O+u}))})
function block(b){
 if(typeof b==='string')return '<p>'+X(b)+'</p>'
 const [k,v,w,z]=b
 return {h:()=>'<h2>'+X(v)+'</h2>',ul:()=>'<ul>'+v.map(t=>'<li>'+X(t)+'</li>').join('')+'</ul>',ol:()=>'<ol>'+v.map(t=>'<li>'+X(t)+'</li>').join('')+'</ol>',
  dl:()=>'<dl>'+v.map(([t,d])=>'<div><dt>'+X(t)+'</dt><dd>'+X(d)+'</dd></div>').join('')+'</dl>',
  tb:()=>'<div class="tb'+(v.length>2?' wd':'')+'"><table><thead><tr>'+v.map(t=>'<th scope="col">'+X(t)+'</th>').join('')+'</tr></thead><tbody>'+w.map(r=>'<tr>'+r.map((t,i)=>i?'<td>'+X(t)+'</td>':'<th scope="row">'+X(t)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>',
  shot:()=>frame(v),img:()=>'<figure>'+img(v,w)+'</figure>',a:()=>'<p class="in"><a href="'+X(v)+'">'+X(w)+'</a></p>',
  q:()=>'<div class="qa">'+v.map(([q,a])=>'<details><summary>'+X(q)+'</summary><p>'+X(a)+'</p></details>').join('')+'</div>',
  ds:()=>'<div class="ds">'+v.map(id=>'<a href="/examples/'+id+'">'+img(pc(id),wordsOf(id).main+' 홈페이지 시안')+'<b>'+X(CARDS[makerId(id)].name)+'</b><span>'+X(wordsOf(id).main+' 홈페이지 시안')+'</span></a>').join('')+'</div>'}[k]()
}
const PER=18
export function listPage(all,{page=1,cat=''}={}){
 const L=cat?all.filter(x=>post(x.slug).cat===cat):all,last=Math.max(1,Math.ceil(L.length/PER));page=Math.min(Math.max(1,page|0||1),last)
 const show=L.slice((page-1)*PER,page*PER),top=page===1&&!cat?show[0]:null,rest=top?show.slice(1):show
 const q=(p,c=cat)=>'/blog'+(c||p>1?'?'+[c?'cat='+c:'',p>1?'page='+p:''].filter(Boolean).join('&amp;'):'')
 const url=O+'/blog'+(page>1&&!cat?'?page='+page:''),name=cat?CATS[cat]:'구조픽 블로그'
 const head='<section class="lt"><h1>'+(cat?CATS[cat]:'구조픽 블로그')+'</h1><p>'+({sample:'구조픽이 만든 홈페이지 시안을 하나씩 뜯어봅니다.',trade:'업종마다 홈페이지에 넣을 글과 사진, 문의 양식을 바로 쓸 수 있게 적었습니다.',compare:'같은 업종의 시안 세 가지를 나란히 놓고 고르는 기준을 정리합니다.',feature:'구조픽에서 되는 일을 하나씩 소개합니다.',guide:'홈페이지와 영상, 플랫폼을 준비할 때 알아 둘 것을 적습니다.'}[cat]||'홈페이지 시안과 업종별 준비물, 만드는 방법을 하루 다섯 편씩 올립니다.')+'</p><nav class="ch" aria-label="글 종류"><a href="/blog"'+(cat?'':' aria-current="page"')+'>전체</a>'+Object.entries(CATS).filter(([k])=>all.some(x=>post(x.slug).cat===k)).map(([k,t])=>'<a href="/blog?cat='+k+'"'+(k===cat?' aria-current="page"':'')+'>'+t+'</a>').join('')+'</nav></section>'
 const tp=top&&post(top.slug)
 const body=crumb([['/','구조픽'],...(cat?[['/blog','블로그'],['',CATS[cat]]]:[['','블로그']])])+head+
  (top?'<a class="tp" href="/blog/'+top.slug+'">'+img(cover(tp),alt(tp),'',true)+'<div><small>'+CATS[tp.cat]+'<time datetime="'+iso(top.at)+'">'+day(top.at)+'</time></small><h2>'+X(tp.title)+'</h2><p>'+X(tp.desc)+'</p></div></a>':'')+
  '<section class="gr">'+rest.map(x=>card(x,'h2')).join('')+'</section>'+
  (last>1?'<nav class="pg" aria-label="쪽 이동">'+(page>1?'<a rel="prev" href="'+q(page-1)+'">이전</a>':'')+Array.from({length:last},(_,i)=>i+1).filter(n=>n===1||n===last||Math.abs(n-page)<3).map((n,i,a)=>(i&&n-a[i-1]>1?'<i>…</i>':'')+'<a href="'+q(n)+'"'+(n===page?' aria-current="page"':'')+'>'+n+'</a>').join('')+(page<last?'<a rel="next" href="'+q(page+1)+'">다음</a>':'')+'</nav>':'')
 return shell({title:(cat?CATS[cat]+' · ':'')+'구조픽 블로그'+(page>1?' '+page+'쪽':'')+' · 홈페이지 제작 시안과 만드는 방법',desc:'업종별 홈페이지 제작 시안, 넣을 글과 사진, 문의 양식 예시, 사이트 만들기와 영상·플랫폼 제작 안내를 매일 올리는 구조픽 블로그입니다.'+(page>1?' '+page+'쪽.':''),url,robots:cat?'noindex,follow':undefined,img:show[0]?cover(post(show[0].slug)):'/brand/logo.png',body,
  ld:[org,{'@type':'Blog','@id':O+'/blog#blog',name:'구조픽 블로그',url:O+'/blog',inLanguage:'ko-KR',publisher:{'@id':org['@id']},blogPost:show.map(x=>({'@type':'BlogPosting',headline:post(x.slug).title,url:O+'/blog/'+x.slug,datePublished:iso(x.at)}))},crumbLD([['/','구조픽'],['/blog',name]])]})
}
export function postPage(x,all){
 const p=post(x.slug),i=all.findIndex(y=>y.slug===x.slug),newer=all[i-1],older=all[i+1],url=O+'/blog/'+x.slug,rel=near(p,all)
 const first=p.b[0],hero=p.b.some(b=>b[0]==='shot'||b[0]==='img')?'':frame(p.i,true)
 const heads=p.b.filter(b=>b[0]==='h').map(b=>b[1]);let n=0
 const text=p.b.map(b=>b[0]==='h'?'<h2 id="h'+(++n)+'">'+X(b[1])+'</h2>':block(b)).join('')
 const body=crumb([['/','구조픽'],['/blog','블로그'],['/blog?cat='+p.cat,CATS[p.cat]]])+
  '<article class="ar"><header class="ah"><h1>'+X(p.title)+'</h1><p class="ld">'+X(p.desc)+'</p><p class="mt"><span>구조픽</span><time datetime="'+iso(x.at)+'">'+day(x.at)+'</time><span>'+mins(p)+'분 읽기</span></p></header>'+hero+
  (heads.length>3?'<nav class="toc" aria-label="목차"><b>이 글의 순서</b><ol>'+heads.map((t,k)=>'<li><a href="#h'+(k+1)+'">'+X(t)+'</a></li>').join('')+'</ol></nav>':'')+'<div class="tx">'+text+'</div>'+
  '<aside class="ct"><div><b>'+(p.cat==='sample'||p.cat==='compare'?'이 디자인에 우리 가게를 넣어 보세요':'읽은 것을 바로 해 보세요')+'</b><p>만들고 고치는 동안은 무료입니다. 마음에 들 때 99,000원을 한 번 내고, 월 이용료는 없습니다.</p></div><p class="go"><a href="'+X(p.l[0])+'">'+X(p.l[1])+'</a>'+(p.l[0].startsWith('/maker')?'':'<a class="sb" href="/maker.html#/new">내 업종으로 만들기</a>')+'</p></aside>'+
  (p.more.length?'<p class="mr">'+p.more.map(([u,t])=>'<a href="'+X(u)+'">'+X(t)+'</a>').join('')+'</p>':'')+'</article>'+
  (rel.length?'<section class="rl"><h2>이어서 볼 글</h2><div class="gr">'+rel.map(y=>card(y)).join('')+'</div></section>':'')+
  '<nav class="pn" aria-label="이전 글과 다음 글">'+(older?'<a rel="prev" href="/blog/'+older.slug+'"><small>이전 글</small>'+X(post(older.slug).title)+'</a>':'<span></span>')+(newer?'<a rel="next" href="/blog/'+newer.slug+'"><small>다음 글</small>'+X(post(newer.slug).title)+'</a>':'')+'</nav>'
 const faq=[]
 return shell({title:p.title+' | 구조픽',desc:p.desc,url,img:cover(p),type:'article',body,extra:'<meta property="article:published_time" content="'+iso(x.at)+'"><meta property="article:section" content="'+CATS[p.cat]+'">'+(p.tags.length?'<meta name="keywords" content="'+X(p.tags.map(t=>t+' 홈페이지 제작').join(',')+',구조픽')+'">':''),
  ld:[org,{'@type':'BlogPosting','@id':url+'#post',headline:p.title,description:p.desc,image:full(cover(p)),datePublished:iso(x.at),dateModified:iso(x.at),author:{'@id':org['@id']},publisher:{'@id':org['@id']},mainEntityOfPage:url,articleSection:CATS[p.cat],inLanguage:'ko-KR',isPartOf:{'@id':O+'/blog#blog'}},crumbLD([['/','구조픽'],['/blog','블로그'],['/blog/'+x.slug,p.title]]),...faq]})
}
const plain=p=>p.b.map(b=>typeof b==='string'?b:b[0]==='h'?'\n'+b[1]:['ul','ol'].includes(b[0])?b[1].join(' / '):['dl','q'].includes(b[0])?b[1].map(r=>r.join(': ')).join(' / '):'').filter(Boolean).join('\n')
export const rss=all=>'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>구조픽 블로그</title><link>'+O+'/blog</link><description>홈페이지 제작 시안과 업종별 준비물, 사이트 만들기 안내</description><language>ko-KR</language><atom:link href="'+O+'/blog/rss.xml" rel="self" type="application/rss+xml"/>'+all.slice(0,60).map(x=>{const p=post(x.slug);return '<item><title>'+X(p.title)+'</title><link>'+O+'/blog/'+x.slug+'</link><guid isPermaLink="true">'+O+'/blog/'+x.slug+'</guid><category>'+CATS[p.cat]+'</category><pubDate>'+new Date(x.at).toUTCString()+'</pubDate><description>'+X(p.desc+'\n'+plain(p))+'</description></item>'}).join('')+'</channel></rss>\n'
export const sitemap=all=>'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n<url><loc>'+O+'/blog</loc>'+(all[0]?'<lastmod>'+iso(all[0].at)+'</lastmod>':'')+'<changefreq>daily</changefreq></url>\n'+all.map(x=>{const p=post(x.slug);return '<url><loc>'+O+'/blog/'+x.slug+'</loc><lastmod>'+iso(x.at)+'</lastmod><image:image><image:loc>'+X(full(cover(p)))+'</image:loc></image:image></url>'}).join('\n')+'\n</urlset>\n'
