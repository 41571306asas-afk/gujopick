// 공개 전 할 일. 편집을 시작할 때부터 무엇이 남았는지 위에 한 줄로 보여 주고, 누르면 고치는 곳으로 바로 간다.
import {$,h,ic} from './kit.mjs'
export function todoBar(el,{id,list,go}){
 const KEY='gp-todo-'+id;let off=false,timer=0,last='';try{off=!!localStorage.getItem(KEY)}catch{}
 const draw=()=>{
  const r=off?null:list(),rows=r?.rows||[],html=!r?'':rows.length?`<b>공개 전 할 일 <i>${rows.length}</i></b><div>${rows.map(([k,t,must])=>`<button type="button" data-do="${k}"${must?' class="must"':''}>${h(t)}${must?' <small>필수</small>':''}</button>`).join('')}</div>${ic('x','할 일 안내 닫기','data-hide')}`:r.ready?`<b class="ok">공개할 준비가 끝났어요.</b><div><span>게시를 누르면 손님이 볼 수 있습니다.</span></div>${ic('x','할 일 안내 닫기','data-hide')}`:''
  if(html===last)return;last=html;el.hidden=!html;el.closest('.ed').classList.toggle('has-todo',!!html);el.innerHTML=html
 }
 el.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if('hide' in b.dataset){off=true;try{localStorage.setItem(KEY,'1')}catch{}return draw()}go(b.dataset.do)}
 draw();return {later(){clearTimeout(timer);timer=setTimeout(draw,300)},stop(){clearTimeout(timer)}}
}
