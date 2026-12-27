import {credential} from './google.mjs'
import {check} from './workflow.mjs'
// Configure by immutable receipt, never trust a client-supplied domain.
export async function searchReport(s,u,{id,month},call=fetch){
 check(u.role==='owner'&&s.orders.some(o=>o.receipt===id&&o.kind==='website'),'권한을 확인하세요.',403)
 check(/^20\d\d-(0[1-9]|1[012])$/.test(month),'월을 확인하세요.')
 const site=JSON.parse(process.env.GP_GSC_SITES||'{}')[id]
 const {GP_GSC_ID:client_id,GP_GSC_SECRET:client_secret}=process.env
 const refresh_token=process.env.GP_GSC_REFRESH_TOKEN||await credential(u)
 check(site&&client_id&&client_secret&&refresh_token,'이 신청에 연결된 Google 검색 속성이나 인증 정보가 없습니다.')
 const auth=await call('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({refresh_token,client_secret,client_id,grant_type:'refresh_token'}),signal:AbortSignal.timeout(12000)})
 const token=(await auth.json()).access_token
 check(auth.ok&&token,'Google 연결을 다시 확인하세요.')
 const startDate=month+'-01',endDate=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).toISOString().slice(0,10)
 const r=await call('https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(site)+'/searchAnalytics/query',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({startDate,endDate,type:'web',dataState:'final'}),signal:AbortSignal.timeout(18000)})
 const row=(await r.json()).rows?.[0]
 check(r.ok&&row,'해당 월 통계가 없어 기존 기록을 유지합니다.')
 return {op:'report',id,month,source:'Google',clicks:row.clicks,impressions:row.impressions,verified:true}
}
// Fill missing previous-month reports on an owner visit. Never overwrite editorial entries.
export async function collectMonthly(s,u,at=Date.now()){
 check(u.role==='owner','관리자 전용입니다.',403)
 const now=new Date(at+9*3600000)
 const month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString().slice(0,7)
 const sites=JSON.parse(process.env.GP_GSC_SITES||'{}')
 const ids=s.orders.filter(o=>o.kind==='website'&&sites[o.receipt]&&o.status!=='취소됨'&&!s.reports.some(r=>r.id===o.receipt&&r.source==='Google'&&r.month===month)).slice(0,3)
 const batch=await Promise.allSettled(ids.map(o=>searchReport(s,u,{id:o.receipt,month})))
 return {month,commands:batch.filter(t=>t.status==='fulfilled').map(t=>t.value),failed:batch.filter(t=>t.status==='rejected').length}
}
