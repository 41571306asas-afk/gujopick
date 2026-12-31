// 플랫폼 간편 로그인(카카오, 네이버, 구글). 회사와 주고받는 일은 shop/social.mjs 가 하고, 여기서는 돌아온 사람을 이 플랫폼의 회원으로 잇는다.
// 회사에서 돌아오는 주소는 언제나 gujo.me 하나다. 도메인을 연결한 플랫폼은 거기서 표를 받아 자기 도메인으로 돌아와 로그인된다.
import {randomBytes} from 'node:crypto'
import {digest} from '../studio/workflow.mjs'
import * as O from '../shop/social.mjs'
import {isMail} from '../shop/mail.mjs'
import {No,clean} from './app/core.js'
import {run} from './store.mjs'
const need=(ok,m,code=400)=>{if(!ok)throw new No(m,code)}
const linkId=(p,x)=>'k'+digest(p+'|'+O.whose(x)).slice(0,40),pendId=t=>'w'+digest(t).slice(0,40),WAIT=1200000,TICKET=/^[a-f0-9]{64}$/
const S=()=>import('./server.mjs')
const put=(res,c)=>{const v=res.getHeader?.('Set-Cookie');res.setHeader('Set-Cookie',v?[].concat(v,c):c)}
// 사장님 도메인에서 시작한 사람의 표시. 고객 도메인 서버(customer-host)가 이 모양의 쿠키만 주고받는다
const tieName=h=>'__Host-gph_'+digest('tie|'+h.id).slice(0,10),tieSet=(res,h,v,sec)=>put(res,`${tieName(h)}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${sec}`)
const tieOf=(req,h)=>{const n=tieName(h)+'=',v=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(n))?.slice(n.length)||'';return TICKET.test(v)?v:''}
export async function begin(h,req,res,b){
 const host=String(req.headers['x-hub-host']||''),back=/^#[\w%가-힣-]{0,120}$/.test(b.back||'')?b.back:'';need(!h.host||h.host===host,'플랫폼 주소에서 로그인해 주세요. https://'+h.host,409)
 return O.begin(res,{o:{site:'hub-'+h.id},key:h.slug,hub:{id:h.id,back,...(h.host?{host}:{})},...(h.host?{bind:t=>tieSet(res,h,t,600)}:{})},{provider:b.p})
}
// 회사에서 gujo.me 로 돌아온 사람
export async function arrive(res,hub,p,x){const h=await (await S()).hubById(hub.id);need(h,'플랫폼을 찾을 수 없어요.',404);return land(res,h,p,x)}
// 사장님 도메인에서 온 사람은 gujo.me 에서 로그인시킬 수 없다. 2분 동안 한 번만 쓰는 표를 들려 그 도메인으로 보내고, 로그인을 시작한 브라우저가 가져왔을 때만 받는다
export async function hold(hub,p,x,tie){
 const h=await (await S()).hubById(hub.id);need(h&&h.host===hub.host,'플랫폼 주소가 바뀌었어요.',409)
 const t=randomBytes(32).toString('hex');await run(h.id,db=>db.put('pend',{id:pendId(t),hand:tie,p,who:x,at:Date.now(),until:Date.now()+120000}));return 'hand-'+t
}
export async function hand(h,req,res,b){
 const {r:v}=TICKET.test(b.t||'')?await run(h.id,async db=>{const v=await db.get('pend',pendId(b.t));if(!v?.hand)return null;await db.del('pend',v.id);return v}):{r:null},tie=tieOf(req,h);tieSet(res,h,'',0)
 need(v&&v.until>Date.now()&&tie&&digest(tie)===v.hand,'로그인을 마치지 못했어요. 다시 해 주세요.',409);return {to:await land(res,h,v.p,v.who)}
}
// 이미 이어진 회원이면 바로 로그인하고, 처음이면 나머지를 적을 표를 남긴다
async function land(res,h,p,x){
 const {open,byEmail,mailOf}=await S(),{r:m}=await run(h.id,async db=>{const l=await db.get('links',linkId(p,x));return l?db.get('members',l.u):null});if(m){await open(res,h,m,m.sv||0);return 'hello'}
 const email=x.email?mailOf(x.email):'',old=email&&await byEmail(h,email)
 if(old?.sure){await tie(h,old,p,x);await open(res,h,old,old.sv||0);return 'hello'} // 이메일을 확인한 적 없는 회원은 남이 먼저 만들어 둔 것일 수 있어 비밀번호를 묻는다
 const t=randomBytes(32).toString('hex');await run(h.id,db=>db.put('pend',{id:pendId(t),p,x:x.id,app:x.app||'',...(x.own?{own:true}:{}),email,loose:x.loose?mailOf(x.loose):'',name:clean(x.name,20),phone:x.phone||'',ask:!!old,at:Date.now(),until:Date.now()+WAIT}));return (old?'link-':'new-')+t
}
const tie=(h,m,p,x)=>run(h.id,async db=>{const v=await db.get('members',m.id);need(v,'회원을 찾을 수 없어요.',404);await db.put('links',{id:linkId(p,x),u:m.id,p,at:Date.now(),...(p==='kakao'&&x.app?{x:x.id,app:x.app}:{})});v.by=[...new Set([...(v.by||[]),p])];await db.put('members',v)}),same=v=>({id:v.x,app:v.app,own:v.own})
const waiting=async(h,t)=>{const v=TICKET.test(t||'')?(await run(h.id,db=>db.get('pend',pendId(t)))).r:null;need(v&&!v.hand&&v.until>Date.now(),'시간이 지났어요. 로그인을 다시 해 주세요.',409);return v}
const done=(h,t)=>run(h.id,db=>db.del('pend',pendId(t)))
export const peek=async(h,b)=>{const v=await waiting(h,b.t);return {by:O.NAMES[v.p],email:v.email,loose:v.loose,name:v.name,phone:v.phone,ask:v.ask}}
export async function finish(h,res,b,conf,code){
 const {createMember,open,mailOf}=await S(),v=await waiting(h,b.t),email=v.email||mailOf(b.email);need(!v.ask,'이미 가입한 이메일이에요. 비밀번호로 이어 주세요.',409);need(isMail(email),'이메일을 확인해 주세요.');need(b.age===true,'만 14세 이상만 가입할 수 있어요.');need(b.agree===true,'이용약관과 개인정보 이용에 동의해 주세요.')
 if(conf.mailCheck&&!v.email){const r=await code(email,b.code);if(r)return r}
 const m=await createMember(h,{email,name:b.name,phone:b.phone,mk:b.mk,sure:!!v.email||!!conf.mailCheck});await tie(h,m,v.p,same(v));await done(h,b.t);return open(res,h,m)
}
export async function join(h,res,b,login){const {open}=await S(),v=await waiting(h,b.t),l=await login(v.email||b.email,b.password),{r:m}=await run(h.id,async db=>{const m=await db.get('members',l.member);need(m,'회원을 찾을 수 없어요.',404);if(v.email&&v.email===m.email&&!m.sure){m.sure=true;await db.put('members',m)}return m});await tie(h,m,v.p,same(v));await done(h,b.t);return open(res,h,m,m.sv||0)}
