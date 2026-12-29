// 모의 페이앱. 프리뷰와 시험에서만 쓴다. 실제 결제는 일어나지 않고, 문서의 요청·응답·알림 이름을 그대로 따른다.
import {read,change,preview} from '../studio/database.mjs'
import {digest} from '../studio/workflow.mjs'
import {sign,Unknown} from './payapp.mjs'
const doc=k=>'doc-'+digest('payapp|'+k),get=async k=>(await read(doc(k))).value,put=(k,v)=>change(()=>({value:v}),doc(k))
const stamp=()=>new Date(Date.now()+32400000).toISOString().slice(0,19).replace(/\D/g,'')
// 시험에서 넣는 고장: cancel 'lost'(취소됐지만 답이 끊김) 'settled'(정산이 끝난 결제), quiet(알림이 오지 않음)
export const faults={}
// 모의 계정: 아이디가 none 으로 시작하면 없는 회원, 연동 KEY 나 결제 KEY 에 wrong 이 들어가면 틀린 값으로 본다. 그 밖에는 모두 맞는 값이다
const bad=k=>/wrong/.test(k.linkkey+k.paykey)
export async function notify(t,state,x={}){
 if(faults.quiet)return
 const at=stamp(),k=t.k,{notice}=await import('../shop/phone.mjs')
 return notice(t.var2,{userid:t.userid,linkkey:k.linkkey,linkval:t.userid+'-val',goodname:t.goodname,price:t.price,recvphone:t.recvphone,mul_no:t.mul,pay_state:String(state),pay_type:'2',var1:t.var1,var2:t.var2,pay_date:at,responsedate:at,hash:sign(t.userid,at,k.paykey),...x})
}
export async function reply(b,k){
 if(!preview)throw Error('모의 결제는 운영에서 쓸 수 없습니다.')
 const no=(errno,errorMessage)=>({state:'0',errno,errorMessage})
 if(b.cmd==='payrequest'){
  if(/^none/.test(b.userid))return no('70010','등록되지 않은 판매자입니다.');if(!/^01\d{8,9}$/.test(b.recvphone))return no('40018','휴대전화번호를 확인하세요.');if(Number(b.price)<1000)return no('50054','최소 결제금액은 1,000원입니다.')
  const n=(await change(v=>({value:{n:(v?.n||1000)+1}}),doc('seq'))).value.n,mul=String(n);await put('r|'+mul,{...b,k,mul,left:Number(b.price),st:'ready'});return {state:'1',errorMessage:'',mul_no:mul,payurl:'http://payapp.kr/mock'+mul}
 }
 if(b.cmd==='paycancel'){
  if(bad(k)||b.linkkey!==k.linkkey||b.hash!==sign(b.userid,b.requestdate,k.paykey))return no('70010','연동 정보가 맞지 않습니다.')
  const t=await get('r|'+b.mul_no);if(!t||t.userid!==b.userid)return no('70020','결제요청번호를 확인하세요.')
  if(t.st==='ready'){t.st='dropped';await put('r|'+t.mul,t);await notify(t,8);return {state:'1',errorMessage:''}}
  if(b.cancelmode==='ready'||t.st!=='paid')return no('80010','취소 가능한 상태가 아닙니다.')
  if(faults.cancel==='settled')return no('80020','정산이 끝난 결제입니다.')
  const n=b.partcancel==='1'?Number(b.cancelprice):t.left;if(!(n>0&&n<=t.left))return no('80030','취소 금액을 확인하세요.')
  t.left-=n;if(!t.left)t.st='cancelled';await put('r|'+t.mul,t);await notify(t,b.partcancel==='1'?70:9,b.partcancel==='1'?{price:String(n),orig_price:t.price,orig_mul_no:t.mul}:{})
  if(faults.cancel==='lost'){delete faults.cancel;throw new Unknown('모의 시간 초과')}
  return {state:'1',errorMessage:''}
 }
 throw Error('모의 페이앱에 없는 요청 '+b.cmd)
}
// 모의 결제창에서 결제하기를 누른 것과 같다
export async function pay(mul){const t=await get('r|'+mul);if(t?.st!=='ready')return false;t.st='paid';await put('r|'+mul,t);await notify(t,4);return true}
export const row=mul=>get('r|'+mul)
// 판매자가 페이앱 관리자에서 직접 취소
export async function outside(mul,amount){const t=await get('r|'+mul),part=amount&&amount<t.left;t.left-=part?amount:t.left;if(!t.left)t.st='cancelled';await put('r|'+mul,t);await notify(t,part?70:9,part?{price:String(amount),orig_price:t.price,orig_mul_no:mul}:{})}
