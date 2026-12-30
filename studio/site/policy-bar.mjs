// 온라인 결제나 회원가입을 켠 홈페이지의 맨 아래에 놓는 이용약관, 개인정보처리방침, 배송·교환·환불 단추. 내용은 shop/terms.mjs 가 정하고 /shop-terms.html 이 보여 준다.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const HUB='구조픽은 통신판매중개자이며 거래 당사자가 아닙니다. 상품과 배송, 교환과 환불은 판매자가 책임집니다.'
const REFUND={stay:'예약 취소·환불',pass:'이용권 환불',deposit:'예약금 환불',class:'수강료 환불'}
export const refundName=(type,sell='')=>REFUND[sell]||REFUND[type]||'배송·교환·환불'
// 보여 줄 것이 없으면 빈 목록이다. o.terms: 약관 화면 주소. 공개한 홈페이지는 관리페이지에서 넣은 결제 항목까지 보고 정한 것({url,policy,sell,mem})을 준다
const facts=(doc,o)=>o.terms&&typeof o.terms==='object'?o.terms:{url:o.terms,policy:o.pay?.policy,mem:doc.mem?.on===true}
export function policies(doc,o={}){
 const T=facts(doc,o),P=T.policy,on=!!P?.on;if(!T.url||!on&&!T.mem)return []
 return [['use','이용약관'],['privacy','개인정보처리방침'],...(on?[['refund',refundName(P.type,P.own?T.sell:'')]]:[])].map(([k,t])=>[T.url+'#'+k,t])
}
export const policyLinks=(doc,o,css='')=>policies(doc,o).map(([u,t])=>`<a href="${esc(u)}" target="_blank" rel="noopener"${css?` style="${css}"`:''}>${t}</a>`).join('')
export const policyNote=(o={})=>{const T=facts({},o);return T.url&&T.policy?.on?HUB:''}
