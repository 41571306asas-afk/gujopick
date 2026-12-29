import {nativeCommerceBoot} from './site/native-commerce.mjs'
// The site itself exposes seller-configured inventory, not fictitious demo products.
// Only IDs, quantities and non-personal calendar values travel to the checkout.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const valid=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)
const money=x=>Number(x).toLocaleString('ko-KR')+'원'
export const picker=(kind,project,items,origin='https://gujo.me')=>{
 const shop=kind==='shop',key=shop?'shop':'booking',attr=shop?'product':'service'
 const list=items.filter(x=>valid(x.id)&&typeof x.label==='string'&&(shop?Number.isInteger(x.available)&&x.available>0:x.enabled))
 if(!list.length)return ''
 const url=origin+'/checkout.html?'+key+'='+encodeURIComponent(project)
 const label=shop?'상품 주문':'예약하기'
 return '<details data-gp-picker="'+kind+'" style="position:fixed;right:18px;bottom:'+ (shop?'90':'146') +'px;z-index:2147483600;font:700 15px system-ui;color:#16243c;max-width:min(92vw,340px);text-align:left"><summary style="cursor:pointer;background:#1955dd;color:white;padding:13px 19px;border-radius:24px;list-style:none;text-align:center">'+label+'</summary><div style="background:white;padding:16px;border:1px solid #d8e0eb;border-radius:16px;box-shadow:0 6px 28px #0003;max-height:64vh;overflow:auto"><p style="margin:0 0 12px;font-size:14px">실제 '+(shop?'판매 상품':'예약 상품')+' 선택</p>'+list.map(x=>{
  const href=url+'&'+(shop?'item':'service')+'='+x.id
  return '<div style="border-top:1px solid #eee;padding:10px 0"><strong style="display:block">'+esc(x.label)+'</strong><small>'+money(x.price)+(shop?' / 재고 '+x.available:x.kind==='stay'?' / 1박':' / 1회')+'</small><div style="display:grid;gap:6px;margin:6px 0">'+(shop?'<label>수량 <input aria-label="수량" type="number" min="1" max="'+Math.min(99,x.available)+'" value="1" data-gp-qty style="width:72px;color:#16243c;background:#fff"></label>':'<label>날짜 <input aria-label="예약 날짜" data-gp-date type="date" style="color:#16243c;background:#fff"></label>'+(x.kind==='stay'?'<label>체크아웃 <input aria-label="체크아웃" data-gp-end type="date" style="color:#16243c;background:#fff"></label>':'<label>시간 <input aria-label="예약 시간" data-gp-time type="time" style="color:#16243c;background:#fff"></label>'))+'<a data-gp-'+attr+'="'+esc(x.id)+'" data-label="'+esc(x.label)+'" data-options="'+esc(JSON.stringify(shop&&Array.isArray(x.options)?x.options:[]))+'" data-available="'+esc(shop?x.available:0)+'" data-kind="'+esc(shop?'product':x.kind)+'" data-base="'+esc(href)+'" href="'+esc(href)+'" rel="noreferrer" style="color:#1955dd;text-decoration:underline">'+(shop?'주문서로':'일정 확인 및 예약')+'</a></div></div>'
 }).join('')+'<a data-gp-'+(shop?'shop':'booking')+' href="'+esc(url)+'" rel="noreferrer" style="color:#1955dd;text-decoration:underline">전체 '+(shop?'상품':'예약')+' 보기</a></div></details>'
}
export function pickerBoot(){
 document.addEventListener('toggle',e=>{if(!e.target.matches?.('[data-gp-picker]'))return;e.target.style.zIndex=e.target.open?'2147483646':'2147483600';if(e.target.open)for(const x of document.querySelectorAll('[data-gp-picker][open]'))if(x!==e.target)x.open=false},true)
 const update=a=>{
  const p=a.parentElement,u=new URL(a.dataset.base,location.href)
  for(const [sel,name] of [['qty','qty'],['date','date'],['end','end'],['time','time']]){
   const x=p.querySelector('[data-gp-'+sel+']');if(x?.value&&x.validity.valid)u.searchParams.set(name,x.value)
  }
  a.href=u.href
 }
 for(const a of document.querySelectorAll('[data-gp-product],[data-gp-service]')){
  a.parentElement.addEventListener('input',()=>update(a));a.addEventListener('click',()=>update(a))
 }
}
export const pickerScript=(nonce,template='')=>'<script nonce="'+esc(nonce)+'">('+pickerBoot.toString()+')();('+nativeCommerceBoot.toString()+')('+JSON.stringify(template).replace(/</g,'\\u003c')+')</script>'
