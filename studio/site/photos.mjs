// 사진 자리. 업종 자동 구성에 쓰는 실제 사진 목록(templates/media/stock.json)을 주소로 바꾸고, 한 화면에 같은 사진이 두 번 나오지 않게 나눠 준다.
import {stock} from '../../templates/stock.mjs'
export const isStock=src=>/^media:/.test(src||'')&&Object.hasOwn(stock,src.slice(6))
export const stockAlt=name=>stock[name]?.[1]||''
// 사진은 Unsplash 원본 주소에서 바로 불러온다(고해상도, 추가 비용 없음). 크기만 자리에 맞춰 요청한다.
export function stockUrl(name,big=true,base=''){
 const p=Object.hasOwn(stock,name)?stock[name][0]:'';if(!p)return ''
 return p[0]==='/'?base+p:`https://images.unsplash.com/photo-${p}?auto=format&fit=crop&w=${big===true?1800:big||720}&q=${big?78:72}`
}
// 얼굴이나 몸이 보이는데 한국인임과 이용 권한을 출처로 확인할 수 없는 사진. 자동 구성과 사진 찾기에서 모두 뺀다.
export const PEOPLE=new Set(('a-bar-main a-cafe-detail a-cafe-main a-car-detail a-car-main a-company-detail a-company-dev a-company-main a-company-space a-company-warehouse a-gym-cardio a-gym-detail a-gym-main a-gym-pt a-gym-stretch a-gym-weights a-hair-cut a-hair-detail a-hair-main a-hair-scalp a-pilates-detail a-pilates-duet a-pilates-group a-pilates-main a-pilates-prenatal a-pilates-private a-pilates-rehab a-pilates-trial a-rest-main '
 +'s25 s45 s61 s63 s73 s309 s318 s326 s339 s458 s468 s469 s470 s494 s574 s636 s638 s738 s950 s953 s1189 s1427 s1428 s1452 s1453 s1474 s1532 s1533 s1534 s1535 s1536 s1592 s1594 s1595 s1636 s1637 s1638 s1639 s1695 s1754 s1798 s1802 s1875 s1930').split(' '))
