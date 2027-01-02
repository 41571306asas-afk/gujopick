// 고객 홈페이지 저장·게시·버전·문의. 체험, 입금 확인, 연장, 도메인은 기존 projects 흐름을 그대로 쓴다.
import {randomUUID} from 'node:crypto'
import {read,readSite,change,saveImage,preview} from '../database.mjs'
import {kick} from '../r2-photos.mjs'
import {room as roomFor,planOf,size as bytes} from './plans.mjs'
import {films,filmId,filmFile,FILM_MAX,FILM_KEY} from './film.mjs'
import {on as r2,base as r2Base,presign,peek} from '../r2.mjs'
// 영상은 저장소(R2)가 열려 있을 때만 편집기에 나온다
import {langOn,langAction} from './lang-store.mjs'
import {isLang} from './lang.mjs'
const room=(s,site,o)=>({...roomFor(s,site,o),...(langOn()?{langs:planOf(o).langs||[]}:{}),...(r2()?{film:r2Base(),video:!!planOf(o).video}:{}),...(talkOn()?{talk:!!planOf(o).talk}:{})})
import {check,digest} from '../workflow.mjs'
import {live} from '../trial.mjs'
import * as A from './address.mjs'
import {record,expired} from '../ops.mjs'
import {businessOrder,openTrial,quoteOf,sameNumber,triedBefore,TRIED} from '../self-orders.mjs'
import {FREE,isRefer,wayOf,priceOf,termsOf,WAYS as PLANS} from './price.mjs'
import {normalize,compose,switchTemplate,cleanInfo,images,samples,review,INFO} from './model.mjs'
import {understand,tradeOf} from './trade.mjs'
import {getPackage,catalog} from './catalog.mjs'
import {industries} from '../../templates/registry.mjs'
import {isOrig,fit,composeOrig,reviewOrig} from './orig-model.mjs'
import {pinned,pin} from './originals.mjs'
import {clearPrices} from './honest.mjs'
import {carry} from './renew.mjs'
import {fitPaper} from './paper.mjs'
import {policy,memOf} from './pay-offers.mjs'
import {refer,referShot,referSpec,analyze} from './refer/index.mjs'
import {referPackage} from './refer.mjs'
import {ranked,fits} from './pick.mjs'
import {tryDoc} from './try.mjs'
import {HITS,FROM,today} from './extra.mjs'
import {tell,alertAction} from './alerts.mjs'
import {mail} from '../../shop/mail.mjs'
import {guest as talkGuest,talkOn} from '../talk.mjs'
import {botFacts} from './bot.mjs'
import {sealed} from './pay-clean.mjs'
import {ticket,byKey,look,move,canGive,given,giving,shared} from './give.mjs'
import {isPartner} from './partners.mjs'
import {mode as payMode} from '../../pay/payple.mjs'
// 운영에서 급히 꺼야 하면 환경변수 GP_TEMPLATES=disabled 로 두고 다시 배포한다. 작성한 내용은 남는다.
export const siteOn=()=>!!preview||process.env.GP_TEMPLATES!=='disabled'
const must=(ok,msg,code=409)=>check(ok,msg,code)
export const docId=(kind,key)=>'doc-'+digest(kind+'|'+key)
const rowId=id=>docId('site',id),leadId=id=>docId('leads',id),hitId=id=>docId('hits',id)
const KEEP=10,LEAD_DAYS=90
// 손님 문의는 90일 뒤 지운다. 업체가 문의함을 열지 않아도 매일 정리한다.
export async function purgeLeads(at=Date.now()){
 const cut=at-LEAD_DAYS*86400000,s=(await read()).value;let removed=0
 for(const o of s.orders.filter(o=>o.kind==='site'&&o.order&&!o.wiped)){
  const old=(await read(leadId(o.receipt))).value?.rows?.filter(x=>Date.parse(x.at)<cut)||[];if(!old.length)continue
  const ids=new Set(old.map(x=>x.id)),shots=new Set(old.flatMap(x=>x.photos||[]))
  await change(r=>{r.rows=r.rows.filter(x=>!ids.has(x.id));return {value:r}},leadId(o.receipt));removed+=old.length
  if(shots.size)await change(s=>{const x=s.orders.find(y=>y.receipt===o.receipt);x.photos=x.photos.filter(p=>!shots.has(p.dataUrl));return {}})
 }
 return removed
}
// 원본 견본 문서는 만들 때의 편집 묶음과 맞춰 걸러 낸다.
const tplOf=async doc=>{const t=await pinned(doc.tpl.id,doc.tpl.version);must(t,'견본 정보를 찾을 수 없습니다. 고객센터에 알려 주세요.');return t}
const tidy=async raw=>{const doc=normalize(raw);return isOrig(doc)?fit(doc,await tplOf(doc)):doc}
// 참고 디자인의 출처와 분석 방법은 서버가 정한 값만 남긴다(금액이 여기에 달려 있다).
const guard=(doc,was)=>{if(isRefer(was)){doc.ref=doc.ref||was.ref;doc.ref.host=was.ref.host;if(was.ref.shot)doc.ref.shot=1;else delete doc.ref.shot}return doc}
const start=(pkg,pack,{label,info})=>pkg.kind==='orig'?composeOrig(pkg,{label:label||pkg.category,info,pack}):compose(pkg,pack,{label:label||pack.label,info})
const packOf=doc=>tradeOf(doc.ind)||industries.find(p=>p.id===doc.ind.id)||industries.find(p=>p.id==='general')
export const short=k=>k.slice(4,24)
const text=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f]/g,'').trim().slice(0,n)

