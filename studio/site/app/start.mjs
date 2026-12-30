// 만들기 첫 화면: 업종 적기, 휴대폰 네 자리, 지금 뜨는 HOT, 전체 디자인, 가격.
// 대표로 로그인하면 같은 화면에서 네 자리, 다섯 자리, 디자인 순서를 바로 바꾼다. 단추를 숨기는 것은 보안이 아니다. 권한은 저장할 때 서버가 확인한다.
import {$,$$,h,api,toast,dialog} from './kit.mjs'
import {CARDS,GROUPS,HOT,PHONES,PHONE_NAME,SWAPPED,makerId,arrange,phoneName} from '../showcase.mjs'
import {homeOf} from '../try.mjs'
import {FREE,WAYS,won} from '../price.mjs'
const get=q=>fetch('/api/projects?hot='+q,{credentials:'same-origin',...(q==='edit'?{cache:'no-store'}:{})}).then(r=>r.ok?r.json():null).catch(()=>null)
let first=null;export const early=()=>first??=get('start')
// now 지금 화면, kept 서버에 저장된 값
const now={ids:HOT,phones:PHONES.map(x=>({...x})),order:null},kept={},undo={},busy={};let T=[],owner=false,peek=false,cat='',open=false,fresh=false
const copy=v=>JSON.parse(JSON.stringify(v))
// 디자인 목록은 앞의 몇 줄만 보이고, 그다음 한 줄이 흐려지며 ‘더 보기’로 이어진다. PC 네 칸 세 줄, 태블릿 세 칸 세 줄, 휴대폰 두 칸 네 줄. 칸 수는 start.css 의 .designs 와 맞춘다.
const NARROW=[matchMedia('(max-width:700px)'),matchMedia('(max-width:1080px)')]
const cols=()=>NARROW[0].matches?2:NARROW[1].matches?3:4,front=()=>cols()===2?8:cols()*3
const long=L=>L.length>front()+cols(),folded=L=>!open&&long(L)
async function load(list,isOwner){
 T=list.filter(t=>t.engine===2);owner=isOwner
 const v=owner?await get('edit'):await Promise.race([early(),new Promise(r=>setTimeout(r,1500,null))])
 if(v&&!Object.values(busy).some(Boolean)&&!(fresh&&!owner)){now.ids=v.ids;now.phones=v.phones;now.order=v.order;fresh=true}
 now.order=arrange(now.order,T.map(t=>t.id));for(const k of ['ids','phones','order'])kept[k]=copy(now[k])
}
export const orderNow=list=>arrange(now.order,list.map(t=>t.id))
export const card=t=>({name:t.title,type:t.category,desc:t.summary||'',src:'',photo:t.thumbs?.pc||'',groups:[],...CARDS[t.id]})
const tpl=id=>T.find(t=>t.id===id),pic=t=>{const s=t?.thumbs?.pc||'';return /^img-/.test(s)?'/api/studio?id='+s:s}
const shot=id=>CARDS[id]?.phone||'/maker/app/shots/'+id+'.webp'
const admin=()=>owner&&!peek
// 없어진 견본이 섞여 있어도 늘 다섯 칸을 채운다.
const hot=()=>{const have=id=>!!tpl(makerId(id)),out=now.ids.filter(have);for(const t of T){const s=CARDS[t.id]?.id;if(out.length<HOT.length&&s&&!out.includes(s))out.push(s)}return out.slice(0,HOT.length)}
export const MARK='<img src="/brand/mark.webp?v=1" alt="">'
const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',tick='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',down='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>',left='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',right='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>'
// 세 단계가 함께 쓰는 머리글
export const top=(n,guest)=>`<header class="mt"><div><a class="mt-logo" href="/">${MARK}구조픽</a><nav aria-label="주 메뉴"><button type="button" data-to="designs">디자인 ${n}종</button><a href="/platform">웹플랫폼</a><a href="/portfolio">포트폴리오</a><a href="/contact">맡기기</a></nav><a class="mt-my" href="${guest?'/#/login':'#/'}">${guest?'로그인':'내 홈페이지'}</a></div></header>`
export const pill=t=>`<p class="pill">${MARK}${t}</p>`
const CHIPS=['횟집','미용실','카페','애견미용','중고노트북 매입']
const say=(k,text='',back=null)=>{const b=$(`[data-say="${k}"]`);if(!b)return;b.innerHTML=`<span>${h(text||b.dataset.help)}</span>${back?'<button type="button" data-undo="'+k+'">되돌리기</button>':''}`}
const HELP={phones:'관리자에게만 보이는 안내예요. ‘노출 교체’로 화면을 바꾸고, 아래 칸에서 업종 이름을 고치면 바로 저장돼요.',ids:'관리자에게만 보이는 안내예요. 카드의 ‘노출 교체’를 누르고 바꿀 시안을 고르면 바로 저장돼요.',order:'관리자에게만 보이는 안내예요. 카드를 끌어다 놓거나, 번호를 고치거나, 화살표를 누르면 순서가 바로 저장돼요.'}
const note=k=>admin()?`<p class="say" role="status" data-say="${k}" data-help="${h(HELP[k])}"><span>${h(HELP[k])}</span></p>`:''
// ---- 저장: 화면을 먼저 바꾸고 뒤에서 저장한다. 저장하는 사이에 또 바꾸면 마지막 모습만 한 번 더 저장한다.
const SEND={ids:v=>api('hot.save',{ids:v}),phones:v=>api('hot.phones',{phones:v}),order:v=>api('hot.order',{ids:v})}
async function save(k,next,back=false){
 now[k]=next;DRAW[k]();if(busy[k]){busy[k]=2;return}
 const before=copy(kept[k]);busy[k]=1;say(k,'저장하고 있어요.')
 try{do{busy[k]=1;const v=copy(now[k]);await SEND[k](v);kept[k]=v}while(busy[k]===2);undo[k]=back?null:before;say(k,back?'되돌렸어요. 손님 화면에는 1분 안에 보여요.':'바꿨어요. 손님 화면에는 1분 안에 보여요.',undo[k])}
 catch(e){now[k]=copy(kept[k]);undo[k]=null;busy[k]=0;DRAW[k]();say(k,e.message)}
 busy[k]=0
}
// ---- 그리기
const phoneInfo=x=>SWAPPED.find(s=>s.id===x.id)?.type||card(tpl(x.id)||{id:x.id,title:'',category:''}).type
const phone=(x,i)=>`<figure class="ph1"><div class="ph1-b"><p aria-hidden="true"><span>9:41</span><i></i><span>5G</span></p><img src="${shot(x.id)}" alt="${h(x.label)} 홈페이지 휴대폰 화면" ${i>1?'loading="lazy"':''}>${admin()?`<b class="no">${i+1}번</b><button type="button" class="swap" data-phone="${i}" aria-label="${i+1}번 휴대폰 노출 교체">노출 교체</button>`:''}</div>${admin()?`<input data-name="${i}" maxlength="${PHONE_NAME}" value="${h(x.label)}" aria-label="${i+1}번 휴대폰 업종 이름"><small>${h(phoneInfo(x))}</small>`:`<figcaption><b>${h(x.label)}</b> ${h(phoneInfo(x))}</figcaption>`}</figure>`
const hotCard=(id,i)=>{
 const c=CARDS[makerId(id)],g=GROUPS.find(g=>g.ids.includes(id))
 return `<article class="hc"><a class="hc-a" href="${h(c.src)}" target="_blank" rel="noopener" aria-label="${h(c.name)} 원본 홈페이지 새 창으로 열기"><img src="${h(c.photo)}" alt="" ${i?'loading="lazy"':''}></a><span class="tag">${g.emoji} ${h(g.label)}</span>${admin()?`<button type="button" class="swap" data-hot="${i}" aria-label="${i+1}번 자리 노출 교체">노출 교체</button>`:''}<div class="hc-t"><h3>${h(c.type)}</h3><p>${h(i?c.name:c.desc)}</p><div>${i?'':`<a href="${h(c.src)}" target="_blank" rel="noopener">열어보기</a>`}<button type="button" data-make="${h(makerId(id))}" aria-label="${h(c.name)} 디자인으로 만들기">${i?'만들기':'이 디자인으로 만들기'}</button></div></div></article>`
}
const shown=()=>now.order.filter(id=>tpl(id)&&(!cat||card(tpl(id)).groups.includes(cat)))
const design=(id,i)=>{
 const t=tpl(id),c=card(t),n=now.order.indexOf(id)+1,look=`<img src="${h(pic(t))}" alt="${h(c.name)} 첫 화면" loading="lazy" draggable="false">`
 return `<article class="dc" data-id="${h(id)}" ${admin()?'draggable="true"':''}>${c.src?`<a class="dc-a" href="${h(c.src)}" target="_blank" rel="noopener" draggable="false" aria-label="${h(c.name)} 원본 홈페이지 새 창으로 열기">${look}</a>`:`<a class="dc-a" href="#/try/${h(id)}" draggable="false" aria-label="${h(c.name)} 열어 보기">${look}</a>`}<div class="dc-t"><div><h3>${h(c.name)}</h3><p>${h(c.type)}</p></div><button type="button" data-make="${h(id)}" aria-label="${h(c.name)} 디자인으로 만들기">만들기</button></div>${admin()?`<div class="mv"><button type="button" data-mv="-1" aria-label="${h(c.name)} 앞으로 옮기기">${left}</button><label><input inputmode="numeric" maxlength="3" value="${n}" aria-label="${h(c.name)} 순서">번째</label><button type="button" data-mv="1" aria-label="${h(c.name)} 뒤로 옮기기">${right}</button></div>`:''}</article>`
}
const DRAW={
 phones(){const b=$('.ph4');if(b)b.innerHTML=now.phones.map(phone).join('')},
 ids(){const b=$('.hot5');if(b)b.innerHTML=hot().map(hotCard).join('')},
 order(){const b=$('.designs');if(!b)return;const n=id=>T.filter(t=>card(t).groups.includes(id)).length
  $('.cats').innerHTML=[['','전체',T.length],...GROUPS.map(g=>[g.id,g.emoji+' '+g.label,n(g.id)])].filter(x=>x[2]).map(([id,l,c])=>`<button type="button" data-cat="${id}" aria-pressed="${cat===id}">${h(l)} ${c}</button>`).join('')
  const L=shown(),cut=folded(L)?front():L.length;b.innerHTML=L.slice(0,cut).map(design).join('')
  $('.rest').innerHTML=cut<L.length?`<div class="peek"><div class="designs" inert>${L.slice(cut,cut+cols()).map(design).join('')}</div><div class="veil"><i></i><i></i><i></i><i></i><button type="button" class="more" data-all>${L.length-cut}종 더 보기${down}</button></div></div>`:FOLD(L)}
}
const FOLD=L=>long(L)?'<button type="button" class="more" data-fold>접기</button>':''
for(const m of NARROW)m.addEventListener('change',()=>DRAW.order())
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
// 펼치기: 흐린 줄을 그 자리에 두고 덮개만 걷는다. 다음 줄들은 차례로 떠오르고, 아래 내용은 그만큼 부드럽게 밀려난다.
function unfold(){
 const box=$('.list'),b=$('.designs',box),veil=$('.veil',box),L=shown(),n=front(),k=cols(),from=box.offsetHeight,a=box.getBoundingClientRect(),v=veil.getBoundingClientRect()
 const row=[...$('.peek .designs',box).children];open=true;b.append(...row);b.insertAdjacentHTML('beforeend',L.slice(n+k).map(design).join(''));$('.rest',box).innerHTML=FOLD(L)
 $('a',b.children[n])?.focus({preventScroll:true});if(calm())return
 Object.assign(veil.style,{top:v.top-a.top+'px',bottom:'auto',height:v.height+'px'});box.append(veil);veil.offsetHeight;veil.classList.add('melt');for(const c of row)c.classList.add('dcnew');setTimeout(()=>{veil.remove();for(const c of row)c.classList.remove('dcnew')},900)
 for(let i=n+k;i<Math.min(L.length,n+k*6);i++){const c=b.children[i];c.style.setProperty('--r',Math.floor((i-n)/k));c.classList.add('dcrise');c.addEventListener('animationend',()=>c.classList.remove('dcrise'),{once:true})}
 const to=Math.min(box.offsetHeight,from+innerHeight);box.style.overflowY='clip'
 box.animate([{height:from+'px'},{height:to+'px'}],{duration:900,easing:'cubic-bezier(.3,.1,.2,1)'}).finished.catch(()=>{}).then(()=>box.style.overflowY='')
}
function fold(){
 open=false;DRAW.order();const p=$('.peek');p.scrollIntoView({block:'center',behavior:'instant'});$('[data-all]',p).focus({preventScroll:true})
 if(!calm())$('.list').animate([{opacity:.3},{opacity:1}],{duration:450,easing:'ease-out'})
}
// ---- 노출 교체 창: 휴대폰과 HOT이 함께 쓴다.
function pick(k,at){
 const P=k==='phones',cur=P?now.phones.map(x=>x.id):hot(),list=[...(P?SWAPPED.map(x=>({id:x.id,name:x.label,type:x.type,img:shot(x.id),groups:['swapped']})):[]),...T.filter(t=>CARDS[t.id]).map(t=>{const c=CARDS[t.id];return {id:P?t.id:c.id,name:c.name,type:c.type,img:P?shot(t.id):c.photo,groups:c.groups}})]
 const tabs=[['','전체'],...(P?[['swapped','업종 바꾼 화면']]:[]),...GROUPS.filter(g=>list.some(x=>x.groups.includes(g.id))).map(g=>[g.id,g.emoji+' '+g.label])]
 const d=dialog(`<div class="pk-h"><div><h2>${at+1}번 ${P?'휴대폰에':'자리에'} 보여줄 시안</h2><p>고르면 바로 바뀌어요. 이미 나와 있는 시안을 고르면 자리가 서로 바뀌어요.</p></div><button type="button" class="pk-x" data-close aria-label="닫기">✕</button></div><div class="cats pk-c" role="group" aria-label="시안 종류">${tabs.map(([id,l],i)=>`<button type="button" data-g="${id}" aria-pressed="${!i}">${h(l)}</button>`).join('')}</div><div class="pk-l${P?' tall':''}">${list.map(x=>{const n=cur.indexOf(x.id);return `<button type="button" data-id="${h(x.id)}" data-in="${x.groups.join(' ')}"${n===at?' class="me"':''}><span><img loading="lazy" src="${h(x.img)}" alt="">${n<0?'':`<em>지금 ${n+1}번</em>`}</span><b>${h(x.name)}</b><small>${h(x.type)}</small></button>`}).join('')}</div>`,'pk')
 d.setAttribute('aria-label','노출할 시안 고르기')
 d.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.g!==undefined){$$('[data-g]',d).forEach(x=>x.setAttribute('aria-pressed',x===b));$$('[data-id]',d).forEach(x=>x.hidden=!!b.dataset.g&&!x.dataset.in.split(' ').includes(b.dataset.g));$('.pk-l',d).scrollTop=0;return}
  if(!b.dataset.id)return
  const id=b.dataset.id,from=cur.indexOf(id);d.close();if(from===at)return
  if(P){const n=copy(now.phones),was=n[at];n[at]=from>=0?n[from]:{id,label:SWAPPED.find(x=>x.id===id)?.label||phoneName(homeOf(id))||phoneName(card(tpl(id)).name)};if(from>=0)n[from]=was;save('phones',n)}
  else{const n=[...cur];if(from>=0)n[from]=n[at];n[at]=id;save('ids',n)}
 })
}
const move=(id,to)=>{const o=now.order.filter(x=>x!==id);o.splice(Math.max(0,Math.min(o.length,to)),0,id);if(o.join()!==now.order.join())save('order',o);else DRAW.order()}
// ---- 첫 화면
export async function startPage({app,templates,me,W,keep,see,make,at,login}){
 await load(templates,me?.role==='owner')
 const n=T.length,guest=me?.role==='guest',price=won(WAYS.sample.price)
 const ask=(id,go)=>`<form class="ask1" data-ask><label class="sr" for="${id}">어떤 일을 하시나요</label><input id="${id}" name="q" maxlength="40" autocomplete="off" enterkeyhint="go" placeholder="예: 부천에서 횟집 해요" value="${h(W.industry)}"><button>${go}</button></form>`
 const draw=()=>{
  app.innerHTML=`<div class="mk">${owner?`<div class="own"><p><b>${peek?'고객 화면으로 보는 중':'관리자 화면'}</b> <span>${peek?'손님에게 보이는 모습 그대로예요.':'여기서 고치면 손님 화면에 1분 안에 보여요.'}</span></p><button type="button" data-peek>${peek?'관리자 화면으로 돌아가기':'고객 화면으로 보기'}</button></div>`:/[?&]own=1/.test(location.search)?`<div class="own"><p><b>관리자 화면</b> <span>${guest?'관리자로 로그인하면 노출 교체와 순서 단추가 보여요.':'지금 로그인한 계정은 관리자가 아니에요. 관리자 계정으로 로그인하면 노출 교체와 순서 단추가 보여요.'}</span></p><a href="${login}" data-login>관리자 로그인</a></div>`:''}${top(n,guest)}
  <main class="s1"><section class="s1-top"><div class="s1-l"><div>${pill('1단계 · 업종 적기')}<h1>업종부터 적고,<br>마음에 드는 걸<br>고르세요</h1><p class="lead">업종을 적으면 디자인 ${n}종의 사진과 문구가 우리 가게에 맞게 바로 바뀝니다. 둘러보고, 고르고, 직접 고치는 데까지 <b>0원</b>입니다.</p>${ask('trade','디자인 보기'+arrow)}<div class="chips1">${CHIPS.map(c=>`<button type="button" data-chip="${c}" aria-pressed="${W.industry===c}">${c}</button>`).join('')}</div><p class="links"><button type="button" data-to="designs">디자인 ${n}종 먼저 구경하기</button><button type="button" data-to="pay">어려우면 맡기기</button></p></div>
  <dl><div><dt>고르는 디자인</dt><dd>${n}종</dd></div><div><dt>만들고 고치기</dt><dd>0원</dd></div><div><dt>계속 운영할 때 · 한 번</dt><dd>${price}</dd></div></dl></div>
  <div class="s1-r${admin()?' on':''}">${note('phones')}<div class="ph4"></div></div></section>
  <section class="s1-hot"><div class="hd1"><div><h2>지금 뜨는 HOT 🔥</h2><p>구조픽이 골라 둔 다섯 가지예요. 누르면 실제 화면이 열리고, 업종이 달라도 우리 가게 내용으로 바꿔 드려요.</p></div><button type="button" class="soft" data-to="designs">${n}종 모두 보기</button></div>${note('ids')}<div class="hot5"></div><a class="plat" href="/platform"><span><b>업체를 모으고 수수료를 받는 사이트도 만들 수 있어요</b><small>견적 비교, 재능 장터, 일손 찾기, 집과 차 꾸미기 여섯 가지. 990,000원, 하루 동안 써 보고 결정해요.</small></span><em>웹플랫폼 보기</em><i aria-hidden="true"><img src="/platform/shots/hand.webp" alt="" loading="lazy"><img src="/platform/shots/dent.webp" alt="" loading="lazy"><img src="/platform/shots/room.webp" alt="" loading="lazy"></i></a></section>
  <section class="s1-all" id="designs"><div class="in"><div class="hd1"><h2>아래 시안들도 사용이 가능해요,<br>우리 업체로 바꿔볼까요?</h2><p>화면을 누르면 진짜 홈페이지가 열려요. 셔터도 올려 보고, 옷도 맞춰 보고, 시동도 걸어 보세요. 우리 업종과 달라도 괜찮아요.</p></div>${note('order')}<div class="cats" role="group" aria-label="시안 종류"></div><div class="wrap"><div class="list"><div class="designs"></div><div class="rest"></div></div>${admin()?'':`<div class="ask2"><p>업종만 적으면 이 디자인들이 우리 가게로 바뀝니다</p>${ask('trade2','바꿔 보기')}</div>`}</div></div></section>
  <section class="s1-how"><p class="eye">만드는 순서</p><h2>세 번이면 우리 가게<br>홈페이지가 나옵니다</h2><ol><li><b>1</b><h3>업종을 적습니다</h3><p>“부천에서 횟집 해요”처럼 말하듯 적으면 됩니다. 지역과 하는 일을 섞어 적어도 알아듣습니다.</p></li><li><b>2</b><h3>디자인을 고릅니다</h3><p>디자인이 우리 업종으로 바뀌어 나옵니다. 원본과 번갈아 보면서 고르면 됩니다.</p></li><li><b>3</b><h3>가게 이름을 넣고 고칩니다</h3><p>사진과 글, 메뉴와 색을 직접 바꿉니다. 사업자가 아닌 개인도 만들고 공개할 수 있습니다.</p></li></ol></section>
  <section class="s1-pay" id="pay"><div class="in"><h2>직접 만들어도 되고,<br>통째로 맡겨도 됩니다</h2><div class="pay2"><article><header><h3>직접 만들기</h3><p>${price} <small>제작비 · 한 번</small></p></header><ul>${[`디자인 ${n}종 중에 고르기`,'사진, 글, 메뉴, 색을 직접 고치기',`공개하고 ${FREE} 무료로 열어 보기`,'계속 운영할 때만 결제'].map(x=>`<li>${tick}${x}</li>`).join('')}</ul><button type="button" data-to="top">업종 적고 시작하기</button></article><article class="dark"><header><h3>맡기기</h3><p>별도 견적</p></header><ul>${['사진과 글, 가격표 정리부터 대신','원하는 디자인과 기능을 상담으로 정하기','다 만들어서 공개까지 마무리','범위와 일정을 확인한 뒤 견적 안내'].map(x=>`<li>${tick}${x}</li>`).join('')}</ul><a href="/contact">맡기기 상담</a></article></div><p class="fee">월 이용료는 없습니다. 도메인(연 29,000원)은 필요할 때만 따로 고릅니다.</p></div></section></main></div>`
  DRAW.phones();DRAW.ids();DRAW.order();wire()
 }
 const type=(v,from)=>{W.industry=v;W.choice='';$$('[data-ask] input').forEach(x=>{if(x!==from)x.value=v});$$('[data-chip]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.chip===v.trim()));keep()}
 const goTo=k=>{const el=k==='top'?$('#trade'):$('#'+k);if(!el)return;const behavior=calm()?'auto':'smooth';if(k==='top'){scrollTo({top:0,behavior});el.focus({preventScroll:true})}else el.scrollIntoView({behavior})}
 function wire(){
  const R=$('.mk');
  R.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=f.elements.q.value.trim();if(!v){f.elements.q.focus();return toast('업종을 적어 주세요. 예: 부천에서 횟집 해요')}type(v,f.elements.q);see()})
  R.addEventListener('input',e=>{if(e.target.name==='q')type(e.target.value,e.target)})
  R.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;const d=b.dataset
   if(d.to)return goTo(d.to)
   if(d.chip){type(d.chip);$('#trade').focus({preventScroll:true});return}
   if(d.make)return make(d.make)
   if(d.cat!==undefined){cat=d.cat;open=false;DRAW.order();$(`[data-cat="${cat}"]`)?.focus({preventScroll:true});return}
   if(d.all!==undefined)return unfold()
   if(d.fold!==undefined)return fold()
   if(!owner)return
   if(d.peek!==undefined){peek=!peek;draw();return}
   if(d.undo&&undo[d.undo])return save(d.undo,copy(undo[d.undo]),true)
   if(d.phone)return pick('phones',+d.phone)
   if(d.hot)return pick('ids',+d.hot)
   if(d.mv){const id=b.closest('.dc').dataset.id,L=shown(),i=L.indexOf(id)+ +d.mv;if(i<0||i>=L.length)return;if(folded(L)&&i>=front())open=true;move(id,now.order.indexOf(L[i]));const el=$(`.dc[data-id="${CSS.escape(id)}"]`);$(`[data-mv="${d.mv}"]`,el)?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest'})}
  })
  R.addEventListener('change',e=>{
   const x=e.target
   if(x.dataset.name){const i=+x.dataset.name,v=phoneName(x.value);if(!v){x.value=now.phones[i].label;return toast('업종 이름을 적어 주세요.')}if(v===now.phones[i].label){x.value=v;return}const n=copy(now.phones);n[i].label=v;return save('phones',n)}
   if(x.closest('.mv')){const id=x.closest('.dc').dataset.id,v=parseInt(x.value,10);if(!(v>0))return DRAW.order();move(id,v-1);if(folded(shown())&&shown().indexOf(id)>=front())toast('뒤쪽으로 옮겼어요. ‘더 보기’를 누르면 보여요.')}
  })
  R.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&(e.target.dataset.name||e.target.closest('.mv input')))e.target.blur()})
  if(!owner)return
  let drag='';const off=()=>$$('.dc.over,.dc.drag').forEach(x=>x.classList.remove('over','drag'))
  R.addEventListener('dragstart',e=>{const c=e.target.closest?.('.dc');if(!admin()||!c)return;drag=c.dataset.id;c.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag)})
  R.addEventListener('dragover',e=>{const c=e.target.closest?.('.dc');if(!drag||!c)return;e.preventDefault();if(!c.classList.contains('over')){$$('.dc.over').forEach(x=>x.classList.remove('over'));if(c.dataset.id!==drag)c.classList.add('over')}})
  R.addEventListener('drop',e=>{const c=e.target.closest?.('.dc');if(!drag||!c)return;e.preventDefault();const id=drag,to=now.order.indexOf(c.dataset.id);drag='';off();if(c.dataset.id!==id)move(id,to)})
  R.addEventListener('dragend',()=>{drag='';off()})
 }
 draw();if(at)requestAnimationFrame(()=>$('#'+at)?.scrollIntoView())
}
