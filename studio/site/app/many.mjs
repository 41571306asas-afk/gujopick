// 사진 여러 장 한꺼번에 넣기. 고른 순서대로 예시 사진 자리에 놓아 보고, 자리를 맞바꾼 뒤 한 번에 넣는다.
import {$,$$,h,url,toast,dialog,addPhoto} from './kit.mjs'
export const manyBox=()=>'<button type="button" class="go many" data-many>사진 여러 장 한꺼번에 넣기</button><p class="hint">고른 순서대로 예시 사진 자리를 채웁니다. 넣기 전에 자리를 바꿀 수 있습니다.</p>'
const MAX=20,SHOW=24
export function pickMany({list,room=0,spec,done}){
 const f=document.createElement('input');f.type='file';f.accept='image/jpeg,image/png,image/webp';f.multiple=true
 f.onchange=()=>{if(f.files.length)place([...f.files],{list,room,spec,done})};f.click()
}
async function place(all,{list,room,spec,done}){
 const files=all.slice(0,Math.min(MAX,list.length+room)),put=[],bad=[];let stop=false
 const d=dialog(`<div class="dlg"><h2>사진을 준비하고 있어요</h2><p data-say role="status">1 / ${files.length}</p><progress max="${files.length}" value="0"></progress><div class="acts"><button type="button" data-close>취소</button></div></div>`);d.addEventListener('close',()=>stop=true)
 for(const [i,x] of files.entries()){
  if(stop)return;$('[data-say]',d).textContent=`${i+1} / ${files.length}`
  const at=list[put.length];try{put.push((await addPhoto(x,at?spec(at.path):{})).value)}catch(e){bad.push(x.name+' · '+e.message)}
  if(!stop)$('progress',d).value=i+1
 }
 if(stop)return
 if(!put.length){d.close();return toast(bad[0]||'사진을 읽지 못했습니다.')}
 // 자리마다 놓인 사진. 두 칸을 차례로 누르면 서로 바뀌고, 빈 칸을 누르면 옮겨 간다.
 const seats=[...list.slice(0,Math.max(put.length,SHOW)).map(x=>({...x,v:null})),...Array.from({length:Math.min(room,Math.max(0,put.length-list.length))},(_,i)=>({label:'갤러리에 추가 '+(i+1),v:null}))]
 put.forEach((v,i)=>{if(seats[i])seats[i].v=v});let hold=-1
 const left=()=>list.filter((x,i)=>!seats[i]?.v)
 const draw=()=>{
  const n=seats.filter(s=>s.v).length,rest=left().length
  $('.dlg',d).innerHTML=`<h2>이렇게 넣을까요?</h2><p>자리가 다르면 사진 두 장을 차례로 누르세요. 서로 자리가 바뀝니다.</p>${bad.length?`<ul class="notes">${bad.map(x=>`<li>${h(x)}</li>`).join('')}</ul>`:''}${all.length>files.length?`<p class="hint">한 번에 ${files.length}장까지 넣었습니다. 나머지는 다시 눌러 넣어 주세요.</p>`:''}<div class="seats">${seats.map((s,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===hold}" class="${s.v?'':'no'}"><i style="${s.v?`background-image:url('${h(url(s.v.src))}');background-position:${s.v.fx}% ${s.v.fy}%${s.v.cut?';background-size:contain;background-repeat:no-repeat':''}`:''}">${s.v?'':'예시 사진 그대로'}</i><span>${h(s.label)}</span></button>`).join('')}</div>${rest?`<label class="tog"><input type="checkbox" data-rest ${d.rest?'checked':''}> 남은 예시 사진 ${rest}자리도 이 사진들로 채우기</label>`:''}<div class="acts stick"><button type="button" data-close>취소</button><button type="button" class="go" data-ok>${n}장 넣기</button></div>`
 }
 d.classList.add('wide');draw()
 d.onclick=e=>{
  const b=e.target.closest('[data-i]');if(b){const i=+b.dataset.i,y=$('.seats',d).scrollTop;if(hold<0){if(!seats[i].v)return toast('먼저 옮길 사진을 눌러 주세요.');hold=i}else{if(hold!==i)[seats[hold].v,seats[i].v]=[seats[i].v,seats[hold].v];hold=-1}draw();$('.seats',d).scrollTop=y;$(`[data-i="${i}"]`,d)?.focus();return}
  if(!e.target.closest('[data-ok]'))return
  const out=seats.filter(s=>s.v&&s.path).map(s=>[s.path,s.v]),more=seats.filter(s=>s.v&&!s.path).map(s=>s.v)
  if(d.rest){const all=[...out.map(x=>x[1]),...more];left().forEach((x,i)=>out.push([x.path,structuredClone(all[i%all.length])]))}
  d.close();done(out,more)
 }
 d.onchange=e=>{if('rest' in e.target.dataset)d.rest=e.target.checked}
}
