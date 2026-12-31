// 웹플랫폼 여섯 가지를 다른 화면(메인, 홈페이지 견본)에 보여 주는 선반. 이름과 바탕색은 판매 화면(site.js)의 표, 금액은 studio/site/price.mjs 를 그대로 쓴다.
import fs from 'node:fs'
import {WAYS,won,FREE} from '../../studio/site/price.mjs'
const src=fs.readFileSync(new URL('./site.js',import.meta.url),'utf8'),m=/const K=(\[[\s\S]*?\]\])/.exec(src)
if(!m)throw Error('웹플랫폼 표(hub/site/site.js 의 K)를 찾지 못했습니다')
export const PLATFORMS=Function('return '+m[1])().map(([id,name,text,tint])=>({id,name,text,tint,shot:'/platform/shots/'+id+'.webp',demo:'/platform/demo#'+id+'-home',make:'/platform#make-'+id}))
for(const x of PLATFORMS)if(!fs.existsSync(new URL('./shots/'+x.id+'.webp',import.meta.url)))throw Error('웹플랫폼 화면 사진이 없습니다: '+x.id)
export const PRICE=won(WAYS.hub.price),TRY=FREE+' 무료로 써 보기'
// 메인 화면. 세 단계 설명 다음에 들어간다. 이름을 누르면 오른쪽 화면 하나가 바뀐다(experience/home.js 의 shelf)
export const homeShelf=()=>`<section class="mi mp" aria-labelledby="mk-plat">
<div class="mp-t"><h2 id="mk-plat">업체를 모으고 수수료를 받는<br> 사이트도 만들 수 있어요</h2>
<ol class="mp-l">${PLATFORMS.map((x,i)=>`<li><button type="button" aria-expanded="${!i}" aria-controls="mk-p-${x.id}">${x.name}</button><p>${x.text}</p></li>`).join('')}</ol>
<div class="mp-b"><p><b>${PRICE}</b> 한 번, 월 이용료는 없어요</p><div><a class="go" href="/platform#make">${TRY}</a><a href="/platform">웹플랫폼 알아보기</a></div></div></div>
<div class="mp-v">${PLATFORMS.map((x,i)=>`<a id="mk-p-${x.id}"${i?'':' class="on"'} style="--k:${x.tint}" href="${x.demo}"><img src="${x.shot}" alt="${x.name} 플랫폼 첫 화면" width="600" height="1230" loading="lazy"><span>직접 써 보기</span></a>`).join('')}</div>
</section>`
// 홈페이지 견본 화면. 전체와 웹플랫폼 칸에서 보인다
export const TAB='웹플랫폼'
export const galleryShelf=()=>`<div class="plats" id="platforms"><div class="plats-h"><h2>업체를 모아 수수료를 받는 웹플랫폼</h2><p>${PRICE} 한 번, 월 이용료 없음</p><a href="/platform">자세히 보기</a></div><div class="plats-g">${PLATFORMS.map(x=>`<div class="plat"><a class="pic" style="--k:${x.tint}" href="${x.demo}" aria-label="${x.name} 견본 써 보기"><b>${x.name}</b><img loading="lazy" src="${x.shot}" alt="" width="600" height="1230"></a><a class="mk" href="${x.make}" aria-label="${x.name} 만들기">${TRY}</a></div>`).join('')}</div></div>`
