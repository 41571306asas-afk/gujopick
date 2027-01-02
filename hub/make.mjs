// 플랫폼 만들기와 구매. 주문은 고객 홈페이지와 같은 장부(studio/)에 한 줄로 들어가 결제, 환불, 직원 인센티브가 같은 길로 간다.
import {randomBytes,randomUUID} from 'node:crypto'
import {change,read,preview} from '../studio/database.mjs'
import {identity} from '../studio/identity.mjs'
import {record} from '../studio/ops.mjs'
import {freshOrder} from '../studio/self-orders.mjs'
import {project} from '../studio/projects.mjs'
import {FREE,WAYS} from '../studio/site/price.mjs'
import {No,clean} from './app/core.js'
import {KINDS} from './app/kinds.js'
import {run} from './store.mjs'
import * as payple from '../pay/payple.mjs'
import {companyBank} from '../studio/company.mjs'
import {slugOf,slugOk,slugWhy,stateOf,urlOf,bossUrl,forget,siteUsed} from './server.mjs'
const need=(ok,m,code=400)=>{if(!ok)throw new No(m,code)}
const view=async h=>{const s=await stateOf(h);return {id:h.id,name:h.name,slug:h.slug,kind:h.kind,url:urlOf(h),admin:bossUrl(h,s.open?'board':'site',!s.open),open:s.open,paid:s.paid,until:s.until,status:s.status,receipt:h.receipt}}
export async function make(req,b){
 if(b.op==='slugFree'){
  const free=async x=>!(await run('_',db=>db.get('slugs',x))).r&&!await siteUsed(x)
  // 플랫폼 이름만 적으면 그 이름으로 비어 있는 주소를 정해 준다. 두 글자 이름에는 종류를 붙인다
  if(b.from!==undefined){let t=slugOf(b.from).replace(/[^a-z0-9가-힣]/g,'').slice(0,24);if(!t)return {slug:''};if(!slugOk(t))t+='-'+(KINDS[b.kind]?b.kind:'app');for(let i=1;i<20;i++){const x=i>1?t+'-'+i:t;if(slugOk(x)&&await free(x))return {slug:x}}return {slug:''}}
  const x=slugOf(b.slug),why=slugWhy(x);return why?{ok:false,why}:await free(x)?{ok:true}:{ok:false,why:'이미 쓰는 주소예요. 다른 이름을 적어 주세요.'}
 }
 const u=await identity(req);need(u&&['customer','owner'].includes(u.role),'구조픽에 로그인해 주세요.',401)
 if(b.op==='hubs'){const {r}=await run('_',db=>db.list('hubs',{owner:u.id},{n:50}));return {user:{email:u.email},hubs:await Promise.all(r.map(view)),price:WAYS.hub.price}}
 const K=KINDS[b.kind],name=clean(b.name,20),slug=slugOf(b.slug),phone=String(b.phone||'').replace(/\D/g,''),owner=clean(b.owner,30);need(K,'어떤 플랫폼을 만들지 골라 주세요.');need(name.length>1,'플랫폼 이름을 두 글자 이상 적어 주세요.');need(slugOk(slug),'주소를 확인해 주세요. '+slugWhy(slug));need(owner.length>1,'만드는 분의 이름을 적어 주세요.');need(/^0\d{8,10}$/.test(phone),'연락받을 전화번호를 확인해 주세요.');need(b.agree===true,'이용약관에 동의해 주세요.')
 const {r:mine}=await run('_',db=>db.list('hubs',{owner:u.id},{n:50}));const S=await Promise.all(mine.map(stateOf));need(S.filter(s=>!s.paid).length<3||u.role==='owner','결제하지 않은 플랫폼은 세 개까지 만들 수 있어요. 기존 플랫폼을 이어서 써 주세요.',409);need(mine.filter(h=>Date.now()-h.at<864e5).length<3||u.role==='owner','하루에 세 개까지 만들 수 있어요. 내일 다시 해 주세요.',429)
 need(!mine.some((h,i)=>h.kind===b.kind&&!S[i].paid&&!S[i].open)||u.role==='owner',`${K.what} 플랫폼은 이미 무료로 열어 봤어요. 그 플랫폼을 구매하면 이어서 쓸 수 있어요.`,409)
 const id=randomBytes(8).toString('hex'),now=new Date().toISOString(),o={...freshOrder(u,!!preview,now,{way:'hub',open:true}),service:'웹플랫폼',hub:id,shop:name,status:'견적 제안',profile:{v2:true,template:'hub-'+b.kind,shop:name,representative:owner,registration:'',phone,industry:K.what},images:{},photos:[],edited:now,design:{one:name},request:'웹플랫폼 · '+K.what}
 o.log.push({token:randomUUID(),actor:u.id,internal:false,label:'견적 제안',note:'웹플랫폼 '+FREE+' 무료 공개',by:'고객',date:now})
 const h={id,slug,name,kind:b.kind,owner:u.id,email:u.email||'',key:o.trial.key,receipt:o.receipt,at:Date.now()}
 need(!await siteUsed(slug),'이미 쓰는 주소예요. 다른 이름을 적어 주세요.',409)
 await run('_',async db=>{need(!(await db.get('slugs',slug)),'이미 쓰는 주소예요. 다른 이름을 적어 주세요.',409);await db.put('slugs',{id:slug,hub:id,at:h.at});await db.put('hubs',h)})
 try{await change(s=>{s.orders.unshift(o);record(s,u,o,'서비스 · 웹플랫폼 무료 공개');return {}})}catch(e){await run('_',async db=>{await db.del('slugs',slug);await db.del('hubs',id)});throw e}
 await run(id,db=>db.put('conf',{id:'main',info:{shop:'',owner,reg:'',mail:'',phone,address:'',email:u.email||'',bank:null},custom:{name}}));forget();return {url:bossUrl(h,'board'),slug}
}
// 결제를 기다리는 동안 보일 것. 카드 결제가 열려 있으면 결제 화면으로, 아니면 구조픽 계좌를 알려 준다
export async function dues({h,u}){
 need(u&&u.id===h.owner,'플랫폼을 만든 계정으로 구조픽에 로그인해 주세요.',403);const o=(await read()).value.orders.find(x=>x.receipt===h.receipt),card=payple.mode()!=='off'
 return {card,code:o?.bankCode||'',price:o?.quote?.price||WAYS.hub.price,signer:o?.contract?.signer||o?.profile?.representative||'',bank:card?null:await companyBank()}
}
// 써 본 뒤 구매. 동의를 남기고 입금 대기로 넘긴 다음 공통 결제 화면을 연다
export async function buy({h,u,p}){
 need(u&&u.id===h.owner,'플랫폼을 만든 계정으로 구조픽에 로그인해 주세요.',403);const signer=clean(p.signer,30);need(signer.length>1,'계약하는 사람의 이름을 적어 주세요.')
 const o=(await read()).value.orders.find(x=>x.receipt===h.receipt);need(o&&!o.paid,'이미 구매한 플랫폼이에요.',409)
 if(o.status==='견적 제안')await change(s=>{const x=s.orders.find(x=>x.receipt===h.receipt);if(x.quote.price!==WAYS.hub.price)x.quote.price=WAYS.hub.price;return project(s,{...u,role:'customer'},{action:'accept',token:randomUUID(),id:x.receipt,version:x.log.length,price:x.quote.price,signer,consent:true},!!preview)})
 forget();return (await dues({h,u})).card?{url:'/checkout.html?main='+encodeURIComponent(h.receipt)}:{wait:true}
}
