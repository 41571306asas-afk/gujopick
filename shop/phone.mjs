// 휴대폰결제: 판매자가 가입한 페이앱으로 바로 받는다. 연결 확인, 결제창 열기, 페이앱 알림, 취소.
// 연동 값은 따로 둔 비공개 문서에만 있고 주문, 화면, 기록에는 남기지 않는다. 결제 완료는 페이앱이 서명해 보낸 알림으로만 적는다.
import {randomUUID} from 'node:crypto'
import {read,change,preview} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import {tell} from '../studio/site/alerts.mjs'
import * as payapp from '../pay/payapp.mjs'
import * as O from './orders.mjs'
const keysDoc=site=>'doc-'+digest('phonekey|'+site),key=oid=>'doc-'+digest('phone|'+oid),now=()=>new Date().toISOString()
export const phoneOid=v=>/^GPH[A-Z0-9]{26}$/.test(String(v||''))
const newOid=()=>'GPH'+randomUUID().replaceAll('-','').slice(0,26).toUpperCase()
export const attempt=async oid=>{const v=phoneOid(oid)?(await read(key(oid))).value:null;return v?.oid?v:null}
const mark=(oid,fn)=>change(v=>{check(v?.oid,'결제 기록이 없습니다.',404);return fn(v)||{}},key(oid))
const keysOf=async site=>(await read(keysDoc(site))).value?.list||[]
const keyFor=async p=>(await keysOf(p.site)).find(k=>k.userid===p.userid)
const log=(what,e)=>console.warn('phone',what,String(e?.message||e).slice(0,80)),say=(uid,m)=>Promise.race([tell(uid,m),new Promise(r=>setTimeout(r,4000))]).catch(()=>{})
const hookOf=(base,oid)=>base+'/api/pay?phone='+oid

// ---- 판매자가 연동 값을 넣을 때. 1,000원짜리 요청을 만들었다가 바로 거두고, 그 알림이 맞는 서명으로 돌아오면 켠다. 돈은 오가지 않고 문자도 가지 않는다
export async function connect({site,uid,b,base}){
 const v=k=>String(b[k]??'').trim(),k={userid:v('userid'),linkkey:v('linkkey'),paykey:v('paykey')},tel=v('tel').replace(/\D/g,'')
 check(/^[\w.@-]{2,60}$/.test(k.userid),'페이앱 판매자 아이디를 확인해 주세요.',400);check([k.linkkey,k.paykey].every(x=>/^[\x21-\x7e]{6,300}$/.test(x)),'연동 KEY와 결제 KEY를 빈칸 없이 그대로 붙여 넣어 주세요.',400);check(/^01\d{8,9}$/.test(tel),'페이앱에 가입한 휴대폰 번호를 확인해 주세요.',400)
 const p={oid:newOid(),type:'probe',site,uid,userid:k.userid,amount:1000,at:now(),state:'ready',keys:k};await change(x=>{check(!x);return {value:p}},key(p.oid))
 const no=async(r,t)=>{await mark(p.oid,x=>{x.state='failed';delete x.keys});check(false,t+(r?.msg?' 페이앱 답변: '+r.msg:''),409)}
 let r;try{r=await payapp.request(k,{goods:'구조픽 연결 확인',amount:1000,phone:tel,oid:p.oid,order:site,hook:hookOf(base,p.oid)})}catch(e){log('probe',e);await no(null,'페이앱에 연결하지 못했습니다. 잠시 후 다시 해 주세요.')}
 if(!r.ok)await no(r,'페이앱 판매자 아이디나 가입 상태를 확인해 주세요.')
 await mark(p.oid,x=>{x.mul=r.mul});await O.phoneState(site,s=>{s.next={probe:p.oid,id:k.userid,at:p.at}})
 try{r=await payapp.cancel(k,{mul:r.mul,memo:'연결 확인',ready:true})}catch(e){log('probe cancel',e);return} // 답이 끊겨도 알림이 오면 켜진다
 if(!r.ok){await O.phoneState(site,s=>{if(s.next?.probe===p.oid)delete s.next});await no(r,'연동 KEY나 결제 KEY가 맞지 않습니다.')}
}
export async function disconnect(site){await O.phoneState(site,s=>{delete s.next;s.on=false})}
async function connected(p){
 const ph=(await O.shopDoc(p.site)).phone;if(ph?.next?.probe!==p.oid&&ph?.probe!==p.oid)return mark(p.oid,x=>{x.state='done';delete x.keys}) // 그사이 다른 값으로 다시 연결했다
 await change(v=>({value:{list:[{...p.keys,at:now()},...(v?.list||[]).filter(k=>k.userid!==p.userid)].slice(0,4)}}),keysDoc(p.site))
 await O.phoneState(p.site,s=>{if(s.next?.probe!==p.oid&&s.probe!==p.oid)return;delete s.next;Object.assign(s,{on:true,ok:true,id:p.userid,probe:p.oid,at:now()})})
 await mark(p.oid,x=>{x.state='done';delete x.keys})
}

