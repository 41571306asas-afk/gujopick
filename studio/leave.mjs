// 회원 탈퇴. 로그인, ME, 상담, 정산은 데이터베이스(db/leave-20261231.sql)가 보고, 홈페이지와 가게, 웹플랫폼은 여기서 본다.
// 1) 먼저 끝내야 할 일을 모아 보여 주고 2) 하나도 없을 때만 데이터베이스가 한 묶음으로 지우고 3) 저장소에 남은 사진 파일을 지운다.
import {getVercelOidcToken} from '@vercel/oidc'
import {read,change,cleanup} from './database.mjs'
import {digest} from './workflow.mjs'
import {expired} from './ops.mjs'
import {live} from './trial.mjs'
import * as r2 from './r2.mjs'
import {dropDomain} from './domains.mjs'
import {LANGS} from './site/lang.mjs'
import * as shop from '../shop/orders.mjs'
import {run} from '../hub/store.mjs'
const doc=(k,v)=>'doc-'+digest(k+'|'+v),won=n=>Number(n).toLocaleString('ko-KR')+'원',HEX=[...'0123456789abcdef'],LEFT=()=>'doc-'+digest('leave|left')
async function gate(body){
 const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-leave',{method:'POST',headers:{Authorization:'Bearer '+await getVercelOidcToken(),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000),redirect:'error'})
 return {status:r.status,d:await r.json()}
}
const each=async(L,fn,n=8)=>{const out=[];for(let i=0;i<L.length;i+=n)out.push(...await Promise.all(L.slice(i,i+n).map(fn)));return out}
const PROJECTS=['/projects.html','내 프로젝트'],PHOTO=['/menu-photo#/my','포토 내역'],DESK=id=>['/maker.html#/desk/'+id,'관리페이지']
// 데이터베이스가 알려 주는 까닭
const DB={settle:['ME 정산이 남아 있어요','아직 받지 않은 정산금이나 돌려줄 금액이 있어요.','https://me.gujo.me/me/dashboard','ME 관리'],paying:['확인 중인 결제가 있어요','결제 결과가 정해진 뒤에 탈퇴할 수 있어요. 잠시 후 다시 봐 주세요.',...PROJECTS],trade:['끝나지 않은 주문이 있어요','받을 물건이나 보낼 물건이 남아 있어요.','https://me.gujo.me/me/dashboard','ME 관리'],joins:['ME 정기 구독 손님이 있어요','구독을 먼저 끝내야 손님에게 돈이 더 나가지 않아요.','https://me.gujo.me/me/dashboard','ME 관리'],billing:['ME 정기 결제가 켜져 있어요','먼저 해지해 주세요.','https://me.gujo.me/me/dashboard','ME 관리'],medomain:['ME에 연결한 도메인이 있어요','연결을 먼저 끊어 주세요.','https://me.gujo.me/me/dashboard','ME 관리']}
const stop=(t,d,to,go)=>({t,d,to,go})
const WORK=['제작 중','접수됨','시안 선택','시안 확정','수정 요청','납품 확인']
const picsIn=(v,set)=>{for(const m of JSON.stringify(v||'').matchAll(/(?<![a-f0-9])[a-f0-9]{32}(?![a-f0-9])/g))set.add(m[0]);return v}
// 이 회원의 홈페이지, 가게, 플랫폼을 읽어 막는 까닭과 지울 것을 모은다. 읽기만 한다. deep: 실제로 지울 때만 가게 회원과 상품까지 하나씩 읽는다
export async function gather(uid,deep=true){
 const s=(await read()).value,mine=s.orders.filter(o=>o.uid===uid),sites=mine.filter(o=>o.kind==='site'),jobs=mine.filter(o=>o.kind==='service'),credits=s.creditOrders.filter(o=>o.uid===uid)
 const stops=[],pics=new Set(),docs=[doc('push','u|'+uid)],trim=[],hosts=[],files=[]
 const name=o=>'‘'+(o.shop||'이름 없음')+'’'
 for(const o of [...jobs,...credits]){
  if(o.gone)continue
  const buy=!o.kind,at=buy?PHOTO:PROJECTS,what=buy?'포토 충전':name(o)
  if(o.status==='입금 대기'&&!o.paid)stops.push(stop('입금 확인을 기다리는 신청이 있어요',what+' 신청을 취소하거나, 입금이 확인된 뒤에 다시 와 주세요.',...at))
  if(o.claim||o.hold)stops.push(stop('환불을 처리하는 중이에요',what+' 환불이 끝난 뒤에 탈퇴할 수 있어요.',...at))
  if(o.kind==='service'&&o.paid&&WORK.includes(o.status))stops.push(stop('만들고 있는 신청이 있어요',name(o)+' '+o.service+' 작업이 끝나거나 환불된 뒤에 탈퇴할 수 있어요.',...PROJECTS))
  if(o.plan?.auto?.on)stops.push(stop('자동결제가 켜져 있어요',name(o)+' 자동결제를 먼저 해지해 주세요.',...PROJECTS))
  if(o.kind==='service'){docs.push(doc('booking',o.receipt),doc('paycard',o.receipt));if(o.custom?.active&&o.custom.host)hosts.push(o.custom.host)}
 }
 // 가게 하나의 장부. 손님 주문과 돈이 모두 끝나야 닫을 수 있다
 let sent
 const sending=async site=>(await(sent??=shop.batches())).flatMap(b=>b.rows).filter(r=>r.site===site&&r.state!=='지급 완료').reduce((n,r)=>n+r.net,0)
 const ledger=async(site,label,to)=>{
  const v=await shop.shopDoc(site);if(v.gone||!Object.keys(v).length)return
  trim.push(doc('shop',site))
  if(!v.months?.length&&!v.dues?.length)return
  const L=(await each((v.months||[]),m=>shop.rows(site,m))).flat().filter(r=>r.state!=='wait'),busy=L.filter(r=>['bank','paid','ready','sent','done'].includes(r.state)||r.claim),m=shop.moneyOf(L),wait=m.hold+m.ready+await sending(site)
  if(busy.length)stops.push(stop('끝나지 않은 손님 주문이 '+busy.length+'건 있어요',label+' 주문을 모두 보내거나 취소해 주세요.',...to))
  else if(wait>0)stops.push(stop('받을 정산금 '+won(wait)+'이 있어요',label+' 정산을 받은 뒤에 탈퇴할 수 있어요.',...to))
  const due=(v.dues||[]).filter(x=>['unpaid','paying'].includes(x.state)).reduce((n,x)=>n+x.won,0)+Math.max(0,-wait)
  if(due>0)stops.push(stop('내지 않은 수수료 '+won(due)+'이 있어요',label+' 수수료를 먼저 내 주세요.',...to))
 }
 await each(sites,async o=>{
  const id=o.receipt,mall=(await read(doc('mall',id))).value
  docs.push(...['site','leads','hits','mall','revs','perks','mnotes','social','phonekey','mpics'].map(k=>doc(k,id)),...Object.keys(LANGS).map(l=>doc('lang',id+'|'+l)),...HEX.map(c=>doc('members',id+'|'+c)))
  if(deep){
  const revs=(await read(doc('revs',id))).value,names=new Set([...Object.keys(mall?.goods||{}),...(mall?.more||[]).map(x=>x.n),...Object.keys(revs?.goods||{})].filter(Boolean))
  picsIn(mall,pics)
  await each([...names],async n=>{for(const k of ['item','rev']){const key=doc(k,id+'|'+n),v=(await read(key)).value;if(v){docs.push(key);picsIn(v,pics)}}})
  for(const r of await each(HEX,async c=>(await read(doc('members',id+'|'+c))).value))for(const m of Object.values(r?.rows||{})){
   docs.push(...['member','mcode','mtry'].map(k=>doc(k,id+'|'+m.e)))
   for(const x of (await read(doc('member',id+'|'+m.e))).value?.links||[])docs.push(doc('mlink',id+'|'+x.p+'|'+x.id))
  }}
  await ledger(id,name(o),DESK(id))
 },3)
 const hubs=(await run('_',db=>db.list('hubs',{owner:uid},{n:200}))).r,plat=[]
 for(const h of hubs){
  const {r}=await run(h.id,async db=>({members:await db.count('members'),vendors:await db.list('vendors',{},{n:500}),on:await db.count('deals',{state:'on'}),files:deep?await db.list('files',{},{n:2000}):[]})),to=['/app/'+encodeURIComponent(h.slug)+'?boss=1','운영 화면'],label='‘'+h.name+'’'
  plat.push({name:h.name,members:r.members,vendors:r.vendors.length});docs.push(doc('social','hub-'+h.id),doc('mpics','hub-'+h.id));if(h.host)hosts.push(h.host);files.push(...r.files.map(f=>'h/'+h.id+'/'+f.id))
  if(r.on)stops.push(stop('끝나지 않은 거래가 '+r.on+'건 있어요',label+' 플랫폼의 거래를 모두 마쳐 주세요.',...to))
  await ledger('HO-'+h.id,label+' 플랫폼',to);await each(r.vendors,v=>ledger('HV-'+h.id+'-'+v.id,label+' '+v.name,to))
 }
 for(const id of pics)docs.push(doc('mpic',id))
 const up=o=>{const x=jobs.find(y=>y.receipt===o.order);return !!x&&live(x)&&!expired(x)}
 return {stops,docs:[...new Set(docs)],trim:[...new Set(trim)],pics:[...pics],files,hosts,shops:[...sites.map(o=>o.receipt),...hubs.map(h=>'HO-'+h.id)],
  sites:sites.filter(o=>!expired(o)).map(o=>({name:o.shop||'이름 없는 홈페이지',up:up(o)})),hubs:plat,credits:s.wallet[uid]||0,photos:s.files.filter(f=>f.uid===uid&&!f.deleted&&!f.removing).length,paid:jobs.some(o=>o.paid&&!o.gone)||credits.some(o=>o.paid&&!o.gone)}
}
const uniq=L=>[...new Map(L.map(x=>[x.t+x.d,x])).values()]
async function both(p,sid,deep,send){
 const {status,d}=await send({op:'look',p,sid});if(!d.ok)return {status,d}
 return {status,d,g:await gather(d.user.id,deep)}
}
const stopsOf=(d,g)=>uniq([...(d.stops||[]).map(k=>stop(...DB[k])),...g.stops])
export async function look(p,sid,send=gate){
 const {status,d,g}=await both(p,sid,false,send);if(!g)return {status,d}
 return {status:200,d:{ok:true,user:d.user,boss:d.boss,stops:stopsOf(d,g),pages:d.pages,sites:g.sites,hubs:g.hubs,credits:g.credits,photos:g.photos,asks:d.asks,pass:d.pass,kept:g.paid||d.tied}}
}
export async function leave(p,sid,send=gate){
 const {status,d,g}=await both(p,sid,true,send);if(!g)return {status,d}
 const stops=stopsOf(d,g);if(stops.length)return {status:200,d:{error:'먼저 마쳐야 할 일이 있어요.',stops}}
 const r=await send({op:'go',p,sid,docs:g.docs,trim:g.trim});if(!r.d.ok)return r.d.stops?{status:200,d:{...r.d,stops:stopsOf(r.d,g)}}:{status:r.status,d:r.d}
 // 회원 자료는 이미 지워졌다. 남은 파일과 주소는 적어 두고 지우므로 중간에 멈춰도 다음 날 이어서 한다
 const pics=[...new Set([...g.pics,...(r.d.pics||[])])]
 await tidy(async()=>{const add={...g,pics};await change(v=>({value:Object.fromEntries(KINDS.map(k=>[k,[...new Set([...(v?.[k]||[]),...add[k]])]]))}),LEFT());await rest(60)})
 return {status:200,d:{ok:true,kept:r.d.kept,boss:d.boss}}
}
const KINDS=['pics','files','hosts','shops'],warn=(w,e)=>console.warn('leave',w,String(e?.message||e).slice(0,80))
const tidy=fn=>fn().catch(e=>warn('rest',e))
// 탈퇴한 회원의 남은 사진 파일, 도메인 연결, 정산 명단을 지운다. 매일 한 번 다시 부른다
export async function rest(max=400){
 // 홈페이지와 포토에 올린 원본은 삭제 표시만 되어 있다. 한 번에 50장씩 지운다
 for(let i=0;i<(max>100?20:3);i++)if((await cleanup()).removed<50)break
 const v=(await read(LEFT())).value;if(!v)return 0
 const done=Object.fromEntries(KINDS.map(k=>[k,[]]))
 await each((v.pics||[]).slice(0,max),async id=>{try{const key=doc('mpic',id),x=(await read(key)).value;if(x&&!x.gone)await change(()=>({value:{gone:new Date().toISOString()}}),key);if(r2.on())await r2.drop('m/'+id+'.webp');done.pics.push(id)}catch(e){warn('pic',e)}},6)
 await each((v.files||[]).slice(0,max),async f=>{try{if(r2.fileOn())await r2.fileDrop(f);done.files.push(f)}catch(e){warn('file',e)}},6)
 for(const h of v.hosts||[])try{await dropDomain(h);done.hosts.push(h)}catch(e){warn('domain',e)}
 if(v.shops?.length){await shop.dropShops(v.shops);done.shops=v.shops}
 const n=KINDS.reduce((a,k)=>a+done[k].length,0)
 if(n)await change(x=>({value:Object.fromEntries(KINDS.map(k=>[k,(x?.[k]||[]).filter(y=>!done[k].includes(y))]))}),LEFT())
 return n
}
// 5년이 지난 보관 기록을 지운다
export async function nightly(){await gate({op:'sweep'}).catch(e=>warn('sweep',e));return tidy(()=>rest())}
