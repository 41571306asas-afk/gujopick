// 고객 홈페이지의 손님 회원. 회원은 홈페이지마다 따로다. 같은 사람이 두 곳에 가입해도 서로 이어지지 않고, 사장님은 자기 홈페이지 회원만 본다.
// 화면은 public/member.html 하나를 모든 홈페이지가 함께 쓴다. 홈페이지 자체는 격리된 화면(sandbox)이라 로그인 상태를 알 수 없다.
import {randomBytes,scrypt,timingSafeEqual,randomInt} from 'node:crypto'
import {promisify} from 'node:util'
import {read,change} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import * as O from './orders.mjs'
import {mail} from './mail.mjs'
import * as social from './social.mjs'
import * as perks from './perks.mjs'
const derive=promisify(scrypt),now=()=>new Date().toISOString(),doc=(k,v)=>'doc-'+digest(k+'|'+v)
const text=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,n),digits=v=>String(v??'').replace(/\D/g,'')
const mailOf=v=>String(v??'').trim().toLowerCase().slice(0,120),isMail=v=>/^[^\s@"'<>()\\,;:]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v)
const rowKey=(site,email)=>doc('member',site+'|'+email),bucket=(site,id)=>doc('members',site+'|'+id[1]),sess=t=>doc('msess',digest(t))
export const DAYS=30
const cookieName=site=>'__Host-gpm_'+digest('m|'+site).slice(0,10)
const cookie=(site,t,sec)=>`${cookieName(site)}=${t}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${sec}`
const tokenOf=(req,site)=>{const n=cookieName(site)+'=';const v=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(n))?.slice(n.length)||'';return /^[a-f0-9]{64}$/.test(v)?v:''}
const hashOf=async(p,salt)=>(await derive(p,salt,64)).toString('hex')
const good=async(m,p)=>{const h=await derive(String(p||'').slice(0,200),m?.salt||'0'.repeat(32),64);return !!m?.hash&&timingSafeEqual(h,Buffer.from(m.hash,'hex'))}
const pwOk=p=>check(typeof p==='string'&&p.length>=8&&p.length<=100&&/[A-Za-z]/.test(p)&&/\d/.test(p),'비밀번호는 영문과 숫자를 섞어 8자 이상으로 정해 주세요.',400)
const person=(b,must=true)=>{const n=text(b.name,30),p=digits(b.phone).slice(0,12);if(must||b.name!==undefined)check(n,'이름을 적어 주세요.',400);if(must||b.phone!==undefined)check(/^0\d{8,10}$/.test(p),'휴대폰 번호를 확인해 주세요.',400);return {n,p}}
const place=a=>{check(/^\d{5}$/.test(a.zip||'')&&text(a.a,120).length>4,'주소를 확인해 주세요.',400);return {zip:a.zip,a:text(a.a,120),d:text(a.d,80)}}
const show=m=>({id:m.id,name:m.name,email:m.email,phone:m.phone,addr:m.addr||null,mk:!!m.mk,at:m.at,pw:!!m.hash,by:(m.links||[]).map(x=>social.NAMES[x.p])})
const listed=m=>({id:m.id,n:m.name,p:m.phone,e:m.email,at:m.at,mk:!!m.mk})
async function enlist(site,m,off){await change(v=>{v=v?.rows?v:{rows:{}};if(off)delete v.rows[m.id];else v.rows[m.id]=listed(m);return {value:v}},bucket(site,m.id))}
export async function membersOf(site){return (await Promise.all([...'0123456789abcdef'].map(c=>read(doc('members',site+'|'+c))))).flatMap(r=>Object.values(r.value?.rows||{}))}
// 한 시간에 같은 홈페이지에서 할 수 있는 횟수. 자동으로 마구 가입하거나 메일을 보내지 못하게 한다
async function limit(kind,site,max){const h=now().slice(0,13);await change(v=>{v=v?.h===h?v:{h,n:0};check(v.n<max,'요청이 많습니다. 잠시 후 다시 시도해 주세요.',429);v.n++;return {value:v}},doc('mrate',kind+'|'+site))}
const edit=(site,email,fn)=>change(v=>{check(v?.id,'회원 정보를 찾을 수 없습니다.',404);return fn(v)||{}},rowKey(site,email))
export async function start(res,site,m){
 const t=randomBytes(32).toString('hex');await change(()=>({value:{site,email:m.email,id:m.id,sv:m.sv||0,until:Date.now()+DAYS*86400000}}),sess(t))
 const c=cookie(site,t,DAYS*86400),had=res.getHeader?.('Set-Cookie');res.setHeader('Set-Cookie',had?[].concat(had,c):c);return show(m)
}
// 지금 로그인한 손님. 비밀번호를 바꾸거나 탈퇴하면 다른 기기의 로그인도 함께 풀린다(sv)
export async function who(req,site){
 const t=tokenOf(req,site);if(!t)return null
 const s=(await read(sess(t))).value;if(!s||s.site!==site||!(s.until>Date.now()))return null
 const m=(await read(rowKey(site,s.email))).value;return m?.id===s.id&&(m.sv||0)===s.sv?m:null
}
// ---- 간편 로그인(social.mjs)이 쓰는 자리. sure: 이메일이 본인 것임을 확인한 회원(인증번호를 받았거나, 확인된 이메일로 간편 로그인함)
export const cleanMail=v=>{const e=mailOf(v);return isMail(e)?e:''}
export const byEmail=async(site,email)=>{const m=(await read(rowKey(site,email))).value;return m?.id?m:null}
export const prove=(site,email)=>edit(site,email,v=>{v.sure=1})
export const tie=(site,email,x)=>edit(site,email,v=>{v.seen=now();v.links=[...(v.links||[]).filter(y=>!(y.p===x.p&&y.id===x.id)),x].slice(-6)})
export async function login(site,email,password){await blocked(site,email);const m=await byEmail(site,email),ok=await good(m,password);await miss(site,email,ok);check(ok,'이메일이나 비밀번호가 맞지 않습니다.',401);await edit(site,email,v=>{v.seen=now()});return m}
export async function create(site,S,b,{sure=false,password}={}){
 const email=mailOf(b.email);check(S.mem,'이 홈페이지는 회원가입을 받지 않습니다.',409);check(isMail(email),'이메일을 확인해 주세요.',400);if(password!==undefined)pwOk(password);const {n,p}=person(b),addr=b.addr?place(b.addr):null
 check(b.age===true,'만 14세 이상만 가입할 수 있습니다.',400);check(b.agree===true,'이용약관과 개인정보 이용에 동의해 주세요.',400);await limit('join',site,200)
 const salt=randomBytes(16).toString('hex'),m={id:'M'+randomBytes(9).toString('hex'),site,email,name:n,phone:p,...(password!==undefined?{salt,hash:await hashOf(password,salt)}:{}),...(sure?{sure:1}:{}),sv:0,at:now(),agree:{at:now(),...await O.stamp(S)},...(addr?{addr}:{}),...(b.mk===true?{mk:now()}:{}),orders:[],cps:await perks.welcome(site)}
 await change(v=>{check(!v?.id,'이미 가입한 이메일입니다. 이메일로 로그인해 주세요.',409);return {value:m}},rowKey(site,email));await enlist(site,m);return m
}
const mine=async(req,site)=>{const m=await who(req,site);check(m,'로그인이 필요합니다.',401);return m}
const tries=(site,email)=>doc('mtry',site+'|'+email)
async function blocked(site,email){const v=(await read(tries(site,email))).value;check(!(v?.n>=8&&Date.now()-v.at<600000),'비밀번호를 여러 번 틀렸습니다. 10분 뒤에 다시 하거나 비밀번호 찾기를 써 주세요.',429)}
const miss=(site,email,ok)=>change(v=>({value:ok?{n:0,at:0}:{n:v&&Date.now()-v.at<600000?v.n+1:1,at:Date.now()}}),tries(site,email))

