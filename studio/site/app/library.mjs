// 사진 창 안의 예시 사진 고르기. 같은 업종 사진을 먼저 보여 주고, 낱말이나 업종 이름으로 전체에서 찾는다.
import {$,h} from './kit.mjs'
import {finder} from '../photos.mjs'
import {stockUrl,stockAlt,creditOf} from '../photos.mjs'
import {understand} from '../trade.mjs'
const STEP=24
export function library(box,{pack,used=new Set(),now='',onPick}){
 let q='',shown=STEP
 const mine=[...new Set(Object.values(pack?.shots||{}).flat())].filter(finder.ok)
 const found=()=>{if(!q)return mine;const word=q.trim(),own=understand(word).pack,L=[...finder.search(word),...(own?.shots?Object.values(own.shots).flat():[])].filter(finder.ok);return [...new Set(L)]}
 box.innerHTML=`<label class="lib-q"><span class="sr">예시 사진 찾기</span><input type="search" maxlength="30" placeholder="예: 커피, 진열대, 노트북" autocomplete="off"></label><p class="hint" data-n></p><div class="lib-g"></div><button type="button" class="link" data-more hidden>더 보기</button><p class="hint">구조픽이 확인한 예시 사진입니다. 실제 매장 사진이 아니므로 우리 사진으로 바꾸면 더 정확합니다. 출처 표시가 필요한 사진은 홈페이지 맨 아래에 저자와 이용 조건이 저절로 적힙니다.</p>`
 const grid=$('.lib-g',box),more=$('[data-more]',box),note=$('[data-n]',box)
 const draw=()=>{const all=found(),L=[...all.filter(x=>!used.has(x)),...all.filter(x=>used.has(x))]
  note.textContent=q?(L.length?`찾은 사진 ${L.length}장`:'찾은 사진이 없습니다. 다른 낱말로 찾거나 내 사진을 올려 주세요.'):`같은 업종 사진 ${L.length}장`
  grid.innerHTML=L.slice(0,shown).map(k=>`<button type="button" data-pick="${h(k)}" aria-pressed="${k===now}" title="${h(stockAlt(k)+(by=>by?by.ai?' · AI로 만든 예시':` · 사진 ${by.a} · ${by.l}`:'')(creditOf(k)))}"><img src="${h(stockUrl(k,360))}" alt="${h(stockAlt(k)||'예시 사진')}" loading="lazy">${used.has(k)?'<i>사용 중</i>':creditOf(k)?.ai?'<i>AI 예시</i>':''}</button>`).join('');more.hidden=L.length<=shown}
 let t=0;$('input',box).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{q=e.target.value.trim();shown=STEP;draw()},220)}
 more.onclick=()=>{shown+=STEP;draw()}
 grid.onclick=e=>{const b=e.target.closest('[data-pick]');if(!b)return;now=b.dataset.pick;grid.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));onPick(now)}
 draw()
}
