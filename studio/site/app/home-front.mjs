// 메인 첫 화면(experience/home.js)의 대표 견본을 바꾸는 도구. 대표로 로그인했을 때만 불러온다. 권한은 저장할 때 서버가 다시 확인한다.
import {CARDS,GROUPS,FRONT_SEATS,wide} from '../showcase.mjs'
import {api,h} from './kit.mjs'
const CSS=`.m1-own{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;margin-top:22px;padding:14px 18px;border-radius:14px;background:#edf3ff;color:#173f9e;font-size:16px;line-height:1.5;font-weight:600}gp-make .m1-own button{flex:none;min-height:44px;padding:0 18px;border-radius:12px;background:#fff;color:#173f9e;font-weight:700}
gp-make .m1-sw{position:absolute;z-index:8;top:12px;right:12px;min-height:44px;padding:0 16px;border-radius:12px;background:#1b58e8;color:#fff;font-size:15px;font-weight:700;box-shadow:0 4px 14px #0004}gp-make .m1-sw:hover{background:#1344cb}
.m1-pk{border:0;padding:0;width:min(96vw,1040px);max-height:min(88dvh,860px);border-radius:24px;color:#14171f;background:#fff;letter-spacing:-.02em;word-break:keep-all;line-height:1.5;overflow:hidden}.m1-pk[open]{display:flex;flex-direction:column}.m1-pk::backdrop{background:#0b111c99}.m1-pk :focus-visible{outline:3px solid #1b58e8;outline-offset:2px}
.m1-pk button{font:inherit;letter-spacing:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}.m1-pk [hidden]{display:none!important}
.m1-pk header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:26px 28px 0}.m1-pk h2{margin:0;font-size:24px;font-weight:800;letter-spacing:-.04em;line-height:1.3}.m1-pk header p{margin:5px 0 0;font-size:16px;color:#4a5364}.m1-pk .x{flex:none;width:44px;height:44px;border-radius:50%;background:#eff2f6;font-size:20px}
.m1-pk .g{display:flex;flex-wrap:wrap;flex:none;gap:8px;padding:18px 28px 16px}.m1-pk .g button{flex:none;min-height:44px;padding:0 16px;border-radius:12px;background:#eff2f6;font-size:16px;font-weight:600}.m1-pk .g [aria-pressed=true]{background:#14171f;color:#fff}
.m1-pk .l{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 16px;padding:4px 28px 28px;overflow-y:auto}.m1-pk .l button{position:relative;text-align:left;align-self:start}.m1-pk .l img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;object-position:top;border-radius:12px;background:#f3f4f7;box-shadow:0 0 0 1px #14171f17}.m1-pk .l button:hover img{box-shadow:0 0 0 3px #1b58e8}.m1-pk .l .me img{box-shadow:0 0 0 3px #14171f}.m1-pk .l b{display:block;margin-top:9px;font-size:16px;line-height:1.4}.m1-pk .l small{display:block;font-size:14px;color:#566072}.m1-pk .l em{position:absolute;top:8px;left:8px;padding:5px 10px;border-radius:9px;background:#14171f;color:#fff;font-style:normal;font-size:14px;font-weight:700}
@media(max-width:700px){.m1-own{flex-direction:column;align-items:flex-start;margin-top:14px;font-size:15px}.m1-pk{width:100vw;max-width:none;max-height:90dvh;margin:auto 0 0;border-radius:22px 22px 0 0}.m1-pk header{padding:22px 20px 0}.m1-pk h2{font-size:21px}.m1-pk .g{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:14px 20px 12px}.m1-pk .l{grid-template-columns:repeat(2,minmax(0,1fr));padding:4px 20px calc(24px + env(safe-area-inset-bottom))}}`
const eul=w=>(w.charCodeAt(w.length-1)-0xac00)%28?'을':'를'
const HELP=w=>`관리자에게만 보여요. ‘노출 교체’를 누르면 ‘${w}’${eul(w)} 골랐을 때 나오는 견본이 바뀌어요. 다른 업종은 위에서 눌러 정하세요.`
// cards 견본 세 칸, row 그 줄, list() 업종별 지금 값, apply(값) 화면에 반영. 돌려주는 at(i)는 보고 있는 업종, off()는 로그아웃했을 때 치우기
export async function edit({cards,row,list,apply}){
 const now=await fetch('/api/projects?hot=front-edit',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null);if(!now)return null
 apply(now.front)
 const css=document.createElement('style');css.textContent=CSS;document.head.append(css)
 const bar=document.createElement('div');bar.className='m1-own';bar.setAttribute('role','status');row.before(bar)
 let i=0,busy=false,undo=null
 const say=(text,back=null)=>{undo=back;bar.innerHTML=`<span>${h(text)}</span>${back?'<button type="button">되돌리기</button>':''}`}
 const ids=()=>list()[i].cards.map(c=>c.id)
 async function save(word,next,back=false){
  if(busy)return;busy=true;const x=list().find(f=>f.word===word),old=x.cards.map(c=>c.id),as=L=>[{word,cards:L.map(id=>({id,name:CARDS[id].name,type:CARDS[id].type,img:wide(id)}))}]
  apply(as(next));say('저장하고 있어요.')
  try{await api('hot.front',{word,ids:next});say(back?'되돌렸어요. 손님 화면에는 1분 안에 보여요.':`‘${word}’ 대표 견본을 바꿨어요. 손님 화면에는 1분 안에 보여요.`,back?null:{word,ids:old})}
  catch(e){apply(as(old));say(e.message)}
  busy=false
 }
 const btns=cards.map((c,n)=>{const b=document.createElement('button');b.type='button';b.className='m1-sw';b.textContent='노출 교체';b.onclick=()=>pick(n);c.append(b);return b})
 bar.onclick=e=>{if(e.target.closest('button')&&undo)save(undo.word,undo.ids,true)}
 function pick(at){
  if(i<0||busy)return;const word=list()[i].word,cur=ids(),d=document.createElement('dialog');d.className='m1-pk';d.setAttribute('aria-label','대표 견본 고르기')
  d.innerHTML=`<header><div><h2>‘${h(word)}’ ${at+1}번 자리에 보여줄 견본</h2><p>고르면 바로 바뀌어요. 이미 나와 있는 견본을 고르면 자리가 서로 바뀌어요.</p></div><button type="button" class="x" aria-label="닫기">✕</button></header><div class="g" role="group" aria-label="견본 종류"><button type="button" data-g="" aria-pressed="true">전체</button>${GROUPS.filter(g=>g.ids.length).map(g=>`<button type="button" data-g="${g.id}" aria-pressed="false">${h(g.label)}</button>`).join('')}</div><div class="l">${Object.entries(CARDS).map(([id,c])=>{const n=cur.indexOf(id);return `<button type="button" data-id="${h(id)}"${n===at?' class="me"':''}><img loading="lazy" width="880" height="660" src="${h(wide(id))}" alt="">${n<0?'':`<em>지금 ${n+1}번</em>`}<b>${h(c.type)}</b><small>${h(c.name)}</small></button>`}).join('')}</div>`
  document.body.append(d);d.showModal();d.addEventListener('close',()=>{d.remove();btns[at].focus({preventScroll:true})})
  d.onclick=e=>{
   if(e.target===d)return d.close();const b=e.target.closest('button');if(!b)return;if(b.className==='x')return d.close()
   if(b.dataset.g!==undefined){for(const x of d.querySelectorAll('[data-g]'))x.setAttribute('aria-pressed',x===b);for(const x of d.querySelectorAll('[data-id]'))x.hidden=!!b.dataset.g&&!CARDS[x.dataset.id].groups.includes(b.dataset.g);d.querySelector('.l').scrollTop=0;return}
   const id=b.dataset.id,next=[...cur],from=next.indexOf(id);d.close();if(from===at)return;if(from>=0)next[from]=next[at];next[at]=id;if(next.length===FRONT_SEATS)save(word,next)
  }
 }
 return {
  at(n){i=n;for(const b of btns)b.hidden=n<0;if(!busy&&!(undo&&n>=0&&undo.word===list()[n].word))say(n<0?'관리자에게만 보여요. 직접 적은 업종은 어울리는 견본을 자동으로 골라요. 대표 견본은 위의 업종을 눌러 바꾸세요.':HELP(list()[n].word))},
  off(){bar.remove();css.remove();btns.forEach(b=>b.remove());document.querySelector('.m1-pk')?.remove()}
 }
}