export async function memberApi(req,res,b){
 const S=await O.shopBy(b.key),site=S.o.site,shop=S.doc.info.shop||'홈페이지',on=S.mem,email=mailOf(b.email)
 if(b.op==='m.info'){const m=await who(req,site);return {shop,on,url:O.homeOf(S),me:m?show(m):null,buys:S.policy.can&&S.policy.on,ship:!!(S.policy.can&&S.policy.on&&S.policy.ship),social:await social.ways(site),perk:perks.shown(await perks.ruleOf(site)),mall:S.policy.on&&S.policy.type!=='stay'}}
 if(['m.social','m.peek','m.finish','m.tie'].includes(b.op))return social.socialApi(res,S,b)
 if(b.op==='m.join')return {me:await start(res,site,await create(site,S,b,{password:b.password??''}))}
 if(b.op==='m.login')return {me:await start(res,site,await login(site,email,b.password))}
 if(b.op==='m.logout'){const t=tokenOf(req,site);if(t)await change(()=>({value:{until:0}}),sess(t));res.setHeader('Set-Cookie',cookie(site,'',0));return {}}
 // 비밀번호 찾기. 가입한 이메일인지 아닌지는 알려 주지 않는다
 if(b.op==='m.code'){
  check(isMail(email),'이메일을 확인해 주세요.',400);await limit('code',site,60)
  const m=(await read(rowKey(site,email))).value,code=String(randomInt(1000000)).padStart(6,'0')
  if(m?.id){let go=true;await change(v=>{if(v&&Date.now()-v.at<60000){go=false;return {value:v}}return {value:{h:digest(site+email+code),at:Date.now(),n:0}}},doc('mcode',site+'|'+email));if(go)await mail({to:email,shop,kind:'code',subject:shop+' 인증번호 '+code,lines:['비밀번호를 다시 정하는 인증번호입니다.',code,'10분 안에 넣어 주세요. 요청한 적이 없다면 이 메일은 무시하셔도 됩니다.']})}
  return {ok:true}
 }
 if(b.op==='m.reset'){
  check(isMail(email)&&/^\d{6}$/.test(b.code||''),'인증번호 여섯 자리를 넣어 주세요.',400);pwOk(b.password)
  const {ok}=await change(v=>{check(v&&v.n<6&&Date.now()-v.at<600000,'인증번호가 맞지 않거나 시간이 지났습니다. 다시 받아 주세요.',409);if(v.h!==digest(site+email+b.code))return {value:{...v,n:v.n+1},ok:false};return {value:{at:0,n:9},ok:true}},doc('mcode',site+'|'+email));check(ok,'인증번호가 맞지 않습니다.',409)
  const salt=randomBytes(16).toString('hex'),hash=await hashOf(b.password,salt),{value}=await edit(site,email,v=>{Object.assign(v,{salt,hash,sure:1,sv:(v.sv||0)+1});return {value:v}});await miss(site,email,true);return {me:await start(res,site,value)}
 }
 const me=await mine(req,site)
 if(b.op==='m.save'){
  const {n,p}=person(b,false),a=b.addr,pw=b.password!==undefined,home=a?place(a):null
  let next={};if(pw){if(me.hash){await blocked(site,me.email);const ok=await good(me,b.old);await miss(site,me.email,ok);check(ok,'지금 비밀번호가 맞지 않습니다.',400)}pwOk(b.password);const salt=randomBytes(16).toString('hex');next={salt,hash:await hashOf(b.password,salt),sv:(me.sv||0)+1}}
  const {value}=await edit(site,me.email,v=>{Object.assign(v,next);if(n)v.name=n;if(p)v.phone=p;if(home)v.addr=home;if(b.addr===null)delete v.addr;if(typeof b.mk==='boolean'){if(b.mk)v.mk||=now();else delete v.mk}return {value:v}})
  await enlist(site,value);return {me:pw?await start(res,site,value):show(value)}
 }
 if(b.op==='m.leave'){
  if(me.hash){await blocked(site,me.email);const ok=await good(me,b.password);await miss(site,me.email,ok);check(ok,'비밀번호가 맞지 않습니다.',400)}else check(b.sure===true,'탈퇴할지 다시 확인해 주세요.',400);await erase(site,me);res.setHeader('Set-Cookie',cookie(site,'',0));return {}
 }
 if(b.op==='m.orders'){const L=(await Promise.all((me.orders||[]).slice(-60).reverse().map(id=>O.get(id).catch(()=>null)))).filter(o=>o&&o.site===site&&o.mid===me.id&&!(o.state==='wait'&&Date.now()-Date.parse(o.at)>7200000));return {orders:L.map(o=>O.brief(o))}}
 if(b.op==='m.perks')return perks.mine(site,me)
 if(b.op==='m.coupon'){await perks.redeem(site,me,b.code);return perks.mine(site,await byEmail(site,me.email))}
 if(b.op==='m.open'){const o=await O.get(String(b.id||''));check(o.site===site&&o.mid===me.id,'주문을 찾을 수 없습니다.',404);return {id:o.id,token:await O.reopen(o.id)}}
 // 가입하기 전에 한 주문을 내 주문으로 옮긴다. 주문 열쇠나, 주문 번호와 그때 적은 휴대폰 번호를 아는 사람만 할 수 있다
 if(b.op==='m.claim'){
  const id=String(b.id||'').trim().toUpperCase(),o=await O.get(id).catch(()=>null);check(o&&o.site===site&&(b.token?O.allowed(o,b.token):digits(b.phone).length>8&&o.buyer.p===digits(b.phone)),'주문 번호와 휴대폰 번호가 맞지 않습니다. 다시 확인해 주세요.',404)
  check(!o.mid||o.mid===me.id,'이미 다른 회원의 주문에 들어 있습니다.',409);await O.bind(id,me.id);await attach(site,me.email,id);return {ok:true}
 }
 check(false,'지원하지 않는 요청입니다.',400)
}
export const attach=(site,email,id)=>edit(site,email,v=>{if(!(v.orders??=[]).includes(id))v.orders=[...v.orders.slice(-199),id]})
// 주문서에서 처음 쓰는 회원의 주소를 기억해 둔다
export const remember=(m,to)=>to&&!m.addr?edit(m.site,m.email,v=>{v.addr||={zip:to.zip,a:to.a,d:to.d||''}}):null
async function erase(site,m){await social.forget(site,(await byEmail(site,m.email))?.links);await change(()=>({value:{gone:now()}}),rowKey(site,m.email));await enlist(site,m,true)}

