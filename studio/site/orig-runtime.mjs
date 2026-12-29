// 게시 화면과 편집 화면 맨 앞에서 실행된다. 견본의 원래 코드가 부르는 $gp 함수와 공용 문의 창을 만든다.
export function boot(D){
 const w=window,d=document,T=D.t,L=D.l,R={}
 // 격리된 화면에는 브라우저 저장소가 없다. 견본 코드가 멈추지 않도록 메모리로 대신한다.
 for(const k of ['localStorage','sessionStorage']){let ok=true;try{w[k].length}catch{ok=false}if(!ok){const m=new Map();Object.defineProperty(w,k,{configurable:true,value:{getItem:x=>m.has(String(x))?m.get(String(x)):null,setItem:(x,v)=>void m.set(String(x),String(v)),removeItem:x=>void m.delete(String(x)),clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}}
 for(const k of ['pushState','replaceState']){const f=history[k].bind(history);history[k]=(...a)=>{try{f(...a)}catch{}}}
 if(D.calm){const m=w.matchMedia.bind(w);w.matchMedia=q=>/reduced-motion/.test(q)?{matches:/reduce\)/.test(q),media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:m(q)}
 let last=0,box=null,from=null;const who={}
 for(const e of ['click','submit','keydown'])w.addEventListener(e,x=>{if(x.isTrusted||D.test){last=Date.now();const p=x.composedPath?.()[0];if(p!==box)from=p}},true)
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 // 고친 줄을 원본 줄 위에 얹는다. 함수처럼 고칠 수 없는 칸은 원본을 그대로 쓴다.
 const over=(v,b)=>Array.isArray(v)?v.length&&typeof v[0]==='object'?v.map(x=>put(x,(b||[])[x.$]??(b||[])[0])):v:v&&typeof v==='object'?put(v,b):v
 const put=(r,b)=>{
  if(typeof b==='string'||typeof b==='number')return has(r,'0')?r[0]:b
  if(Array.isArray(b)){const o=b.map((v,i)=>has(r,i)?over(r[i],v):v);if(has(r,'$'))Object.defineProperty(o,'$',{value:r.$});if(r.$pic)Object.defineProperty(o,'$pic',{value:r.$pic});return o}
  const o={...b};for(const k in r)if(k[0]!=='$'&&!/^G\d+\./.test(k))o[k]=over(r[k],b?.[k]);if(r.$c&&typeof b?.id==='string')o.id=b.id+'-'+r.$c;Object.defineProperty(o,'$',{value:r.$});if(r.$pic)Object.defineProperty(o,'$pic',{value:r.$pic});return o
 }
 const gp=w.$gp={D,on:{},seen:new Set(),
  t(k,o){gp.seen.add(k);const v=has(T,k)?T[k]:o;if(D.ask[k]&&Date.now()-last<5000)watch();return v},
  l(k,o){gp.seen.add(k);if(!Array.isArray(o)){const K=Object.keys(o);return has(L,k)?Object.fromEntries(L[k].map(r=>[r.$key,put(r,o[K[r.$]]??o[K[0]])])):o}return R[k]=has(L,k)?L[k].map((r,i)=>put(r,o[r.$]??o[0])):o.map((x,i)=>{if(x&&typeof x==='object'&&!has(x,'$'))try{Object.defineProperty(x,'$',{value:i,configurable:true})}catch{}return x})},
  n(k,o){gp.seen.add(k);return has(D.n,k)?D.n[k]:o},
  c(k,o){gp.seen.add(k);return D.c?.[k]||o},
  i(k,o){gp.seen.add(k);return D.i[k]||o},
  // 사진이 줄 번호로 정해지는 목록: 순서를 바꿔도 원래 사진을 따라가고, 고객 사진이 있으면 그것을 쓴다.
  at(k,i,f){const r=R[k]?.[i];return r?.$pic||f(r?.$??i)},
  // 줄 번호로 적힌 순서표를 지금 목록에 맞춘다. 없어진 줄은 빼고 새 줄은 뒤에 붙인다.
  turn(k,o){const r=R[k];if(!r||!has(L,k))return o;const at=[];for(const n of o){const i=r.findIndex((x,i)=>x.$===n&&!at.includes(i));if(i>=0)at.push(i)}r.forEach((_,i)=>{if(!at.includes(i))at.push(i)});return at},
  closedKey:k=>gp.closed(new Date(...String(k).split('-').map(Number))),
  closed(v){const s=[v.getFullYear(),v.getMonth()+1,v.getDate()].map(x=>String(x).padStart(2,'0')).join('-');return (L.CLOSED||[]).some(r=>r[0]===s)},
  // 카드 순서와 수를 목록에 맞춘다. 견본 스크립트가 카드를 찾기 전에 한 번만 실행된다.
  sync(){
   for(const [u,v] of Object.entries(D.u||{})){const b=d.querySelector(`[data-gpu="${u}"]`),k=b&&[...b.children];if(!k?.length)continue;for(let i=0;i<Math.max(v.length,k.length);i++){let e=k[i];if(i>=v.length){e.remove();continue}if(!e){e=k[0].cloneNode(true);b.append(e)}write(e,v[i])}}
   for(const g of D.g||[]){
    const card={};for(const e of d.querySelectorAll(`[data-gpr^="${g.id}."]`))card[e.dataset.gpr.split('.')[1]]=e
    const first=card[0];if(!first)continue;const mark=d.createComment('');first.before(mark);const base={};for(const k in card)base[k]=card[k].cloneNode(true)
    const list=g.rows.map((r,i)=>{
     let e=card[r.$];if(r.c){e=base[r.$].cloneNode(true);fresh(e,i);for(const [t,k,v] of r.v)t==='t'?paint(e,k,v):t==='i'?e.querySelectorAll(`[data-gpi="${k}"]`).forEach(x=>{x.src=v;x.removeAttribute('srcset')}):t==='n'?e.querySelectorAll(`[data-gpn="${k}"]`).forEach(x=>{for(const a of x.attributes)if(/^\d{4,7}$/.test(a.value))a.value=v}):(()=>{const b=e.querySelector(`[data-gpu="${k}"]`)||e,q=b&&[...b.children];if(q?.length){for(let i=0;i<Math.max(v.length,q.length);i++){let x=q[i];if(i>=v.length){x.remove();continue}if(!x){x=q[0].cloneNode(true);b.append(x)}write(x,v[i])}}})()}
     for(const [a,k] of g.attrs)for(const x of [e,...e.querySelectorAll('['+a+']')])if(x.hasAttribute(a)&&x.getAttribute(a)===String(k==='0'?r.$:k==='1'?r.$+1:r.o))x.setAttribute('data-gpnew',a+'|'+(k==='0'?i:k==='1'?i+1:r.k))
     for(const [s,k,n] of g.q||[])if(s===r.$)paint(e,k,String(i+1).padStart(n,'0'))
     return e})
    for(const k in card)card[k].remove();for(const e of list){mark.before(e);for(const x of [e,...e.querySelectorAll('[data-gpnew]')])if(x.dataset.gpnew){const [a,v]=x.dataset.gpnew.split('|');x.setAttribute(a,v);delete x.dataset.gpnew}}mark.remove()
   }
   // 화면 글자를 따라가야 하는 숨은 이름표(사진 제목, 옵션 이름)를 새 글자에 맞춘다.
   for(const [q,a,from] of D.at||[])for(const e of d.querySelectorAll(q)){let v=from;if(from[0]!=='='){const b=from[0]==='^'?e.closest('label')?.querySelector(from.slice(1)):from==='.'?e:e.querySelector(from),t=b&&d.createTreeWalker(b,4);v='';while(t&&!v&&t.nextNode())v=t.currentNode.nodeValue.replace(/\u200b/g,'').trim()}else v=from.slice(1);if(v)e.setAttribute(a,v)}
  },
  // 주소나 영업시간이 아직 없을 때 홀로 남는 가운뎃점과 이름표를 지운다. 흐르는 띠처럼 같은 말이 되풀이되는 줄은 그대로 둔다.
  tidy(root){
   const text=e=>(e?.textContent||'').replace(/[\s\u200b]/g,''),SEP=/^[\s·|]+$/,k0=d.createTreeWalker(root,4),L=[];let n;while(n=k0.nextNode())if(/[·|]\s*$|^\s*[·|]/.test(n.data)&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement?.tagName))L.push(n)
   const side=(n,k)=>{const only=SEP.test(n.data);let e=n;while(e.parentElement&&e.parentElement!==d.body&&text(e.parentElement)===text(e)&&(only||w.getComputedStyle(e.parentElement).display==='inline'))e=e.parentElement;for(let x=e[k];x;x=x[k])if(text(x)&&!/^[·|]+$/.test(text(x)))return true;return false}
   const loop=n=>{const a=text(n.parentElement).split(/[·|]/).filter(Boolean);return a.length>2&&new Set(a).size<a.length||!!n.parentElement.closest('[aria-hidden="true"]')}
   for(const n of [...L].reverse()){if(!n.isConnected||loop(n))continue
    if(SEP.test(n.data)){if(!side(n,'nextSibling')||!side(n,'previousSibling'))n.data=''}
    else if(/[·|]\s*$/.test(n.data)&&!side(n,'nextSibling'))n.data=n.data.replace(/(\s*[·|])+\s*$/,'');else if(/^\s*[·|]/.test(n.data)&&!side(n,'previousSibling'))n.data=n.data.replace(/^\s*([·|]\s*)+/,'')}
   for(const t of root.querySelectorAll('dt,th[scope=row]'))if(/^(주소|위치|영업시간|운영시간|휴무|쉬는 날|사업자번호|대표|이메일)$/.test(t.textContent.trim())&&!text(t.nextElementSibling)){const b=t.parentElement;(b.tagName==='DL'?[t,t.nextElementSibling]:[b]).forEach(x=>x?.style.setProperty('display','none'))}
  },
  pick(rows,at){const got=at.map(n=>rows.find(r=>r.$===n)).filter(Boolean);return got.length?got:rows.slice(0,at.length)},
  own:s=>/^(data:|https?:|\/(api|image|assets|tpl|originals)\/)/.test(s||''),
  or:(a,b)=>D.auto?b:a,u:p=>D.auto?D.m?.[p.slice(1)]||p:p,won:(n,s,all)=>!n&&(D.free||all&&D.auto)?'상담 후 안내':s,unit:(n,s)=>D.free&&!n?'':s,solo:(a,b)=>D.solo?b:a,x:k=>D.x?.[k]||'',
  law:()=>D.law.map(x=>x.replace(/[<>&]/g,'')).join(' · '),
  info:D.info,
  map:()=>D.info.address?'https://map.naver.com/p/search/'+encodeURIComponent(D.info.address):'#gp-law',
  // 전화, 카카오톡이라고 적힌 버튼은 그쪽으로, 나머지는 문의 창으로 보낸다.
  go(l){l=String(l||'');if(/전화/.test(l)&&D.info.tel){if(location.protocol==='about:'){parent.postMessage({gpPreview:'tel'},'*');return}location.href='tel:'+D.info.tel;return}if(/카카오|카톡/.test(l)&&D.info.kakao){w.open(D.info.kakao,'_blank','noopener');return}gp.ask()},
  async send(v){
   if(!D.lead)throw Error(D.edit?'편집 화면에서는 접수되지 않습니다. 게시하면 문의함으로 들어옵니다.':'미리보기 화면에서는 접수되지 않습니다.')
   const r=await fetch(D.lead,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({...v,consent:true})}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'접수하지 못했습니다. 전화로 문의해 주세요.');return j
  },
  ask(note){
   if(box)return;if(w.$gpCommerce?.ask(from,note))return;const sel=pickUp(note),host=d.createElement('div');d.body.append(host);const s=host.attachShadow({mode:'open'})
   s.innerHTML=`<style>:host{all:initial}*{box-sizing:border-box}dialog{border:0;border-radius:20px;padding:0;width:min(94vw,460px);max-height:92dvh;overflow:auto;color:#191f28;background:#fff;box-shadow:0 30px 90px #0006;font:16px/1.55 'Pretendard Variable',Pretendard,system-ui,'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;word-break:keep-all}dialog::backdrop{background:#0009}form{padding:24px;margin:0}h2{margin:0 0 4px;font-size:22px;letter-spacing:-.03em}p{margin:0;color:#56616f;font-size:15px}label{display:block;font-weight:600;font-size:15px;margin-top:14px}input:not([type=checkbox]),textarea{width:100%;border:1px solid #cfd6df;border-radius:12px;padding:12px 13px;margin-top:6px;font:inherit;font-weight:400;min-height:48px;background:#fff;color:#191f28}textarea{min-height:96px;resize:vertical}.c{display:flex;gap:10px;align-items:center;font-weight:500}.c input{width:22px;height:22px;flex:none;accent-color:#2563eb}.b{display:flex;gap:8px;margin-top:20px}button,a.k{flex:1;border:0;border-radius:12px;min-height:50px;font:inherit;font-weight:700;cursor:pointer;background:#eef1f5;color:#191f28;text-decoration:none;display:grid;place-items:center}button.g{background:#191f28;color:#fff;flex:2}button:disabled{opacity:.5}.w{position:absolute;left:-9999px}.e{color:#b42318;margin-top:12px}:focus-visible{outline:3px solid #8db4ff;outline-offset:2px}</style><dialog aria-labelledby="h"><form><h2 id="h">문의 남기기</h2><p></p><label>이름<input name="name" maxlength="30" autocomplete="name" required></label><label>연락처<input name="phone" type="tel" inputmode="tel" maxlength="18" autocomplete="tel" required></label><label>문의 내용<textarea name="message" maxlength="500"></textarea></label><input class="w" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="c"><input type="checkbox" name="consent" required><span></span></label><p class="e" role="alert"></p><div class="b"><button type="button" data-x>닫기</button><button class="g">보내기</button></div></form></dialog>`
   const g=s.querySelector('dialog'),f=s.querySelector('form'),e=s.querySelector('.e');box=g
   s.querySelector('p').textContent=(D.info.shop||'업체')+'에 바로 전달됩니다.';s.querySelector('.c span').textContent='상담을 위해 이름과 연락처를 '+(D.info.shop||'업체')+'에 전달하는 데 동의합니다. 분쟁이 생기면 홈페이지 운영사 구조픽도 확인할 수 있습니다. 90일 뒤 지워집니다.';f.message.value=sel;f.name.value=who.name||'';f.phone.value=who.phone||''
   for(const [selector,label] of [['[data-gp-shop]','실제 상품 주문'],['[data-gp-booking]','실제 예약 일정']]){
    const entry=d.querySelector(selector);if(!entry)continue
    const a=d.createElement('a');a.href=entry.href;a.className='k';a.textContent=label;a.rel='noreferrer'
    // Use a single exact seller-catalog match, never sample prices or guessed IDs.
    const norm=x=>String(x||'').replace(/\s+/g,' ').trim()
    const card=from?.closest?.('[data-gpr],article,li,[role=dialog],form'),region=from?.closest?.('form,dialog,[role=dialog],article,section')
    const values=[...sel.split('\n'),...sel.split('\n').map(x=>x.replace(/^[^:]{1,24}: /,'')),...Array.from(card?.querySelectorAll('h1,h2,h3,h4,[aria-selected=true],[aria-pressed=true]')||[],x=>x.innerText),from?.innerText].map(norm)
    const matches=[...d.querySelectorAll(selector==='[data-gp-shop]'?'[data-gp-product]':'[data-gp-service]')].filter(x=>values.includes(norm(x.dataset.label)))
    if(matches.length===1){
     const u=new URL(matches[0].dataset.base,location.href)
     if(selector==='[data-gp-shop]'){
      const qty=[...region?.querySelectorAll('input[type=number]')||[]].filter(x=>/수량|quantity|qty/i.test((x.name||'')+' '+(x.getAttribute('aria-label')||'')+' '+(x.labels?.[0]?.textContent||'')))
      if(qty.length===1&&/^[1-9][0-9]?$/.test(qty[0].value))u.searchParams.set('qty',qty[0].value)
     }else{
      const dates=[...region?.querySelectorAll('input[type=date]')||[]].map(x=>x.value).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))
      const times=[...region?.querySelectorAll('input[type=time]')||[]].map(x=>x.value).filter(Boolean)
      if(dates.length===1||dates.length===2&&dates[0]<dates[1]){u.searchParams.set('date',dates[0]);if(dates.length===2)u.searchParams.set('end',dates[1])}
      if(times.length===1)u.searchParams.set('time',times[0])
     }
     a.href=u.href;a.textContent=label+' · '+matches[0].dataset.label
    }
    f.insertBefore(a,f.querySelector('.b'))
   }
   if(D.info.tel){const a=d.createElement('a');a.className='k';a.href='tel:'+D.info.tel;a.textContent='전화';s.querySelector('.b').insertBefore(a,s.querySelector('.g'))}
   const end=()=>{g.close();host.remove();box=null};s.querySelector('[data-x]').onclick=end;g.addEventListener('close',()=>{host.remove();box=null})
   f.onsubmit=async v=>{
    v.preventDefault();e.textContent='';const b=s.querySelector('.g')
    b.disabled=true
    try{await gp.send({name:f.name.value,phone:f.phone.value,message:f.message.value,website:f.website.value})
     f.innerHTML='<h2 id="h">접수했습니다</h2><p>남겨 주신 연락처로 연락드리겠습니다.</p><div class="b"><button type="button" class="g">확인</button></div>';f.querySelector('button').onclick=end;f.querySelector('button').focus()
    }catch(x){e.textContent=x.message;b.disabled=false}
   }
   g.showModal()
  }}
 const write=(e,v)=>{const w=d.createTreeWalker(e,4);let n,ok=false;while(n=w.nextNode())if(n.data.trim()){n.data=ok?'':v;ok=true}if(!ok)e.textContent=v}
 const lines=v=>String(v).split('\n').flatMap((x,i)=>i?[d.createElement('br'),d.createTextNode(x)]:[d.createTextNode(x)])
 const paint=(e,k,v)=>{const w=d.createTreeWalker(e,128),hit=[];let n;while(n=w.nextNode())if(n.data==='gp:'+k)hit.push(n);for(const c of hit){while(c.nextSibling&&!(c.nextSibling.nodeType===8&&c.nextSibling.data==='/gp'))c.nextSibling.remove();c.after(...lines(v))}}
 const fresh=(e,i)=>{for(const x of [e,...e.querySelectorAll('*')]){if(x.id){const id=x.id+'-'+i;for(const y of [e,...e.querySelectorAll('[aria-controls],[aria-labelledby],[for],[href]')])for(const a of ['aria-controls','aria-labelledby','for'])if(y.getAttribute(a)===x.id)y.setAttribute(a,id);x.id=id}x.classList.remove('on','active','is-active','sel','selected','is-selected','current','picked');for(const a of ['aria-pressed','aria-selected','aria-expanded'])if(x.getAttribute(a)==='true')x.setAttribute(a,'false');x.removeAttribute('checked');x.removeAttribute('open');if(x.tagName==='OPTION')x.removeAttribute('selected')}}
 // 견본이 결과 안내를 화면에 적는 순간을 지켜보다가 그 문장을 문의 내용으로 옮긴다.
 let eye=null;const watch=()=>{if(eye||box)return;const got=[];eye=new MutationObserver(l=>{for(const m of l){const e=m.target.nodeType===3?m.target.parentElement:m.target,t=(e?.innerText||'').replace(/\s+/g,' ').trim();if(t.length>7&&t.length<240)got.push(t)}});eye.observe(d.body,{subtree:true,childList:true,characterData:true});setTimeout(()=>{eye.disconnect();eye=null;gp.ask(got.sort((a,b)=>b.length-a.length)[0]||'')},120)}
 // 고른 객실, 날짜, 상품처럼 누른 곳 주변에 적힌 내용을 문의 내용에 옮긴다.
 function pickUp(note){
  const at=from?.closest?.('form,dialog,[role=dialog],section,article')||null,out=[]
  if(at){
   for(const x of at.querySelectorAll('input,select,textarea')){
    if(/^(hidden|submit|button|password|file)$/.test(x.type)||/^(checkbox|radio)$/.test(x.type)&&!x.checked)continue
    const v=(x.tagName==='SELECT'?x.selectedOptions[0]?.textContent:/^(checkbox|radio)$/.test(x.type)?'선택':x.value||'').trim();if(!v||v==='on')continue
    if(x.type==='tel'||/연락처|전화|휴대폰/.test(x.labels?.[0]?.innerText||x.getAttribute('aria-label')||'')){who.phone=v;continue}if(/이름|성함|예약자/.test(x.labels?.[0]?.innerText||x.getAttribute('aria-label')||'')){who.name=v;continue}
    const l=(x.labels?.[0]?.innerText||x.getAttribute('aria-label')||'').split('\n')[0].trim().replace(v,'').trim();out.push((l?l+': ':'')+v)
   }
   for(const x of at.querySelectorAll('[aria-pressed=true],[aria-checked=true],[aria-current=true]')){const v=(x.innerText||'').replace(/\s+/g,' ').trim();if(v&&v.length<40)out.push(v)}
  }
  if(note&&note.length>1&&!/입력|확인해|남겨/.test(note))out.push(note.replace(/<[^>]*>/g,' ').trim())
  return [...new Set(out)].join('\n').slice(0,480)
 }
 // 하루만 고르면 되는 업종: 끝나는 날은 다음 날로 맞추고, 쓰지 않는 칸은 감춘다.
 const away=e=>{let p=e;const own=e.closest('label')||e;while(p.parentElement&&!/^(FORM|SECTION|ARTICLE|MAIN|BODY|DIALOG)$/.test(p.parentElement.tagName)&&[...p.parentElement.querySelectorAll('input,select,textarea,button')].every(x=>own.contains(x)||p.contains(x)||x.tagName==='BUTTON'&&p.parentElement.querySelectorAll('input,select,textarea').length===1))p=p.parentElement;p.style.setProperty('display','none','important')}
 if(D.cal){const two=()=>{const s=w.state;if(!s?.checkin||s.checkout&&s.checkout-s.checkin<13e7)return;const a=new Date(s.checkin),t=new Date(a);t.setDate(t.getDate()+1);if(s.checkout)w.pickDate(a);w.pickDate(t)};w.addEventListener('click',e=>{if(e.target.closest?.('.days'))two()});d.addEventListener('DOMContentLoaded',()=>setTimeout(two,0))}
 if(D.gap){const go=()=>{try{gp.tidy(d.body)}catch{}};d.addEventListener('DOMContentLoaded',()=>{go();let t=0;new MutationObserver(()=>{t||=setTimeout(()=>{t=0;go()},60)}).observe(d.body,{childList:true,subtree:true})})}
 if(D.one||D.gone){const next=()=>{const [a,b]=(D.one||[]).map(s=>d.querySelector(s));if(!a||!b||!a.value)return null;const t=new Date(a.value+'T12:00:00');t.setDate(t.getDate()+1);const v=[t.getFullYear(),t.getMonth()+1,t.getDate()].map(x=>String(x).padStart(2,'0')).join('-');if(b.value===v)return null;b.min='';b.value=v;return b}
  for(const e of ['input','change'])w.addEventListener(e,x=>{if(D.one&&x.target.matches?.(D.one[0]))next()},true)
  d.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{const b=D.one&&d.querySelector(D.one[1]);if(b)away(b);const c=next();if(c)for(const e of ['input','change'])c.dispatchEvent(new Event(e,{bubbles:true}));for(const s of D.gone||[]){const e=d.querySelector(s);if(e)away(e)}},0))}
 w.addEventListener('click',e=>{const a=e.target.closest?.('[data-gp-ask]');if(a){e.preventDefault();e.stopPropagation();gp.ask()}},true)
 d.addEventListener('DOMContentLoaded',()=>{const q=d.getElementById('gp-law'),z=q?.dataset.to&&d.querySelector(q.dataset.to);if(z)z.append(q);for(const x of d.querySelectorAll('[data-gp-on]'))for(const p of x.dataset.gpOn.split(' ')){const [ev,n]=p.split(':');let used=false;const run=e=>{if(ev==='error'){if(used)return;used=true}if(gp.on[n].call(x,e)===false)e.preventDefault()};x.addEventListener(ev,run);if(ev==='error'&&x.tagName==='IMG'&&x.complete&&!x.naturalWidth)run(new Event('error'))}})
}
