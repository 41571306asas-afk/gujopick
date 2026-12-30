// 견본의 주문·예약 단추를 결제 화면(/buy.html)에 잇는다. 견본 원본과 편집 묶음은 고치지 않고, 화면을 내보낼 때만 끼워 넣는다.
// 그래서 이미 만든 홈페이지도 다시 만들지 않고 결제를 쓸 수 있다. 자리가 바뀌면 shop/test.mjs 가 빌드를 멈춘다.
import {SPEC,spec,policy,goods} from './pay-offers.mjs'
import {autoWord} from './orig-auto.mjs'
const T=s=>'(?:\\$\\{\\$gp\\.t\\("[^"]+",\\s*["\']'+s+'["\']\\)\\}|'+s+')' // 원본 글자와 편집 묶음의 글자 자리를 함께 찾는다
const back='if(window.$gpPay?.stay('
const checked=ids=>'['+ids.map(id=>"document.getElementById('"+id+"').checked").join(',')+']'
const cart=(items,who)=>'if(window.$gpPay?.cart('+items+','+who+'))return;'
const send=(re,items,who='{}')=>[[re,m=>cart(items,who)+m]]
const bag=send(/SEND\(\{name:\$\('on'\)/,"[...bag].map(([i,n])=>[ITEMS[i].n,'',n,ITEMS[i].p,ITEMS[i].k])","{n:$('on').value,p:$('op').value,a:$('oa').value}")
const keepBag=[/function drawBag\(\)\{/,m=>m+"if(window.$gpPay)$gpPay.bag=[...bag].map(([i,n])=>[ITEMS[i].n,'',n,ITEMS[i].p,'']);",1] // 상품 화면으로 넘어갈 때 담아 둔 것을 함께 보낸다
const wear=[
 // 견본에 딸린 주문서를 건너뛰고 장바구니에서 바로 결제 화면으로 간다. 이름과 주소를 두 번 적지 않는다. 금액이 없는 상품이면 원래 주문서로 문의를 받는다.
 [/nav\('#\/order'\)/g,m=>'(window.$gpPay?.cart(cart.map(x=>[x.n,x.o,x.q,x.p,src(x.k)]),{})||'+m+')'],
 [/(O\.querySelector\('form'\)\.onsubmit=e=>\{e\.preventDefault\(\);)/,m=>m+"{const f=e.target,v=[...f.querySelectorAll('input')].map(x=>x.value.trim());if(window.$gpPay?.cart(cart.map(x=>[x.n,x.o,x.q,x.p,src(x.k)]),{n:v[0],p:v[1],a:v[2],m:f.querySelector('[name=py]:checked')?.dataset.m}))return;}"],
 [/(e\.preventDefault\(\);)nav\(a\.getAttribute\('href'\)\)/,(m,a)=>a+"const gpN=/^#\\/p\\/(\\d+)/.exec(a.getAttribute('href'));if(gpN&&I[gpN[1]]&&window.$gpPay?.item(I[gpN[1]].n))return;nav(a.getAttribute('href'))",1],
 [/const cnt=\(\)=>\{/,m=>m+"if(window.$gpPay)$gpPay.bag=cart.map(x=>[x.n,x.o,x.q,x.p,'']);",1],
 [/open:n=>nav\('#\/p\/'\+n\)/,()=>"open:n=>window.$gpPay?.item(I[n]?.n)||nav('#/p/'+n)",1],
 [/(\|\|!cart\.length\?0:)3000/,(m,a)=>a+'(window.$gpPay?.fee??3000)'],
 [new RegExp('<h3>'+T('주문 상품')+'</h3>'),m=>"${window.$gpPay?$gpPay.ways():''}"+m,1],
 [new RegExp('<button class="cta">\\$\\{\\$gp\\.t\\("j\\d+","주문 문의 보내기"\\)\\}</button>'),()=>'<button class="cta">${window.$gpPay?$gpPay.btn(sum()+fee()):$gp.t("pay","주문 문의 보내기")}</button>',1],
 [/<label style="display:flex;gap:10px;align-items:center;margin:14px 0"><input type="checkbox" required/,()=>'<label style="display:${window.$gpPay?"none":"flex"};gap:10px;align-items:center;margin:14px 0"><input type="checkbox" ${window.$gpPay?"":"required"}',1]
]
const roomOnly=(at,n)=>[[/SEND\(\{name:\$\('nm'\)/,m=>back+"{r:(ROOM["+at+"]||ROOM[0]).n,a:'',b:"+n+",o:[],n:$('nm').value,p:$('ph').value,m:$('mm').value,rooms:ROOM.map(r=>[r.n,r.p])}))return;"+m]]
const HOOK={
 curtain:roomOnly('at',1),keyrack:roomOnly('at',1),lightup:roomOnly('pick','nights'),
 table:[...bag,keepBag],grocer:[...bag,keepBag],closet:[...bag,keepBag],scene:[...bag,keepBag],fashion:wear,'wear-hood':wear,'wear-knit':wear,'wear-tailor':wear,'wear-used':wear,'wear-denim':wear,
 flower:send(/SEND\(\{name:\$\('nm'\)/,"made===null?[...(BASE.p?[[BASE.n,'',1,BASE.p,'']]:[]),...FLOWERS.map((f,i)=>[f.n,'',picked.filter(x=>x===i).length,f.p,f.k]).filter(x=>x[2])]:[[MADE[made].n,'',1,MADE[made].p,MADE[made].k]]","{n:$('nm').value,p:$('ph').value,w:$('when').textContent,c:$('note').value,how:way()?'ship':'pickup'}"),
 engrave:send(/SEND\(\{name:\$\('who'\)/,"[[ITEMS[now].n,'새길 말 '+word()+', '+FONTS[font].n,+$('qn').value,ITEMS[now].p,ITEMS[now].k]]","{n:$('who').value,p:$('tel').value}"),
 classes:send(/SEND\(\{name:\$\('nm'\)/,"[[ITEMS[open_].n,'',1,ITEMS[open_].p,ITEMS[open_].k]]","{n:$('nm').value,p:$('ph').value}"),
 night:send(/SEND\(\{name:\$\('nm'\)/,"[...pick].map(i=>[ITEMS[i].n,'',1,ITEMS[i].p,ITEMS[i].k])","{n:$('nm').value,p:$('ph').value}"),
 'pension-01':[[/if\(!name\|\|phone\./,m=>back+"{r:res.room.name,a:ci.value,b:co.value,g:res.guests,o:$$('.opt').map(function(x){return x.checked}),n:name,p:phone,won:res.total}))return;"+m]],
 'pension-02':[[/m\.textContent=u\.r\.name/,m=>back+"{r:u.r.name,a:state.checkin,b:state.checkout,g:+state.guests,o:OPTIONS.map(function(o){return !!state.options[o.id]}),won:u.total}))return;"+m]],
 'pension-03':[[/getElementById\('sumTotal'\)\.textContent==='—'\)\{[^}]*return;\}/,m=>m+back+"{r:ROOMS[+roomSel.value].name,a:checkin.value,b:checkout.value,g:guests,o:"+checked(['optBreakfast','optBbq','optTea'])+",won:document.getElementById('sumTotal').textContent}))return;"]],
 'pension-04':[[/if\(total==='—'\)\{[^}]*return;\}/,m=>m+back+"{r:ROOMS[state.room].name,a:checkin.value,b:+nightsSel.value,o:Object.keys(OPTS).map(function(k){return !!state.opts[k]}),won:total}))return;"]],
 'pension-05':[[/msg\.dataset\.done = "1";/,m=>back+"{r:state.room.name,a:$(\"checkin\").value,b:$(\"checkout\").value,g:result.people,o:[...document.querySelectorAll('.opt-check')].map(x=>x.checked),won:result.total}))return;"+m]],
 'pension-06':[[/showMsg\((?:\$gp\.solo\()?"<b>" \+ room\.name/,m=>back+"{r:room.name,a:$(\"bbIn\").value,b:$(\"bbOut\").value,g:guests,o:[],won:total}))return;"+m]],
 'pension-07':[[/done\.textContent=(?:\$gp\.solo\()?r\.room\.name/,m=>back+"{r:r.room.name,a:ci.value,b:co.value,g:r.guests,o:extras.map(function(x){return x.checked}),won:r.total}))return;"+m]],
 'pension-08':[[/done\.innerHTML="<b>/,m=>back+"{r:r.room.name,a:ci.value,b:co.value,g:r.guests,o:extras.map(function(x){return x.checked}),won:r.total}))return;"+m]],
 'pension-09':[[/msg\.textContent = r\.room\.name/,m=>back+"{r:r.room.name,a:inEl.value,b:outEl.value,g:guests,o:"+checked(['optBreakfast','optBbq','optPool'])+",won:r.total}))return;"+m]],
 'pension-10':[[/msg\.textContent = r\.room\.name/,m=>back+"{r:r.room.name,a:inEl.value,b:outEl.value,g:guests,o:"+checked(['optBreakfast','optChef','optSpa','optLate'])+",won:r.total}))return;"+m]],
 stay:[[/\$\('send'\)\.onclick=\(\)=>\{/,m=>m+back+"{r:'',a:new Date(pick),b:1,o:[],won:won(new Date(pick))}))return;"]]
}
// 화면에 그려진 뒤 손보는 곳. btn: [단추, 금액이 적힌 곳], card: 이용권 카드마다 결제 단추를 붙인다.
const VIEW={
 table:{skip:'#of .two:has(#on),#of #oa',btn:['#of [type=submit]','#cs']},grocer:{skip:'#of .two:has(#on),#of #oa',btn:['#of [type=submit]','#cs']},closet:{skip:'#of .two:has(#on),#of #oa',btn:['#of [type=submit]','#cs']},scene:{skip:'#of .two:has(#on),#of #oa',btn:['#of [type=submit]','#cs']},
 flower:{skip:'.row.two:has(#nm)',btn:['#form [type=submit]','#sum']},engrave:{skip:'.row.two:has(#who)',btn:['#form [type=submit]','#st']},classes:{skip:'#df .two:has(#nm)',btn:['#db','#db']},night:{skip:'#tf .two:has(#nm)',btn:['#tf [type=submit]','#ts']},
 ember:{card:'#pg>div'},plates:{card:'#pg>div'},reps:{card:'#pg>div'},onair:{card:'#pg>div'},floors:{card:'#pg>div',term:'#sw [aria-pressed=true]'},
 ...Object.fromEntries(Object.entries({'pension-01':'#bookForm [type=submit]','pension-02':'#reserveBtn,#mBtn','pension-03':'#calcForm [type=submit]','pension-04':'#bookBtn','pension-05':'#reserveBtn','pension-06':'#bbBtn','pension-07':'#bookForm [type=submit]','pension-08':'#bookForm [type=submit]','pension-09':'#bookSubmit','pension-10':'#sheetSubmit',stay:'#send',curtain:'#tf [type=submit]',keyrack:'#tf [type=submit]',lightup:'#tf [type=submit]'}).map(([k,go])=>[k,{go,...(k==='pension-01'?{skip:'.field:has(#guestName),.field:has(#guestPhone)'}:/^#tf/.test(go)?{skip:'#tf .fld'}:{})}]))
}
// 업종을 바꾸면 '문의' 말로 바뀌는 자리. 결제를 켜면 견본에 있던 주문 말로 되돌린다.
const WORDS=new Set(['장바구니','장바구니,','주문하기','받는 주소','더 담으면 배송비가 없어요','배송비 없이 보내 드려요','주문','배송비','더 담으면 무료 배송','무료 배송이 적용됐어요','무료','바로 구매','부터 무료 배송','부터 무료 배송이고,','그 아래 금액은 배송비 3,000원이 붙습니다.','주문서','주문 상품','상품 금액','결제 금액','받는 분','이대로\n새겨 주세요','묶음 할인','% 할인','묶어서 신청하기','수강 신청하기'])
const SHOWN='#sh-k .sh-sm p:not(.t),#sh-o .sh-sm p:not(.t){display:flex!important}#sh-k .sh-sm small{display:block!important}#sh-k .sh-sm .sh-ba{display:block!important}#sh-gd dl>div:nth-child(2){display:block!important}'
// 누르면 상품 화면으로 가는 곳: [상품 칸, 그대로 둘 단추]
const OPEN={table:['.it,#ol button','.pl'],grocer:['.it,.dc','button'],closet:['#gd .it,#ln button',''],scene:['#gd .it','.go'],engrave:['#g6 button',''],flower:['#gr button','']}
export const hooked=id=>Object.hasOwn(HOOK,id)||Object.hasOwn(VIEW,id)
export function tieIn(html,id){
 const miss=[]
 html=html.replace(/<h3>결제<\/h3><div class="py">\$\{\['신용카드'[\s\S]*?\.join\(''\)\}<\/div>/,'') // 견본 원본의 결제 수단은 실제로 받는 것으로 바꾼다
 for(const [re,to,soft] of HOOK[id]||[]){if(!re.test(html)){if(!soft)miss.push(String(re));continue}html=html.replace(re,to)}
 return {html,miss}
}
// 결제를 켠 홈페이지의 문서와 화면 값. 결제하지 않는 홈페이지면 null 이다.
export function payFor(tpl,doc,pack,o){
 const P=policy(tpl,doc,pack);if(!P.on)return null
 const S=spec(tpl,doc),orig=doc.kind==='orig',id=orig?tpl.id:''
 let d=doc
 if(orig&&P.type==='cart'){
  d={...doc,n:{...doc.n},t:{...doc.t}}
  if(P.keys.fee)d.n[P.keys.fee]=P.ship?P.fee:0;if(P.keys.free)d.n[P.keys.free]=P.ship&&P.fee?P.free||1e9:0
 }
 if(orig&&(P.type!=='cart'||P.ship)){if(d===doc)d={...doc,t:{...doc.t}};for(const [k,s] of Object.entries(tpl.t))if(WORDS.has(String(s.v).trim())&&(doc.t[k]===undefined||autoWord(tpl,pack,doc.ind?.label,k)?.includes(doc.t[k])))delete d.t[k]}
 const mall=P.type==='cart',css=(VIEW[id]?.skip?VIEW[id].skip+'{display:none!important}':'')+(!orig||P.type!=='cart'?'':(P.ship&&/^(fashion|wear-)/.test(id)&&doc.auto?SHOWN:'')+(P.ship&&P.fee&&P.free?'':'#sh-k .sh-sm small,#sh-k .sh-sm .sh-ba,#sh-gd dl>div:nth-child(2),#fr{display:none!important}')),boot={...o,type:P.type,fee:P.ship?P.fee:0,free:P.ship?P.free:0,ship:P.ship,...(VIEW[id]||{}),...(S.block?{shelf:shelf(doc)}:{}),...(mall?{mall:orig?OPEN[id]||['','']:['.goods>li,.items li','[data-gp-buy],a.ask'],names:(orig?goods(tpl,doc).filter(x=>!x.part&&!x.base).map(x=>x.n):doc.data.items.map(x=>String(x.name||''))).filter((n,i,a)=>n&&a.indexOf(n)===i).slice(0,200)}:{}),...(orig?{tpl:id}:{})}
 // tie: 견본 코드에 끼워 넣기, head: 견본 코드보다 먼저 도는 결제 연결
 const fix=x=>orig?tieIn(P.ship&&P.fee&&P.fee!==3000?x.replaceAll('배송비 3,000원','배송비 '+P.fee.toLocaleString('ko-KR')+'원'):x,id).html:x
 return {doc:d,policy:P,tie:fix,head:nonce=>(css?'<style>'+css+'</style>':'')+payScript(boot,nonce)}
}
const shelf=doc=>doc.data.items.map((x,i)=>({i,n:x.name,p:x.price,g:x.grades||''}))
// 화면 안에서 도는 코드. window.$gpPay 를 만들고, 견본의 장바구니가 부르면 결제 화면으로 넘긴다.
export function payBoot(P){
 const w=window,d=document,won=n=>Number(n).toLocaleString('ko-KR')+'원',num=v=>Number(String(v??'').replace(/[^\d]/g,''))||0,trim=v=>String(v??'').replace(/[\u200b\u00ad]/g,'').replace(/\s+/g,' ').trim()
 const iso=v=>v instanceof Date?[v.getFullYear(),String(v.getMonth()+1).padStart(2,'0'),String(v.getDate()).padStart(2,'0')].join('-'):String(v||'')
 const b64=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 let tip;const say=t=>{if(!tip){tip=d.createElement('div');tip.setAttribute('role','status');tip.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;max-width:min(88vw,420px);padding:14px 20px;border-radius:14px;background:#191f28;color:#fff;font:600 15px/1.5 Pretendard,system-ui,sans-serif;text-align:center';d.body.append(tip)}tip.textContent=t;tip.hidden=false;clearTimeout(tip.t);tip.t=setTimeout(()=>tip.hidden=true,3200)}
 // 화면에서 고른 내용은 주소의 # 뒤에만 싣는다. # 뒤는 서버로 전송되지 않고, 결제 화면은 열리자마자 주소에서 지운다.
 const go=o=>{
  if(P.edit){say('편집 화면에서는 결제 화면이 열리지 않습니다. 미리보기나 공개한 주소에서 확인해 주세요.');return true}
  const to=(P.base||location.origin)+'/buy.html#'+b64({k:P.key||'',shop:P.shop||'',...(P.demo?{demo:1,back:location.protocol==='about:'?'':location.href.split('#')[0],fee:P.fee,free:P.free,ship:P.ship}:{}),...o})
  if(P.frame){parent.postMessage({gpPreview:'buy',to},'*');return true}
  location.assign(to);return true
 }
 const pic=k=>typeof k==='string'&&!/^data:/.test(k)?k.length<400?new URL(k,/^about:/.test(d.baseURI)?P.base||location.origin:d.baseURI).href:'':''
 const G=w.$gpPay={
  fee:P.fee,
  cart(rows,who={}){
   const g=(rows||[]).map(r=>[trim(r[0]),trim(r[1]),Number(r[2])||0,num(r[3]),...(P.demo?[pic(r[4])]:[])]).filter(r=>r[2]>0)
   if(!g.length||g.some(r=>!r[3]))return false // 금액이 정해지지 않은 상품은 원래대로 문의로 보낸다
   const {n,p,a,w:when,c,how,m}=who;const seen=P.demo&&P.btn?num(d.querySelector(P.btn[1])?.textContent):0;return go({g,...(seen?{won:seen}:{}),...(how?{how}:{}),...(m?{m}:{}),b:Object.fromEntries(Object.entries({n,p,a,w:when,c}).map(([k,v])=>[k,trim(v).slice(0,150)]).filter(x=>x[1]))})
  },
  stay(o){
   if(o.a===''&&o.rooms){ // 날짜는 결제 화면에서 고른다
    const L=o.rooms.map(r=>[trim(r[0]),num(r[1])]).filter(r=>r[0]&&r[1]);if(!L.some(r=>r[0]===trim(o.r)))return false
    return go({s:{r:trim(o.r),a:'',n:Number(o.b)||1,g:0,o:[]},rooms:L,b:Object.fromEntries([['n',o.n],['p',o.p],['w',trim(o.m).slice(0,250)]].filter(x=>x[1]))})
   }
   const a=iso(o.a);let b=o.b;if(typeof b==='number'){const x=new Date(a+'T12:00:00');x.setDate(x.getDate()+b);b=iso(x)}
   if(!/^\d{4}-\d\d-\d\d$/.test(a))return false
   return go({s:{r:trim(o.r),a,b:iso(b),g:Number(o.g)||0,o:(o.o||[]).flatMap((v,i)=>v?[i]:[])},...(P.demo?{won:num(o.won)}:{}),b:Object.fromEntries([['n',o.n],['p',o.p]].filter(x=>x[1]))})
  },
  // 상품 화면 열기. 편집 화면에서는 디자인에 있던 상세 창을 그대로 쓴다
  item(n,q){
   n=trim(n);if(P.edit||!P.mall||!n)return false;if(P.demo&&!P.tpl)return false
   const slug=n.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,60)||'item',L=(G.bag||[]).filter(r=>r[2]>0).slice(0,30),to=(P.base||location.origin)+'/mall/'+(P.demo?'sample-'+P.tpl:P.key)+'/'+(q==='cart'?'cart':encodeURIComponent(slug))+(P.demo||L.length?'#'+b64({...(P.demo?{shop:P.shop||'',back:location.protocol==='about:'?'':location.href.split('#')[0],...(q==='cart'?{}:{n,...(q||{})})}:{}),...(L.length?{bag:L}:{})}):'')
   if(P.frame){parent.postMessage({gpPreview:'buy',to},'*');return true}location.assign(to);return true
  },
  btn:n=>won(n)+' 결제하기',
  ways:()=>'<h3>결제</h3><div class="py">'+[['card','신용카드'],['kakao','카카오페이'],['naver','네이버페이']].map(([k,t],i)=>'<label><input type="radio" name="py" data-m="'+k+'"'+(i?'':' checked')+'>'+t+'</label>').join('')+'</div>',
  say
 }
 const ready=()=>{
  // 이름, 연락처, 주소는 결제 화면에서 한 번만 받는다. 가린 칸이 비어 있어도 넘어가게 필수 표시를 뗀다.
  if(P.skip)for(const x of d.querySelectorAll(P.skip))for(const e of [x,...x.querySelectorAll('input,textarea')])e.required=false
  if(P.btn){const b=d.querySelector(P.btn[0]),s=d.querySelector(P.btn[1]);if(b&&s){const set=()=>{const n=num(s.textContent),t=n?won(n)+' 결제하기':'결제하기';if(b.textContent!==t)b.textContent=t};set();new MutationObserver(set).observe(s,{childList:true,characterData:true,subtree:true})}}
  if(P.go)for(const b of d.querySelectorAll(P.go)){const set=()=>{if(b.textContent!=='예약하고 결제하기')b.textContent='예약하고 결제하기'};set();new MutationObserver(set).observe(b,{childList:true,characterData:true,subtree:true})}
  if(P.edit)return
  // 이 화면에서 담은 것이 없으면 장바구니 단추는 상품 화면의 장바구니로 간다
  if(P.mall&&(!P.demo||P.tpl))d.addEventListener('click',e=>{const c=e.target.closest?.('[data-cart],#sh-bb');if(!c||(G.bag||[]).length||!G.bag&&!P.tpl)return;if(G.item('장바구니','cart')){e.preventDefault();e.stopImmediatePropagation()}},true)
  if(P.mall?.[0]){ // 상품 칸을 누르면 상품 화면으로 간다. 담기 단추는 그대로 둔다
   const L=[...(P.names||[])].map(trim).sort((a,b)=>b.length-a.length),nameIn=c=>{const t=trim([c.textContent,c.getAttribute('aria-label'),...[...c.querySelectorAll('img')].map(i=>i.alt)].join(' '));return L.find(n=>t.includes(n))}
   d.addEventListener('click',e=>{const c=e.target.closest?.(P.mall[0]);if(!c||P.mall[1]&&e.target.closest(P.mall[1]))return;const n=nameIn(c);if(!n)return;const p=/([\d,]{3,})\s*원/.exec(trim((c.querySelector('.pr span,.pc,h3 span')||c).textContent)),i=c.querySelector('img');if(G.item(n,P.demo?{...(p?{p:num(p[1])}:{}),...(i&&/^https?:/.test(i.src)&&i.src.length<400&&!P.same?{k:i.src}:{})}:null)){e.preventDefault();e.stopImmediatePropagation()}},true)
   const st=d.createElement('style');st.textContent=P.mall[0].split(',').join(',')+'{cursor:pointer}';d.head.append(st)
  }
  if(P.pick?.length){const f=G.cart;G.cart=(rows,who)=>{const r=(rows||[]).find(r=>!trim(r[1])&&P.pick.includes(trim(r[0]))&&Number(r[2])>0);if(r){say('‘'+trim(r[0])+'’은(는) 옵션을 먼저 골라 주세요.');setTimeout(()=>G.item(r[0]),900);return true}return f(rows,who)}}
  if(P.card){const deck=()=>{for(const c of d.querySelectorAll(P.card)){if(c.querySelector('[data-gp-buy]'))continue;const n=c.querySelector('h3'),p=c.querySelector('b');if(!n||!num(p?.textContent))continue
    const b=d.createElement('button'),near=d.querySelector('.cta');b.type='button';b.dataset.gpBuy='';b.className=near?'cta':'';{const t=P.term&&d.querySelector(P.term),m=t?Math.max(1,parseInt(t.textContent)||1):1;b.textContent=(m>1?trim(t.textContent)+' '+won(num(p.textContent)*m)+' ':'')+'결제하기'}b.style.cssText='margin-top:16px;width:100%;grid-column:1/-1;justify-self:stretch;cursor:pointer'
    b.onclick=()=>{const t=P.term&&d.querySelector(P.term),o=trim(t?.textContent),m=t?Math.max(1,parseInt(o)||1):1;G.cart([[n.textContent,o,1,num(p.textContent)*m,'']])||say('금액이 정해지지 않은 이용권입니다. 문의해 주세요.')};c.append(b)}};deck();const box=d.querySelector(P.card.split('>')[0]);if(box)new MutationObserver(deck).observe(box,{childList:true})}
  if(P.shelf)shelf()
 }
 // 기본 디자인의 상품 목록: 카드마다 담기와 구매 단추를 붙이고 작은 장바구니를 띄운다
 function shelf(){
  const price=t=>/^\s*₩?\s*[\d,]+\s*원?\s*$/.test(String(t||''))?num(t):0
  const items=P.shelf.map(x=>({n:trim(x.n),p:price(x.p),o:x.g.split('\n').map(l=>/^(.+?)\s*[::]\s*(.+)$/.exec(l.trim())||/^(.+?)\s+([\d,.]+\s*원)$/.exec(l.trim())).filter(Boolean).map(m=>[trim(m[1]),price(m[2])]).filter(x=>x[1])})).filter(x=>x.n&&(x.p||x.o.length))
  if(!items.length)return
  const bag=[],host=d.createElement('div');host.style.cssText='position:static';d.body.append(host);const r=host.attachShadow({mode:'open'}),css=k=>getComputedStyle(d.body).getPropertyValue(k).trim(),tone=css('--accent')||'#2563eb',ink=css('--on')||'#fff'
  r.innerHTML='<style>:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}.f,dialog{font:16px/1.5 "Pretendard Variable",Pretendard,system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;color:#191f28;word-break:keep-all}.f{position:fixed;left:16px;bottom:92px;z-index:2147482000;display:flex;gap:8px;align-items:center;border:0;border-radius:999px;padding:15px 22px;background:#191f28;color:#fff;font-weight:700;cursor:pointer;box-shadow:0 12px 32px #0004}dialog{border:0;padding:0;margin:0 0 0 auto;width:min(100vw,440px);max-width:none;height:100dvh;max-height:none;background:#fff}dialog.pick{margin:auto;height:auto;max-height:88dvh;border-radius:22px;width:min(92vw,420px)}dialog::backdrop{background:#0008}.in{display:flex;flex-direction:column;height:100%;padding:24px}h2{margin:0 0 16px;font-size:22px;letter-spacing:-.03em;display:flex;justify-content:space-between;align-items:center}h2 button{border:0;background:none;font-size:22px;width:44px;height:44px;cursor:pointer;color:inherit}ul{list-style:none;margin:0;padding:0;overflow:auto;flex:1}li{display:grid;grid-template-columns:1fr auto;gap:6px 12px;padding:16px 0;border-top:1px solid #edf0f3}li small{color:#5c6573;display:block}.q{display:inline-flex;align-items:center;gap:4px}.q button{width:40px;height:40px;border:1px solid #d9dee5;border-radius:10px;background:#fff;font:inherit;cursor:pointer}.q b{min-width:28px;text-align:center}.s{display:flex;justify-content:space-between;padding:6px 0}.s.t{font-size:20px;font-weight:800;padding:12px 0 16px}.go{display:block;width:100%;border:0;border-radius:14px;min-height:56px;background:'+tone+';color:'+ink+';font:inherit;font-size:17px;font-weight:700;cursor:pointer}.o{display:grid;gap:8px;margin:0 0 6px}.o button{display:flex;justify-content:space-between;gap:12px;border:1px solid #d9dee5;border-radius:12px;padding:14px 16px;background:#fff;font:inherit;cursor:pointer;text-align:left}.o button:hover{border-color:#191f28}:focus-visible{outline:3px solid #8db4ff;outline-offset:2px}</style><button class="f" hidden></button><dialog class="bag"><div class="in"><h2>장바구니<button aria-label="닫기" data-x>✕</button></h2><ul></ul><div class="sum"></div><button class="go"></button></div></dialog><dialog class="pick"><div class="in"><h2><span></span><button aria-label="닫기" data-x>✕</button></h2><div class="o"></div></div></dialog>'
  const f=r.querySelector('.f'),B=r.querySelector('.bag'),K=r.querySelector('.pick'),sum=()=>bag.reduce((n,x)=>n+x.p*x.q,0),fee=()=>!P.ship||P.free&&sum()>=P.free?0:P.fee
  r.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());for(const g of [B,K])g.onclick=e=>{if(e.target===g)g.close()}
  const draw=()=>{f.hidden=!bag.length;f.textContent='장바구니 '+bag.reduce((n,x)=>n+x.q,0)+'개, '+won(sum());const u=r.querySelector('ul');u.replaceChildren(...bag.map((x,i)=>{const l=d.createElement('li');l.innerHTML='<div><b></b><small></small></div><strong></strong><div class="q"><button aria-label="하나 빼기">−</button><b></b><button aria-label="하나 더">+</button></div>';l.querySelector('b').textContent=x.n;l.querySelector('small').textContent=x.o;l.querySelector('strong').textContent=won(x.p*x.q);l.querySelector('.q b').textContent=x.q;const [a,b]=l.querySelectorAll('.q button');a.onclick=()=>{if(--x.q<1)bag.splice(i,1);draw();if(!bag.length)B.close()};b.onclick=()=>{if(x.q<99)x.q++;draw()};return l}));r.querySelector('.sum').innerHTML='<div class="s"><span>상품 금액</span><span>'+won(sum())+'</span></div>'+(P.ship?'<div class="s"><span>배송비</span><span>'+(fee()?won(fee()):'무료')+'</span></div>':'')+'<div class="s t"><span>합계</span><span>'+won(sum()+fee())+'</span></div>';r.querySelector('.go').textContent=won(sum()+fee())+' 결제하기'}
  r.querySelector('.go').onclick=()=>G.cart(bag.map(x=>[x.n,x.o,x.q,x.p,'']))
  const put=(x,o,p,now)=>{if(now)return G.cart([[x.n,o,1,p,'']]);const s=bag.find(y=>y.n===x.n&&y.o===o);if(s)s.q++;else bag.push({n:x.n,o,p,q:1});draw();B.showModal()}
  const take=(x,now)=>{if(!x.o.length)return put(x,'',x.p,now);K.querySelector('h2 span').textContent=x.n;K.querySelector('.o').replaceChildren(...x.o.map(([o,p])=>{const b=d.createElement('button');b.innerHTML='<span></span><b></b>';b.firstChild.textContent=o;b.lastChild.textContent=won(p);b.onclick=()=>{K.close();put(x,o,p,now)};return b}));K.showModal()}
  for(const li of d.querySelectorAll('.goods>li,.items li')){
   const h=li.querySelector('h3,.gr-n b,.gr-n strong,strong,b'),x=h&&items.find(x=>x.n===trim(h.textContent))||items.find(x=>[...li.querySelectorAll('h3,b,strong,span,p')].some(e=>trim(e.textContent)===x.n));if(!x||li.querySelector('[data-gp-buy]'))continue
   const box=d.createElement('div');box.dataset.gpBuy='';box.style.cssText='position:relative;z-index:3;display:flex;flex-wrap:wrap;gap:8px;margin-top:12px'
   for(const [t,now] of [['담기',0],['바로 구매',1]]){const b=d.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',x.n+' '+t);b.style.cssText='flex:1 1 84px;min-height:46px;padding:10px 12px;border-radius:12px;font-weight:700;font-size:15px;line-height:1.2;font-family:inherit;cursor:pointer;'+(now?'border:0;background:'+tone+';color:'+ink+'':'border:1px solid #cfd6df;background:#fff;color:#191f28');b.onclick=e=>{e.preventDefault();e.stopPropagation();take(x,now)};box.append(b)}
   ;(li.querySelector('.g-in')||li).append(box);li.querySelector('a.ask')?.remove()
  }
  // 상품 사진 없이 가격표만 있는 디자인: 줄마다 담기 단추 하나
  for(const li of d.querySelectorAll('.lines>div')){
   const x=items.find(x=>x.n===trim(li.querySelector('dt')?.textContent)),dd=li.querySelector('dd');if(!x||!dd||li.querySelector('[data-gp-buy]'))continue
   const box=d.createElement('span'),b=d.createElement('button');box.dataset.gpBuy='';box.style.cssText='display:inline-block;margin-left:14px;vertical-align:middle';b.type='button';b.textContent='담기';b.setAttribute('aria-label',x.n+' 담기');b.style.cssText='min-height:44px;padding:8px 18px;border:0;border-radius:12px;background:'+tone+';color:'+ink+';font-size:15px;font-weight:700;line-height:1.2;font-family:inherit;cursor:pointer';b.onclick=()=>take(x,0);box.append(b);dd.append(box)
  }
  draw()
 }
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',()=>setTimeout(ready,0));else setTimeout(ready,0)
}
export const payScript=(boot,nonce='')=>`<script${nonce?` nonce="${nonce}"`:''}>(${payBoot.toString().replace(/<\//g,'<\\/')})(${JSON.stringify(boot).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'')})</script>`
export {SPEC}
