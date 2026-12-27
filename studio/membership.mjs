import {check,digest} from './workflow.mjs'
import {account} from './auth-recovery.mjs'
import {project} from './projects.mjs'
export async function previous(req,admin,receipt){
 check(admin.role==='owner','대표 계정에서만 가져올 수 있습니다.',403)
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]
 check(sid,'로그인을 확인하세요.',401)
 const {ok,d}=await account({op:'getAdminData',sid,p:{}})
 check(ok&&!d.error&&d.user?.id===admin.id,'관리자 인증이 필요합니다.',403)
 return resolveApplication(d,receipt)
}
export function resolveApplication(d,receipt){
 const matches=d.applications.filter(x=>x.receipt===receipt)
 const row=matches[0],member=d.members.find(m=>m.id===row?.userId)
 check(receipt&&matches.length===1&&member?.active&&member.email&&member.role==='customer','연결된 활성 고객과 접수번호를 확인하세요.',409)
 check(['new','consulting'].includes(row.status),'신규 및 상담 단계만 가져올 수 있습니다.',409)
 return {row,member}
}
export function attach(s,admin,b,{row,member}){
 check(admin.role==='owner'&&member.id===row.userId&&b.receipt===row.receipt,'접수 내역 확인이 필요합니다.',403)
 const existing=s.orders.find(o=>o.legacyId===row.id)
 if(existing)return {id:existing.receipt}
 const r=project(s,{id:member.id,email:member.email,role:'customer'},{action:'create',token:b.token,service:b.service,shop:row.shopName||member.shopName,source:'기존 신청',note:[row.receipt,row.message].filter(Boolean).join(' · '),consent:true})
 const o=s.orders.find(x=>x.receipt===r.id)
 check(o&&!o.legacyId&&o.source==='기존 신청','이미 처리한 요청입니다.',409)
 o.legacyId=row.id;o.consentAt=null;o.log.push({label:'기존 신청 연결',actor:admin.id,by:'담당자',date:o.date,note:row.receipt})
 return r
}
export function blockers(s,uid){
 const rows=[...s.orders,...s.creditOrders].filter(x=>x.uid===uid&&x.kind!=='device')
 return [s.wallet[uid]&&'잔여 크레딧',rows.some(x=>x.claim||x.hold)&&'환불 검토',rows.some(x=>!['취소됨','완료','지급 완료','전액 환불','부분 환불'].includes(x.status))&&'진행 중인 신청',rows.some(x=>x.contract||x.paidAt||x.plan)&&'계약·거래 보존 검토',s.files.some(x=>x.uid===uid&&!x.deleted)&&'보관 파일'].filter(Boolean)
}
export function purgeTrial(s,uid){
 const mine=x=>x.uid===uid
 const rows=s.orders.filter(mine)
 check(rows.some(x=>x.privacy==='회원 탈퇴 요청')&&rows.every(x=>x.test&&x.kind==='service')&&!blockers(s,uid).length&&!s.creditOrders.some(mine),'종료된 시험 계정의 탈퇴 요청만 파기할 수 있습니다.',409)
 s.orders=s.orders.filter(x=>!mine(x))
 s.audit=s.audit.filter(x=>!mine(x)&&x.actor!==uid)
 s.files=s.files.filter(x=>!mine(x))
 delete s.wallet[uid]
 return {erased:rows.length}
}

// Run on the trusted server with a database client. Returns counts, never contact details.
export const retentionCheck=`
select
 exists(select 1 from gp.members where id=$1::uuid and not owner) as eligible_customer,
 (select count(*) from gp.requests where member=$1::uuid) as applications,
 (select count(*) from gp.revisions where member=$1::uuid) as amendments,
 (select count(*) from gp.me_sites where owner=$1::uuid) as sites,
 (select count(*) from gp.me_team where member=$1::uuid) as teams,
 (select count(*) from gp.me_billing where owner=$1::uuid) as billing,
 (select count(*) from gp.sessions where member=$1::uuid) as sessions,
 (select count(*) from public.gp_studio_live_rows where
    (category='wallet' and identity_key=$1::text and body<>'0'::jsonb)
    or (category in ('orders','creditOrders','files') and body->>'uid'=$1::text)) as studio
`
