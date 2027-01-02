// 만든 홈페이지를 사장님 계정으로 넘긴다. 결제하기 전 홈페이지만 넘기고, 공개와 결제는 받은 사람이 자기 이름으로 한다.
// 링크의 열쇠는 만든 사람 화면에 한 번만 나오고, 저장소에는 지문(h)만 둔다. 7일이 지나거나 한 번 받으면 쓸 수 없다.
import {randomBytes,randomUUID} from 'node:crypto'
import {check,digest} from '../workflow.mjs'
const must=(ok,msg,code=409)=>check(ok,msg,code)
export const GIVE_DAYS=7
const KEY=/^[A-Za-z0-9_-]{43}$/,mark=k=>digest('give|'+k)
const open=(x,at=Date.now())=>!!x?.give&&Date.parse(x.give.until)>at
// 이 홈페이지를 지금 넘겨도 되는지. shop 은 판매·예약 설정과 정산 계좌가 담긴 문서다.
export function canGive(svc,shop){
 must(!svc||!svc.paid,'결제한 홈페이지는 계약한 사람이 정해져 있어 여기서 넘길 수 없습니다. 문의해 주시면 명의 변경을 도와드립니다.')
 must(!svc||!svc.paying&&!svc.claim&&svc.status!=='입금 대기','결제를 기다리는 동안에는 넘길 수 없습니다. 결제 신청을 먼저 되돌려 주세요.')
 must(!shop||!Object.keys(shop).length,'판매나 예약 설정을 시작한 홈페이지는 정산 정보가 들어 있어 넘길 수 없습니다. 문의해 주세요.')
}
export function ticket(now){const k=randomBytes(32).toString('base64url');return {k,give:{h:mark(k),at:now,until:new Date(Date.parse(now)+GIVE_DAYS*86400000).toISOString()}}}
export function byKey(s,k){
 must(KEY.test(String(k||'')),'링크가 잘못되었습니다. 받은 주소를 다시 확인해 주세요.',404)
 const h=mark(k),o=s.orders.find(x=>x.kind==='site'&&!x.expired&&x.give?.h===h);must(o&&open(o),'이미 받았거나 기간이 지난 링크입니다. 만든 분에게 새 링크를 부탁해 주세요.',404);return o
}
// 받는 화면에 보여 줄 내용. 만든 사람의 이메일이나 연락처는 알려 주지 않는다.
export const look=(o,u)=>({shop:o.shop||'',industry:o.industry,tpl:o.tpl,until:o.give.until,mine:o.uid===u?.id})
// 만든 사람의 다른 홈페이지도 쓰는 사진. 이것은 복사해서 새 번호를 주고(store.mjs), 나머지는 주인만 바꾼다.
export const shared=(s,o,ids)=>{const on=new Set(s.orders.filter(x=>x!==o&&x.receipt!==o.order&&x.uid===o.uid&&!x.expired).flatMap(x=>(x.photos||[]).flatMap(p=>[p.dataUrl,p.result])));return ids.filter(k=>on.has(k))}
// 저장된 상태를 옮긴다. photos 는 이 홈페이지가 쓰는 사진과 영상.
export function move(s,u,k,photos,now,record){
 const o=byKey(s,k);must(o.uid!==u.id,'내가 만든 홈페이지입니다. 받을 사장님의 계정으로 로그인해 주세요.')
 const svc=o.order?s.orders.find(x=>x.kind==='service'&&x.receipt===o.order):null;canGive(svc)
 if(svc){ // 만든 사람의 무료 공개는 여기서 끝난다. 받은 사람은 자기 상호와 사업자 정보로 새로 시작한다
  svc.status='취소됨';svc.until&&delete svc.until;svc.log.push({token:digest(u.id+'|'+randomUUID()),actor:o.uid,internal:true,label:'사장님에게 넘김',note:'',by:'고객',date:now});delete svc.site
 }
 const was=o.uid
 for(const id of photos){const f=s.files.find(f=>f.id===id);if(!f)s.files.push({uid:u.id,id,date:now,site:o.receipt});else if(f.uid===was)f.uid=u.id}
 o.photos=photos.map(dataUrl=>({dataUrl,result:''}))
 Object.assign(o,{uid:u.id,email:u.email,from:{uid:was,at:now},touched:now,status:'작성 중',v:0});delete o.give;delete o.order
 record(s,u,o,'서비스 · 홈페이지를 넘겨받음');return o
}
// 넘긴 사람의 목록. 상호와 결제 여부만 보인다(받는 화면에서 미리 알린다).
export const given=(s,uid)=>s.orders.filter(o=>o.kind==='site'&&o.from?.uid===uid).map(o=>({shop:o.expired?'':o.shop||'',industry:o.industry,at:o.from.at,paid:!!s.orders.find(x=>x.kind==='service'&&x.receipt===o.order)?.paid}))
export const giving=o=>open(o)?{until:o.give.until}:null
