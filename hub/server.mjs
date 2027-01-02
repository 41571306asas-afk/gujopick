// 플랫폼 서버. 손님과 입점사는 플랫폼마다 따로 가입하고, 사장은 구조픽 로그인(또는 사장이 정한 직원 계정)으로 운영 화면에 들어온다.
// 거래 규칙은 app/core.js 가 정하고 여기서는 누가 눌렀는지, 어느 플랫폼인지, 무엇을 알려야 하는지만 정한다.
import {randomBytes,randomInt,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {read,change,readSite,preview} from '../studio/database.mjs'
import {identity} from '../studio/identity.mjs'
import {digest} from '../studio/workflow.mjs'
import {live} from '../studio/trial.mjs'
import {tell as push,alertAction} from '../studio/site/alerts.mjs'
import * as r2 from '../studio/r2.mjs'
import {mail,isMail} from '../shop/mail.mjs'
import * as biz from './biz.mjs'
import {domainReady} from '../studio/domains.mjs'
import {addrReady,idOf,subHost,taken} from '../studio/site/address.mjs'
import * as pics from '../shop/pics.mjs'
import {bizOk,makeCore,shape,No,PIC,clean,dayOf,cleanCustom} from './app/core.js'
import {KINDS} from './app/kinds.js'
import {run} from './store.mjs'
const need=(ok,m,code=400)=>{if(!ok)throw new No(m,code)}
const derive=promisify(scrypt),hex=n=>randomBytes(n).toString('hex'),hash=async(p,salt)=>(await derive(String(p),salt,64)).toString('hex')
export const SLUG=/^[a-z0-9가-힣][a-z0-9가-힣-]{1,28}[a-z0-9가-힣]$/
const TAKEN=new Set(['admin','api','app','www','gujo','gujopick','구조픽','help','login','new','demo','test','official','관리자','운영자'])
export const slugOf=v=>String(v||'').normalize('NFC').trim().toLowerCase()
// 주소로 쓸 수 없는 까닭. 쓸 수 있으면 빈 글자
export const slugWhy=v=>{const lone=/[ㄱ-ㅎㅏ-ㅣ]/.exec(v)?.[0],odd=/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ-]/u.exec(v)?.[0]
 return !v?'주소를 적어 주세요.':lone?`‘${lone}’처럼 완성되지 않은 글자는 쓸 수 없어요.`:odd?/\s/.test(odd)?'주소에는 띄어쓰기를 넣을 수 없어요.':`‘${odd}’ 글자는 쓸 수 없어요. 한글, 영문, 숫자로 적어 주세요.`:v.length<3?'세 글자 이상 적어 주세요.':v.length>30?'서른 글자까지 쓸 수 있어요.':/^-|-$|--/.test(v)?'줄표(-)는 글자 사이에 하나만 넣을 수 있어요.':TAKEN.has(v)||!SLUG.test(v)?'쓸 수 없는 이름이에요. 다른 이름을 적어 주세요.':''}
export const slugOk=v=>!slugWhy(v)
// 서버가 저장한 사진과 우리가 넣어 둔 그림만 받는다
PIC.ok=s=>/^\/api\/hub\?pic=[a-f0-9]{32}$/.test(s)||/^paper:[a-z0-9]{10,30}$/.test(s)||/^img\/[\w/-]{1,40}\.webp$/.test(s)
export const BASE=preview?'https://'+(process.env.VERCEL_BRANCH_URL||process.env.VERCEL_URL||'gujo.me'):'https://gujo.me'
// 손님이 들어오는 주소: 연결한 도메인, 없으면 이름.gujo.me. 저장된 플랫폼의 host 는 직접 연결한 도메인뿐이라, 찾아 준 플랫폼(dress)에는 dom 에 그것을 따로 적는다
const hostOf=h=>h.host||subHost(h.slug),dress=h=>h&&{...h,host:hostOf(h),dom:h.host||''}
export const bossUrl=(h,to='',shut=false)=>BASE+'/app/'+encodeURIComponent(h.slug)+(hostOf(h)||shut?'?boss=1':'')+'#adm-'+to // 운영 화면은 구조픽 로그인이 있는 gujo.me 에서만 열린다
export const urlOf=h=>hostOf(h)?'https://'+hostOf(h)+'/':BASE+'/app/'+encodeURIComponent(h.slug)