function own(s,u,id){
 const o=s.orders.find(x=>x.kind==='site'&&x.receipt===id)
 must(o&&o.uid===u.id&&!o.expired,'홈페이지를 찾을 수 없습니다.',404);return o
}
const service=(s,site)=>site.order?s.orders.find(x=>x.kind==='service'&&x.receipt===site.order):null
// 사진은 본인이 올린 것과 견본에 등록된 것만 쓸 수 있다.
function checkPhotos(s,u,doc){
 const shared=new Set(s.orders.filter(o=>o.kind==='tpl').flatMap(o=>o.photos.map(p=>p.dataUrl))),mine=new Set(s.files.filter(f=>f.uid===u.id&&!f.deleted&&!f.removing).map(f=>f.id))
 const list=images(doc);must(list.every(k=>mine.has(k)||shared.has(k)),'직접 올린 사진만 사용할 수 있습니다. 사진을 다시 올려 주세요.')
 must(films(doc).every(k=>mine.has(k)&&!s.files.find(f=>f.id===k).wait),'직접 올린 영상만 사용할 수 있습니다. 영상을 다시 올려 주세요.')
 return list.filter(k=>mine.has(k))
}
const media=doc=>[...images(doc),...films(doc)]
// 주소 이름: 다른 홈페이지와 웹플랫폼이 쓰지 않는 이름만. 적지 않으면 상호를 영문으로 옮겨 정한다
const USED='이미 쓰고 있는 주소입니다. 다른 이름을 적어 주세요.'
const hubHas=async a=>(await import('../../hub/server.mjs')).slugUsed(a)
async function pickAddr(s,site,v){const a=A.clean(v),no=A.why(a);must(!no,no);must(!A.taken(s,a,site)&&!await hubHas(a),USED);return a}
async function firstAddr(s,site,shop){
 const t=A.roman(shop),base=A.why(t)?'shop'+(t.length>1?'-'+t:''):t
 for(let i=1;i<60;i++){const a=i>1?base+i:base;if(!A.why(a)&&!A.taken(s,a,site)&&!await hubHas(a))return a}
 return 'shop-'+randomUUID().slice(0,8)
}
const nowPhotos=row=>new Set([row.draft,row.live?.doc].filter(Boolean).flatMap(media)) // 지금 쓰는 사진
const keepPhotos=row=>[...new Set([row.draft,row.live?.doc,row.base,...row.history.map(h=>h.doc)].filter(Boolean).flatMap(media))]
async function linkPhotos(u,id,row){
 const using=nowPhotos(row),tag=(k,old)=>k+(old?'|old':''),want=keepPhotos(row).sort()
 const s=(await read()).value,o=own(s,u,id),has=o.photos.filter(p=>!p.lead).map(p=>tag(p.dataUrl,p.old)).sort()
 if(want.map(k=>tag(k,!using.has(k))).sort().join()===has.join()&&Date.now()-Date.parse(o.touched)<86400000)return
 await change(s=>{const o=own(s,u,id);const files=new Set(s.files.filter(f=>f.uid===u.id).map(f=>f.id));o.photos=[...o.photos.filter(p=>p.lead),...want.filter(k=>files.has(k)).map(dataUrl=>({dataUrl,result:'',...(using.has(dataUrl)?{}:{old:true})}))];o.touched=new Date().toISOString();return {}})
}
const summary=o=>o?{receipt:o.receipt,status:o.status,paid:!!o.paid,open:live(o),until:o.trial?.start?o.trial.end:null,key:o.trial?.key,tried:!!o.trial?.start,paying:!!o.paying,price:o.quote?.price,way:o.way||'sample',version:o.log.length,now:new Date().toISOString(),publicKey:o.publicKey||null,domain:o.custom?.active?o.custom.host:null,addr:A.addrOf(o),addrOn:A.addrOn(),url:A.homeUrl(o)}:null
export const card=(s,o)=>({id:o.receipt,shop:o.shop,industry:o.industry,tpl:o.tpl,date:o.date,touched:o.touched,published:o.v||0,way:o.way||'sample',price:priceOf(o.way||'sample'),order:summary(service(s,o)),...(giving(o)?{give:giving(o)}:{})})

