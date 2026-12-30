// 견본 화면 자체도 검색에 나오게 한다. 빌드 맨 끝에서 견본 HTML 의 머리말을 업종 이름에 맞춰 다시 쓰고, 구조픽이 만든 시안이라는 안내와 링크를 맨 아래에 붙인다.
// 견본 원본(samples/, wear/, pension/ …)은 고치지 않는다. 고객 홈페이지는 편집 묶음에서 만들어지므로 여기 적은 내용이 섞이지 않는다.
// 새 견본은 목록(studio/showcase.mjs)에 오르는 순간 저절로 포함된다.
import fs from 'node:fs'
import {SAMPLES,CARDS,makerId} from '../studio/showcase.mjs'
import {wordsOf} from './words.mjs'
import {facts} from './facts.mjs'
import {pageOf,j} from './trades.mjs'
import {demoURL,pic,phonePic} from './pages.mjs'
const O='https://gujo.me',X=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const read=f=>fs.readFileSync('public/'+f,'utf8'),write=(f,s)=>fs.writeFileSync('public/'+f,s),full=u=>/^https?:/.test(u)?u:O+u
// 견본마다 화면을 굴리는 방식이 다르다. 안쪽 상자를 굴리는 견본은 그 상자의 맨 끝에, 나중에 그려지는 견본은 본문 뒤에 안내를 둔다. 다른 화면 안에 끼워 보여 줄 때는 뺀다.
const PLACE=`(()=>{const a=document.getElementById("gp-about");if(self!==top)return a.remove();const big=e=>{const o=getComputedStyle(e).overflowY;return (o==="auto"||o==="scroll")&&e.clientHeight>innerHeight*.6&&e.clientWidth>innerWidth*.8&&e.scrollHeight>e.clientHeight*2.2};const f=()=>{const d=document.documentElement;if(d.scrollHeight-(a.parentNode===document.body?a.offsetHeight:0)<=innerHeight+40){const box=[...document.querySelectorAll("body *")].find(e=>!a.contains(e)&&big(e));if(box){if(box.lastElementChild!==a)box.append(a);a.style.display="block";return}a.style.display="none";return}a.style.display="block";const l=[...document.body.children].filter(e=>e!==a&&e.offsetHeight>0&&getComputedStyle(e).position!=="fixed").pop();if(l&&a.compareDocumentPosition(l)&4)document.body.append(a)};f();addEventListener("load",()=>{f();for(const t of [400,1200,3000])setTimeout(f,t)})})()`
export const demoTitle=id=>{const w=wordsOf(id);return w.main+' 사이트 시안 '+CARDS[makerId(id)].name+' · '+w.main+' 홈페이지 제작 | 구조픽'}
export function installDemos({links=''}={}){
 const rows=[],lines=[]
 for(const id of SAMPLES){
  const path=demoURL(id),file=path.slice(1)+(path.endsWith('/')?'index.html':''),url=O+path,f=facts(id),w=wordsOf(id),T=w.trade&&pageOf(w.trade)
  const title=demoTitle(id),img=full(pic(id)),desc=(w.main+' 사이트를 이렇게 만들 수 있습니다. '+f.desc+' 구조픽이 만든 예시 화면이며 '+(w.also.slice(0,2).join(', ')||w.main)+' 홈페이지로 바꿔 쓸 수 있습니다.').slice(0,158)
  let html=read(file)
  if(!/<\/head>/i.test(html))throw Error('견본 화면의 머리말을 찾지 못했습니다: '+file)
  const end=html.search(/<\/head>/i)
  let head=html.slice(0,end)
   .replace(/<title[^>]*>[\s\S]*?<\/title>/gi,'')
   .replace(/<meta\s[^>]*?(?:name|property)\s*=\s*["'](?:description|keywords|robots|author|application-name|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi,'')
   .replace(/<link\s[^>]*?rel\s*=\s*["'](?:canonical|alternate)["'][^>]*>/gi,'')
   .replace(/<script\b[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi,'')
  const ld={'@context':'https://schema.org','@graph':[
   {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,inLanguage:'ko-KR',isPartOf:{'@id':O+'/#website'},primaryImageOfPage:{'@type':'ImageObject',url:img},about:{'@type':'Thing',name:w.main+' 홈페이지 제작'}},
   {'@type':'CreativeWork','@id':O+'/examples/'+id+'#design',name:f.name+' 홈페이지 시안',genre:'홈페이지 시안',url,image:img,creator:{'@type':'Organization','@id':O+'/#organization',name:'구조픽',url:O+'/'},isAccessibleForFree:true},
   {'@type':'BreadcrumbList',itemListElement:[['구조픽',O+'/'],['홈페이지 견본',O+'/examples'],[w.main+' 시안',O+'/examples/'+id],[f.name,url]].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}]}
  head+='<title>'+X(title)+'</title><meta name="description" content="'+X(desc)+'"><meta name="keywords" content="'+X([w.main,...w.also].flatMap(x=>[x+' 홈페이지 제작',x+' 사이트']).slice(0,10).join(',')+',구조픽')+'"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="author" content="구조픽"><link rel="canonical" href="'+url+'">'+
   '<meta property="og:type" content="website"><meta property="og:site_name" content="구조픽"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="'+url+'"><meta property="og:title" content="'+X(title)+'"><meta property="og:description" content="'+X(desc)+'"><meta property="og:image" content="'+X(img)+'"><meta name="twitter:card" content="summary_large_image">'+
   '<script type="application/ld+json">'+JSON.stringify(ld).replaceAll('<','\\u003c')+'</script>'
  const link=(u,t)=>'<a href="'+u+'" style="all:unset;cursor:pointer;display:inline-block;margin:0 18px 6px 0;color:#1548ad;font-weight:700;text-decoration:underline;text-underline-offset:4px">'+X(t)+'</a>'
  const about='<aside id="gp-about" aria-label="이 시안 안내" style="all:initial;display:block;position:relative;z-index:1;box-sizing:border-box;width:100%;background:#fff;color:#3d4a5f;font:16px/1.7 \'Pretendard Variable\',Pretendard,system-ui,sans-serif;letter-spacing:-.02em;padding:34px max(22px,calc((100vw - 1100px)/2)) 112px;word-break:keep-all">'+
   '<strong style="all:unset;display:block;font-weight:700;font-size:20px;color:#172033;margin-bottom:8px">구조픽이 만든 '+X(w.main)+' 홈페이지 제작 시안입니다</strong>'+
   '<span style="display:block;max-width:760px;margin-bottom:16px">'+X(f.desc+' 상호와 가격, 연락처는 예시이고, '+[w.main,...w.also.slice(0,3)].join(', ')+' 업종에 맞춰 사진과 글을 바꿔 쓸 수 있습니다.')+'</span>'+
   link('/examples/'+id,'이 시안 자세히 보기')+link('/maker.html#/new/'+makerId(id),'이 디자인으로 만들기')+(T?link(T.url,T.short+' 홈페이지 제작 안내'):'')+link('/examples','견본 '+SAMPLES.length+'종 보기')+'</aside><script>'+PLACE+'</script>'
  const rest=html.slice(end),low=rest.toLowerCase(),at=[low.lastIndexOf('</body>'),low.lastIndexOf('</html>'),rest.length].find(n=>n>0)
  html=head+rest.slice(0,at)+about+rest.slice(at)
  if((html.match(/<title[\s>]/gi)||[]).length!==1||(html.match(/rel="canonical"/g)||[]).length!==1)throw Error('견본 화면 머리말이 겹칩니다: '+file)
  write(file,html)
  rows.push('  <url><loc>'+url+'</loc><changefreq>monthly</changefreq><priority>0.6</priority><image:image><image:loc>'+X(img)+'</image:loc><image:title>'+X(w.main+' 홈페이지 시안 '+f.name)+'</image:title></image:image></url>')
  lines.push('- ['+title.replace(' | 구조픽','')+']('+url+'): '+desc)
 }
 // 사이트맵과 llms.txt. 펜션 견본처럼 먼저 들어간 주소는 그대로 두고 빠진 것만 더한다.
 let map=read('sitemap.xml');const add=rows.filter(r=>!map.includes('<loc>'+r.match(/<loc>(.*?)<\/loc>/)[1]+'</loc>'))
 write('sitemap.xml',map.replace('</urlset>',add.join('\n')+'\n</urlset>'))
 for(const f of ['llms.txt','llms-full.txt'])write(f,read(f)+'\n## 견본 화면 바로 보기\n\n구조픽이 만든 예시 화면입니다. 상호와 가격, 연락처는 실제 업체 정보가 아닙니다.\n\n'+lines.join('\n')+'\n')
 console.log('PASS 검색에 나오는 견본 화면 '+SAMPLES.length+'종, 사이트맵에 더한 주소 '+add.length)
}