// 견본에 원래 들어 있던 인물 사진의 파일 이름. 고객 홈페이지로 만들 때 인물 없는 사진으로 바꾼다.
export const FACE=/\/assets\/(bar-main|cafe-(?:detail|main)|car-(?:detail|main)|company-(?:detail|dev|main|space|warehouse)|gym-(?:cardio|detail|main|pt|stretch|weights)|hair-(?:cut|detail|main|scalp)|pilates-(?:detail|duet|group|main|prenatal|private|rehab|trial)|rest-main)-\w+\.jpg/
// 기종을 알 수 없는 휴대폰처럼 무엇인지 확인되지 않은 사진. 이미 만든 화면에서만 보인다.
const RETIRED=new Set(['s842'])
export const finder={ok:n=>Object.hasOwn(stock,n)&&!PEOPLE.has(n)&&!RETIRED.has(n),search(q){const T=q.replace(/\s+/g,' ').split(' ').filter(Boolean);return Object.keys(stock).filter(k=>T.every(t=>(stock[k][1]||'').includes(t)))}}
export const allowed=L=>(L||[]).filter(n=>n&&!PEOPLE.has(n))
export const HOST='https://images.unsplash.com'
// 표시 의무가 있는 사진(CC BY, CC BY-SA)의 저자, 제목, 원본, 라이선스, 바꾼 점. AI 예시 그림이면 {ai:1}.
export const creditOf=n=>stock[n]?.[2]||null
// 화면에 실제로 나온 사진만 찾는다. 고객이 사진을 바꾸면 표시도 함께 사라지고, 예시 사진을 잘라 쓴 사본은 원본의 표시를 이어받는다.
export function creditsIn(html,doc){
 const out=new Set([...html.matchAll(/\/media\/v3\/((?:c\d+|x-shop\d))\.webp/g)].map(m=>m[1]))
 ;(function go(v){if(!v||typeof v!=='object')return;if(/^img-/.test(v.src||'')&&/^media:/.test(v.orig||'')&&html.includes(v.src))out.add(v.orig.slice(6));Object.values(v).forEach(go)})(doc)
 return [...out].filter(creditOf)
}
const X=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export function creditHtml(html,doc){
 const L=creditsIn(html,doc),by=L.filter(n=>!creditOf(n).ai);if(!L.length)return ''
 const a=(u,t)=>/^https:\/\//.test(u)?`<a href="${X(u)}" target="_blank" rel="noopener noreferrer">${X(t)}</a>`:X(t)
 return `<div id="gp-credit">${by.length<L.length?'<p>AI로 생성한 매장 예시 이미지입니다. 실제 매장 모습이 아닙니다.</p>':''}${by.length?`<details><summary>사진 출처 ${by.length}장</summary><ul>${by.map(n=>{const c=creditOf(n);return `<li>${a(c.s,c.t)} · ${X(c.a)} · ${a(c.u,c.l)}</li>`}).join('')}</ul><p>크기를 줄이고 WebP로 바꾸었으며 화면에 맞춰 일부를 잘라 보여줍니다. CC BY-SA 사진의 변형본은 같은 라이선스를 따릅니다.</p></details>`:''}</div>`
}
export const CREDIT_CSS='#gp-credit{all:revert;box-sizing:border-box;max-width:980px;margin:14px auto 0;padding:0;color:inherit;font-size:13px;line-height:1.7;text-align:inherit;word-break:break-word;opacity:.85}#gp-credit p,#gp-credit ul{all:revert;margin:4px 0;padding:0;color:inherit;font:inherit;list-style:none}#gp-credit li{all:revert;display:block;margin:2px 0;color:inherit;font:inherit}#gp-credit summary{all:revert;display:inline-block;padding:10px 0;cursor:pointer;color:inherit;font:inherit;text-decoration:underline}#gp-credit a{all:revert;color:inherit;font:inherit;text-decoration:underline}.foot #gp-credit{margin:14px 0 0}'
const ORDER={hero:'hxgwi',process:'wghxi',store:'xghwi',product:'ghxwi',scene:'hxgwi',detail:'wghxi',before:'wghxi',after:'xghwi',item:'ghxwi',gallery:'gxhwi'}
// 필요한 자리를 차례로 부르면 아직 쓰지 않은 사진을 준다. 업종 사진이 모자라면 같은 성격의 중립 사진으로 채운다.
export function allot(pack){
 const used=new Set(),S=pack.shots||{},R=pack.reserve||{},free=n=>n&&!used.has(n),mark=n=>(used.add(n),n)
 const item=i=>{const n=S.i?.[i];return free(n)?mark(n):get('item')}
 const get=place=>{const two=/^(before|after)$/.test(place)&&S.b?.[place==='after'?1:0];if(free(two))return mark(two);const o=ORDER[place.replace(/\d+$/,'')]||ORDER.gallery;for(const pool of [S,R])for(const k of o){const n=(pool[k]||[]).find(x=>free(x)&&!hold.has(x));if(n)return mark(n)}for(const k of 'ghxwi'){const n=(S[k]||[]).find(free);if(n)return mark(n)}return S.g?.[used.size%S.g.length]||''} // 끝까지 모자라면 견본 사진이 남지 않게 업종 사진을 다시 쓴다
 // 사진 모음 자리에는 그 업종 사진만 먼저 남겨 둔다. 모자란 곳은 분위기 자리에 중립 사진을 쓰는 편이 자연스럽다.
 const save=n=>{const lead=(S.h||[]).find(x=>!hold.has(x));let k=0,first=new Set([...(S.h||[]),...(S.x||[])]);for(const own of [false,true])for(const x of S.g||[])if(k<n&&first.has(x)===own&&free(x)&&!hold.has(x)&&x!==lead){hold.add(x);saved.push(x);k++}} // 첫 화면과 띠에 쓸 사진은 되도록 남겨 둔다
 const saved=[],hold=new Set(S.b||[]);return {get,item,save,saved,own:n=>Object.values(S).some(L=>Array.isArray(L)&&L.includes(n)),left:()=>[...new Set([...(S.g||[]),...(S.x||[]),...(S.h||[]),...(S.w||[])])].filter(free),keep(n){for(let i=0;i<n;i++)if(S.i?.[i])hold.add(S.i[i]);if(S.h?.length&&S.h.every(x=>hold.has(x)))hold.delete(S.h[0])},used}
}
