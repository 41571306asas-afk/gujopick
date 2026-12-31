// 플랫폼 간편 로그인(카카오, 네이버, 구글). 회사와 주고받는 일은 shop/social.mjs 가 하고, 여기서는 돌아온 사람을 이 플랫폼의 회원으로 잇는다.
import {randomBytes} from 'node:crypto'
import {digest} from '../studio/workflow.mjs'
import * as O from '../shop/social.mjs'
import {isMail} from '../shop/mail.mjs'
import {No,clean} from './app/core.js'
import {run} from './store.mjs'
const need=(ok,m,code=400)=>{if(!ok)throw new No(m,code)}
const linkId=(p,id)=>'k'+digest(p+'|'+id).slice(0,40),pendId=t=>'w'+digest(t).slice(0,40),WAIT=1200000
const S=()=>import('./server.mjs')
export async function begin(h,res,b){need(!h.host,'지금은 이메일로 로그인해 주세요.',409);const back=/^#[\w%가-힣-]{0,120}$/.test(b.back||'')?b.back:'';return O.begin(res,{o:{site:'hub-'+h.id},key:h.slug,hub:{id:h.id,back}},{provider:b.p})}
// 회사에서 돌아온 사람. 이미 이어진 회원이면 바로 로그인하고, 처음이면 나머지를 적을 표를 남긴다
export async function arrive(res,hub,p,x){
 const {hubById,open,byEmail,mailOf}=await S(),h=await hubById(hub.id);need(h,'플랫폼을 찾을 수 없어요.',404)
 const {r:m}=await run(h.id,async db=>{const l=await db.get('links',linkId(p,x.id));return l?db.get('members',l.u):null});if(m){await open(res,h,m,m.sv||0);return 'hello'}
 const email=x.email?mailOf(x.email):'',old=email&&await byEmail(h,email)
 if(old?.sure){await tie(h,old,p,x.id,x.app);await open(res,h,old,old.sv||0);return 'hello'} // 이메일을 확인한 적 없는 회원은 남이 먼저 만들어 둔 것일 수 있어 비밀번호를 묻는다
 const t=randomBytes(32).toString('hex');await run(h.id,db=>db.put('pend',{id:pendId(t),p,x:x.id,app:x.app||'',email,loose:x.loose?mailOf(x.loose):'',name:clean(x.name,20),phone:x.phone||'',ask:!!old,at:Date.now(),until:Date.now()+WAIT}));return (old?'link-':'new-')+t
}
const tie=(h,m,p,id,app)=>run(h.id,async db=>{const v=await db.get('members',m.id);need(v,'회원을 찾을 수 없어요.',404);await db.put('links',{id:linkId(p,id),u:m.id,p,at:Date.now(),...(p==='kakao'&&app?{x:id,app}:{})});v.by=[...new Set([...(v.by||[]),p])];await db.put('members',v)})
const waiting=async(h,t)=>{const v=/^[a-f0-9]{64}$/.test(t||'')?(await run(h.id,db=>db.get('pend',pendId(t)))).r:null;need(v&&v.until>Date.now(),'시간이 지났어요. 로그인을 다시 해 주세요.',409);return v}
const done=(h,t)=>run(h.id,db=>db.del('pend',pendId(t)))
export const peek=async(h,b)=>{const v=await waiting(h,b.t);return {by:O.NAMES[v.p],email:v.email,loose:v.loose,name:v.name,phone:v.phone,ask:v.ask}}
export async function finish(h,res,b,conf,code){
 const {createMember,open,mailOf}=await S(),v=await waiting(h,b.t),email=v.email||mailOf(b.email);need(!v.ask,'이미 가입한 이메일이에요. 비밀번호로 이어 주세요.',409);need(isMail(email),'이메일을 확인해 주세요.');need(b.age===true,'만 14세 이상만 가입할 수 있어요.');need(b.agree===true,'이용약관과 개인정보 이용에 동의해 주세요.')
 if(conf.mailCheck&&!v.email){const r=await code(email,b.code);if(r)return r}
 const m=await createMember(h,{email,name:b.name,phone:b.phone,mk:b.mk,sure:!!v.email||!!conf.mailCheck});await tie(h,m,v.p,v.x,v.app);await done(h,b.t);return open(res,h,m)
}
export async function join(h,res,b,login){const {open}=await S(),v=await waiting(h,b.t),l=await login(v.email||b.email,b.password),{r:m}=await run(h.id,async db=>{const m=await db.get('members',l.member);need(m,'회원을 찾을 수 없어요.',404);if(v.email&&v.email===m.email&&!m.sure){m.sure=true;await db.put('members',m)}return m});await tie(h,m,v.p,v.x,v.app);await done(h,b.t);return open(res,h,m,m.sv||0)}
