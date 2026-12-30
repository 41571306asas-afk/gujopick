import {editBusiness,startBusiness,domainRequest} from './self-orders.mjs'
import {live} from './trial.mjs'
import {FREE,FREE_MS,priceOf} from './site/price.mjs'
import {generate,configure,draft,cost,renewals,report} from './production.mjs'
import {offers,reserve,validateReward} from './rewards.mjs'
import {snapshot,subscription,cycle} from './cycles.mjs'
import {pickPlan} from './host-plan.mjs'
import {started,tierOf,hostName} from './site/plans.mjs'
import {randomUUID} from 'node:crypto'
import {check,digest} from './workflow.mjs'
import {record,expired} from './ops.mjs'
const services=['홈페이지','메뉴 사진','영상','상세페이지','플레이스','광고','유지관리','월 관리']
const jobs=s=>s.orders.filter(x=>x.kind==='service')
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const clean=(v,n=300)=>String(v??'').trim().slice(0,n)
const must=(ok,msg='진행 단계와 입력값을 확인해 주세요.')=>check(ok,msg,409)
const amount=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e9
function link(v){
 let url
 try{url=new URL(v)}catch{}
 must(url?.protocol==='https:'&&!url.username&&!url.password&&url.href.length<=1500,'HTTPS 주소를 입력하세요.')
 return url.href
}
function visible(o,admin){
 const {draft:work,production,plan,reward,staff,photos,key,uid,deposit,transfer,log,tries,paying,...rest}=o
 if(paying)rest.paying=true
 if(rest.card)rest.card={name:o.card.name,num:o.card.num,at:o.card.at,receipt:o.card.receipt}
 if(o.trial&&!admin&&!live(o))delete rest.design
 if(expired(o)){delete rest.profile;delete rest.images;delete rest.delivery;delete rest.samples;delete rest.design}
 return {...rest,automatic:reward?.won,cycle:started(o)&&cycle(o)?{...cycle(o),...(plan.tier?{host:hostName(tierOf(o))}:{}),requested:!!plan.request,stopped:!!plan.stop,auto:plan.auto?{on:plan.auto.on,name:plan.auto.name,num:plan.auto.num,why:plan.auto.why,fail:plan.auto.fail&&{msg:plan.auto.fail.msg,next:plan.auto.fail.next}}:null,cards:plan.bills.filter(b=>b.card&&!b.refunds?.length).slice(-1).map(b=>({reference:admin?b.reference:'',price:b.price,date:b.date}))}:null,version:log.length,log:log.filter(e=>admin||!e.internal).map(({token,actor,...x})=>admin?{...x,actor}:x),...(admin?{production,draft:expired(o)?null:work||generate(o),staff,deposit,transfer,uid}:{})}
}
export function dashboard(s,user,test,month){
 const admin=user.role==='owner'
 const rows=jobs(s).filter(o=>admin||o.uid===user.id)
 const result={offers:test&&!admin?offers(s,user):null,admin,test,services,email:user.email,rows:rows.map(o=>visible(o,admin))}
 if(admin){
  const totals={}
  for(const o of rows){
   const k=(o.test?'시험':'실제')+' · '+o.service
   const t=totals[k]??={count:0,paid:0,refund:0,cost:0,won:0}
   t.count++;t.paid+=o.plan?.bills.reduce((n,x)=>n+x.price,0)||0;t.paid+=o.paid?towon(o):0;t.refund+=o.refund||0;t.cost+=cost(o);t.won+=Number(!!o.accepted)
  }
  result.metrics=report(s,!!test,undefined,month)
  result.totals=totals
  result.health=s.audit.filter(x=>x.op==='health').at(-1)
 }
 return result
}
const towon=o=>o.quote.price
export function project(s,u,b,test=false){
 const admin=u.role==='owner',action=b.action,now=new Date().toISOString()
 must(typeof b.token==='string'&&/^[a-f0-9-]{36}$/.test(b.token))
 const token=digest(u.id+'|'+b.token)
 if(action==='expense'){
  check(admin,'대표 전용입니다.',403)
  if(s.audit.some(x=>x.op==='expense'&&x.token===token))return {}
  must(Number.isSafeInteger(b.amount)&&b.amount>0&&b.amount<=1e9&&clean(b.item)&&/^\d{4}-\d{2}-\d{2}$/.test(b.date)&&validDate(b.date))
  s.audit.push({op:'expense',token,actor:u.id,test:!!test,amount:b.amount,label:clean(b.item,80),date:b.date,ad:b.ad==='yes'})
  return {}
 }
 const duplicate=jobs(s).find(x=>x.log.some(e=>e.token===token))
 if(duplicate)return {id:duplicate.receipt}
 let o=jobs(s).find(x=>x.receipt===b.id)
 const customer=()=>check(!admin&&(!o||o.uid===u.id),'고객 전용입니다.',403)
 const owner=()=>check(admin,'대표 전용입니다.',403)
 let internal=false,label='',note=clean(b.note,1200)
 const at=(...statuses)=>must(statuses.includes(o.status))
 const next=v=>{o.status=v;label=v}
 // 시안은 하나를 보내고 손님이 확인한다(single). 예전에 1안, 2안을 함께 받은 신청에는 single 이 없고, 그 손님은 그대로 하나를 고른다.
 // page 는 제작실 초안이라 손님이 확인한 모양(choice)을 최종본까지 지키고, link 는 외부 주소라 초안의 모양을 따른다.
 // 상태 이름 '시안 선택'은 영업 집계(gp_sales)와 함께 쓰므로 그대로 두고 화면에서만 '시안 확인'으로 보인다.
 const sent=(o,by)=>{const again=o.status==='시안 선택';o.single=by;next('시안 선택');label=again?'시안 다시 보냄':'시안 보냄'}
 if(action==='selfPublish'){
  customer();o=startBusiness(s,u,b,test,now);s.orders.unshift(o);next('견적 제안');note='홈페이지 '+FREE+' 무료 공개'
 }else if(action==='create'){
  customer()
  must(services.includes(b.service)&&note&&clean(b.shop,80)&&b.consent===true,'업체명·서비스·요청 내용·동의를 확인해 주세요.')
  const prior=jobs(s).filter(x=>x.uid===u.id&&Date.now()-Date.parse(x.date)<60000)
  must(prior.length<5&&!prior.some(x=>x.request===note&&x.service===b.service),'방금 신청한 내역을 확인해 주세요.')
  o={kind:'service',test:!!test,receipt:'PJ-'+randomUUID(),date:now,uid:u.id,email:u.email,shop:clean(b.shop,80),campaign:clean(b.campaign,70),service:b.service,request:note,source:clean(b.source,80)||'직접',staff:{cost:0},log:[],photos:[],revisions:0,consentAt:test&&b.formIntake?null:now}
  o.draft=generate(o);o.reward=reserve(s,o);s.orders.unshift(o);next('신청 접수')
 }else{
  check(o&&(admin||o.uid===u.id),'접수 내역을 확인하세요.',403)
  must(b.version===o.log.length,'내역이 바뀌었습니다. 새로고침 후 다시 확인하세요.')
  must(o.log.length<500,'처리 이력이 많습니다. 관리자에게 문의하세요.')
  if(!admin)must(o.log.filter(e=>e.actor===u.id&&Date.now()-Date.parse(e.date)<60000).length<30,'잠시 후 다시 시도해 주세요.')
  if(o.profile)must(!['quote','saveDraft','sendDraft','sendFinal','samples','deliver','select','finish','publishTrial','revise'].includes(action))
  switch(action){
   case 'selfEdit':
    customer();must(!o.site,'홈페이지 편집기에서 수정하세요.');must(o.profile&&live(o),'무료 공개가 끝난 뒤에는 입금 확인이 필요합니다.')
    editBusiness(s,u,o,b,now);label='홈페이지 수정 게시';note='';break
   case 'requestDomain':
    customer();domainRequest(o,b);label='도메인 연결 신청';note=o.custom.host;break
   case 'production':
    owner();configure(o,b,now);internal=true;label='제작 원가 및 일정';note=o.production.cost+'원';break
   case 'saveDraft':
   case 'sendDraft':{
    owner();must(!expired(o)&&o.status!=='취소됨','보관 기간과 주문 상태를 확인하세요.')
    const nextDraft=draft(b,o,s,u)
    o.draft=nextDraft
    if(action==='sendDraft'){
     must(o.service==='홈페이지'&&!o.paid&&!o.trial,'게시된 시안은 납품 시 변경하세요.')
     at('견적 제안','시안 선택')
     o.design={...nextDraft};delete o.samples;delete o.choice;sent(o,'page')
    }else{internal=true;label='제작 초안 저장'}
    o.photos=[...new Set([o.draft.hero,o.design?.hero].filter(x=>x?.startsWith('img-')))].map(dataUrl=>({dataUrl,result:''}))
    note='';break
   }
   case 'sendFinal':
    owner();at('제작 중','시안 확정','수정 요청')
    must(o.paid&&o.draft&&o.draft.target,'최종본의 버튼 주소를 입력하고 먼저 저장하세요.')
    o.design={...o.draft,layout:o.single==='link'?o.draft.layout:o.choice??o.draft.layout};delete o.delivery;delete o.samples
    o.delivered=now;next('납품 확인');break

   case 'manage':{
    owner();must(amount(b.cost)&&(!b.follow||validDate(b.follow)))
    o.staff={previous:{...o.staff,previous:undefined},cost:b.cost,manager:clean(b.manager,50),follow:clean(b.follow,10),memo:note}
    internal=true;label='상담 기록';break
   }
   case 'quote':
    owner();at('신청 접수','견적 제안');must(amount(b.price)&&b.price&&note&&Number.isInteger(b.limit)&&b.limit>=0&&b.limit<=30)
    must(!/^작업 범위:[ \t]*(\r?\n|$)/.test(note),'작업 범위를 적은 뒤 보내 주세요.')
    validateReward(s,o);const discount=o.reward?.won??b.discount??0
    must(amount(discount)&&discount<b.price&&(!discount||o.campaign),'할인 금액과 프로모션 코드를 확인하세요.')
    o.quote={price:b.price-discount,discount,terms:note,limit:b.limit,date:now};next('견적 제안');note=o.quote.price+'원 · '+note;break
   case 'accept':
    customer();at('견적 제안')
    must(o.profile||o.service!=='홈페이지'||Number.isInteger(o.choice),'보내드리는 시안을 먼저 확인해 주세요.')
    // 새 편집기로 만든 홈페이지는 저장된 시안의 제작 방식으로 금액을 다시 확인한다.
    if(o.site||o.hub)must(towon(o)===priceOf(o.way),'금액이 바뀌었습니다. 편집기에서 결제 신청을 다시 해 주세요.')
    must(b.consent===true&&b.price===towon(o))
    validateReward(s,o);o.contract=snapshot(o,b.signer,now);o.accepted=now;next('입금 대기');break
   case 'paid':
    owner();at('입금 대기');must(!o.paying,'고객이 카드로 결제하는 중입니다. 잠시 후 확인하세요.');validateReward(s,o);must(b.price===towon(o)&&note&&!jobs(s).some(x=>x.deposit===note||x.plan?.bills.some(t=>t.reference===note)),'견적 금액과 고유 입금 확인번호를 확인하세요.')
    if(o.site||o.hub)must(towon(o)===priceOf(o.way),'시안과 견적 금액이 다릅니다. 고객에게 결제 신청을 다시 요청하세요.')
    o.deposit=note;o.paid=now;note='입금 확인';if(o.profile)o.publicKey=o.site||o.hub?o.trial.key:randomUUID() /* 새 편집기 홈페이지는 무료로 공개했던 주소를 그대로 쓴다 */;next(o.profile?'정식 운영':'제작 중');break
   case 'reopen': // 입금 전에 마음이 바뀌면 신청을 되돌려 제작 방식이나 내용을 다시 고른다
    customer();at('입금 대기');must(!o.paying,'카드 결제를 확인하는 중입니다. 잠시 후 다시 확인하세요.');must(o.profile&&!o.paid);delete o.contract;delete o.accepted;next('견적 제안');label='입금 신청 되돌리기';note='';break
   case 'samples':
    owner();must(!o.trial,'이미 게시된 홈페이지입니다.');if(o.service==='홈페이지'&&!o.paid)at('견적 제안','시안 선택');else at('제작 중','수정 요청','시안 선택')
    must(!b.first&&!b.second,'화면이 바뀌었습니다. 새로고침한 뒤 시안 하나만 보내 주세요.')
    o.samples=[link(b.url)];delete o.design;delete o.choice;sent(o,'link');note='';break
   case 'publishTrial':
    customer();at('견적 제안','입금 대기')
    must(b.consent===true&&o.service==='홈페이지'&&o.design&&Number.isInteger(o.choice)&&!o.trial&&!o.paid)
    o.trial={key:randomUUID(),start:now,end:new Date(Date.parse(now)+FREE_MS).toISOString()}
    label='홈페이지 '+FREE+' 무료 게시';note='';break
   case 'extendTrial':{
    owner();at('견적 제안','입금 대기','시안 선택')
    must(o.trial&&o.design&&!o.paid&&Number.isInteger(b.hours)&&b.hours>0&&b.hours<=8760,'연장할 시간을 1~8760 사이의 정수로 입력하세요.')
    const previous=o.trial.end
    o.trial.end=new Date(Math.max(Date.parse(now),Date.parse(previous))+3600000*b.hours).toISOString()
    if(!o.trial.start)o.trial.start=now;label='무료 공개 '+b.hours+'시간 연장';note=[previous,o.trial.end].map(t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})).join(' → ');break
   }
   case 'select':
    customer();at('시안 선택')
    if(o.single){o.choice=o.design?.layout??0;note='시안 확인함'}
    else{must([0,1].includes(b.choice));o.choice=b.choice;note=(b.choice+1)+'안 선택'}
    next(o.paid?'시안 확정':'견적 제안');break
   case 'deliver':
    owner();at('제작 중','시안 확정','수정 요청')
    delete o.design;o.delivery=link(b.url);o.delivered=now;next('납품 확인');break
   case 'revise':
    customer();at('납품 확인');must(note&&o.revisions<o.quote.limit,'수정 횟수 또는 내용을 확인하세요.')
    o.revisions++;next('수정 요청');break
   case 'finish':
    customer();at('납품 확인');next('완료');break
   case 'review':
    customer();at('완료');must(!o.review&&note&&Number.isInteger(b.rating)&&b.rating>=1&&b.rating<=5)
    o.review={rating:b.rating,body:note,permission:b.consent===true};label='후기 등록';break
   case 'cancel':
    at('신청 접수','견적 제안','입금 대기','시안 선택');must(!o.paid&&note);must(!o.paying,'결제를 확인하고 있습니다. 잠시 후 다시 시도하세요.');next('취소됨');break
   case 'dispute':
    customer();must(o.paid);at('제작 중','시안 선택','시안 확정','수정 요청','납품 확인','완료','정식 운영')
    must(note&&amount(b.price)&&b.price>0&&b.price<=towon(o)-(o.refund||0))
    o.claim={status:o.status,price:b.price,reason:note};next('환불 검토');break
   case 'resolve':{
    owner();at('환불 검토');must(note&&typeof b.approve==='boolean')
    const {price,status}=o.claim
    if(b.approve){
     must(price===b.price&&!jobs(s).some(x=>x.transfer?.includes(note)),'송금 번호 또는 금액을 확인하세요.')
     ;(o.transfer??=[]).push(note);;(o.refundHistory??=[]).push({date:now,amount:price});o.refund=(o.refund||0)+price;note=price+'원 환불 완료'
    }else note='거절 · '+note
    next(o.refund===towon(o)?'취소됨':status);delete o.claim;break
   }
   case 'restore':
    owner();must(o.staff.previous,'복원할 이전 기록이 없습니다.')
    o.staff=o.staff.previous;internal=true;label='상담 기록 복원';note='';break
   case 'hostPlan':{ // 홈페이지 용량 플랜 신청과 변경
    customer();const r=pickPlan(o,b);label=r.label;note=r.note;break}
   case 'plan':case 'requestPlan':case 'stopPlan':case 'payPlan':
    must(!o.plan?.tier||action==='stopPlan','홈페이지 용량 플랜은 카드 자동결제로만 이어집니다.')
    must(action!=='payPlan'||!o.paying,'자동결제를 확인하고 있습니다. 잠시 후 다시 시도하세요.')
    label=subscription(s,o,b,admin);note=o.plan.end+' · '+o.plan.price+'원';break
   case 'renew':
    customer();must(o.until&&o.paid&&!o.renewal&&o.status!=='취소됨')
    o.renewal=true;label='갱신 상담 요청';note='';break
   case 'privacy':
    customer();must(['개인정보 정정','회원 탈퇴'].includes(b.request))
    label=b.request+' 요청';o.privacy=label;note='';break
   case 'message':must(note);label=admin?'담당자 답변':'고객 문의';break
   case 'report':
    owner();must(o.paid&&o.status!=='취소됨'&&note&&(!b.until||validDate(b.until)))
    if(o.plan)b.until=o.plan.end
    if(b.until&&b.until!==o.until)o.renewal=false;o.report=note;o.until=clean(b.until,10);label='관리 보고서';break
   case 'opened':customer();must((o.delivery||o.design&&o.delivered)&&!expired(o));label='납품 링크 열기';note='';break
   default:check(false,'지원하지 않는 작업입니다.',400)
  }
 }
 if(['완료','취소됨'].includes(o.status)&&!o.keepUntil)o.keepUntil=new Date(Date.now()+30*86400000).toISOString()
 o.log.push({token,actor:u.id,internal,label,note,by:admin?'담당자':'고객',date:now})
 if(!internal&&action!=='opened')record(s,u,o,'서비스 · '+label)
 return {id:o.receipt}
}