// ---- 사장님의 손님 관리. 회원과, 가입하지 않고 주문한 손님(휴대폰 번호로 묶음)을 함께 본다
const notes=site=>doc('mnotes',site)
const cid=r=>r.u||(r.p?'G'+digest('g|'+r.p).slice(0,16):'')
export async function people(site){
 const [shop,M,N]=await Promise.all([O.shopDoc(site),membersOf(site),read(notes(site)).then(r=>r.value?.rows||{})]),by=new Map()
 for(const m of M)by.set(m.id,{...m,k:'M',c:0,won:0,last:''})
 for(const L of await Promise.all((shop.months||[]).slice(-36).map(m=>O.rows(site,m))))for(const r of L){
  if(r.state==='wait')continue;const id=cid(r);if(!id)continue;let x=by.get(id);if(!x)by.set(id,x={id,k:id[0]==='M'?'X':'G',n:r.who,p:r.p||'',e:'',at:r.at,c:0,won:0,last:''}) // X: 탈퇴한 회원의 주문
  if(r.at<x.at&&x.k!=='M')x.at=r.at;if(r.paid){x.c++;x.won+=r.total-r.refunded}if(r.at>x.last){x.last=r.at;if(x.k!=='M')x.n=r.who||x.n}
 }
 return [...by.values()].map(x=>({...x,...(N[x.id]?{memo:N[x.id].memo}:{})})).sort((a,b)=>(b.last||b.at).localeCompare(a.last||a.at))
}
export async function personOf(site,id){
 const x=(await people(site)).find(x=>x.id===id);check(x,'손님을 찾을 수 없습니다.',404);const shop=await O.shopDoc(site),orders=[]
 for(const L of await Promise.all((shop.months||[]).slice(-36).map(m=>O.rows(site,m))))orders.push(...L.filter(r=>r.state!=='wait'&&cid(r)===id));let addr=null
 let pt=null;if(x.k==='M'){const m=(await read(rowKey(site,x.e))).value;addr=m?.addr||null;pt=m?.pt||0}
 return {...x,addr,pt,orders:orders.sort((a,b)=>b.at.localeCompare(a.at)).slice(0,60)}
}
export async function memo(site,id,v){check(/^[MG][a-f0-9]{16,18}$/.test(id),'손님을 확인해 주세요.',400);await change(x=>{x=x?.rows?x:{rows:{}};const t=String(v||'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,500);if(t)x.rows[id]={memo:t,at:now()};else delete x.rows[id];check(JSON.stringify(x).length<600000,'메모가 너무 많습니다.',409);return {value:x}},notes(site))}
// 손님이 탈퇴를 부탁했을 때 사장님이 대신 지운다. 주문 기록은 법에서 정한 동안 남는다
export async function remove(site,id){const m=(await membersOf(site)).find(m=>m.id===id);check(m,'회원을 찾을 수 없습니다.',404);await erase(site,{id:m.id,email:m.e});await memo(site,id,'')}