// 게시(open)는 처음이면 하루 무료 공개를 시작한다. 결제 신청(open=false)은 공개하지 않고 이 시안의 금액으로 견적만 만든다.
// 견적 금액은 언제나 지금 공개하려는 시안에서 다시 구하므로, 결제 뒤 열리는 화면과 금액이 어긋나지 않는다.
function publishState(s,u,id,doc,now,{open=true,addr=''}={}){
 const site=own(s,u,id),info=doc.info,way=wayOf(doc,site.way)
 if(addr&&!site.addrs?.length){must(!A.taken(s,addr,id),USED);site.addrs=[addr]}
 const photos=checkPhotos(s,u,doc)
 const profile={v2:true,template:doc.tpl.id,shop:info.shop,representative:info.owner,registration:info.registration,phone:info.phone,industry:doc.ind.label}
 const note=(label,note='')=>o.log.push({token:digest(u.id+'|'+randomUUID()),actor:u.id,internal:false,label,note,by:'고객',date:now})
 let o=service(s,site),first=!o
 if(first){
  o=businessOrder(s,u,profile,!!preview,now,{way,open});o.site=id;o.status='견적 제안'
  note('견적 제안',open?'홈페이지 '+FREE+' 무료 공개':'공개하지 않고 결제 신청');s.orders.unshift(o);site.order=o.receipt
 }else{
  must(o.status!=='취소됨'&&!expired(o),'취소한 신청입니다. 새 홈페이지로 시작하거나 문의해 주세요.')
  must(o.shop===info.shop&&sameNumber(o.profile,info.registration),'상호와 사업자등록번호는 처음 게시한 뒤에는 바꿀 수 없습니다. 관리자에게 문의하세요.')
  if(o.paid)must(priceOf(way)<=o.quote.price,`참고 사이트 디자인은 총 ${PLANS.url.price.toLocaleString('ko-KR')}원 상품입니다. 이미 결제한 홈페이지에 적용하려면 문의해 주세요.`)
  else{
   if(o.quote.price!==priceOf(way))must(o.status!=='입금 대기','입금 확인을 기다리는 동안에는 제작 방식을 바꿀 수 없습니다. 내 프로젝트에서 입금 신청을 되돌린 뒤 다시 시도해 주세요.')
   if(open){
    if(o.trial.start===null){must(!triedBefore(s,{...profile,uid:u.id},o),TRIED(info.registration)+' 결제하고 바로 공개해 주세요.');Object.assign(o.trial,openTrial(now));note('홈페이지 '+FREE+' 무료 공개')}
    else must(live(o),'무료 공개가 끝났습니다. 결제를 확인하면 같은 주소로 다시 열립니다. 작성한 내용은 저장되어 있습니다.')
   }
   if(o.quote.price!==priceOf(way)||o.way!==way){o.quote=quoteOf(way,now);o.way=way;note('제작 방식 변경',PLANS[way].label+' · '+o.quote.price.toLocaleString('ko-KR')+'원')}
   // 조건 문구가 바뀌었으면 아직 동의하지 않은 견적에 새 문구를 넣는다. 이미 동의한 견적은 그대로 둔다
   else if(o.status!=='입금 대기'&&o.quote.terms!==termsOf(way))o.quote=quoteOf(way,now)
  }
  note(open?'홈페이지 수정 게시':'결제할 시안 저장');if(o.log.length>400)o.log.splice(1,o.log.length-400)
 }
 if(site.addrs?.length)o.addrs=[...site.addrs]
 Object.assign(o,{shop:info.shop,profile,edited:now,design:{one:info.shop},request:doc.tpl.title+' · '+doc.ind.label,images:Object.fromEntries(images(doc).map(k=>[short(k),k])),photos:photos.map(dataUrl=>({dataUrl,result:''}))})
 Object.assign(site,{shop:info.shop,industry:doc.ind.label,status:open||o.paid||live(o)?'게시됨':'결제 신청',touched:now,v:(site.v||0)+1})
 record(s,u,o,!open?'서비스 · 홈페이지 결제 신청 준비':first?'서비스 · 홈페이지 무료 게시':'서비스 · 홈페이지 수정 게시')
 return o
}
// 내용(row)을 먼저 옮기고 목록(state)을 옮긴다. 중간에 끊기면 같은 링크로 다시 눌러 이어 간다.
async function take(u,k,now){
 const s=(await read()).value,o=byKey(s,k),id=o.receipt;must(o.uid!==u.id,'내가 만든 홈페이지입니다. 받을 사장님의 계정으로 로그인해 주세요.')
 canGive(service(s,o),(await (await import('../../shop/orders.mjs')).shopDoc(id)))
 const was=o.uid,old=(await read(rowId(id))).value;must(old?.draft,'홈페이지 내용을 찾을 수 없습니다.',404)
 // 만든 사람의 다른 홈페이지도 쓰는 사진은 복사해 둔다. 어느 쪽이 지워져도 다른 쪽에 영향이 없다
 const twins=old.uid===was?shared(s,o,keepPhotos({...old,live:null,history:[]})):[];must(twins.every(k=>/^img-/.test(k)),'만든 분의 다른 홈페이지와 함께 쓰는 영상이 있어 받을 수 없습니다. 만든 분에게 영상을 다시 올려 달라고 부탁해 주세요.')
 const copy=new Map();for(const k of twins){const src=(await read(k)).value;if(!src)continue;const n='img-'+digest(u.id+'|'+randomUUID());await saveImage(n,src);copy.set(k,n)}
 const {value:row}=await change(r=>{must(r?.draft&&(r.uid===was||r.uid===u.id),'홈페이지 내용을 찾을 수 없습니다.',404);if(copy.size)r=JSON.parse([...copy].reduce((t,[a,b])=>t.replaceAll(a,b),JSON.stringify(r)));r.uid=u.id;r.live=null;r.history=[];r.rev++;r.at=now;return {value:r}},rowId(id))
 await change(s=>{move(s,u,k,keepPhotos(row),now,record);return {}})
 return {id}
}
export async function siteAction(u,b){
 must(siteOn(),'홈페이지 편집기는 준비 중입니다.',404)
 const act=b.action.slice(5),now=new Date().toISOString()
 if(act==='catalog')return {templates:await catalog(),user:{role:u.role,email:u.email,shop:u.shopName||''}}
 if(act==='template'){const pkg=await getPackage(text(b.template,40));must(pkg,'견본을 다시 선택해 주세요.');return {pkg}}
 // 넘겨받는 링크는 로그인하기 전에도 무엇인지 볼 수 있다
 if(act==='look')return look(byKey((await read()).value,b.k),u)
 must(['customer','owner'].includes(u.role),'로그인 후 이용하세요.',403)
 if(act==='take')return await take(u,text(b.k,60),now)
 if(act==='alerts')return await alertAction(u,b)
 if(act==='list'){const s=(await read()).value;return {sites:s.orders.filter(o=>o.kind==='site'&&o.uid===u.id&&!o.expired).map(o=>card(s,o)),given:given(s,u.id),partner:await isPartner(u)}}
 // 참고 사이트 분석. 실패하면 이유를 그대로 돌려주고 아무것도 만들지 않는다.
 if(act==='refer'&&b.trace&&process.env.VERCEL_ENV==='preview'){const n=[];try{const r=await analyze(text(b.url,500),{note:x=>n.push(x)});return {...n[0],spec:r.spec,stats:r.stats}}catch(e){return {fail:e.code||'오류',...n[0]}}}
 if(act==='refer')return b.image?await referShot(u,(k=>{must(/^img-[a-f0-9]{64}$/.test(k),'화면 사진을 다시 올려 주세요.');return k})(b.image)):await refer(u,text(b.url,500))
 if(act==='create'){
  // 업종 한 줄로 문구, 상품, 사진, 양식을 정한다. 알 수 없는 업종은 추측하지 않고 화면에서 되묻는다.
  const got=understand(text(b.industry,40),text(b.choice,60));must(got.pack,got.ask?.stop?got.ask.q:got.ask?.q?'업종을 조금 더 알려 주세요. '+got.ask.q:'업종을 입력해 주세요.')
  const way=['trade','url','shot'].includes(b.way)?b.way:'sample',spec=way==='url'||way==='shot'?await referSpec(text(b.ref,64)):null
  must(way!=='url'&&way!=='shot'||spec,'참고 사이트 분석 결과를 찾을 수 없습니다. 주소를 다시 분석해 주세요.')
  const pack=got.pack,pkg=spec?referPackage(spec):await getPackage(text(b.template,40)||way==='trade'&&ranked(pack)[0]);must(pkg,'견본을 다시 선택해 주세요.');must(spec||fits(pack,pkg.id||pkg.manifest.id),'이 업종은 안내 중심 견본만 쓸 수 있습니다. 다른 견본을 골라 주세요.')
  const info=cleanInfo({...(got.area?{address:got.area}:{}),...Object.fromEntries(Object.entries(b.info||{}).filter(([,v])=>v))},false),doc=way==='sample'&&b.asis===true?tryDoc(pkg,info):start(pkg,pack,{label:got.label,info}) // asis: 견본을 그대로 고쳐 보다가 저장한 경우
  const bg=fitPaper(pkg,b.bg);if(bg)doc.theme.bg=bg
  const id='ST-'+randomUUID(),how=wayOf(doc,way),row={id,uid:u.id,rev:1,draft:doc,base:doc,schema:pkg.schema||null,live:null,history:[],at:now,...(spec?{ref:b.ref}:{})}
  const s0=(await read()).value;must(s0.orders.filter(o=>o.kind==='site'&&o.uid===u.id&&Date.now()-Date.parse(o.date)<86400000).length<10,'오늘 만들 수 있는 홈페이지 수를 넘었습니다. 기존 홈페이지를 이어서 수정해 주세요.')
  if(pkg.kind==='orig')await pin(pkg)
  await change(()=>({value:row}),rowId(id))
  await change(s=>{s.orders.unshift({kind:'site',test:!!preview,receipt:id,date:now,touched:now,uid:u.id,email:u.email,shop:info.shop||'',industry:doc.ind.label,tpl:{id:doc.tpl.id,version:doc.tpl.version,title:doc.tpl.title},way:how,status:'작성 중',photos:[]});return {}})
  return {id}
 }
 const id=text(b.id,60),state=(await read()).value,site=own(state,u,id)
 const load=async()=>{const {value}=await read(rowId(id));must(value?.draft&&value.uid===u.id,'홈페이지 내용을 찾을 수 없습니다.',404);return value}
 const update=fn=>change(row=>{must(row?.uid===u.id&&row.draft,'홈페이지 내용을 찾을 수 없습니다.',404);if(b.rev!==undefined)must(row.rev===b.rev,'다른 기기나 창에서 먼저 저장했습니다. 새로고침한 뒤 이어서 수정해 주세요.');fn(row);row.rev++;row.at=now;return {value:row,rev:row.rev,draft:row.draft}},rowId(id))
 // 지난 버전으로 되돌리면 그 시안의 제작 방식을 다시 적는다.
 const sameWay=async d=>{const way=wayOf(d,isRefer(d)?'':site.way==='trade'?'trade':'sample');if(way!==(site.way||'sample')||d.tpl.id!==site.tpl.id)await change(s=>{const o=own(s,u,id);o.way=way;o.tpl={id:d.tpl.id,version:d.tpl.version,title:d.tpl.title};return {}})}
 // 영상 올리기: 자리를 잡고(start) 고객 기기에서 R2로 바로 올린 뒤 확인한다(done). 실패하면 자리를 비운다(stop)
 if(act==='film'){
  const o=service(state,site),k=String(b.k||''),fid=filmId(k),slot=()=>state.files.find(f=>f.id===fid&&f.uid===u.id&&f.site===id&&!f.deleted&&!f.removing)
  must(r2(),'영상 올리기를 준비하고 있습니다.',409)
  if(b.step==='start'){
   must(planOf(o).video,'영상은 월 9,900원 플랜부터 올릴 수 있습니다.',403);must(Number.isSafeInteger(b.size)&&b.size>1000&&b.size<=FILM_MAX,'영상은 한 편에 '+bytes(FILM_MAX)+'까지 올릴 수 있습니다.')
   const r=room(state,site,o);must(r.used+b.size<=r.cap,'남은 용량보다 큰 영상입니다. 쓰지 않는 사진을 빼거나 용량을 늘려 주세요.',413)
   const key=(randomUUID()+randomUUID()).replaceAll('-','').slice(0,40)
   await change(s=>{const L=s.files.filter(f=>f.site===id&&f.wait);must(L.length<5,'올리던 영상이 남아 있습니다. 잠시 뒤 다시 시도해 주세요.',429);s.files.push({uid:u.id,id:filmId(key),date:now,size:b.size,site:id,wait:true});return {}})
   return {k:key,put:presign(filmFile(key),{size:b.size,type:'video/mp4'})}
  }
  must(FILM_KEY.test(k)&&slot(),'올리던 영상을 찾을 수 없습니다. 다시 올려 주세요.',404)
  const end=patch=>change(s=>{const f=s.files.find(f=>f.id===fid&&f.uid===u.id);if(f)patch(f);return {}})
  if(b.step==='stop'){if(slot().wait)await end(f=>{f.removing=true;delete f.wait});return {ok:true}}
  const x=await peek(filmFile(k)).catch(()=>null)
  // MP4와 MOV는 다섯째 글자부터 ftyp 이 적혀 있다
  if(!x||x.size!==slot().size||x.head.toString('latin1',4,8)!=='ftyp'){await end(f=>{f.removing=true;delete f.wait});must(false,'영상이 끝까지 올라오지 않았거나 재생할 수 없는 파일입니다. 다시 올려 주세요.',409)}
  await end(f=>{delete f.wait});return {k,room:room((await read()).value,site,o)}
 }
 // 외국어로 보여 주기: 언어 켜고 끄기, 번역하기, 번역 고치기
 if(act==='lang'){
  const o=service(state,site),row=await load(),{drawSite}=await import('../trial.mjs')
  return await langAction(b,{id,row,plan:planOf(o),page:()=>drawSite(o,sealed(row.live.doc)),save:async fn=>(await change(r=>{must(r?.uid===u.id&&r.draft,'홈페이지 내용을 찾을 수 없습니다.',404);fn(r);return {value:r}},rowId(id))).value})
 }
 if(act==='room')return {room:room(state,site,service(state,site)),card:payMode()!=='off'}
 if(act==='open'){
  const row=await load(),leads=(await read(leadId(id))).value?.rows||[]
  return {...(isOrig(row.draft)?{tpl:await tplOf(row.draft)}:{}),plain:!!row.plain,card:payMode()!=='off',addr:A.addrOn(),room:room(state,site,service(state,site)),site:card(state,site),rev:row.rev,draft:row.draft,schema:row.schema,live:row.live?{v:row.live.v,at:row.live.at}:null,history:row.history.map(({v,at})=>({v,at})).reverse(),leads:leads.filter(x=>x.status==='신규').length,same:!!row.live&&(row.live.of?row.live.of===digest(JSON.stringify(row.draft)):JSON.stringify(row.live.doc)===JSON.stringify(row.draft))}
 }
 if(act==='save'){
  const doc=await tidy(b.doc);checkPhotos(state,u,doc)
  const r=await update(row=>{must(doc.tpl.id===row.draft.tpl.id&&doc.tpl.version===row.draft.tpl.version&&doc.kind===row.draft.kind,'견본 정보가 다릅니다. 새로고침해 주세요.');doc.tpl=row.draft.tpl;guard(doc,row.draft);row.draft=doc})
  await linkPhotos(u,id,r.value);return {rev:r.rev}
 }
 if(act==='publish'||act==='order'){
  const how={open:act==='publish'}
  must(b.consent===true,'업체 정보와 사진 공개에 동의해 주세요.')
  const row=await load();must(row.rev===b.rev,'저장이 끝나지 않았습니다. 잠시 뒤 다시 게시해 주세요.')
  const orig=isOrig(row.draft),tpl=orig?await tplOf(row.draft):null;let doc=normalize(row.draft,{strict:true});const r=orig?reviewOrig(doc,tpl,{paid:!!service(state,site)?.paid}):review(doc,packOf(doc));must(!r.block.length,r.block[0])
  must(!r.facts?.length||b.facts===true,'예시로 채운 문구와 금액이 우리 업체와 맞는지 확인해 주세요.');if(orig&&r.facts.length)doc.facts=true
  if(b.prices!==true)doc=clearPrices(doc,packOf(doc),tpl) // 고객이 정하지 않은 예시 금액은 공개 화면에서 문의로 바꾼다
  {const P=policy(tpl,doc,tradeOf(doc.ind)||null);if(P.can)doc.pay={...doc.pay,on:P.on};doc.mem={on:memOf(doc,P),...(typeof doc.mem?.on==='boolean'?{own:1}:{})}} // 온라인 결제와 손님 회원가입을 켠 채 공개했는지 이때 정해 둔다
  if(A.addrOn()&&!site.addrs?.length)how.addr=b.addr?await pickAddr(state,id,b.addr):await firstAddr(state,id,doc.info.shop)
  publishState(structuredClone(state),u,id,doc,now,how) // 저장 전에 같은 규칙으로 먼저 확인한다.
  const saved=await update(row=>{if(row.live){row.history.push(row.live);row.history=row.history.slice(-KEEP)}row.live={v:(row.live?.v||0)+1,at:now,doc,of:digest(JSON.stringify(row.draft))}})
  let o;await change(s=>{o=publishState(s,u,id,doc,now,how);return {}})
  await linkPhotos(u,id,saved.value)
  kick(o)
  return {rev:saved.rev,order:summary(o),v:saved.value.live.v}
 }
 // 홈페이지 주소(아이디.gujo.me): 써도 되는지 보기(check)와 바꾸기. 예전 주소로 와도 새 주소로 이어진다
 if(act==='addr'){
  must(A.addrOn(),'주소를 잠시 바꿀 수 없습니다. 조금 뒤 다시 해 주세요.')
  if(b.check){if(b.name===undefined)return {name:A.addrOf(site)||await firstAddr(state,id,b.shop||site.shop)};const a=A.clean(b.name);try{return {ok:true,name:await pickAddr(state,id,a)}}catch(e){return {ok:false,name:a,why:e.message}}}
  const a=await pickAddr(state,id,b.name);must(a!==A.addrOf(site),'지금 쓰는 주소입니다.')
  let o;await change(s=>{const x=own(s,u,id),L=(x.addrs||[]).filter(k=>k!==a);must(!A.taken(s,a,id),USED);must(L.length<A.MAX,'주소를 더 바꿀 수 없습니다. 구조픽에 문의해 주세요.');x.addrs=[...L,a];o=service(s,x);if(o)o.addrs=[...x.addrs];return {}})
  return {name:a,order:summary(o)}
 }
 if(act==='version'){const row=await load(),h=b.v==='live'?row.live:b.v==='base'?{doc:row.base}:row.history.find(x=>x.v===b.v);must(h,'해당 버전을 찾을 수 없습니다.');return {doc:h.doc,...(isOrig(h.doc)?{tpl:await tplOf(h.doc)}:{})}}
 if(act==='restore'){const r=await update(row=>{const h=b.v==='live'?row.live:row.history.find(x=>x.v===b.v);must(h,'해당 버전을 찾을 수 없습니다.');row.draft=structuredClone(h.doc)});await sameWay(r.draft);return {rev:r.rev,draft:r.draft}}
 if(act==='reset'){const r=await update(row=>{const base=structuredClone(row.base),{pop,bot}=row.draft;row.draft=b.mode==='all'?{...base,info:row.draft.info}:isOrig(base)?{...base,info:row.draft.info,l:row.draft.l,i:row.draft.i}:{...row.draft,theme:base.theme,menu:base.menu,sections:base.sections,sz:base.sz};if(pop)row.draft.pop=pop;if(bot)row.draft.bot=bot});return {rev:r.rev,draft:r.draft}}
 // 견본 바꾸기, 참고 사이트 디자인 입히기, 일반 시안으로 돌아가기. 금액은 바뀐 시안에서 다시 정해진다.
 if(act==='switch'||act==='design'||act==='plain'){
  const spec=act==='design'?await referSpec(text(b.ref,64)):null;must(act!=='design'||spec,'참고 사이트 분석 결과를 찾을 수 없습니다. 주소를 다시 분석해 주세요.')
  const cur=(await load()).draft,pack0=packOf(cur),pkg=spec?referPackage(spec):act==='switch'?await getPackage(text(b.template,40)):await getPackage(ranked(pack0)[0]);must(pkg,'견본을 다시 선택해 주세요.');must(spec||fits(pack0,pkg.id||pkg.manifest.id),'이 업종은 안내 중심 견본만 쓸 수 있습니다.');if(pkg.kind==='orig')await pin(pkg)
  // 고객이 직접 고친 품목, 제목, 색은 새 디자인에도 옮긴다. 옮기지 않기를 고르면 새 디자인 그대로 시작한다.
  const from=b.keep===false?null:isOrig(cur)?await tplOf(cur):isRefer(cur)?referPackage(cur.ref):await getPackage(cur.tpl.id,cur.tpl.version).catch(()=>null),move=(d,next)=>carry(d,next,{pack:packOf(d),from,to:pkg})
  let way;const r=await update(row=>{const d=row.draft,was=isRefer(d)
   if(act==='plain'){must(was,'이미 일반 시안입니다.');const p=row.plain;if(p){row.draft={...p.draft,info:d.info,...(d.pop?{pop:d.pop}:{}),...(d.bot?{bot:d.bot}:{})};row.base=p.base;row.schema=p.schema;way=p.way}else{row.draft=start(pkg,packOf(d),{label:d.ind.label,info:d.info});row.base=row.draft;row.schema=pkg.schema||null;way='trade'}delete row.plain;delete row.ref;return}
   if(spec&&!was)row.plain={draft:d,base:row.base,schema:row.schema,way:site.way||'sample'};if(!spec){delete row.plain;delete row.ref}else row.ref=b.ref
   const fresh=pkg.kind==='orig'||isOrig(d)?start(pkg,packOf(d),{label:d.ind.label,info:d.info}):switchTemplate(d,pkg,packOf(d));row.base=start(pkg,packOf(d),{label:d.ind.label,info:d.info});row.draft=normalize({...move(d,fresh),...(d.pop?{pop:d.pop}:{}),...(d.bot?{bot:d.bot}:{})});row.schema=pkg.schema||null;way=wayOf(row.draft,'sample')})
  await change(s=>{const o=own(s,u,id);o.tpl={id:r.draft.tpl.id,version:r.draft.tpl.version,title:r.draft.tpl.title};o.way=wayOf(r.draft,way);return {}})
  return {rev:r.rev,draft:r.draft,schema:r.value.schema||null,way:wayOf(r.draft,way)}
 }
 // 사장님에게 넘기기: 링크 만들기(give), 거두기(keep). 새로 만들면 앞서 만든 링크는 쓸 수 없다.
 if(act==='give'){
  must(await isPartner(u),'파트너로 등록된 계정에서만 넘길 수 있습니다.',403)
  canGive(service(state,site),(await (await import('../../shop/orders.mjs')).shopDoc(id)));const t=ticket(now)
  await change(s=>{const o=own(s,u,id);canGive(service(s,o));o.give=t.give;return {}});return {k:t.k,until:t.give.until}
 }
 if(act==='keep'){await change(s=>{delete own(s,u,id).give;return {}});return {}}
 if(act==='remove'){
  must(!service(state,site)||['취소됨','완료'].includes(service(state,site).status),'게시한 홈페이지는 취소 처리한 뒤 삭제할 수 있습니다.')
  await change(s=>{const o=own(s,u,id);const v=service(s,o);if(v)delete v.addrs;delete o.addrs;o.expired=true;o.wiped=true;o.photos=[];return {}})
  for(const k of [rowId(id),leadId(id),hitId(id)])await change(()=>({value:{gone:now}}),k);return {}
 }
 // 방문과 전화 횟수. 날짜별 횟수만 있고 손님 정보는 없다.
 if(act==='stats'){
  const H=(await read(hitId(id))).value?.days||{},R=(await read(leadId(id))).value?.rows||[],days=[]
  for(let i=29;i>=0;i--){const d=today(Date.now()-i*86400000);days.push({d,...Object.fromEntries(Object.keys(HITS).map(k=>[k,H[d]?.[k]||0])),l:R.filter(x=>today(Date.parse(x.at))===d).length})}
  return {days}
 }
 // 매장에 붙일 QR코드. 공개한 적이 있는 주소만 만든다.
 if(act==='qr'){
  const o=service(state,site);must(o?.trial?.start||o?.paid,'먼저 게시하면 QR코드를 만들 수 있습니다.')
  const base=A.homeUrl(o)||(preview?'https://'+(process.env.VERCEL_BRANCH_URL||process.env.VERCEL_URL||'gujo.me'):'https://gujo.me')+'/site/'+(o.publicKey||o.trial.key),{default:qr}=await import('qrcode')
  return {url:base,paid:!!o.paid,src:await qr.toDataURL(base+'?from=qr',{width:1200,margin:2,errorCorrectionLevel:'M'})}
 }
 if(act==='leads'){
  const cut=Date.now()-LEAD_DAYS*86400000,row=(await read(leadId(id))).value
  if(!row?.rows)return {rows:[]}
  if(row.rows.some(x=>Date.parse(x.at)<cut))await change(r=>{r.rows=r.rows.filter(x=>Date.parse(x.at)>=cut);return {value:r}},leadId(id))
  return {rows:row.rows.filter(x=>Date.parse(x.at)>=cut).reverse()}
 }
 if(act==='lead'){
  must(['신규','연락함','완료','삭제'].includes(b.status),'처리 상태를 확인하세요.')
  let gone=[];await change(r=>{const x=r?.rows?.find(x=>x.id===b.lead);must(x,'문의를 찾을 수 없습니다.');if(b.status==='삭제'){gone=x.photos||[];r.rows=r.rows.filter(y=>y!==x)}else x.status=b.status;return {value:r}},leadId(id))
  if(gone.length)await change(s=>{const o=own(s,u,id);o.photos=o.photos.filter(p=>!gone.includes(p.dataUrl));return {}})
  return {}
 }
 check(false,'지원하지 않는 작업입니다.',400)
}