// ---- 플랫폼 찾기. 같은 서버가 잠깐 기억해 두고, 꾸민 값과 상태는 짧게만 믿는다
const cache=new Map(),memo=async(k,ms,f)=>{const c=cache.get(k);if(c&&c.until>Date.now())return c.v;const v=await f();cache.set(k,{v,until:Date.now()+ms});if(cache.size>2000)cache.delete(cache.keys().next().value);return v}
export const forget=()=>cache.clear()
const reg=fn=>run('_',fn).then(x=>x.r)
export async function find(name,host){
 return memo('hub|'+(host||'')+'|'+name,15000,()=>reg(async db=>{const a=idOf(host),row=host&&!a?await db.get('hosts',host):await db.get('slugs',a||String(name||'').toLowerCase());return row?dress(await db.get('hubs',row.hub)):null}))
}
export const hubById=id=>reg(async db=>dress(await db.get('hubs',id)))
// 고객 홈페이지가 주소를 정할 때, 웹플랫폼이 쓰는 이름인지
export const slugUsed=async a=>!!await reg(db=>db.get('slugs',a))
export const siteUsed=async a=>taken((await read()).value,a)
export const editHub=(id,fn)=>reg(async db=>{const h=await db.get('hubs',id);need(h,'플랫폼을 찾을 수 없어요.',404);await fn(h,db);await db.put('hubs',h);return h}).then(h=>{forget();return h})
// 열려 있는지는 구조픽 주문이 정한다: 무료로 여는 하루 동안과 결제한 뒤
export async function stateOf(h){
 const o=await memo('order|'+h.key,8000,()=>readSite({key:h.key}));const paid=!!o?.paid&&o.status!=='취소됨'
 return {open:!!o&&live(o),paid,test:!!o?.test,until:o?.trial?.end||'',receipt:h.receipt,status:o?.status||'',o}
}

