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
export const PEOPLE=new Set([])
const usable=n=>!!n&&!PEOPLE.has(n)&&(Object.hasOwn(stock,n)||!/^s\d/.test(n))
export const finder={ok:n=>Object.hasOwn(stock,n)&&!PEOPLE.has(n),search(q){const T=q.replace(/\s+/g,' ').split(' ').filter(Boolean);return Object.keys(stock).filter(k=>T.every(t=>(stock[k][1]||'').includes(t)))}}
export const allowed=L=>(L||[]).filter(usable)
export const HOST='https://images.unsplash.com'
const ORDER={hero:'hxgwi',process:'wghxi',store:'xghwi',product:'ghxwi',scene:'hxgwi',detail:'wghxi',before:'wghxi',after:'xghwi',item:'ghxwi',gallery:'gxhwi'}
// 필요한 자리를 차례로 부르면 아직 쓰지 않은 사진을 준다. 업종 사진이 모자라면 같은 성격의 중립 사진으로 채운다.
export function allot(pack){
 const used=new Set(),S=pack.shots||{},R=pack.reserve||{},free=n=>n&&!used.has(n),mark=n=>(used.add(n),n)
 const item=i=>{const n=S.i?.[i];return free(n)?mark(n):get('item')}
 const get=place=>{const two=/^(before|after)$/.test(place)&&S.b?.[place==='after'?1:0];if(free(two))return mark(two);const o=ORDER[place.replace(/\d+$/,'')]||ORDER.gallery;for(const pool of [S,R])for(const k of o){const n=(pool[k]||[]).find(x=>free(x)&&!hold.has(x));if(n)return mark(n)}for(const k of 'ghxwi'){const n=(S[k]||[]).find(free);if(n)return mark(n)}return S.g?.[used.size%S.g.length]||''} // 끝까지 모자라면 견본 사진이 남지 않게 업종 사진을 다시 쓴다
 // 사진 모음 자리에는 그 업종 사진만 먼저 남겨 둔다. 모자란 곳은 분위기 자리에 중립 사진을 쓰는 편이 자연스럽다.
 const save=n=>{const lead=(S.h||[]).find(x=>!hold.has(x));let k=0;for(const x of S.g||[])if(k<n&&free(x)&&!hold.has(x)&&x!==lead){hold.add(x);saved.push(x);k++}}
 const saved=[],hold=new Set(S.b||[]);return {get,item,save,saved,own:n=>Object.values(S).some(L=>Array.isArray(L)&&L.includes(n)),left:()=>[...new Set([...(S.g||[]),...(S.x||[]),...(S.h||[]),...(S.w||[])])].filter(free),keep(n){for(let i=0;i<n;i++)if(S.i?.[i])hold.add(S.i[i]);if(S.h?.length&&S.h.every(x=>hold.has(x)))hold.delete(S.h[0])},used}
}