// ---- 손님 결제창
export async function begin(o,token,base){
 check(/^01\d{8,9}$/.test(o.buyer.p),'휴대폰결제는 010으로 시작하는 번호로 주문해야 합니다. 다른 결제 수단을 골라 주세요.',409);check(o.total>=1000,'휴대폰결제는 1,000원부터 됩니다. 다른 결제 수단을 골라 주세요.',409)
 check(['wait','asked'].includes(o.state)&&!o.paying,'결제할 수 있는 상태가 아닙니다. 새로고침 후 확인하세요.',409);check((o.phone?.n||0)<20,'시도 횟수가 많습니다. 다른 결제 수단을 골라 주세요.',429)
 const k=(await keysOf(o.site))[0];check(k,'지금은 휴대폰결제를 받지 않습니다. 다른 결제 수단을 골라 주세요.',409)
 if(o.phone?.oid)await drop(o.phone.oid) // 앞서 연 결제창으로 또 결제하지 못하게 거둔다
 const p={oid:newOid(),type:'shop',method:'phone',order:o.id,site:o.site,uid:o.uid,userid:k.userid,amount:o.total,token,at:now(),state:'ready',goods:(o.seller.name+' '+(o.lines[0]?.n||'')+(o.lines.length>1?' 외 '+(o.lines.length-1)+'건':'')).replace(/[^0-9A-Za-z가-힣 ]/g,' ').replace(/\s+/g,' ').trim().slice(0,40)}
 await change(v=>{check(!v);return {value:p}},key(p.oid))
 let r;try{r=await payapp.request(k,{goods:p.goods,amount:p.amount,phone:o.buyer.p,oid:p.oid,order:o.id,hook:hookOf(base,p.oid),back:base+'/api/pay?phoned='+p.oid})}catch(e){log('request',e);r={ok:false,msg:''}}
 if(!r.ok){await mark(p.oid,v=>{v.state='failed';v.msg=r.msg});check(false,'휴대폰결제 창을 열지 못했습니다. 다른 결제 수단을 골라 주세요.'+(r.msg?' ('+r.msg+')':''),409)}
 await mark(p.oid,v=>{v.mul=r.mul});await O.touch(o.id,v=>{v.phone={oid:p.oid,mul:r.mul,at:p.at,n:(v.phone?.n||0)+1};delete v.fail})
 return {go:payapp.mode()==='mock'?'/api/pay?phonewin='+p.oid:r.url}
}
export async function drop(oid){const p=await attempt(oid);if(p?.state!=='ready'||!p.mul)return;const k=await keyFor(p);if(k)await payapp.cancel(k,{mul:p.mul,memo:'다시 결제',ready:true}).catch(e=>log('drop',e))}