// ---- 가입과 로그인
const cookieName=h=>'__Host-gph_'+h.id.slice(0,10),DAYS=60
const cookie=(h,t,sec)=>`${cookieName(h)}=${t}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${sec}`
const tokenOf=(req,h)=>{const n=cookieName(h)+'=',v=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(n))?.slice(n.length)||'';return /^[a-f0-9]{64}$/.test(v)?v:''}
const put=(res,c)=>{const v=res.getHeader?.('Set-Cookie');res.setHeader('Set-Cookie',v?[].concat(v,c):c)}
export const mailOf=v=>String(v??'').trim().toLowerCase().slice(0,120),loginId=e=>digest('hub|'+e).slice(0,40)
const pwOk=p=>need(typeof p==='string'&&p.length>=8&&p.length<=100&&/[A-Za-z]/.test(p)&&/\d/.test(p),'비밀번호는 영문과 숫자를 섞어 8자 이상으로 정해 주세요.')
export async function open(res,h,m,sv=0){const t=hex(32);await run(h.id,db=>db.put('sess',{id:digest(t),u:m.id,sv,at:Date.now(),until:Date.now()+DAYS*864e5}));put(res,cookie(h,t,DAYS*86400));return {id:m.id,name:m.name}}
async function whoIs(db,req,h){const t=tokenOf(req,h);if(!t)return null;const s=await db.get('sess',digest(t));if(!s||!(s.until>Date.now()))return null;const m=await db.get('members',s.u);return m&&(m.sv||0)===(s.sv||0)?m:null}
// 한 시간에 할 수 있는 횟수. 이름(k)마다 센다
export const limit=(hid,k,max,ms=36e5)=>run(hid,async db=>{const id='r'+digest(k).slice(0,30),r=await db.get('rate',id),now=Date.now(),v=r&&now-r.at<ms?r:{id,n:0,at:now};need(v.n<max,'요청이 많아요. 잠시 뒤에 다시 해 주세요.',429);v.n++;await db.put('rate',v)})
// 자기 도메인을 쓰는 플랫폼은 고객 도메인 서버를 거쳐 온다. 그 서버가 적어 준 주소는 누구나 흉내 낼 수 있어 플랫폼 전체의 한도(all)를 함께 센다
const ipOf=req=>req.headers['x-hub-host']?'h'+String(req.headers['x-hub-ip']||'').slice(0,45):String(req.headers['x-real-ip']||req.headers['x-forwarded-for']||'local').split(',')[0].trim()
const sameHash=(a,b)=>!!b&&a.length===b.length&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))
async function tryLogin(h,email,password){
 const id=loginId(email),{r:l}=await run(h.id,db=>db.get('logins',id));need(!(l?.miss>=8&&Date.now()-l.missAt<6e5),'비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 하거나 비밀번호 찾기를 써 주세요.',429)
 const ok=sameHash(await hash(String(password||'').slice(0,200),l?.salt||'0'.repeat(32)),l?.hash)&&l.hash
 if(l)await run(h.id,async db=>{const v=await db.get('logins',id);if(ok){delete v.miss;delete v.missAt}else{v.miss=v.missAt&&Date.now()-v.missAt<6e5?(v.miss||0)+1:1;v.missAt=Date.now()}await db.put('logins',v)})
 need(ok,'이메일이나 비밀번호가 맞지 않아요.',401);return l
}
async function sendCode(h,email,why){ // 가입한 이메일인지는 알려 주지 않는다
 const code=String(randomInt(1000000)).padStart(6,'0'),id='c'+loginId(email);let go=true
 await run(h.id,async db=>{const v=await db.get('codes',id);go=!(v&&Date.now()-v.at<6e4);if(go)await db.put('codes',{id,h:digest(h.id+email+code),at:Date.now(),n:0})})
 if(go)await mail({to:email,shop:h.name,kind:'code',subject:h.name+' 인증번호 '+code,lines:[why,code,'10분 안에 넣어 주세요. 요청한 적이 없다면 이 메일은 무시하셔도 돼요.']})
}
async function useCode(h,email,code){need(/^\d{6}$/.test(code||''),'인증번호 여섯 자리를 넣어 주세요.');const id='c'+loginId(email),{r}=await run(h.id,async db=>{const v=await db.get('codes',id);need(v&&v.n<6&&Date.now()-v.at<6e5,'인증번호가 맞지 않거나 시간이 지났어요. 다시 받아 주세요.',409);const ok=v.h===digest(h.id+email+code);if(ok)await db.del('codes',id);else await db.put('codes',{...v,n:v.n+1});return ok});need(r,'인증번호가 맞지 않아요.',409)}
export async function createMember(h,{email,password,name,phone,mk,sure}){
 const n=clean(name,20),p=String(phone||'').replace(/\D/g,'');need(n.length>1,'이름을 두 글자 이상 적어 주세요.');need(/^01\d{8,9}$/.test(p),'휴대폰 번호를 확인해 주세요.');if(password!==undefined)pwOk(password)
 const salt=hex(16),pw=password!==undefined?await hash(password,salt):'',id='m'+hex(8),lid=loginId(email)
 const {r}=await run(h.id,async db=>{need(!(await db.get('logins',lid)),'이미 가입한 이메일이에요. 로그인해 주세요.',409);const m={id,email,name:n,phone:p,scraps:[],blocks:[],sv:0,at:Date.now(),agree:Date.now(),...(mk?{mk:Date.now()}:{}),...(sure?{sure:true}:{})};await db.put('logins',{id:lid,member:id,email,salt,hash:pw,at:Date.now()});await db.put('members',m);return m});return r
}
export const byEmail=async(h,email)=>(await run(h.id,async db=>{const l=await db.get('logins',loginId(email));return l?db.get('members',l.member):null})).r
const AUTH={
 async signup(h,req,res,b,conf){
  const email=mailOf(b.email);need(isMail(email),'이메일을 확인해 주세요.');need(b.age===true,'만 14세 이상만 가입할 수 있어요.');need(b.agree===true,'이용약관과 개인정보 이용에 동의해 주세요.');await limit(h.id,'join|'+ipOf(req),30);await limit(h.id,'join|all',600)
  if(conf.mailCheck){if(!b.code){await limit(h.id,'code|'+ipOf(req),12);await limit(h.id,'code|all',100);await sendCode(h,email,'가입을 마치는 인증번호예요.');return {code:true}}await useCode(h,email,b.code)}
  return open(res,h,await createMember(h,{...b,email,password:b.password??'',sure:!!conf.mailCheck}))
 },
 async login(h,req,res,b){const email=mailOf(b.email);await limit(h.id,'login|'+ipOf(req),120);const l=await tryLogin(h,email,b.password),{r:m}=await run(h.id,db=>db.get('members',l.member));need(m,'이메일이나 비밀번호가 맞지 않아요.',401);return open(res,h,m,m.sv||0)},
 async logout(h,req,res){const t=tokenOf(req,h);if(t)await run(h.id,db=>db.del('sess',digest(t)));put(res,cookie(h,'',0));return true},
 async code(h,req,res,b){const email=mailOf(b.email);need(isMail(email),'이메일을 확인해 주세요.');await limit(h.id,'code|'+ipOf(req),12);await limit(h.id,'code|all',100);if(await byEmail(h,email))await sendCode(h,email,'비밀번호를 다시 정하는 인증번호예요.');return true},
 async reset(h,req,res,b){const email=mailOf(b.email);pwOk(b.password);await useCode(h,email,b.code);const salt=hex(16),pw=await hash(b.password,salt),{r:m}=await run(h.id,async db=>{const l=await db.get('logins',loginId(email));need(l,'가입한 적이 없는 이메일이에요.',404);delete l.miss;await db.put('logins',{...l,salt,hash:pw});const m=await db.get('members',l.member);m.sv=(m.sv||0)+1;m.sure=true;await db.put('members',m);return m});return open(res,h,m,m.sv)},
 async password(h,req,res,b,conf,me){need(me,'로그인이 필요해요.',401);const {r:l}=await run(h.id,db=>db.get('logins',loginId(me.email)));if(l?.hash)await tryLogin(h,me.email,b.old);pwOk(b.password);const salt=hex(16),pw=await hash(b.password,salt),{r:m}=await run(h.id,async db=>{const x=await db.get('logins',loginId(me.email)),m=await db.get('members',me.id);await db.put('logins',{...x,salt,hash:pw});m.sv=(m.sv||0)+1;await db.put('members',m);return m});return open(res,h,m,m.sv)},
 async social(h,req,res,b){await limit(h.id,'login|'+ipOf(req),120);return (await import('./social.mjs')).begin(h,req,res,b)},
 async hand(h,req,res,b){await limit(h.id,'login|'+ipOf(req),120);return (await import('./social.mjs')).hand(h,req,res,b)},
 async peek(h,req,res,b){return (await import('./social.mjs')).peek(h,b)},
 async finish(h,req,res,b,conf){await limit(h.id,'join|'+ipOf(req),30);return (await import('./social.mjs')).finish(h,res,b,conf,async(email,code)=>{if(!code){await limit(h.id,'code|'+ipOf(req),12);await limit(h.id,'code|all',100);await sendCode(h,email,'가입을 마치는 인증번호예요.');return {code:true}}await useCode(h,email,code)})},
 async tie(h,req,res,b){await limit(h.id,'login|'+ipOf(req),120);return (await import('./social.mjs')).join(h,res,b,(email,pw)=>tryLogin(h,mailOf(email),pw))},
 async leave(h,req,res,b,conf,me){need(me,'로그인이 필요해요.',401);const {r:l}=await run(h.id,db=>db.get('logins',loginId(me.email)));if(l?.hash)await tryLogin(h,me.email,b.password);else need(b.sure===true,'탈퇴할지 다시 확인해 주세요.');await act(h,'leave',{uid:me.id,server:true},{});const {r:tied}=await run(h.id,async db=>{const l=await db.list('links',{u:me.id});await db.del('logins',loginId(me.email));for(const t of ['sess','links'])for(const s of await db.list(t,{u:me.id}))await db.del(t,s.id);return l});if(tied.some(l=>l.x)){const {unlink}=await import('../shop/social.mjs');for(const l of tied)await unlink('hub-'+h.id,{p:l.p,id:l.x,app:l.app})}put(res,cookie(h,'',0));return true}
}

