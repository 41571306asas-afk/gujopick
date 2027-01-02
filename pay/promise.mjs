// "PG사 가입 없이 온라인 결제" 안내 한 곳. 월 구독 세 가지, 가격표, 용량 플랜 창이 같은 말을 쓴다.
// 구조픽이 계약한 페이플로 받으므로 사장님은 PG사에 따로 가입하지 않는다. 가입비와 월 이용료는 없고, 결제된 금액에서만 수수료를 뺀다.
// 운영 결제(live)가 꺼져 있는 동안에는 준비 중이라고 함께 적는다. 켜고 다시 배포하면 저절로 빠진다.
import {mode} from './payple.mjs'
import {TIERS} from '../shop/fees.mjs'
export const on=()=>mode()==='live'
const top=TIERS[0][2]/100,low=TIERS.at(-1)[2]/100
export const short=()=>'PG사 가입 없이 무료'+(on()?'':' (준비\u00a0중)')
export const FEE=`가입비와 월 이용료는 0원이고, 손님이 결제한 금액에서만 구조픽 수수료 ${top}%(한 달 거래액이 늘면 ${low}%까지 내려가요, 부가세 별도)와 카드사 수수료를 빼고 보내 드려요.`
export const long=()=>'온라인 결제는 PG사에 따로 가입하지 않아도 돼요. 구조픽이 계약한 결제사(페이플)로 받아 드려요. '+FEE+(on()?'':' 지금은 여는 준비를 하고 있고, 열리면 바로 쓸 수 있어요.')
// 첫 화면 묶음: 월 구독 비교표에 한 줄, 확인할 것에 한 줄, 세 상품의 포함 내용에 한 줄
export function planCopy(js){
 const put=(a,b,n=1)=>{const k=js.split(a).length-1;if(k!==n)throw Error('월 구독 문구를 '+n+'곳에서 찾아야 하는데 '+k+'곳입니다: '+a.slice(0,60));js=js.replaceAll(a,()=>b)}
 const row='{label:"네이버 플레이스 관리",values:["포함","포함","포함"]}';put(row,row+',{label:"홈페이지 온라인 결제",values:'+JSON.stringify([short(),short(),short()])+'}')
 const note='"광고비, 출장 촬영비, 별도 개발비는 월 이용료에 포함되지 않습니다."';put(note,JSON.stringify(long().replace(/돼요/g,'됩니다').replace(/드려요/g,'드립니다').replace(/내려가요/g,'내려갑니다').replace('하고 있고, 열리면 바로 쓸 수 있어요','하고 있으며, 열리면 바로 쓸 수 있습니다'))+','+note)
 for(const s of ['"홈페이지 유지관리","네이버 플레이스 관리 (영업시간·메뉴·사진·소식 점검과 업데이트)"'])put(s,s+','+JSON.stringify('홈페이지 온라인 결제 연동 ('+short()+')'))
 for(const s of ['"베이직의 모든 항목 (홈페이지 유지관리, 플레이스 관리, 월간 분석 보고서)"'])put(s,s+','+JSON.stringify('홈페이지 온라인 결제 연동 ('+short()+')'),2)
 return js
}
