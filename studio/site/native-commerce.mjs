// Published-site native UI adapter. All transactions still use the canonical
// checkout, whose API revalidates the seller's inventory, prices and availability.
export function nativeCommerceBoot(template){
 const d=document,norm=x=>String(x??'').replace(/\s+/g,' ').trim(),pick=k=>d.querySelector('[data-gp-picker="'+k+'"]')
 const entries=k=>[...pick(k)?.querySelectorAll(k==='shop'?'[data-gp-product]':'[data-gp-service]')||[]]
 const same=(k,labels)=>{const names=labels.map(norm).filter(Boolean),r=entries(k).filter(a=>names.includes(norm(a.dataset.label)));return r.length===1?r[0]:null}
 const notice=(k,msg)=>{const p=pick(k);if(!p)return false;let m=p.querySelector('[data-gp-native-notice]');if(!m){m=d.createElement('p');m.dataset.gpNativeNotice='';m.setAttribute('role','status');m.style.cssText='color:#a44100;font:600 13px system-ui;margin:4px 0 10px';p.querySelector('summary').nextElementSibling.prepend(m)}m.textContent=msg;p.open=true;p.querySelector('summary').focus();return true}
 const open=(a,params={})=>{const u=new URL(a.dataset.base,location.href);for(const [k,v] of Object.entries(params))if(v)u.searchParams.set(k,v);location.assign(u.href);return true}
 const text=x=>norm(x?.innerText||x?.textContent)
 const exactDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)
 function selections(from,note){
  const region=from?.closest?.('form,dialog,[role=dialog],section,article')||d.body
  const card=from?.closest?.('[data-gpr],li,article,[class*="card"],[class*="Card"]')
  const selected=[...region.querySelectorAll('select,[aria-selected=true],[aria-pressed=true],input:checked')].map(x=>x.tagName==='SELECT'?text(x.selectedOptions[0]):x.value&&x.tagName==='INPUT'?x.value:text(x))
  const lines=String(note||'').split(/\n/).map(x=>x.replace(/^[^:]{1,24}:\s+/,'')),labels=[from?.getAttribute?.('data-ask'),from?.getAttribute?.('data-label'),...lines,...selected,...[...card?.querySelectorAll('h1,h2,h3,h4,strong,b')||[]].map(text)]
  const dates=[...new Set([...region.querySelectorAll('input[type=date]')].filter(x=>!x.closest('[data-gp-picker]')).map(x=>x.value).filter(exactDate))]
  // Custom calendars often expose an ISO date in their own selected summary.
  // Do not infer a missing year or a checkout date.
  if(!dates.length)dates.push(...new Set(String(note||'').match(/\b\d{4}-\d{2}-\d{2}\b/g)||[]))
  const times=[...new Set([...region.querySelectorAll('input[type=time]')].filter(x=>!x.closest('[data-gp-picker]')).map(x=>x.value).filter(x=>/^\d{2}:\d{2}$/.test(x)))]
  const params={};if(dates.length===1||dates.length===2&&dates[0]<dates[1]){params.date=dates[0];if(dates.length===2)params.end=dates[1]}if(times.length===1)params.time=times[0]
  return {labels,params}
 }
 function go(k,from,note){
  if(!pick(k))return false
  const {labels,params}=selections(from,note),a=same(k,labels)
  if(a)return open(a,k==='booking'?params:{})
  return notice(k,k==='shop'?'판매자가 등록한 실제 상품과 옵션을 선택해 주세요.':'판매자가 등록한 실제 예약 상품과 일정을 확인해 주세요.')
 }
 if(template==='pension-01'&&pick('booking'))for(const id of ['guestName','guestPhone']){const x=d.getElementById(id);if(x)x.required=false}
 const bookingFinal={
  'pension-01':'.book-submit','pension-02':'#reserveBtn,#mBtn','pension-03':'.submit','pension-04':'#bookBtn','pension-05':'#reserveBtn','pension-06':'#bbBtn','pension-07':'.submit-btn','pension-08':'.submit-btn','pension-09':'#bookSubmit','pension-10':'#sheetSubmit','stay':'#send','supercar':'.submit-btn','detailing':'button.cta','bike':'#send'
 }[template]
 const intent=from=>{
  const x=from?.closest?.('button,a,[role=button],input[type=submit],form');if(!x||x.closest('[data-gp-picker],[data-gp-native]'))return ''
  const label=text(x)||x.getAttribute('aria-label')||x.value||''
  if(/매입|팔기|견적|상담만|전화|카카오|카톡|문의 남기기/.test(label)&&!(/예약|시승/.test(label)))return ''
  if(bookingFinal&&x.matches(bookingFinal)&&(!['bike','detailing'].includes(template)||/시승|예약/.test(label)))return 'booking'
  if(/예약|시승/.test(label)&&!/계산|미리보기|살펴보기|이 객실로|이 방으로|이 차 시승|시승 예약$/.test(label))return 'booking'
  if(/바로 구매|구매하기|주문하기|주문 신청|주문 문의|단체 주문|결제하기|결제 요청/.test(label))return 'shop'
  if(['gym','pilates'].includes(template)&&/체험.*신청|수업 신청/.test(label))return 'booking'
  if(['hair','nail'].includes(template)&&/이 스타일로 상담|이 디자인으로 예약/.test(label))return 'booking'
  return ''
 }
 window.$gpCommerce={
  book(label,start,end){
   if(!pick('booking'))return false
   const iso=x=>x instanceof Date&&!isNaN(x)?[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-'):String(x||'')
   const date=iso(start);let finish=iso(end)
   if(Number.isInteger(end)&&end>0&&exactDate(date)){const dt=new Date(date+'T12:00:00');dt.setDate(dt.getDate()+end);finish=iso(dt)}
   const a=same('booking',[label])||(!label&&entries('booking').length===1?entries('booking')[0]:null)
   if(a&&a.dataset.kind==='stay'&&exactDate(date)&&exactDate(finish)&&date<finish)return open(a,{date,end:finish})
   return notice('booking','고른 객실과 일정에 맞는 실제 예약 상품을 선택해 주세요. 일정과 요금은 예약 페이지에서 다시 확인합니다.')
  },
  appointment(label,start,time){
   if(!pick('booking'))return false
   const date=start instanceof Date&&!isNaN(start)?[start.getFullYear(),String(start.getMonth()+1).padStart(2,'0'),String(start.getDate()).padStart(2,'0')].join('-'):String(start||'')
   const a=same('booking',[label])
   if(a&&a.dataset.kind!=='stay'&&exactDate(date)&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time))return open(a,{date,time})
   return notice('booking','고른 서비스와 시간에 맞는 실제 예약 상품을 선택해 주세요.')
  },
  bikeProduct(){
   if(template!=='bike'||!pick('shop'))return
   const sel=d.getElementById('f-bike'),a=same('shop',[window.$gpBikeProduct?.()])
   let b=d.querySelector('[data-gp-bike-product]')
   if(!a||!sel){b?.remove();return}
   if(!b){b=d.createElement('a');b.dataset.gpBikeProduct='';b.dataset.gpNativeKind='shop';b.textContent='선택한 차량 상품 주문';b.style.cssText='display:block;padding:12px;margin:10px 0;background:#1955dd;color:#fff;border-radius:8px;font:700 14px system-ui;text-align:center;text-decoration:none';(sel.closest('label')||sel).after(b)}
   b.href=a.dataset.base;b.rel='noreferrer'
  },
  ask(from,note){const k=intent(from);return k?go(k,from,note):false},
  cart(rows){
   if(!pick('shop'))return false
   const fail=()=>notice('shop','선택한 상품·옵션·수량을 실제 판매 상품과 정확히 연결할 수 없습니다. 실제 상품을 다시 선택해 주세요. 기존 장바구니는 주문되지 않았습니다.')
   if(!Array.isArray(rows)||!rows.length||rows.length>30)return fail()
   const all=[]
   for(const x of rows){
    const name=norm(x.n),choice=norm(x.o),a=same('shop',[name]);let item=a,option=choice
    if(a){const opts=JSON.parse(a.dataset.options||'[]');if(!opts.includes(choice)){item=null}}
    if(!item){item=same('shop',[name+' / '+choice]);option='';if(item&&JSON.parse(item.dataset.options||'[]').length)item=null}
    if(!item||!Number.isInteger(x.q)||x.q<1||x.q>99)return fail()
    const id=item.dataset.gpProduct,prior=all.find(v=>v.id===id)
    if(prior){if(prior.choice!==option)return fail();prior.qty+=x.q}else all.push({id,qty:x.q,choice:option})
    if(all.find(v=>v.id===id).qty>Number(item.dataset.available))return fail()
   }
   const u=new URL(pick('shop').querySelector('[data-gp-shop]').href);const raw=JSON.stringify(all);if(raw.length>7000)return fail();u.searchParams.set('nativeCart',raw);location.assign(u.href);return true
  }
 }
 // Preserve native calculators, tabs, cart additions, category links and inquiry
 // handlers. Only explicit final commercial actions get redirected.
 d.addEventListener('click',e=>{
  const x=e.target.closest?.('button,a,[role=button],input[type=submit]');if(!x)return
  if(x.matches('a[data-gp-native-kind],a[data-gp-catalog-kind]')){e.preventDefault();e.stopImmediatePropagation();location.assign(x.href);return}
  if(x.closest('[data-gp-picker],[data-gp-native]'))return
  const href=x.getAttribute('href');if(href&&href.startsWith('#')&&!['#','#preview-quote'].includes(href))return
  if(href&&!href.startsWith('#'))return
  if(/^(fashion|wear-)/.test(template||'')&&x.closest('[data-a],[data-n],[data-o]'))return
  const k=intent(x);if(!k||!pick(k))return
  // Original implementations calculate a summary and call $gp.ask; allow
  // that callback to retain the selected room and date instead of intercepting.
  if(window.$gp&&bookingFinal&&x.matches(bookingFinal))return
  if(window.$gp&&x.hasAttribute('data-gp-ask'))return
  // Native purchase CTA only; a card's exact seller ID is resolved separately.
  if(go(k,x,'')){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 // Exact seller labels on the individual native cards, including dynamically
 // loaded React/3D storefronts. Do not attach generic or fuzzy product IDs.
 function decorate(){
  const anchors=new Map()
  for(const k of ['shop','booking'])for(const a of entries(k)){const n=norm(a.dataset.label);if(n){if(!anchors.has(n))anchors.set(n,[]);anchors.get(n).push([k,a])}}
  if(!anchors.size)return
  for(const el of d.querySelectorAll('h2,h3,h4,h5,strong,b,[data-ask],.sh-in h2,[class*="name"],[class*="Name"]')){
   if(el.closest('[data-gp-picker],[data-gp-native],nav,header,footer')||el.hidden||!el.getClientRects().length)continue
   const near=el.closest('button,a')||el
   const n=norm(el.getAttribute('data-ask')||text(el)),matches=anchors.get(n)
   if(!matches||near.nextElementSibling?.dataset.gpNativeFor===n)continue
   const wrap=d.createElement('span');wrap.dataset.gpNative='';wrap.dataset.gpNativeFor=n;wrap.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;position:relative;z-index:2'
   for(const [k,a] of matches){
    if(matches.filter(v=>v[0]===k).length!==1)continue
    const b=d.createElement('a');b.href=a.dataset.base;b.rel='noreferrer';b.dataset.gpNativeKind=k;b.textContent=k==='shop'?'상품 주문':'예약하기';b.style.cssText='display:inline-flex;align-items:center;padding:8px 14px;background:#1955dd;color:#fff;border-radius:8px;font:600 13px system-ui;text-decoration:none';wrap.append(b)
   }
   if(wrap.childElementCount)near.after(wrap)
  }
  // Repo templates use data-ask for individual catalog items, not generic CTAs.
  for(const a of d.querySelectorAll('a[data-ask]')){
   const n=norm(a.dataset.ask),v=anchors.get(n);if(!v||v.length!==1||a.dataset.gpNativeBound)continue
   const [k,match]=v[0];a.dataset.gpNativeBound=k;a.href=match.dataset.base
   a.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();open(match)},true)
   if(text(a)==='문의하기')a.textContent=k==='shop'?'상품 주문':'예약하기'
   a.setAttribute('aria-label',n+' '+(k==='shop'?'상품 주문':'예약하기'))
  }
  // If a seller has not used the same label in the native design, keep that
  // item accessible through an inline real catalog instead of assigning it to
  // an unrelated template card.
  const mapped=new Set([...d.querySelectorAll('[data-gp-native-kind],[data-gp-native-bound]')].map(x=>x.href))
  const missing=[...anchors.values()].flat().filter(([,a])=>!mapped.has(new URL(a.dataset.base,location.href).href))
  let list=d.querySelector('[data-gp-native-catalog]')
  if(!missing.length){list?.remove();return}
  const sig=missing.map(([k,a])=>k+':'+a.dataset.base).join('|')
  if(list?.dataset.signature===sig)return
  if(!list){list=d.createElement('section');list.dataset.gpNativeCatalog='';list.dataset.gpNative='';list.style.cssText='position:relative;z-index:3;max-width:1000px;margin:24px auto;padding:20px;border:1px solid #d8e0eb;border-radius:14px;background:#fff;color:#16243c;font:15px/1.5 system-ui'
   const where=d.querySelector('#preview-quote,#gp-law,footer');if(where)where.before(list);else d.body.append(list)}
  list.dataset.signature=sig;list.replaceChildren()
  const h=d.createElement('h2');h.textContent='실제 판매 상품 · 예약';h.style.cssText='font:700 18px system-ui;margin:0 0 10px';list.append(h)
  for(const [k,a] of missing){const row=d.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid #e6e9ef'
   const name=d.createElement('span');name.textContent=a.dataset.label
   const b=d.createElement('a');b.href=a.dataset.base;b.rel='noreferrer';b.textContent=k==='shop'?'상품 주문':'예약하기';b.dataset.gpCatalogKind=k;b.style.cssText='padding:8px 12px;border-radius:8px;background:#1955dd;color:#fff;font:600 13px system-ui;text-decoration:none';row.append(name,b);list.append(row)}

 }
 let pending=false;const schedule=()=>{if(pending)return;pending=true;setTimeout(()=>{pending=false;decorate()},80)}
 window.$gpCommerce.bikeProduct();decorate();new MutationObserver(ms=>{if(ms.some(m=>!m.target.closest?.('[data-gp-picker],[data-gp-native]')))schedule()}).observe(d.body,{childList:true,subtree:true,characterData:true})
}
