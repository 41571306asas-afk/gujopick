// 크기 조절 막대. 끄는 일은 편집 화면 안의 도구(../size.mjs 의 sizer)가 하고, 여기서는 단추와 저장을 맡는다.
import {$,h} from './kit.mjs'
export function sizeBar(E,T){
 // T: edit.mjs 가 넘기는 도구 {stage,commit,post,toast,photo}
 const bar=document.createElement('div');bar.className='sizer';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','크기 조절');T.stage.append(bar)
 let on=false,s={kind:'',g:100},row=null
 const num=(k,l,v)=>`<div class="sz-n"><span>${l.replace(/^(\S+) /,'<i>$1 </i>')}</span><button type="button" data-sz="${k}-" aria-label="${l} 줄이기">−</button><output data-szv="${k}">${v}%</output><button type="button" data-sz="${k}+" aria-label="${l} 키우기">+</button></div>`
 const nums=()=>(s.c?num('c',s.kind==='photo'?'사진 크기':s.name+' 크기',s.c):'')+(s.b?num('b',s.kind==='photo'?'사진 높이':'배경 높이',s.b):'')
 const more=()=>`${s.n>1?`<label class="tog"><input type="checkbox" data-szw ${s.wide?'checked':''}> 같은 ${s.kind==='photo'?'사진':s.name} ${s.n}개 함께</label>`:''}`
 const draw=()=>{
  bar.hidden=!on;if(on)bar.innerHTML=s.kind?`<div class="sz-r${s.c&&s.b?' two':''}">${nums()||`<p>${s.film?'영상이 움직이는 구역이라 높이는 그대로 둡니다. 글자를 누르면 글자 크기를 바꿀 수 있어요.':'이 자리는 화면에 맞춰 크기가 정해져 있습니다. 글자나 사진을 눌러 보세요.'}</p>`}</div><div class="sz-r sz-s">${more()}${s.pic?'<button type="button" data-sz="photo">사진 확대·교체</button>':''}${s.back?'<button type="button" data-sz="back">배경 고르기</button>':''}<button type="button" data-sz="reset" ${(s.c||100)===100&&(s.b||100)===100?'disabled':''}>원래 크기</button></div>`:`<div class="sz-r">${num('g','전체 글자',s.g)}</div><div class="sz-r sz-s"><p>글자, 사진, 배경을 누르고 파란 점을 끌어 보세요.</p>${s.any?'<button type="button" data-sz="none">모두 원래대로</button>':''}</div>`
  const f=on&&$('.frame:last-of-type',T.stage),k=f?f.getBoundingClientRect():null;T.post({gp:'size-pad',y:k?Math.max(0,k.bottom-bar.getBoundingClientRect().top+6)/(k.width/f.offsetWidth):0})
  if(row?.isConnected){row.innerHTML=s.kind==='text'?nums()+more():'';row.hidden=s.kind!=='text'}
 }
 return {
  bar,get on(){return on},get state(){return s},draw,
  mode(m){on=m==='size';if(!on)s={...s,kind:''};draw();T.post({gp:'size-mode',mode:m})},
  // 문구를 고치는 작은 창에도 같은 단추를 넣는다.
  row(el,x,y){row=el;el.hidden=false;el.innerHTML=num('c','글자 크기',100);T.post({gp:'size-pick',x,y})},
  data(x={}){T.post({gp:'size-data',sz:E.doc.sz||null,...x})},
  keep:()=>s.kind&&s.q?{kind:s.kind,name:s.name,q:s.q}:null,
  drop(){if(!s.kind)return;s={...s,kind:''};T.post({gp:'size-drop'});draw()},
  hear(m){
   if(m.gp==='sized'){s=m;draw();return true}
   if(m.gp==='size-live'){for(const x of [bar,row])for(const e of x?.querySelectorAll('[data-szv]')||[])if(e.dataset.szv!=='g')e.textContent=(+m[e.dataset.szv]||100)+'%';return true}
   if(m.gp==='size-note'){T.toast(String(m.text||'').slice(0,80));return true}
   if(m.gp==='size'){const dev=E.mode==='m'?'m':'p';T.commit(d=>{if(m.sz&&Object.keys(m.sz).length)d.sz=m.sz;else delete d.sz},{key:'size:'+dev+(s.q||'g'),soft:true,quiet:true,drawn:true});T.post({gp:'size-data',sz:E.doc.sz||null});return true}
   return false
  },
  click(b){if(!b.dataset.sz)return false;if(b.dataset.sz==='photo'){T.photo(s.pic);return true}T.post({gp:'size-do',act:b.dataset.sz});return true},
  change(t){if(!('szw' in t.dataset))return false;T.post({gp:'size-do',act:'wide'});return true}
 }
}
