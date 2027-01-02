// 고객 홈페이지의 주문과 결제. 손님은 로그인하지 않고 주문 열쇠로, 판매자와 대표는 로그인으로 확인한다. 금액은 언제나 서버가 공개된 홈페이지에서 다시 구한다.
import {identity} from '../studio/identity.mjs'
import {read} from '../studio/database.mjs'
import {check} from '../studio/workflow.mjs'
import * as payple from '../pay/payple.mjs'
import * as engine from '../pay/engine.mjs'
import * as shop from '../shop/orders.mjs'
import * as phone from '../shop/phone.mjs'
import {book as sheet,peopleBook} from '../shop/sheet.mjs'
import * as members from '../shop/members.mjs'
import * as payout from '../shop/payout.mjs'
import * as social from '../shop/social.mjs'
import {mail,isMail} from '../shop/mail.mjs'
import {expired} from '../studio/ops.mjs'
import {desk,dueWays} from '../shop/desk.mjs'
import {tell} from '../studio/site/alerts.mjs'
import {bankView,setBank} from '../studio/company.mjs'
import * as mall from '../shop/mall.mjs'
import * as pics from '../shop/pics.mjs'
import * as reviews from '../shop/reviews.mjs'
import * as perks from '../shop/perks.mjs'
import {look as leaveLook,leave} from '../studio/leave.mjs'
import {addrReady} from '../studio/site/address.mjs'
import {preview} from '../studio/database.mjs'
const host=req=>'https://'+req.headers.host
async function window_(req,o,method,token){
 check(['card','kakao','naver'].includes(method),'결제 수단을 골라 주세요.',400)
 const p=await engine.beginShop(o,method,token)
 if(payple.mode()==='mock')return {mock:'/api/pay?window='+p.oid}
 return {script:payple.script(),form:{clientKey:payple.clientKey(),PCD_PAY_TYPE:'card',PCD_PAY_WORK:'CERT',PCD_CARD_VER:'02',PCD_PAY_METHOD:{card:'appCard',kakao:'kakaoPay',naver:'naverPay'}[method],PCD_PAY_GOODS:p.goods,PCD_PAY_TOTAL:p.amount,PCD_PAY_OID:p.oid,PCD_PAYER_NO:engine.memberNo(p.payer),PCD_PAYER_NAME:o.buyer.n,PCD_PAYER_HP:o.buyer.p,PCD_PAY_ISTAX:'Y',PCD_RST_URL:host(req)+'/api/pay?back='+p.oid}}
}
// 고객사가 밀린 수수료를 카드로 낼 때
async function dueWindow(req,site,u,id){
 const p=await engine.beginDue(site.receipt,u.id,u.email,id);if(payple.mode()==='mock')return {mock:'/api/pay?window='+p.oid}
 return {script:payple.script(),form:{clientKey:payple.clientKey(),PCD_PAY_TYPE:'card',PCD_PAY_WORK:'CERT',PCD_CARD_VER:'02',PCD_PAY_GOODS:p.goods,PCD_PAY_TOTAL:p.amount,PCD_PAY_OID:p.oid,PCD_PAYER_NO:engine.memberNo(p.uid),PCD_PAYER_EMAIL:p.email,PCD_PAY_ISTAX:'Y',PCD_RST_URL:host(req)+'/api/pay?back='+p.oid}}
}
const giveBack=(oid,won)=>phone.phoneOid(oid)?phone.giveBack(oid,won):engine.giveBack(oid,won)
// 판매자 화면. 낼 수수료가 있으면 내는 방법도 함께 준다
const board=async(svc,m,u)=>more(await shop.board(svc,m),svc.site,u)
async function more(x,site,u){
 const B={...x,hub:payout.ready(),...(u?.role==='owner'?{boss:true,allow:(await shop.shopDoc(site)).phone?.allow===true}:{})},pay=await dueWays(B.dues);return pay?{...B,pay}:B
}
function file(res,name,buf){res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');res.setHeader('Content-Disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(name));return res.status(200).send(buf)}
// 결제를 확인하고 있던 주문은 볼 때마다 한 번 더 확인한다
async function fresh(id){let o=await shop.get(id);if(o.paying&&Date.now()-Date.parse(o.paying.at)>4000){await engine.resolve(o.paying.oid).catch(()=>{});o=await shop.get(id)}return o}
async function gateOf(o){try{const S=await shop.shopBy(o.key),D=await shop.shopDoc(o.site),g=shop.gate(S,D);S.cell=await shop.phoneOpen(D);return {...g,pays:shop.paysOf(S,D,g).filter(k=>k!=='bank')}}catch{return {mode:'off',why:'closed',pays:[]}}}
async function open(b){const o=await fresh(String(b.id||''));check(shop.allowed(o,b.token),'주문을 확인할 수 없습니다. 주문 번호와 휴대폰 번호로 다시 찾아 주세요.',403);return o}
const show=async o=>{const v=shop.forBuyer(o),[g,mine]=await Promise.all([v.can.pay?gateOf(o):{mode:'',why:'',pays:[]},o.reviews?shop.reviewsIn(o):{}]);return {...v,mode:g.mode,why:g.why,pays:g.pays,reviews:mine}}
// 돈 받는 계좌가 바뀌면 주인에게 알린다. 남이 계정에 들어와 계좌만 바꿔 두는 일을 바로 알아차리게 한다
async function save(site,b,u){
 const old=await shop.shopDoc(site.receipt),was=k=>old[k]?.no&&b[k]?.no&&String(b[k].no).replace(/\D/g,'')!==old[k].no;await shop.setup(site.receipt,b,site.uid===u.id?u.id:'',payout.ready()&&b.account?.info?(a,x)=>payout.verify(site.receipt,a,x):null) // 동의는 홈페이지 주인만 할 수 있다
 if(was('deposit')||was('account'))await Promise.race([tell(site.uid,{title:'돈 받는 계좌가 바뀌었습니다',body:(site.shop||'홈페이지')+' · 직접 바꾸지 않았다면 바로 확인해 주세요',url:'/maker.html#/desk/'+site.receipt+'/money'}),new Promise(r=>setTimeout(r,4000))]).catch(()=>{})
}
export default async function handler(req,res){
 await addrReady()
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');res.setHeader('X-Content-Type-Options','nosniff')
 try{
  if(req.method==='GET'&&req.query?.login)return await social.callback(req,res) // 카카오, 네이버, 구글에서 돌아온 손님
  if(req.method==='GET'&&req.query?.pic)return await pics.serve(req,res) // 상품과 후기 사진
  if(req.method==='GET'&&req.query?.mall)return await mall.html(req,res) // 상품 화면
  check(req.method==='POST'&&req.headers.origin===host(req)&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인하세요.',403)
  const b=req.body||{},big=b.op==='pic'||b.op==='item'&&b.act==='pic';check(JSON.stringify(b).length<(big?3400000:b.op==='item'?400000:30000),'요청이 너무 큽니다.',400)
  if(b.op==='ways')return res.json({phone:(await shop.config()).phone===true}) // 견본 결제 화면에서 보일 수단
  if(b.op==='legal')return res.json(await shop.legal(b.key)) // 이용약관, 개인정보처리방침, 배송·교환·환불
  if(/^m\.[a-z]+$/.test(b.op||''))return res.json(await members.memberApi(req,res,b)) // 손님 회원
  if(b.op==='reviews'){const S=await shop.shopBy(b.key);return res.json(await reviews.page(S.o.site,String(b.n||''),{sort:b.sort,pic:b.pic===true,from:b.from}))}
  if(b.op==='quote'){const S=await shop.shopBy(b.key),m=await members.who(req,S.o.site),{site,...q}=await shop.quote(b,m);return res.json({...q,me:m?{name:m.name,phone:m.phone,email:m.email,addr:m.addr||null}:null})}
  if(b.op==='place'){
   const S=await shop.shopBy(b.key),me=await members.who(req,S.o.site),r=await shop.place(b,me);if(me){await members.attach(me.site,me.email,r.id).catch(()=>{});await members.remember(me,(await shop.get(r.id)).to)?.catch(()=>{})}
   if(r.mode==='phone'){const o=await shop.get(r.id);try{return res.json({...r,pay:await phone.begin(o,r.token,host(req))})}catch(e){await shop.buyerAct(o,'drop',{}).catch(()=>{});throw e}}
   if(['off','bank'].includes(r.mode))return res.json(r);return res.json({...r,pay:await window_(req,await shop.get(r.id),b.method,r.token)})}
  if(b.op==='view')return res.json(await show(await open(b)))
  // 후기: 주문을 열 수 있는 손님만, 상품을 받은 뒤에
  if(b.op==='pic'){const o=await open(b);check(reviews.writable(o),'상품을 받은 뒤에 후기를 쓸 수 있습니다.',409);check((o.shots||0)<20*o.lines.length,'사진을 더 올릴 수 없습니다.',429);await shop.touch(o.id,v=>{v.shots=(v.shots||0)+1});return res.json(await pics.put(o.site,b.src,{by:'buyer',cap:5000,wide:1280}))}
  if(b.op==='review'){
   const o=await open(b),i=b.i|0;if(b.act==='erase'){await reviews.erase(o,i);await shop.touch(o.id,v=>{delete v.reviews?.[i]});return res.json(await show(await shop.get(o.id)))}
   check(!b.pics?.length||await pics.owns(o.site,b.pics.slice(0,5).map(String)),'사진을 다시 올려 주세요.',400);const r=await reviews.write(o,b);await shop.touch(o.id,v=>{(v.reviews??={})[i]={id:r.id}})
   const paid=r.fresh?await perks.earnReview(o,r.id):0;if(paid)await reviews.markPaid(o.site,r.n,r.id,paid);if(r.fresh)await tell(o.uid,{title:'새 후기가 올라왔습니다',body:'별 '+r.star+'개 · '+r.n+' · '+r.text.slice(0,40),url:'/maker.html#/desk/'+o.site+'/reviews'}).catch(()=>{})
   return res.json({...await show(await shop.get(o.id)),paid})
  }
  if(b.op==='find')return res.json(await shop.find(String(b.id||'').trim().toUpperCase(),b.phone))
  if(b.op==='pay'){const o=await open(b),g=await gateOf(o);if(b.method==='phone'){check(g.pays.includes('phone'),'지금은 휴대폰결제를 받지 않습니다.',409);return res.json({pay:await phone.begin(o,b.token,host(req))})}check(g.mode!=='off','아직 카드로 결제할 수 없습니다. 판매자가 연락드립니다.',409);return res.json({pay:await window_(req,o,b.method,b.token)})}
  if(b.op==='act'){const o=await open(b);await shop.buyerAct(o,b.act,b,giveBack);if(b.act==='drop'&&o.phone?.oid)await phone.drop(o.phone.oid);return res.json(await show(await shop.get(o.id)))}
  // 회원 탈퇴(public/leave.html). 본인 확인과 권한은 데이터베이스가 다시 본다
  if(b.op==='leave.look'||b.op==='leave.go'){
   check(!preview,'시험 화면에서는 탈퇴할 수 없어요. gujo.me 에서 해 주세요.',409)
   const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||'',p={member:String(b.member||''),word:String(b.word||''),password:String(b.password||''),why:String(b.why||'')}
   const {status,d}=await(b.op==='leave.go'?leave:leaveLook)(p,sid)
   if(b.op==='leave.go'&&d.ok&&!d.boss)res.setHeader('Set-Cookie','__Host-gp=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax')
   return res.status(status).json(d)
  }
  // 여기부터 로그인
  const u=await identity(req);check(u&&['customer','owner'].includes(u.role),'로그인 후 이용하세요.',401)
  if(['office','close','payout','config','due','bill','books','send','mailtest','social','company'].includes(b.op)){
   check(u.role==='owner','대표 전용입니다.',403)
   if(b.op==='close')await shop.closeWeek();if(b.op==='config')await shop.setConfig(b);if(b.op==='due')await shop.dueAct(b);if(b.op==='bill')await shop.billDues();if(b.op==='books'){const m=String(b.month||'');return file(res,'구조픽 판매 정산 '+m+'.xlsx',await sheet(m))}if(b.op==='payout')return res.json(await shop.payout(b))
   if(b.op==='social'){if(b.provider)await social.saveKey('all',b);return res.json({keys:await social.keysShown('all')})}
   if(b.op==='company'){if(!b.account)return res.json(await bankView());const r=await setBank(b,u.email||u.id);await tell(u.id,{title:'구조픽 입금 계좌가 바뀌었습니다',body:r.now.bank+' '+r.now.no+' · 직접 바꾸지 않았다면 바로 확인해 주세요',url:'/maker.html#/settle'}).catch(()=>{});if(isMail(u.email))await mail({to:u.email,shop:'구조픽',subject:'구조픽 입금 계좌가 바뀌었습니다',lines:['손님에게 안내하는 구조픽 입금 계좌를 바꿨습니다.','새 계좌: '+r.now.bank+' '+r.now.no+' '+r.now.holder,'직접 바꾸지 않았다면 비밀번호를 바꾸고 계좌를 다시 확인해 주세요.'],link:'https://gujo.me/maker.html#/settle',label:'판매 정산 열기'}).catch(()=>{});return res.json(r)}
   if(b.op==='mailtest'){check(isMail(u.email),'대표 계정에 받을 수 있는 이메일이 없습니다.',409);return res.json({ok:await mail({to:u.email,shop:'구조픽',kind:'code',subject:'구조픽 메일 시험',lines:['메일이 잘 도착했습니다.','손님에게 보내는 주문 안내와 사장님에게 보내는 알림이 이 주소에서 나갑니다.'],link:'https://gujo.me/maker.html#/settle',label:'판매 정산 열기'}),to:u.email})}
   let sent=null;if(b.op==='send')sent=await payout.payouts();else if(b.op==='office')await payout.recheck()
   return res.json({...await shop.office(),hub:payout.ready(),...(sent?{sent}:{})})
  }
  if(b.op==='counts')return res.json(await shop.counts(u.id))
  const s=(await read()).value,site=s.orders.find(x=>x.kind==='site'&&x.receipt===String(b.site||''));check(site&&!site.expired&&(site.uid===u.id||u.role==='owner'),'홈페이지를 찾을 수 없습니다.',404)
  // 관리페이지 첫 화면. 다른 고객의 화면은 대표도 여기서 열지 못하고, 기록이 남는 own.desk 로만 본다.
  if(b.op==='desk'){check(site.uid===u.id,'홈페이지를 찾을 수 없습니다.',404);return res.json(await more(await desk(s,site),site.receipt,u))}
  const svc=s.orders.find(x=>x.kind==='service'&&x.receipt===site.order)
  if(!svc||expired(svc)){ // 아직 공개하지 않은 홈페이지도 계좌는 미리 넣을 수 있다
   if(b.op==='setup')await save(site,{account:b.account,deposit:b.deposit,deal:b.deal},u);const x=await shop.shopDoc(site.receipt);return res.json({none:true,shop:site.shop||'',account:shop.hide(x.account),deposit:shop.shown(x),deal:x.deal?.at||'',hub:payout.ready()})
  }
  if(b.op==='setup'){await save(site,b,u);return res.json(await board(svc,b.month,u))}
  if(b.op==='board')return res.json(await board(svc,b.month,u))
  if(b.op==='terms'||b.op==='termsave'){ // 약관과 정책은 홈페이지 주인만 고친다
   check(site.uid===u.id,'홈페이지 주인만 고칠 수 있습니다.',403);if(b.op==='termsave')await shop.termsSave(svc,b);return res.json(await shop.termsBoard(svc,(await members.membersOf(site.receipt)).length>0))
  }
  if(b.op==='allow'){check(u.role==='owner','대표 전용입니다.',403);await shop.phoneState(site.receipt,p=>{p.allow=b.on===true});return res.json(await board(svc,b.month,u))}
  if(b.op==='phone'){ // 페이앱 연결. 운영자가 열어 준 홈페이지에서 주인만 한다
   check(await shop.phoneOpen(await shop.shopDoc(site.receipt)),'지금은 쓸 수 없는 기능입니다.',409);   check(site.uid===u.id,'홈페이지 주인만 연결할 수 있습니다.',403);if(b.act==='off')await phone.disconnect(site.receipt);else{await shop.setup(site.receipt,{deal:b.deal,phone:null},u.id);check(shop.agreed(await shop.shopDoc(site.receipt)),'판매 수수료와 정산 조건에 동의해 주세요.',400);await phone.connect({site:site.receipt,uid:site.uid,b,base:host(req)})}return res.json(await board(svc,b.month,u))
  }
  if(b.op==='payDue')return res.json({pay:await dueWindow(req,site,u,String(b.id||''))})
  if(b.op==='goods')return res.json(await mall.sellerView(svc))
  if(b.op==='item'){check(site.uid===u.id,'홈페이지 주인만 고칠 수 있습니다.',403);const r=await mall.sellerItem(svc,b);return res.json(['open','pic'].includes(b.act)?r:await mall.sellerView((await read()).value.orders.find(x=>x.kind==='service'&&x.receipt===svc.receipt)))}
  if(b.op==='reviewed'){if(!b.act)return res.json({...await reviews.sellerList(site.receipt),why:reviews.WHY});if(b.act!=='open')check(site.uid===u.id,'홈페이지 주인만 할 수 있습니다.',403);return res.json(await reviews.sellerDo(site.receipt,b,site.shop||'쇼핑몰',async r=>(await shop.get(r.o)).email))}
  if(b.op==='perks'){if(b.join||b.point||b.code){check(site.uid===u.id,'홈페이지 주인만 할 수 있습니다.',403);return res.json(await perks.save(site.receipt,b))}return res.json(await perks.view(site.receipt))}
  if(b.op==='gift'){check(site.uid===u.id,'홈페이지 주인만 할 수 있습니다.',403);await perks.gift(site.receipt,String(b.id||''),Number(b.n),b.why);return res.json(await members.personOf(site.receipt,String(b.id||'')))}
  if(b.op==='people')return res.json({list:await members.people(site.receipt),keys:await social.keysShown(site.receipt),ways:await social.ways(site.receipt)})
  if(b.op==='mykey'){check(site.uid===u.id,'홈페이지 주인만 할 수 있습니다.',403);await social.saveKey(site.receipt,b);return res.json({keys:await social.keysShown(site.receipt),ways:await social.ways(site.receipt)})}
  if(b.op==='person')return res.json(await members.personOf(site.receipt,String(b.id||'')))
  if(b.op==='memo'){await members.memo(site.receipt,String(b.id||''),b.text);return res.json({ok:true})}
  if(b.op==='forget'){check(site.uid===u.id,'홈페이지 주인만 할 수 있습니다.',403);await members.remove(site.receipt,String(b.id||''));return res.json({list:await members.people(site.receipt)})}
  if(b.op==='peopleSheet')return file(res,'손님 목록.xlsx',peopleBook(await members.people(site.receipt)))
  if(b.op==='sheet'){const m=String(b.month||'');return file(res,'판매 내역 '+m+'.xlsx',await sheet(m,site.receipt))}
  if(b.op==='order'||b.op==='do'){
   let o=await fresh(String(b.id||''));check(o.site===site.receipt,'주문을 찾을 수 없습니다.',404)
   if(b.op==='do'){await shop.sellerAct(o,b.act,b,giveBack);if(b.act==='drop'&&o.phone?.oid)await phone.drop(o.phone.oid);o=await shop.get(o.id)}
   return res.json(shop.forSeller(o))
  }
  check(false,'지원하지 않는 요청입니다.',400)
 }catch(e){
  const ok=e.status>=400&&e.status<500;if(!ok)console.error('shop',String(e.message).slice(0,90))
  return res.status(ok?e.status:503).json({error:ok?e.message:'처리 결과를 확인하지 못했습니다. 잠시 후 다시 확인해 주세요.'})
 }
}