// 무료로 여는 하루 동안에는 결제를 받지 않는다. 돈만 받고 사라지는 일을 막기 위해서이고, 고객 홈페이지와 같은 기준이다
const holdPay=st=>!st.paid&&(!preview||process.env.GP_HUB_HOLD==='1')
// ---- 거래 엔진을 부른다
const conf=async db=>(await db.get('conf','main'))||{}
export async function act(h,op,c,b){
 const {r,wrote}=await run(h.id,async db=>makeCore(shape(KINDS[h.kind],(await conf(db)).custom),db,{hold:!!c.hold})({...c,server:true},op,b))
 const news=[...wrote.values()].filter(x=>x.t==='notices'&&x.body&&!x.body.seen).map(x=>x.body);const over=[...wrote.values()].filter(x=>x.t==='deals'&&x.body?.paid?.order&&x.body.state==='done').map(x=>x.body);if(over.length){const m=await import('./pay.mjs');for(const d of over)await m.after(h,d)}if(news.length)await deliver(h,news);return r
}
// ---- 알림. 화면을 닫고 있어도 휴대폰 알림이 가고, 알림을 켜지 않은 사람에게는 꼭 알아야 할 것만 이메일로 보낸다
const pushId=(h,to)=>'hub|'+h.id+'|'+to
const MAILS={quote:36e5*6,deal:0,step:36e5,ask:0,vendor:0,answer:0,bill:0,fight:0,req:36e5*6,chat:36e5*6,nag:0,report:36e5*6} // 같은 일로 다시 메일을 보내기까지 기다리는 시간
async function deliver(h,L){
 const work=L.slice(0,60).map(async n=>{
  try{
   const [k,id]=n.to.split(':'),link=k==='admin'?bossUrl(h,n.go||''):urlOf(h)+(k==='v'?'#v-':'#')+(n.go||'');let uids=[],to=''
   if(k==='u'){uids=['u:'+id];to=async()=>(await run(h.id,db=>db.get('members',id))).r?.email}
   if(k==='v'){const {r}=await run(h.id,async db=>{const v=await db.get('vendors',id),o=v?.owner?await db.get('members',v.owner):null;return {o:v?.owner,e:o?.email}});if(!r.o)return;uids=['u:'+r.o];to=async()=>r.e}
   if(k==='admin'){uids=['admin'];to=async()=>h.email}
   const m={title:h.name,body:n.t,url:new URL(link).pathname+new URL(link).search+new URL(link).hash};let got=0
   for(const u of uids)got+=await Promise.race([push(pushId(h,u),m),new Promise(r=>setTimeout(()=>r(0),4000))]).catch(()=>0)
   if(got||MAILS[n.k]===undefined)return;const wait=MAILS[n.k];if(wait)try{await limit(h.id,'mail|'+n.to+'|'+n.k,1,wait)}catch{return}
   const e=await to();if(!isMail(e))return;try{await limit(h.id,'mailday',(await stateOf(h)).paid?40:10,864e5)}catch{return} // 한 플랫폼이 구조픽 전체의 하루 메일 몫을 다 쓰지 않게 한다
   await mail({to:e,shop:h.name,subject:n.t.slice(0,60)+' · '+h.name,lines:[n.t,'휴대폰 알림을 켜 두면 메일 없이 바로 알 수 있어요.'],link,label:'열어 보기'})
  }catch(e){console.warn('hub notice',String(e.message).slice(0,80))}
 });await Promise.race([Promise.all(work),new Promise(r=>setTimeout(r,9000))])
}

