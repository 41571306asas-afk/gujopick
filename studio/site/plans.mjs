// 홈페이지 용량 플랜. 화면과 서버가 함께 쓴다. 제작비 99,000원에 기본 1GB가 들어 있고, 더 필요한 곳만 달마다 낸다.
// talk 는 사장님이 상담함에서 손님과 바로 이야기하는 실시간 상담이다. 정해 둔 답으로 안내하는 자동 상담은 기본에도 들어 있다.
// langs 는 고객 홈페이지를 외국어로도 보여 주는 번역이다(lang.mjs). 쓸 수 있는 언어를 적는다.
// 아직 만들지 않은 기능(문자 알림)은 만든 뒤에 이 표와 화면에 넣는다. 없는 기능을 팔지 않는다.
export const GB=1073741824
export const PLANS={
 base:{label:'기본',gb:1,price:0},
 p15:{label:'15GB',gb:15,price:9900,clean:true,video:true,langs:['en']},
 p30:{label:'30GB',gb:30,price:15000,clean:true,video:true,talk:true,langs:['en','ja','zh','tw']},
 p100:{label:'100GB',gb:100,price:39000,clean:true,video:true,talk:true,langs:['en','ja','zh','tw']}
}
export const PAID=['p15','p30','p100']
export const kday=(at=Date.now())=>new Date(at+32400000).toISOString().slice(0,10)
export const gap=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/86400000)
// 카드 결제가 한 번에 되지 않으면 3일 동안 다시 시도한다. 그동안은 쓰던 플랜을 그대로 둔다.
const GRACE=4
// 지금 쓸 수 있는 플랜. 신청만 하고 결제하지 않았거나 기간이 지났으면 기본이다.
const back=b=>(b.refunds||[]).reduce((n,r)=>n+r.amount,0)>=b.price
// 지금 이용 기간을 산 결제. 돌려준 결제와 예전에 끊긴 기간의 결제는 뺀다
export const lastBill=p=>[...(p?.bills||[])].reverse().find(b=>b.tier&&!back(b)&&b.end===p.end)||null
export function tierOf(o,today=kday()){
 const b=o?.paid&&o.status!=='취소됨'&&o.plan?.tier?lastBill(o.plan):null
 return !b||!PLANS[b.tier]||gap(today,o.plan.end)<-GRACE?'base':b.tier
}
// 월 관리는 등록하면 바로, 용량 플랜은 첫 결제가 끝난 뒤부터 이용 중으로 본다. 신청만 하고 만 것은 갱신 안내나 매출에 넣지 않는다
export const started=(o,today)=>!!o.plan&&(!o.plan.tier||tierOf(o,today)!=='base')
export const planOf=(o,today)=>PLANS[tierOf(o,today)]
export const hostName=t=>'홈페이지 용량 '+(PLANS[t]?.label||'')
// 사진 한 장의 크기를 적기 전에 올린 사진은 평균값으로 센다
export const OLD_SIZE=400000
const real=f=>f&&!f.deleted&&!f.removing
// 손님이 문의하며 보낸 사진은 세지 않는다. 사장님이 막을 수 없는 용량이다
export function usage(s,site){
 // 지금 화면과 공개된 화면에서 빠지고 되돌리기 기록에만 남은 사진(old)도 세지 않는다. 사진을 빼고 게시하면 바로 자리가 난다
 const on=new Set(),off=new Set();for(const p of site.photos||[])(p.lead||p.old?off:on).add(p.dataUrl)
 const L=s.files.filter(f=>real(f)&&!off.has(f.id)&&(f.site===site.receipt||on.has(f.id)))
 return {photos:L.filter(f=>/^img-/.test(f.id)).length,used:L.reduce((n,f)=>n+(f.size||OLD_SIZE),0)}
}
export function room(s,site,o,today=kday()){
 const t=tierOf(o,today),cap=PLANS[t].gb*GB,u=usage(s,site),p=o?.plan?.tier?o.plan:null
 return {...u,cap,tier:t,full:u.used>=cap,near:u.used>=cap*.8,paid:!!o?.paid&&o.status==='정식 운영',order:o?.receipt||null,version:o?.log?.length??0,...(p&&t!=='base'?{end:p.end,auto:!!p.auto?.on,next:p.auto?.on&&p.next?.tier||null}:{})}
}
export const size=n=>n>=GB?(n/GB).toFixed(n/GB<10?1:0).replace(/\.0$/,'')+'GB':n>=1048576?Math.round(n/1048576)+'MB':Math.max(n?1:0,Math.round(n/1024))+'KB'
