// 온라인 결제나 회원가입을 켠 홈페이지의 맨 아래에 놓는 이용약관, 개인정보처리방침, 배송·교환·환불 단추. 내용은 shop/terms.mjs 가 정하고 /shop-terms.html 이 보여 준다.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const HUB='구조픽은 통신판매중개자이며 거래 당사자가 아닙니다. 상품과 배송, 교환과 환불은 판매자가 책임집니다.'
// 보여 줄 것이 없으면 빈 목록이다. o.terms: 약관 화면 주소
export function policies(doc,o={}){
 const P=o.pay?.policy,on=!!P?.on,mem=doc.mem?.on===true;if(!o.terms||!on&&!mem)return []
 return [['use','이용약관'],['privacy','개인정보처리방침'],...(on?[['refund',P.type==='stay'?'예약 취소·환불':P.type==='pass'?'이용권 환불':'배송·교환·환불']]:[])].map(([k,t])=>[o.terms+'#'+k,t])
}
export const policyLinks=(doc,o,css='')=>policies(doc,o).map(([u,t])=>`<a href="${esc(u)}" target="_blank" rel="noopener"${css?` style="${css}"`:''}>${t}</a>`).join('')
export const policyNote=o=>o.terms&&o.pay?.policy?.on?HUB:''
