export const DEMO_SHOP='gp-demo-shop',DEMO_STAY='gp-demo-stay'
export const demoToken=()=>{
 const key='gp-public-demo-token-v1'
 let token=localStorage.getItem(key)
 if(!/^[a-f0-9]{64}$/.test(token||'')){
  token=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
  localStorage.setItem(key,token)
 }
 return token
}
export const demoNav='<nav><a href="/commerce-demo.html">체험 홈</a><a href="/wear/commerce-demo.html">쇼핑몰</a><a href="/pension/commerce-demo.html">숙박 예약</a><a href="/checkout.html?demoHistory=1">체험 접수 내역</a></nav><p class="muted">공개 체험 · 개인정보 입력, 실결제, 실제 배송 및 숙박 없음 · 접수 데이터는 24시간 후 만료됩니다.</p>'
