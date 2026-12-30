// 기존 거래 환불은 당시 구간 유지. 신규 쇼핑몰은 환불을 뺀 금액의 0.3%.
const TIERS=[[0,10000000,350],[10000000,100000000,300],[100000000,1000000000,200],[1000000000,3000000000,150],[3000000000,Infinity,100]]
export const feeText=()=>'0.3%'
// 판매자가 동의하는 판매 조건의 날짜. 조건을 바꾸면 날짜를 올린다. 누가 언제 어떤 조건에 동의했는지 shop.deal 에 남는다
export const DEAL='2026-12-30-shop030'
// base: 이 주문 전까지 그달에 쌓인 거래액, won: 이 주문의 금액
export const platform=(base,won,legacy=false)=>!legacy?Math.round(won*3/1000):Math.round(TIERS.reduce((n,[lo,hi,bps])=>n+Math.max(0,Math.min(base+won,hi)-Math.max(base,lo))*bps,0)/10000)
// 판매자에게 줄 돈 = 남은 결제 금액 - 구조픽 수수료 - 그 부가세 - 카드사(PG) 수수료
export function split(base,net,pg=0,legacy=false){const fee=platform(base,net,legacy),vat=Math.round(fee*.1),card=Math.round(net*pg/10000);return {fee,vat,pg:card,due:net-fee-vat-card}}
// 무통장입금은 돈이 판매자 계좌로 바로 들어간다. 받을 수수료만 남겨 두고 다음 카드 정산에서 뺀다
export function direct(base,net,legacy=false){const fee=platform(base,net,legacy),vat=Math.round(fee*.1);return {fee,vat,pg:0,due:-(fee+vat)}}
export const month=at=>new Date(Date.parse(at)+9*3600000).toISOString().slice(0,7)
export const kday=(at=Date.now())=>new Date((typeof at==='number'?at:Date.parse(at))+9*3600000).toISOString().slice(0,10)
export const plus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)
export const isFriday=d=>new Date(d+'T00:00:00Z').getUTCDay()===5
export const nextFriday=d=>{let x=d;while(!isFriday(x))x=plus(x,1);return x}