// ---- 페이앱 알림. 같은 알림이 여러 번 올 수 있다
export async function notice(oid,f){
 const st=Number(f.pay_state);if([1,10].includes(st))return
 const p=await attempt(oid);check(p,'결제 기록이 없습니다.',404)
 const list=p.type==='probe'?[p.keys].filter(Boolean):(await keysOf(p.site)).filter(k=>k.userid===p.userid)
 if(p.type==='probe'&&p.state==='done')return
 check(list.some(k=>payapp.genuine(k,f)),'확인할 수 없는 알림입니다.',403)
 const drops=[8,16,31,32].includes(st);if(p.type==='probe'){if(drops||[9,64].includes(st))await connected(p);return}
 check([String(f.mul_no),String(f.orig_mul_no)].includes(p.mul),'결제 번호가 다릅니다.',409)
 if(st===4)return paid(p,f)
 if(drops){await mark(oid,v=>{if(v.state==='ready')v.state='failed'});return}
 if([9,64].includes(st)&&p.applied){await O.book(p).refund({ref:'P'+p.mul+'-all',amount:p.amount,at:now()});await mark(oid,v=>{delete v.refunding});return}
 if([70,71].includes(st)&&p.applied){
  const {mine}=await mark(oid,v=>{const x=(v.mine||[]).find(x=>!x.seen);if(x)x.seen=1;delete v.refunding;return {value:v,mine:x}})
  if(mine)await O.book(p).refund({ref:mine.ref,amount:mine.amount,at:now()})
  else await O.book(p).warn('페이앱에서 일부 금액이 취소됐습니다. 취소·환불을 눌러 같은 금액을 ‘이미 돌려줬습니다’로 적어 주세요.')
 }
}
async function paid(p,f){
 const mine=async()=>(await O.get(p.order).catch(()=>null))?.pay?.oid===p.oid,done=()=>mark(p.oid,v=>{v.applied=true})
 if(p.applied||p.undo)return;if(await mine())return done()
 const kind=Number(f.pay_type)||2;await mark(p.oid,v=>{v.state='paid';v.paid={paidAt:payapp.when(f.pay_date),card:'',num:'',no:p.mul,kind,receipt:payapp.receipt(f.csturl)}})
 const q=await attempt(p.oid)
 try{check(Number(f.price)===p.amount,'결제한 금액이 주문과 달라 취소했습니다.',409);const b=O.book(q);await b.lock();await b.settle()}catch(e){
  if(!e.status)throw e // 저장소 장애: 페이앱이 5분 뒤 다시 알린다
  if(await mine())return done()
  await O.book(q).unlock().catch(()=>{});return undo(q,e.message)
 }
 return done()
}
// 돈은 빠졌는데 주문에 적을 수 없을 때(품절, 이미 취소하거나 다른 수단으로 결제한 주문). 바로 돌려준다
async function undo(p,why){
 const {go}=await mark(p.oid,v=>{if(v.undo)return {value:v};v.undo=now();return {value:v,go:true}});if(!go)return
 const k=await keyFor(p);let r;try{r=await payapp.cancel(k,{mul:p.mul,memo:'주문에 적지 못함'})}catch(e){log('undo',e);r={ok:false}}
 await O.touch(p.order,v=>{if(['wait','asked'].includes(v.state))v.fail=why+(r.ok?' 휴대폰으로 결제된 금액은 취소했습니다.':' 휴대폰으로 결제된 금액은 판매자가 돌려드립니다.')}).catch(()=>{})
 if(r.ok){await mark(p.oid,v=>{v.state='back'});return}
 const m='휴대폰결제가 됐지만 주문에 적지 못했습니다('+why+'). 페이앱 관리자에서 결제번호 '+p.mul+'을 취소해 주세요.'
 await O.book(p).warn(m).catch(()=>say(p.uid,{title:'휴대폰결제 확인이 필요합니다',body:'페이앱에서 결제번호 '+p.mul+'을 취소해 주세요',url:'/maker.html#/desk/'+p.site+'/orders'}))
}
// ---- 취소. 전액이거나 일부 금액
export async function giveBack(oid,amount){
 const p=await attempt(oid);check(p?.state==='paid'&&p.applied,'결제 기록을 확인하세요.',409);const o=await O.get(p.order),left=o.total-(o.refunded||0);check(Number.isSafeInteger(amount)&&amount>0&&amount<=left,'취소할 수 있는 금액을 확인하세요.',409);check(!O.stale(o),O.STALE,409)
 const k=await keyFor(p);check(k,'페이앱 연결이 바뀌었습니다. 페이앱 관리자에서 취소해 주세요.',409)
 const all=amount===o.total,ref=all?'P'+p.mul+'-all':'P'+p.mul+'-'+randomUUID().slice(0,8)
 await mark(oid,v=>{check(!v.refunding||Date.now()-Date.parse(v.refunding)>120000,'앞선 취소를 확인하고 있습니다. 잠시 후 새로고침하세요.',409);v.refunding=now();if(!all)(v.mine??=[]).push({ref,amount})})
 let r;try{r=await payapp.cancel(k,{mul:p.mul,memo:'구조픽 주문 '+o.id,amount:all?0:amount})}catch(e){log('cancel unknown',e);check((await O.get(p.order)).refunds.some(x=>x.ref===ref),'취소 결과를 확인하고 있습니다. 잠시 후 새로고침하고, 그대로면 페이앱 관리자에서 확인해 주세요.',409);return}
 if(!r.ok){await mark(oid,v=>{delete v.refunding;if(v.mine)v.mine=v.mine.filter(x=>x.ref!==ref)});check(false,['80010','80020'].includes(r.code)?'페이앱에서 정산이 끝났거나 이미 취소된 결제입니다. 페이앱 관리자에서 취소를 요청하거나, 손님 계좌로 직접 돌려주고 ‘이미 돌려줬습니다’로 적어 주세요.':'페이앱에서 취소하지 못했습니다.'+(r.msg?' 페이앱 답변: '+r.msg:''),409)}
 await O.book(p).refund({ref,amount,at:now()});await mark(oid,v=>{delete v.refunding})
}
// 결제를 마치고 돌아온 손님. 페이앱 알림이 올 때까지 다시 결제하지 못하게 한다
export async function returned(oid){const p=await attempt(oid);if(p?.type==='shop')await O.touch(p.order,v=>{if(['wait','asked'].includes(v.state)&&v.phone?.oid===oid&&!v.phone.back)v.phone.back=now()}).catch(()=>{});return p}
export const isMock=()=>!!preview&&payapp.mode()==='mock'
