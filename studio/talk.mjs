// 상담 채팅 서버. 손님이 남긴 말에 정해 둔 답을 먼저 주고, 사장님이 상담함(/talk.html)에서 이어받아 답한다.
// 답은 화면이 아니라 여기서 고른다(botBrain). 손님이 자동 안내의 글을 지어내 대화에 남길 수 없게 하기 위해서다.
import {randomUUID,createHash} from 'node:crypto'
import {getVercelOidcToken} from '@vercel/oidc'
import {check} from './workflow.mjs'
import * as r2 from './r2.mjs'
import {botBrain} from './site/bot-view.mjs'
import {meFacts,meSkin,cleanConf} from './talk-facts.mjs'
const url='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-talk'
export async function db(op,d={},sid=''){
 const token=process.env.VERCEL?await getVercelOidcToken():'local'
 const r=await fetch(url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op,sid,d}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('talk '+r.status)
 return r.json()
}
export const talkOn=()=>process.env.VERCEL_ENV==='production'||!process.env.VERCEL
const line=(v,n)=>String(v??'').normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n)
const uuid=v=>{check(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(String(v||'')),'다시 골라주세요.',400);return v}
const said=r=>{if(!r.login)check(!r.error,r.error,409);return r}
// 접속 주소는 그대로 남기지 않는다. 같은 사람이 여러 번 여는 것을 막는 데에만 쓰는 값이다
// 고객 도메인의 손님은 중간 서버를 거쳐 와서 주소가 모두 같다. 그때는 대화 열쇠로 나눈다
const visitor=(req,key,direct)=>createHash('sha256').update('gp-talk|'+(direct?String(req.headers?.['x-forwarded-for']||'').split(',')[0].trim()+'|'+String(req.headers?.['user-agent']||''):key)).digest('hex')
// 들어온 곳, 기기, 브라우저. 브라우저가 알려 준 값 가운데 정해진 것만 짧게 남긴다
export function visit(req,s={},region=true){
 const ua=region?String(req.headers?.['user-agent']||''):line(s.ua,300),pick=(L)=>(L.find(([r])=>r.test(ua))||[])[1]||''
 const br=pick([[/KAKAOTALK/i,'카카오톡 앱'],[/NAVER\(/i,'네이버 앱'],[/Instagram/,'인스타그램 앱'],[/FBA[NV]/,'페이스북 앱'],[/DaumApps/,'다음 앱'],[/Whale\//,'네이버 웨일'],[/SamsungBrowser/,'삼성 인터넷'],[/Edg/,'엣지'],[/OPR\//,'오페라'],[/CriOS|Chrome\//,'크롬'],[/FxiOS|Firefox/,'파이어폭스'],[/Safari/,'사파리']])
 const dv=pick([[/iPhone/,'아이폰'],[/iPad/,'아이패드'],[/Android.*Mobile/,'안드로이드 휴대폰'],[/Android/,'안드로이드 태블릿'],[/Windows/,'윈도우 컴퓨터'],[/Macintosh/,'맥 컴퓨터'],[/Linux|CrOS/,'컴퓨터']])
 let city='';if(region&&String(req.headers?.['x-vercel-ip-country']||'')==='KR')try{city=line(decodeURIComponent(String(req.headers?.['x-vercel-ip-city']||'')),30)}catch{}
 let from='';try{const h=new URL(String(s.ref||'')).hostname.toLowerCase();if(/^[a-z0-9.-]{3,80}$/.test(h))from=h}catch{}
 return Object.fromEntries(Object.entries({from,utm:line(s.utm,40),word:line(s.word,60),post:line(s.post,60),page:line(s.page,60),br,dv,city}).filter(x=>x[1]))
}
async function photos(list){
 const L=Array.isArray(list)?list.slice(0,5):[];if(!L.length)return []
 check(r2.fileOn(),'지금은 사진을 보낼 수 없어요.',409)
 const {default:sharp}=await import('sharp')
 return Promise.all(L.map(async src=>{
  check(typeof src==='string'&&src.length<1500000&&/^data:image\/(jpeg|png|webp);base64,/.test(src),'사진 형식이나 크기를 확인해 주세요.',400)
  // 다시 저장하면서 촬영 위치 같은 사진 속 정보는 지운다
  const body=await sharp(Buffer.from(src.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate().resize(1400,1400,{fit:'inside',withoutEnlargement:true}).jpeg({quality:80}).toBuffer().catch(()=>null)
  check(body,'사진을 못 읽었어요. 다른 사진으로 보내주세요.',400)
  const id=randomUUID(),key='t/'+id+'.jpg';await r2.filePutBody(key,body,'image/jpeg');return {id,key,size:body.length}
 }))
}
const WHY={call:'손님이 사장님을 찾고 있어요',want:'손님이 연락처를 남겼어요',say:'손님이 말을 걸었어요'}
// 알림 글에는 손님 이름, 번호, 대화 내용을 넣지 않는다
async function ring(x,tell){
 const note={title:WHY[x.why]||WHY.say,body:(x.name?x.name+' 상담, ':'')+'눌러서 답해 주세요.',url:'/talk.html#'+x.id}
 await Promise.race([tell(x,note),new Promise(ok=>setTimeout(ok,6000))]).catch(e=>console.warn('talk ring',e.message))
}
export async function tellOwner(x,note){
 const {tell}=await import('./site/alerts.mjs'),n=await tell(x.member,note).catch(()=>0)
 if(n)return
 // 상담함에서 켠 알림이 없으면 구조픽 ME에서 켜 둔 기기로 보낸다. 그 기기도 없을 때만 장부가 이메일을 함께 준다
 if(!x.mail){if(x.kind==='me'){const {push}=await import('../pay/market-db.mjs');await push(x.member,{title:note.title,body:note.body,tab:'inbox'})}return}
 // 알림을 받을 기기가 하나도 없으면 가입한 이메일로 알린다. 메일에도 손님 이름, 번호, 대화는 넣지 않는다
 const {mail}=await import('../shop/mail.mjs');await mail({to:x.mail,shop:'구조픽',kind:'talk',subject:note.title+(x.name?' · '+x.name:''),lines:[(x.name?x.name+' 상담창에서 ':'')+note.title+'.','상담함을 열면 바로 답할 수 있어요. 손님은 잠깐 기다리다 나갈 수 있으니 빨리 답해 주시는 게 좋아요.','휴대폰으로 상담함을 열고 알림을 켜면 메일 대신 알림으로 바로 받을 수 있어요.'],link:'https://gujo.me/talk.html#'+x.id,label:'상담함 열기'})
}
// 손님이 하는 일. room 은 처음 말을 걸 때 한 번만 부르는 함수로, 상담창이 켜져 있는지 확인하고 그곳의 정보를 준다
export async function guest(req,b,room,{region=true,tell=tellOwner}={}){
 const key=String(b.key||'');check(/^[a-f0-9]{64}$/.test(key),'상담창을 닫았다가 다시 열어주세요.',400)
 const after=Number.isSafeInteger(b.after)&&b.after>=0?b.after:0,op=String(b.op||'')
 check(['say','call','want','poll','bye','photo'].includes(op),'지원하지 않는 작업이에요.',400)
 if(op==='photo'){const r=await db('photo',{key,id:uuid(b.id)});check(r.path,'사진을 찾을 수 없어요.',404);return {src:'data:image/jpeg;base64,'+(await r2.fileBody(r.path)).toString('base64')}}
 if(op==='poll'||op==='bye')return db(op,{key,after})
 const d={key,after}
 if(op==='say'){d.t=line(b.t,500);check(d.t||b.photos?.length,'내용을 적어주세요.',400)}
 if(op==='want')Object.assign(d,{who:line(b.who,30),tel:line(b.tel,20),t:line(b.t,400),consent:b.consent===true})
 let shots=[]
 // 처음이면 대화를 만들고 나서 적는다. 사진은 대화가 있는 것을 확인한 뒤에 올린다
 const first=b.first===true
 const open=async()=>{const x=await room();check(x,'지금은 상담을 받지 않아요.',410);said(await db('start',{key,kind:x.kind,ref:x.ref,owner:x.owner,name:x.name,facts:x.facts,conf:x.conf||{},src:visit(req,b.src,region),visitor:visitor(req,key,region)}))}
 if(first)await open()
 if(op==='say'&&b.photos?.length)shots=await photos(b.photos)
 if(shots.length)d.photos=shots
 const drop=()=>Promise.all(shots.map(x=>r2.fileDrop(x.key).catch(()=>{})))
 let r=await db(op,d).catch(async e=>{await drop();throw e})
 if(r.none&&!first){await open();r=await db(op,d)}
 if(r.error||r.none)await drop()
 check(!r.none,'상담창을 닫았다가 다시 열어주세요.',409);said(r)
 const jobs=[];if(r.ring)jobs.push(ring(r.ring,tell))
 let auto=null
 if(op==='say'&&r.facts){
  // 가격이나 영업시간을 고쳤을 수 있다. 1분이 지난 정보는 페이지에서 다시 읽는다
  if(r.old&&!first){const n=await room().catch(()=>null);if(n){r.facts=n.facts;await db('facts',{key,name:n.name,facts:n.facts,conf:n.conf||{}}).catch(()=>{})}}
  const N=r.facts.staff||'사장님',to=N+(N.endsWith('님')?'께':'에게'),call=['staff',to+' 물어보기'],x=shots.length&&!d.t?{text:'사진 잘 받았어요! 이건 '+to+' 직접 보여드리는 게 정확해요. 불러드릴까요?',staff:true}:botBrain(r.facts,r.turn)(d.t),staff=x.miss||x.staff||x.person
  if(x.miss&&!x.keep)x.text='음, 이건 '+to+' 물어보는 게 제일 정확해요. 바로 불러드릴까요?'
  if(x.person)x.text='네! 아래 버튼 한 번만 눌러주시면 '+N+' 바로 불러드릴게요.'
  // 이미 사장님을 부른 뒤에는 아는 것만 답하고, 모르는 것은 사장님께 맡긴다
  if(r.mode==='auto'||!staff)auto={t:x.text,x:{...(x.act?.length||staff?{act:[...(staff?[call]:[]),...(x.act||[]).map(v=>v[0]==='ask'?(staff?null:call):v).filter(Boolean)]}:{}),...(staff?{miss:true}:{})}}
 }else if(op==='call'&&r.open===false)auto={t:'앗, 지금은 답장하는 시간이 아니에요.'+(b.when?' ('+line(b.when,60)+'에 답해요)':'')+'\n연락처 남겨주시면 보고 연락드릴게요!',x:{ask:'contact'}}
 if(auto)r={...r,...await db('auto',{key,after,...auto})}
 await Promise.all(jobs)
 const {facts,ring:_,turn,old,...out}=r;return out
}
// ME 페이지의 상담창. 공개한 페이지이고 사장님이 켠 곳만
export async function meRoom(handle){
 const h=String(handle||'').normalize('NFC').toLowerCase();if(!/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(h))return null
 const r=await db('room',{handle:h});return r.off?null:{kind:'me',ref:r.ref,owner:r.owner,name:r.name,facts:meFacts(r.doc,r.conf)}
}
// 새로 넣은 사진은 작게 줄여 번호를 붙이고, 설정에는 번호만 남긴다
async function dress(conf){
 const art=[];for(const [k,w,h] of [['photo',192,192],['cover',900,1400]]){
  const v=conf.look?.[k];if(!v||!v.startsWith('data:'))continue
  const {default:sharp}=await import('sharp'),body=await sharp(Buffer.from(v.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate().resize(w,h,k==='photo'?{fit:'cover'}:{fit:'inside',withoutEnlargement:true}).webp({quality:k==='photo'?84:74}).toBuffer().catch(()=>null)
  check(body&&body.length<420000,'사진을 못 읽었어요. 다른 사진으로 골라주세요.',400)
  const id=randomUUID();art.push({id,body:body.toString('base64')});conf.look[k]=id
 }
 return {conf,...(art.length?{art}:{})}
}
export async function art(id){const r=await db('art',{id:uuid(id)});check(r.body,'사진을 찾을 수 없어요.',404);return Buffer.from(r.body,'base64')}
export const artUrl=id=>'/api/talk?art='+id
// 사장님이 하는 일
const DESK={take:0,auto_on:0,end:0,block:0,drop:0}
export async function desk(sid,b){
 if(!sid)return {login:true}
 const op=String(b.op||''),id=()=>uuid(b.id),after=Number.isSafeInteger(b.after)&&b.after>=0?b.after:0
 if(op==='inbox')return {...said(await db('inbox',{},sid)),photo:r2.fileOn()}
 if(op==='mine')return said(await db('mine',{quick:(Array.isArray(b.quick)?b.quick:[]).slice(0,20).map(x=>line(x,300)),ring:b.ring==='all'?'all':'call',plain:b.plain===true},sid))
 if(op==='conf')return said(await db('conf',{handle:String(b.handle||'').normalize('NFC').toLowerCase().slice(0,20),...await dress(cleanConf(b.conf))},sid))
 if(op==='prices'){const r=said(await db('page',{handle:String(b.handle||'').normalize('NFC').toLowerCase().slice(0,20)},sid));return r.login?r:{items:meFacts(r.doc,{}).items,facts:meFacts(r.doc,{}),skin:meSkin(r.doc),face:/^data:image\/(jpeg|png|webp);base64,/.test(r.doc?.photo||'')&&r.doc.photo.length<700000?r.doc.photo:''}}
 if(op==='open')return said(await db('open',{id:id(),after,look:b.look===true},sid))
 if(op==='reply')return said(await db('reply',{id:id(),after,t:line(b.t,1000),...(b.ask==='contact'?{ask:'contact'}:{})},sid))
 if(op==='memo')return said(await db('memo',{id:id(),after,t:line(b.t,600)},sid))
 if(op==='who')return said(await db('who',{id:id(),after,who:line(b.who,30),tel:line(b.tel,20)},sid))
 if(op==='done')return said(await db('done',{id:id(),after,on:b.on===true},sid))
 if(Object.hasOwn(DESK,op))return said(await db(op,{id:id(),after},sid))
 if(op==='bell'){ // 알림 켜기. 홈페이지 문의 알림과 같은 기기 목록을 쓴다
  const me=said(await db('who_am_i',{},sid));if(me.login)return me
  const {alertAction}=await import('./site/alerts.mjs');return alertAction({id:me.id},{op:String(b.do||''),address:b.address,sub:b.sub})
 }
 check(false,'지원하지 않는 작업이에요.',400)
}
export async function shot(sid,id,photo){
 const r=await db('view',{id:uuid(id),photo:uuid(photo)},sid);check(!r.login,'로그인해 주세요.',401);said(r);check(r.path,'사진을 찾을 수 없어요.',404)
 return r2.fileGet(r.path,{file:'상담 사진.jpg',type:'image/jpeg',view:true})
}
// 매일: 보관 기간이 지난 상담과 사진을 지운다
export async function sweep(){
 const {keys=[]}=await db('sweep'),done=[]
 if(r2.fileOn())for(const k of keys)if(/^t\/[0-9a-f-]+\.jpg$/.test(k))await r2.fileDrop(k).then(()=>done.push(k),()=>{})
 if(done.length)await db('sweep',{done});return done.length
}