// 손님이 고른 사진을 문의와 함께 받는 원본 견본. 네일은 올린 디자인 사진이 있어야 준비할 수 있다.
const PHOTO_ORIG=new Set(['tint'])
// 실시간 상담(talk.mjs)을 켠 홈페이지. 게시 중이고, 상담이 들어 있는 플랜이고, 사장님이 켠 곳만 새 상담을 받는다
async function talkRoom({key,host}){
 if(!talkOn()||!(host||typeof key==='string'&&key.length===36))return null
 const o=await readSite({key,host});if(!o?.site||expired(o)||!live(o)||!planOf(o).talk)return null
 const doc=sealed(await liveDoc(o.site));if(!doc?.bot?.on||!doc.bot.live)return null
 const tpl=isOrig(doc)?await pinned(doc.tpl.id,doc.tpl.version):null
 return {kind:'site',ref:o.site,owner:o.uid,name:doc.info.shop||'',facts:botFacts(tpl,doc),conf:doc.bot.time?{time:doc.bot.time}:{}}
}
// ---- 방문자 문의. 로그인 없이 받으므로 게시 중인 홈페이지, 건수, 크기를 모두 제한한다.
export async function receiveLead(req,res){
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Cache-Control','no-store')
 if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Headers','content-type');return res.status(204).end()}
 const no=(m,c=400)=>res.status(c).json({error:m})
 if(req.method!=='POST'||!siteOn())return no('접수할 수 없습니다.',404)
 const key=req.query.lead,host=req.query.website
 let talk;if(req.method==='POST')try{talk=(typeof req.body==='string'?JSON.parse(req.body):req.body)?.talk}catch{}
 if(talk&&typeof talk==='object')return res.json(await talkGuest(req,talk,()=>talkRoom({key,host}),{region:!host}))
 const o=host||typeof key==='string'&&key.length===36?await readSite({key,host}):null
 if(!o?.site||expired(o)||!live(o))return no('지금은 접수하지 않는 홈페이지입니다. 전화로 문의해 주세요.',410)
 let b;try{b=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{}
 if(!b||typeof b!=='object')return no('입력 내용을 확인해 주세요.')
 if(b.hit){if(Object.hasOwn(HITS,b.hit))await count(o.site,b.hit,b.hit==='v'&&Object.hasOwn(FROM,b.from||'')?b.from:'').catch(()=>{});return res.status(204).end()}
 if(b.website)return res.json({ok:true,no:'0000'}) // 자동 입력 프로그램용 빈칸
 const name=text(b.name,30),phone=text(b.phone,18)
 if(!name||!/^[0-9 ()+-]+$/.test(phone)||!/^\d{8,12}$/.test(phone.replace(/\D/g,'')))return no('성함과 연락처를 확인해 주세요.')
 if(b.consent!=='on'&&b.consent!==true)return no('개인정보 전달에 동의해 주세요.')
 const doc=(await read(rowId(o.site))).value?.live?.doc
 if(!doc||!isOrig(doc)&&!doc.bot?.on&&!doc.sections.some(x=>x.type==='inquiry'&&!x.hide))return no('문의 접수를 받지 않는 홈페이지입니다. 전화로 문의해 주세요.',410)
 const rows=(await read(leadId(o.site))).value?.rows||[],hour=Date.now()-3600000
 if(rows.filter(x=>Date.parse(x.at)>hour).length>=20||rows.length>=500)return no('문의가 많아 잠시 접수를 멈췄습니다. 전화로 문의해 주세요.',429)
 if(rows.some(x=>x.phone===phone&&x.message===text(b.message,500)&&Date.now()-Date.parse(x.at)<120000))return no('방금 접수한 문의입니다.',409)
 const photos=[]
 if(Array.isArray(b.photos)&&b.photos.length&&(isOrig(doc)?PHOTO_ORIG.has(doc.tpl.id):doc.form.some(f=>f.type==='photos'))){
  const {default:sharp}=await import('sharp')
  for(const src of b.photos.slice(0,3)){
   if(typeof src!=='string'||src.length>1300000||!/^data:image\/(jpeg|png|webp);base64,/.test(src))return no('사진 형식이나 용량을 확인해 주세요.')
   const buf=await sharp(Buffer.from(src.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate().resize(1280,1280,{fit:'inside',withoutEnlargement:true}).jpeg({quality:80}).toBuffer().catch(()=>null)
   if(!buf)return no('사진을 읽지 못했습니다.')
   const id='img-'+digest('lead|'+randomUUID());await saveImage(id,'data:image/jpeg;base64,'+buf.toString('base64'));photos.push(id)
  }
 }
 const at=new Date().toISOString(),id=randomUUID().slice(0,8).toUpperCase()
 const answers=doc.form.map((f,i)=>[f.label,text(b.answers?.['q'+i],80)]).filter(x=>x[1])
 await change(r=>{r=r?.rows?r:{rows:[]};r.rows.push({id,at,name,phone,...(isLang(req.query.l)?{lang:req.query.l}:{}),item:text(b.item,60),answers,message:text(b.message,500),photos,status:'신규'});return {value:r}},leadId(o.site))
 await change(s=>{const x=s.orders.find(y=>y.receipt===o.receipt),site=s.orders.find(y=>y.receipt===o.site)
  for(const k of photos){s.files.push({uid:o.uid,id:k,date:at});site.photos.push({dataUrl:k,result:'',lead:id})}
  record(s,{id:'visitor'},x,'홈페이지 문의 접수');return {}})
 // 알림이 늦거나 실패해도 문의 접수는 그대로 끝낸다.
 const link='/maker.html#/desk/'+o.site+'/leads',got=await Promise.race([tell(o.uid,{title:(doc.info.shop||'내 홈페이지')+'에 새 문의가 왔어요',body:'눌러서 바로 확인하세요.',url:link}),new Promise(r=>setTimeout(()=>r(0),4000))]).catch(()=>0)
 // 휴대폰 알림이 한 대에도 닿지 않으면 가입한 이메일로 알린다. 손님 이름과 번호, 내용은 메일에 적지 않는다
 if(!got&&o.email)await mail({to:o.email,shop:'구조픽',subject:(doc.info.shop||'내 홈페이지')+'에 새 문의가 왔습니다',lines:['홈페이지로 새 문의가 들어왔습니다. 연락처와 내용은 문의함에서 볼 수 있습니다.','휴대폰으로 바로 알림을 받으려면 운영 화면에서 알림을 켜 주세요.'],link:'https://gujo.me'+link,label:'문의 확인하기',kind:'lead'}).catch(()=>{})
 return res.json({ok:true,no:id})
}
// 날짜별 횟수만 더한다. 90일이 지난 날은 지운다.
const count=(site,k,f)=>change(r=>{const days=r?.days||{},d=today(),old=today(Date.now()-LEAD_DAYS*86400000);for(const x in days)if(x<old)delete days[x];const t=days[d]??={};t[k]=Math.min(1e6,(t[k]||0)+1);if(f){const m=t.from??={};m[f]=Math.min(1e6,(m[f]||0)+1)}return {value:{days}}},hitId(site))
// 게시 화면에 필요한 문서. 게시본만 읽고, 작성 중인 내용은 내보내지 않는다.
export async function liveDoc(id){return (await read(rowId(id))).value?.live?.doc||null}
// 손님 화면을 그릴 때는 켜 둔 언어도 함께 읽는다
export async function liveSite(id){const v=(await read(rowId(id))).value;return {doc:v?.live?.doc||null,lang:v?.lang||null}}
export {samples,INFO}
