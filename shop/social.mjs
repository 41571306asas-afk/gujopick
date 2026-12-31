// 손님 간편 로그인: 카카오, 네이버, 구글. 키는 구조픽 운영자가 모든 홈페이지에 함께 쓸 것을 넣거나, 사장님이 자기 홈페이지에만 쓸 것을 넣는다(사장님 것이 먼저).
// 키를 넣고 켠 것만 단추가 보인다. 비밀 값은 비공개 문서에만 두고 어떤 화면에도 돌려주지 않는다.
// 돌아오는 주소는 https://gujo.me/login/kakao, /login/naver, /login/google 세 개로 모든 홈페이지가 같다.
import {randomBytes} from 'node:crypto'
import {read,change,preview} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import * as O from './orders.mjs'
import * as M from './members.mjs'
export const NAMES={kakao:'카카오',naver:'네이버',google:'구글'},LIST=Object.keys(NAMES)
const doc=(k,v)=>'doc-'+digest(k+'|'+v),now=()=>new Date().toISOString(),text=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,n),hex=()=>randomBytes(32).toString('hex')
const keysDoc=scope=>doc('social',scope),keys=async scope=>(await read(keysDoc(scope))).value?.keys||{}
export const HOST=preview?'https://'+(process.env.VERCEL_BRANCH_URL||process.env.VERCEL_URL||'gujo.me'):'https://gujo.me'
// ---- 키 넣기. scope: all(구조픽 공통) 또는 홈페이지 번호
const RULE={kakao:[/^[a-f0-9]{32}$/,'카카오 REST API 키는 영문과 숫자 32자리입니다.'],naver:[/^[\w-]{10,40}$/,'네이버 Client ID를 확인해 주세요.'],google:[/^[\w-]+\.apps\.googleusercontent\.com$/,'구글 클라이언트 ID는 .apps.googleusercontent.com으로 끝납니다.']}
export async function saveKey(scope,b){
 const p=String(b.provider||'');check(NAMES[p],'지원하지 않는 로그인입니다.',400)
 if(b.act==='remove'){await change(v=>{const k={...(v?.keys||{})};delete k[p];return {value:{keys:k}}},keysDoc(scope));return}
 if(b.act==='on'||b.act==='off'){await change(v=>{check(v?.keys?.[p],'키를 먼저 넣어 주세요.',400);v.keys[p].on=b.act==='on';return {value:v}},keysDoc(scope));return}
 const adm=text(b.admin,100);check(!adm||p==='kakao'&&/^[a-f0-9]{32}$/.test(adm),'카카오 어드민 키는 영문과 숫자 32자리입니다.',400)
 if(b.act==='admin'){check(adm,'어드민 키를 넣어 주세요.',400);await change(v=>{check(v?.keys?.[p],'키를 먼저 넣어 주세요.',400);v.keys[p].admin=adm;return {value:v}},keysDoc(scope));return}
 const id=text(b.id,200),secret=text(b.secret,300),old=(await keys(scope))[p];check(RULE[p][0].test(id),RULE[p][1],400);check(secret||old?.id===id,'Client Secret을 넣어 주세요.',400);check(!secret||/^[\x21-\x7e]{6,300}$/.test(secret),'Client Secret을 빈칸 없이 그대로 붙여 넣어 주세요.',400)
 await change(v=>({value:{keys:{...(v?.keys||{}),[p]:{id,secret:secret||old.secret,on:true,at:now(),...(adm||old?.id===id&&old.admin?{admin:adm||old.admin}:{})}}}}),keysDoc(scope))
}
// 화면에 보일 것. 비밀 값은 넣었는지만 알린다
export async function keysShown(scope){const k=await keys(scope);return LIST.map(p=>({p,name:NAMES[p],set:!!k[p],on:!!k[p]?.on,adm:!!k[p]?.admin,id:k[p]?k[p].id.slice(0,6)+'…'+k[p].id.replace(/\.apps\.googleusercontent\.com$/,'').slice(-3):'',back:HOST+'/login/'+p}))}
async function pick(site,p){const own=(await keys(site))[p];if(own?.on)return {...own,scope:site};const all=(await keys('all'))[p];return all?.on?{...all,scope:'all'}:null}
export async function ways(site){const [own,all]=await Promise.all([keys(site),keys('all')]);return LIST.filter(p=>own[p]?.on||all[p]?.on)}
// ---- 세 회사와 주고받기. 규격: 카카오 https://developers.kakao.com/docs/latest/ko/kakaologin/rest-api , 구글 https://developers.google.com/identity/protocols/oauth2/web-server (2026-12-30 확인), 네이버 https://developers.naver.com/docs/login/api/api.md
const AUTH={kakao:['https://kauth.kakao.com/oauth/authorize',{}],naver:['https://nid.naver.com/oauth2.0/authorize',{}],google:['https://accounts.google.com/o/oauth2/v2/auth',{scope:'openid email profile',prompt:'select_account'}]}
const TOKEN={kakao:'https://kauth.kakao.com/oauth/token',naver:'https://nid.naver.com/oauth2.0/token',google:'https://oauth2.googleapis.com/token'},ME={kakao:'https://kapi.kakao.com/v2/user/me',naver:'https://openapi.naver.com/v1/nid/me',google:'https://openidconnect.googleapis.com/v1/userinfo'}
async function json(url,o){const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000),...o}),d=await r.json().catch(()=>null);if(!r.ok||!d)throw Error('social '+new URL(url).hostname+' '+r.status+' '+text(d?.error||d?.errorcode||d?.code,40));return d}
const phoneOf=v=>{const d=String(v||'').replace(/^\+82\s*/,'0').replace(/\D/g,'').replace(/^00/,'0');return /^01\d{8,9}$/.test(d)?d:''}
// 회원번호, 이메일, 이름, 번호만 읽는다. 확인된 이메일이 아니면 이메일은 받지 않은 것으로 본다
export function person(p,d){
 if(p==='kakao'){const a=d.kakao_account||{};return {id:d.id&&String(d.id),email:a.is_email_valid===true&&a.is_email_verified===true?a.email:'',name:a.name||a.profile?.nickname||d.properties?.nickname||'',phone:phoneOf(a.phone_number)}}
 if(p==='naver'){const a=d.response||{};return {id:a.id&&String(a.id),email:'',loose:a.email||'',name:a.name||a.nickname||'',phone:phoneOf(a.mobile)}} // 네이버는 이메일을 확인했는지 알려 주지 않는다
 return {id:d.sub&&String(d.sub),email:d.email_verified===true?d.email:'',name:d.name||'',phone:''}
}
async function profile(p,k,code,state){
 if(preview&&k.id&&/^mock:/.test(code))return person(p,JSON.parse(Buffer.from(code.slice(5),'base64url').toString()))
 const t=await json(TOKEN[p],{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=utf-8'},body:new URLSearchParams({grant_type:'authorization_code',client_id:k.id,client_secret:k.secret,redirect_uri:HOST+'/login/'+p,code,...(p==='naver'?{state}:{})}).toString()});if(!t.access_token)throw Error('social token '+text(t.error,40))
 return person(p,await json(ME[p],{headers:{Authorization:'Bearer '+t.access_token}}))
}
// ---- 로그인
const BIND='__Host-gpo',bound=req=>(/(?:^|;\s*)__Host-gpo=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')||[])[1]||'',put=(res,c)=>{const v=res.getHeader?.('Set-Cookie');res.setHeader('Set-Cookie',v?[].concat(v,c):c)}
// 사장님이 자기 앱을 쓰면 카카오 회원번호가 그 앱의 번호라, 구조픽 앱의 같은 번호와 다른 사람이다. 그래서 앱까지 함께 적어 찾는다
export const whose=x=>(x.own&&x.app?x.app+'|':'')+x.id
const hubBack=(s,to)=>(s.hub.host?'https://'+s.hub.host+'/':'/app/'+encodeURIComponent(s.key))+(to==='hello'?'':'?so='+encodeURIComponent(to))+(s.hub.back||''),back=(s,to)=>s.hub?hubBack(s,to):'/member.html?s='+encodeURIComponent(s.key)+(s.cart?'&back=cart':'')+(s.o?'&o='+encodeURIComponent(s.o):'')+'#/'+to
export async function begin(res,S,b){
 const p=String(b.provider||''),k=NAMES[p]&&await pick(S.o.site,p);check(k,'지금은 쓸 수 없는 로그인입니다.',409)
 const state=hex(),tie=hex();await change(()=>({value:{site:S.o.site,key:S.key,p,scope:k.scope,tie:digest(tie),at:Date.now(),cart:b.back==='cart',o:O.orderId(b.o)?b.o:'',...(S.hub?{hub:S.hub}:{})}}),doc('ostate',digest(state)));if(S.bind)S.bind(tie);else put(res,`${BIND}=${tie}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600`)
 if(preview&&/^mock|^0{32}$|^000/.test(k.id))return {go:(S.hub?.host?HOST:'')+'/api/shop?login='+p+'&mock=1&state='+state}
 return {go:AUTH[p][0]+'?'+new URLSearchParams({response_type:'code',client_id:k.id,redirect_uri:HOST+'/login/'+p,state,...AUTH[p][1]})}
}
const link=(site,p,id)=>doc('mlink',site+'|'+p+'|'+id),pend=t=>doc('mpend',digest(t)),PEND=doc('social','pending')
// 가입을 끝내지 않고 간 손님이 회사에서 받아 온 이름과 번호를 지운다. 매일 돈다
export async function sweep(at=Date.now()){const old=((await read(PEND)).value?.list||[]).filter(x=>x[1]<at);for(const [k] of old)await change(()=>({value:{until:0}}),k);if(old.length)await change(v=>({value:{list:(v?.list||[]).filter(x=>x[1]>=at)}}),PEND);return old.length}
// 세 회사에서 돌아온 손님. 같은 브라우저에서 시작한 로그인만, 한 번만 받는다
export async function callback(req,res){
 const q=req.query||{},p=String(q.login||''),send=to=>{put(res,`${BIND}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`);res.setHeader('Location',to);return res.status(303).end()}
 if(!NAMES[p]||!/^[a-f0-9]{64}$/.test(q.state||''))return send('/member.html')
 if(q.mock)return mock(req,res,p)
 let s;await change(v=>{s=v?.p&&!v.used?{...v}:null;return {value:v?{...v,used:1}:{used:1}}},doc('ostate',digest(q.state)))
 const far=!!s?.hub?.host // 사장님 도메인에서 시작한 로그인. 쿠키가 그 도메인에 있어 같은 브라우저인지는 거기로 돌아가서 확인한다(hub/social.mjs hand)
 if(!s||s.p!==p||Date.now()-s.at>600000||!far&&digest(bound(req))!==s.tie)return send(s?back(s,'oops'):'/member.html')
 if(q.error||!q.code)return send(back(s,q.error==='access_denied'?'login':'oops'))
 try{
  const k=(await keys(s.scope))[p];check(k,'키 없음',409);const x=await profile(p,k,String(q.code),q.state);check(x.id,'회원번호 없음',409);x.app=digest(k.id);x.own=p==='kakao'&&s.scope!=='all'
  if(s.hub){const H=await import('../hub/social.mjs');return send(back(s,far?await H.hold(s.hub,p,x,s.tie):await H.arrive(res,s.hub,p,x)))} // 웹플랫폼 회원
  const S=await O.shopBy(s.key)
  const L=(await read(link(s.site,p,whose(x)))).value,m=L?.email&&await M.byEmail(s.site,L.email);if(m&&m.id===L.id){await M.start(res,s.site,m);return send(back(s,'hello'))}
  const email=M.cleanMail(x.email),old=email&&await M.byEmail(s.site,email)
  // 이메일이 확인된 회원이면 바로 잇는다. 확인한 적 없는 이메일로 만든 회원은 남이 먼저 만들어 둔 것일 수 있어 비밀번호를 묻는다
  if(old?.sure){await join(s.site,old,p,x);await M.start(res,s.site,old);return send(back(s,'hello'))}
  if(!old&&!S.mem)return send(back(s,'closed'))
  const t=hex();await change(()=>({value:{site:s.site,p,id:x.id,app:x.app,...(x.own?{own:true}:{}),email,loose:M.cleanMail(x.loose),name:text(x.name,30),phone:x.phone,ask:!!old,until:Date.now()+1200000}}),pend(t));await change(v=>({value:{list:[...(v?.list||[]),[pend(t),Date.now()+1200000]]}}),PEND);return send(back(s,(old?'link/':'social/')+t))
 }catch(e){console.warn('social',p,String(e.message).slice(0,90));return send(back(s,'oops'))}
}
async function join(site,m,p,x){await change(()=>({value:{email:m.email,id:m.id,at:now()}}),link(site,p,whose(x)));await M.tie(site,m.email,{p,id:x.id,...(x.app?{app:x.app}:{}),...(x.own?{own:true}:{})})}
const waiting=async(site,t)=>{const v=/^[a-f0-9]{64}$/.test(t||'')?(await read(pend(t))).value:null;check(v?.site===site&&v.until>Date.now(),'시간이 지났습니다. 로그인을 다시 해 주세요.',409);return v}
export async function socialApi(res,S,b){
 const site=S.o.site
 if(b.op==='m.social')return begin(res,S,b)
 const v=await waiting(site,b.t),done=()=>change(()=>({value:{until:0}}),pend(b.t))
 if(b.op==='m.peek')return {name:v.name,phone:v.phone,email:v.email,loose:v.loose||'',by:NAMES[v.p],ask:v.ask}
 if(b.op==='m.finish'){check(!v.ask,'이미 가입한 이메일입니다. 비밀번호로 연결해 주세요.',409);const m=await M.create(site,S,{...b,email:v.email||b.email},{sure:!!v.email});await join(site,m,v.p,v);await done();return {me:await M.start(res,site,await M.byEmail(site,m.email))}}
 if(b.op==='m.tie'){const m=await M.login(site,v.email||M.cleanMail(b.email),b.password);await join(site,m,v.p,v);if(v.email)await M.prove(site,v.email);await done();return {me:await M.start(res,site,await M.byEmail(site,m.email))}}
 check(false,'지원하지 않는 요청입니다.',400)
}
export async function forget(site,links){for(const x of links||[]){await change(()=>({value:{gone:now()}}),link(site,x.p,whose(x)));await unlink(site,x)}}
// 탈퇴한 사람의 카카오 연결을 끊는다. 어드민 키를 넣었을 때만 하고, 실패해도 탈퇴는 그대로 끝난다.
// 회원번호는 앱마다 다르므로 가입할 때 쓴 앱의 키가 지금도 있을 때만 부른다. 다른 앱의 키로 부르면 남의 연결을 끊을 수 있다.
// 같은 앱으로 다른 홈페이지에도 가입한 사람은 다음 로그인 때 동의 화면을 한 번 더 볼 뿐, 회원번호가 그대로라 그 가입은 유지된다.
export async function unlink(site,{p,id,app}){
 if(p!=='kakao'||!app||!/^\d{1,20}$/.test(id||''))return false
 for(const scope of [site,'all']){const k=(await keys(scope)).kakao;if(!k?.admin||digest(k.id)!==app)continue
  try{await json('https://kapi.kakao.com/v1/user/unlink',{method:'POST',signal:AbortSignal.timeout(5000),headers:{Authorization:'KakaoAK '+k.admin,'Content-Type':'application/x-www-form-urlencoded;charset=utf-8'},body:new URLSearchParams({target_id_type:'user_id',target_id:id}).toString()});return true}
  catch(e){console.warn('social unlink',String(e.message).slice(0,90));return false}}
 return false
}
// 프리뷰의 모의 동의 화면. 시험용 키(0으로 시작)일 때만 쓴다
function mock(req,res,p){
 check(preview,'없는 화면입니다.',404);const q=req.query,sample={kakao:{id:9001,kakao_account:{email:'kakao@example.invalid',is_email_valid:true,is_email_verified:true,name:'김카카오',phone_number:'+82 10-1111-2222'}},naver:{response:{id:'nv9001',email:'naver@example.invalid',name:'이네이버',mobile:'010-3333-4444'}},google:{sub:'gg9001',email:'google@example.invalid',email_verified:true,name:'박구글'}}[p],to='/api/shop?login='+p+'&state='+q.state,code='mock:'+Buffer.from(JSON.stringify(sample)).toString('base64url'),a='display:block;padding:15px;margin-top:10px;border-radius:14px;text-align:center;font-weight:700;text-decoration:none;'
 res.setHeader('Content-Type','text/html; charset=utf-8');return res.status(200).send(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>모의 로그인</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f3f4f7;font:16px/1.5 Pretendard,system-ui,'Noto Sans KR',sans-serif"><main style="background:#fff;border-radius:24px;padding:28px;width:min(380px,calc(100vw - 32px));box-sizing:border-box"><p style="margin:0;color:#8f5600;font-weight:650">모의 ${NAMES[p]} 로그인 · 실제 계정을 쓰지 않습니다</p><a id="ok" href="${to}&code=${encodeURIComponent(code)}" style="${a}background:#1f62f2;color:#fff">동의하고 계속</a><a id="no" href="${to}&error=access_denied" style="${a}background:#f1f3f6;color:#38414f">취소로 시험</a></main></body></html>`)
}