// ---- 사진과 파일
// 990,000원에 들어 있는 자리. 사진과 파일을 합쳐 30GB
export const ROOM=30*1073741824
export async function room(h){const [p,{r:f}]=await Promise.all([pics.used('hub-'+h.id),run(h.id,db=>db.get('usage','files'))]);return {photos:p.n,used:p.b+(f?.b||0),cap:ROOM}}
const fits=async(h,more=0)=>{const x=await room(h);need(x.used+more<=x.cap,'이 플랫폼에 사진과 파일을 더 둘 자리가 없어요. 운영자에게 알려 주세요.',413)}
async function photo(h,b,c){
 need(c.uid||c.admin,'로그인이 필요해요.',401);await fits(h);await limit(h.id,'pic|'+(c.uid||'admin'),200)
 if(b.paper){need(typeof b.src==='string'&&b.src.length<3300000&&/^data:image\/(jpeg|png|webp);base64,/.test(b.src),'JPG, PNG, WebP 사진을 골라 주세요.');const {default:sharp}=await import('sharp');let d;try{d=await sharp(Buffer.from(b.src.split(',')[1],'base64'),{limitInputPixels:4e7}).rotate().resize(1600,2200,{fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer()}catch{need(false,'사진을 읽지 못했어요. 다른 사진을 골라 주세요.')}const id='p'+hex(8);await run(h.id,db=>db.put('papers',{id,by:c.uid,d:d.toString('base64'),at:Date.now()}));return {src:'paper:'+id}}
 const r=await pics.put('hub-'+h.id,b.src,{by:'seller',cap:200000,wide:1600});return {src:'/api/hub?pic='+r.id,w:r.w,h:r.h}
}
const TYPES={zip:'application/zip',pdf:'application/pdf',ai:'application/postscript',eps:'application/postscript',psd:'image/vnd.adobe.photoshop',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'application/octet-stream',mp4:'video/mp4',mov:'video/quicktime',mp3:'audio/mpeg',wav:'audio/wav',txt:'text/plain',docx:'application/octet-stream',xlsx:'application/octet-stream',pptx:'application/octet-stream',hwp:'application/octet-stream'}
export const filesOn=()=>r2.fileOn()
async function fileNew(h,b,c){need(filesOn(),'지금은 파일을 올릴 수 없어요.',409);need(c.vid,'업체만 올릴 수 있어요.',403);const n=clean(b.n,80).replace(/[\\/:*?"<>|]/g,' '),ext=(n.split('.').pop()||'').toLowerCase(),type=TYPES[ext],size=Math.round(+b.size);need(type,'올릴 수 없는 파일이에요. 압축(zip)해서 올려 주세요.');need(size>0&&size<=5e8,'파일은 500MB까지 올릴 수 있어요.');await limit(h.id,'file|'+c.vid,40);await fits(h,size);const id='f'+hex(12);await run(h.id,async db=>{const u=await db.get('usage','files')||{id:'files',b:0};await db.put('files',{id,by:c.vid,n,size,type,at:Date.now()});await db.put('usage',{...u,b:u.b+size})});return {id,n,size,url:r2.filePut('h/'+h.id+'/'+id,{size,type}),type}}
async function fileUrl(h,b,c){const d=await act(h,'deal',c,{id:b.deal});need([...(d.files||[]),...d.log.map(l=>l.file).filter(Boolean)].some(f=>f.id===b.id),'파일을 찾을 수 없어요.',404);const {r:f}=await run(h.id,db=>db.get('files',String(b.id)));need(f&&f.by===d.vendor,'파일을 찾을 수 없어요.',404);return {url:r2.fileGet('h/'+h.id+'/'+f.id,{file:f.n,type:f.type})}}

// ---- 요청 하나. h: 주소에 적힌 이름, as: 손님(user)·업체(vendor)·운영자(admin), op: 할 일
const LOCKED=new Set(['ask','quote','pick','order','gigBuy','book','postSave','comment','review','talk','apply','itemSave','cartSet']) // 멈춘 회원이 할 수 없는 일
const SERVER=new Set(['ntsSet','paid','paySeen','refunded','payGone','tick','payOpen','payToken','payDeal','payOk','leave'])
export async function handle(req,res,b){
 const host=String(req.headers['x-hub-host']||''),h=await find(b.h,host);need(h,'플랫폼을 찾을 수 없어요.',404);const as=['user','vendor','admin'].includes(b.as)?b.as:'user'
 const [st,seen]=await Promise.all([stateOf(h),run(h.id,async db=>{const [me,s]=await Promise.all([whoIs(db,req,h),conf(db)]);return {me,s}}).then(x=>x.r)]),{me,s}=seen
 // 사장: 구조픽에 로그인한 주인이나 구조픽 대표, 또는 사장이 정한 직원
 let boss=false,owner=false,u=null;if(as==='admin'||b.op==='me'){u=await identity(req).catch(()=>null);owner=!!u&&(u.id===h.owner||u.role==='owner');boss=owner||!!me&&(s.staff||[]).includes(me.id)}
 const X={req,res,h,as,st,me,s,boss,owner,u}
 // 한 화면이 한꺼번에 물은 것. 하나가 안 되어도 나머지는 답한다
 if(Array.isArray(b.batch))return {batch:await Promise.all(b.batch.slice(0,10).map(x=>one(X,String(x?.op||''),x?.b&&typeof x.b==='object'?x.b:{}).then(r=>({r:r??null}),e=>{const code=e.code>=400&&e.code<500?e.code:e.status>=400&&e.status<500?e.status:0;if(!code)console.error('hub',String(e.stack||e.message).slice(0,300));return {error:code?e.message:'잠시 문제가 생겼어요. 다시 해 주세요.',code:code||500}})))}
 return {r:await one(X,String(b.op||''),b.b&&typeof b.b==='object'?b.b:{})??null}
}
async function one({req,res,h,as,st,me,s,boss,owner,u},op,p){
 if(op==='me')return {me:me&&{id:me.id,name:me.name,email:me.email,vid:me.vid||''},admin:boss,owner,open:st.open}
 need(st.open||boss,'지금은 문을 닫은 플랫폼이에요.',410)
 if(Object.hasOwn(AUTH,op))return AUTH[op](h,req,res,p,s,me)
 if(as==='admin')need(boss,'운영자만 볼 수 있어요. 구조픽에 로그인해 주세요.',401)
 const c=as==='admin'?{admin:true,uid:''}:as==='vendor'?{uid:me?.id||'',vid:me?.vid||''}:{uid:me?.id||''}
 c.hold=holdPay(st)
 if(as==='vendor'){need(me,'로그인이 필요해요.',401);need(me.vid,'입점한 업체가 없어요.',403)}
 if(me?.stop&&as!=='admin')need(!LOCKED.has(op),'이용이 멈춘 계정이에요. '+(me.why||'고객센터에 문의해 주세요.'),403)
 need(!SERVER.has(op),'없는 기능이에요.',404)
 if(op==='pic')return photo(h,p,c);if(op==='fileNew')return fileNew(h,p,c);if(op==='fileUrl')return fileUrl(h,p,c)
 if(op==='push'){need(c.uid||c.admin,'로그인이 필요해요.',401);const id=pushId(h,c.admin?'admin':'u:'+c.uid);if(p.op==='test')return {sent:await push(id,{title:h.name,body:'알림이 이렇게 와요.',url:new URL(urlOf(h)).pathname})};return alertAction({id},{op:p.op,sub:p.sub,address:p.address})}
 if(op==='paper'){need(c.admin,'운영자만 볼 수 있어요.',403);const {r}=await run(h.id,db=>db.get('papers',String(p.id||'').replace('paper:','')));need(r,'서류를 찾을 수 없어요.',404);return {src:'data:image/webp;base64,'+r.d}}
 if(op==='staff'){need(owner,'플랫폼 주인만 할 수 있어요.',403);if(p.email){const m=await byEmail(h,mailOf(p.email));need(m,'이 플랫폼에 먼저 가입한 이메일이어야 해요.',404);await run(h.id,async db=>{const x=await conf(db),l=(x.staff||[]).filter(i=>i!==m.id);await db.put('conf',{...x,id:'main',staff:p.off?l:[...l,m.id].slice(0,20)})})}const {r}=await run(h.id,async db=>(await Promise.all(((await conf(db)).staff||[]).map(i=>db.get('members',i)))).filter(Boolean).map(m=>({name:m.name,email:m.email})));return r}
 if(op==='sns'){need(owner,'플랫폼 주인만 할 수 있어요.',403);const S=await import('../shop/social.mjs'),id='hub-'+h.id;if(p.provider){need(st.paid||['remove','off'].includes(p.act),'구매해서 게시한 뒤에 우리 키를 넣을 수 있어요. 그전에는 구조픽 키로 로그인돼요.',409);await S.saveKey(id,p)}return {keys:await S.keysShown(id),ways:await S.ways(id)}} // 이 플랫폼에만 쓰는 간편 로그인 키. 무료로 여는 동안과 키가 없을 때는 구조픽 공통 키로 나온다
 if(op==='slug'){need(owner,'플랫폼 주인만 할 수 있어요.',403);const to=slugOf(p.slug),why=slugWhy(to);need(!why,why);need(!await siteUsed(to),'이미 쓰는 주소예요.',409);await reg(async db=>{need(!(await db.get('slugs',to)),'이미 쓰는 주소예요.',409);const x=await db.get('hubs',h.id);await db.put('slugs',{id:to,hub:h.id,at:Date.now()});x.slug=to;await db.put('hubs',x)});forget();return {slug:to}} // 예전 주소도 계속 이 플랫폼으로 열린다
 const {money}=await import('./pay.mjs');if(op==='buy')return (await import('./make.mjs')).buy({h,u,p});if(op==='dues')return (await import('./make.mjs')).dues({h,u});if(Object.hasOwn(money,op))return money[op]({h,st,c,me,s,req,owner,p,u})
 if(op==='space'){need(c.admin,'운영자만 볼 수 있어요.',403);return room(h)}
 if(op==='ntsAgain'){need(c.admin,'운영자만 할 수 있어요.',403);need(biz.on(),'국세청 조회가 아직 켜지지 않았어요.',409);await limit(h.id,'nts|admin',200);const {r:v}=await run(h.id,db=>db.get('vendors',String(p.id||'')));need(v,'찾을 수 없는 업체예요.',404);let x;try{x=await biz.look(v.biz,{ceo:v.ceo,open:v.openDay})}catch{need(false,'국세청이 지금 답하지 않아요. 잠시 뒤에 다시 해 주세요.',409)}return act(h,'ntsSet',{sys:true},{id:v.id,nts:x})}
 if(op==='apply'){await limit(h.id,'nts|'+c.uid,20);c.nts=await biz.gate(p)}
 if(op==='confSet'&&p.info?.reg&&biz.on()&&biz.digits(p.info.reg)!==(s.info?.reg||'')&&bizOk(biz.digits(p.info.reg))){const x=await biz.look(p.info.reg).catch(()=>null),m=x&&biz.why(x);need(!m,m)}
 const out=await act(h,op,c,p)
 if(op==='confSet'){if(p.custom)await editHub(h.id,x=>{const k=cleanCustom(p.custom);x.name=k.name||KINDS[h.kind].name;x.desc=k.desc||'';x.icon=k.icon?.src||k.logo?.src||''});return {...out,staff:undefined}}
 if(op==='cancel'||op==='judge')return (await import('./pay.mjs')).giveBack(h,out,c)
 if(op==='boot')return {...out,conf:{...out.conf,custom:s.custom||null,files:filesOn(),nts:biz.on(),...(c.admin?{invite:s.invite||'',bank:s.info?.bank||null}:{})},site:{name:h.name,slug:h.slug,url:urlOf(h),kind:h.kind,paid:st.paid,open:st.open,until:st.until,...(c.admin?{receipt:h.receipt,owner,status:st.status,dom:domainReady(),host:h.dom||'',hostWait:h.hostWait||null}:{})}}
 return out
}
export async function api(req,res){
 await addrReady()
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');res.setHeader('X-Content-Type-Options','nosniff')
 try{
  if(req.method==='GET'&&req.query?.pic)return await pics.serve(req,res)
  if(req.method==='GET'&&req.query?.app!==undefined)return await (await import('./page.mjs')).page(req,res)
  if(req.method==='GET'&&req.query?.seal){res.setHeader('Access-Control-Allow-Origin','*');return res.json(await (await import('../guard/copies.mjs')).report(req.query))}
  if(req.method==='GET'&&req.query?.tick)return await (await import('./daily.mjs')).daily(req,res)
  const from=req.headers['x-hub-host']||req.headers.host;need(req.method==='POST'&&req.headers.origin==='https://'+from&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인해 주세요.',403)
  const b=req.body&&typeof req.body==='object'?req.body:{};need(JSON.stringify(b).length<(b.op==='pic'?3400000:b.op==='confSet'?300000:120000),'보낸 내용이 너무 커요.',413)
  if(b.op==='make'||b.op==='hubs'||b.op==='slugFree')return res.json({r:await (await import('./make.mjs')).make(req,b)})
  return res.json(await handle(req,res,b))
 }catch(e){
  const code=e.code>=400&&e.code<500?e.code:e.status>=400&&e.status<500?e.status:e.code===503?503:0;if(!code)console.error('hub',String(e.stack||e.message).slice(0,300))
  return res.status(code||500).json({error:code?e.message:'잠시 문제가 생겼어요. 다시 해 주세요.',code:code||500})
 }
}
