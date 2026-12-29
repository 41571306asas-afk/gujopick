// 모의 페이플. 프리뷰(키가 없을 때)와 시험에서만 쓴다. 실제 결제는 일어나지 않고, 문서의 요청·응답 이름을 그대로 따른다.
import {randomUUID} from 'node:crypto'
import {read,change,preview} from '../studio/database.mjs'
import {digest} from '../studio/workflow.mjs'
import {Unknown} from './payple.mjs'
const doc=k=>'doc-'+digest('mock|'+k),kst=()=>new Date(Date.now()+32400000).toISOString().slice(0,19)
export const faults={} // 시험에서 넣는 고장: {confirm:'lost'|'late'|'deny', charge:…, cancel:…}
const get=async k=>(await read(doc(k))).value
const put=(k,v)=>change(()=>({value:v}),doc(k))
const card=x=>({PCD_PAY_CARDNAME:'모의카드',PCD_PAY_CARDNUM:'1234-****-****-5678',PCD_PAY_CARDAUTHNO:'00000000',PCD_PAY_CARDRECEIPT:'',...x})
const no=(code,msg)=>({PCD_PAY_RST:'error',PCD_PAY_CODE:code,PCD_PAY_MSG:msg})
async function index(oid){await change(v=>({value:{oids:[...new Set([oid,...(v?.oids||[])])].slice(0,200)}}),doc('index'))}
async function capture(oid,total,goods,payer=''){
 const t={PCD_PAY_OID:oid,PCD_PAY_AMOUNT:total,PCD_PAY_TOTAL:total,PCD_PAY_GOODS:goods,PCD_PAYER_ID:payer,PCD_PAY_TIME:kst().replace('T',' '),PCD_PAY_STATE:'결제완료',...card()}
 await put('pay|'+oid,t);await index(oid);return {PCD_PAY_RST:'success',PCD_PAY_CODE:payer?'SPCD0000':'0000',PCD_PAY_MSG:'카드결제완료',...t}
}
const fault=(k,after)=>{const f=faults[k];if(f===(after?'late':'lost')){delete faults[k];throw new Unknown('모의 시간 초과')}if(!after&&f==='deny'){delete faults[k];return no('SPCD1001','잔액 부족')}if(!after&&f==='dead'){delete faults[k];return no('SPCD1004','해지된 카드')}}
export async function reply(url,b){
 if(!preview)throw Error('모의 결제는 운영에서 쓸 수 없습니다.')
 const p=url.pathname
 if(p==='/php/auth.php')return {result:'success',result_msg:'사용자 인증 완료!!',cst_id:'mock',custKey:'mock',AuthKey:'mock'}
 if(p==='/api/v1/payments/cards/approval/confirm'||p==='/php/PayCardConfirmAct.php'){
  const w=await get('win|'+b.PCD_PAY_REQKEY)
  if(!w||w.key!==b.PCD_AUTH_KEY||(w.payer||'')!==(b.PCD_PAYER_ID||'')||!!w.payer!==p.startsWith('/php/'))return no('PCCFD001','거래 세션 만료')
  const bad=fault('confirm');if(bad)return bad
  if(await get('pay|'+w.oid))return no('PCCF0007','이미 승인 요청이 완료된 거래')
  const r=await capture(w.oid,w.total,w.goods);fault('confirm',true);return r
 }
 if(p==='/php/SimplePayCardAct.php'){
  if(!(await get('user|'+b.PCD_PAYER_ID))?.on)return no('SPCD0001','빌링키가 없습니다.')
  const bad=fault('charge');if(bad)return bad
  if(await get('pay|'+b.PCD_PAY_OID))return no('SPCD0014','주문번호 중복')
  const r=await capture(b.PCD_PAY_OID,Number(b.PCD_PAY_TOTAL),b.PCD_PAY_GOODS,b.PCD_PAYER_ID);fault('charge',true);return r
 }
 if(p==='/php/account/api/cPayCAct.php'){
  const bad=fault('cancel');if(bad)return bad
  const t=await get('pay|'+b.PCD_PAY_OID),n=Number(b.PCD_REFUND_TOTAL)
  if(!t)return no('PAYC0005','원거래 없음');if(!t.PCD_PAY_TOTAL)return no('PAYC0007','이미 취소된 거래');if(n>t.PCD_PAY_TOTAL)return no('PAYC0011','환불 가능 금액 초과')
  t.PCD_PAY_TOTAL-=n;t.PCD_PAY_STATE=t.PCD_PAY_TOTAL?'부분승인취소완료':'승인취소완료';await put('pay|'+t.PCD_PAY_OID,t);fault('cancel',true)
  return {PCD_PAY_RST:'success',PCD_PAY_CODE:'PAYC0000',PCD_PAY_MSG:'승인취소성공',PCD_PAY_OID:t.PCD_PAY_OID,PCD_REFUND_TOTAL:String(n)}
 }
 if(p==='/php/PayChkActList.php'){
  if(faults.find==='lost')throw new Unknown('모의 조회 실패')
  const oids=b.PCD_PAY_OID?[b.PCD_PAY_OID]:(await get('index'))?.oids||[]
  return {PCD_PAY_CODE:'PCHK0000',PCD_PAY_MSG:'success',PCD_DATA:{PCD_HAS_MORE:false,PCD_LASTKEY:null,PCD_CONTENT:(await Promise.all(oids.map(x=>get('pay|'+x)))).filter(Boolean)}}
 }
 if(p==='/php/cPayUser/api/cPayUserAct.php'){
  const u=await get('user|'+b.PCD_PAYER_ID);if(!u?.on)return no('PUER0001','등록 정보 없음')
  if(url.searchParams.get('ACT_')==='PUSERDEL')await put('user|'+b.PCD_PAYER_ID,{on:false})
  return {PCD_PAY_RST:'success',PCD_PAY_CODE:'0000',PCD_PAYER_ID:b.PCD_PAYER_ID,...card()}
 }
 throw Error('모의 페이플에 없는 주소 '+p)
}
// 결제창 대신: 고객이 고른 결과를 실제 결제창과 같은 이름으로 돌려준다.
export async function answer(a,choice,way=''){
 const common={PCD_PAY_OID:a.oid,PCD_PAY_TOTAL:String(a.amount),PCD_PAY_TYPE:'card'}
 if(choice==='close')return {...common,PCD_PAY_RST:'close',PCD_PAY_CODE:'',PCD_PAY_MSG:'결제창을 닫았습니다.'}
 if(choice==='deny')return {...common,PCD_PAY_RST:'error',PCD_PAY_CODE:'CPCA0002',PCD_PAY_MSG:'카드사 인증 실패'}
 if(a.type==='card'){const id='MOCK'+randomUUID().replaceAll('-','');await put('user|'+id,{on:true});return {...common,PCD_PAY_RST:'success',PCD_PAY_CODE:'0000',PCD_PAY_WORK:'AUTH',PCD_PAYER_ID:id}}
 const key=randomUUID(),req=randomUUID(),payer=way==='number'?'MOCK'+randomUUID().replaceAll('-',''):'';await put('win|'+req,{key,oid:a.oid,total:a.amount,goods:a.goods,payer});if(payer)await put('user|'+payer,{on:true})
 return {...common,PCD_PAY_RST:'success',PCD_PAY_CODE:'0000',PCD_PAY_WORK:'CERT',PCD_AUTH_KEY:key,PCD_PAY_REQKEY:req,...(payer?{PCD_PAYER_ID:payer}:{})}
}
