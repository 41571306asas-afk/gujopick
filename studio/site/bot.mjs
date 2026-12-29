// 자동 상담: 고객 홈페이지에 붙는 상담 단추. 홈페이지에 적힌 정보와 사장님이 적어 둔 답만으로 답한다.
// 인공지능을 부르지 않으므로 비용이 없고, 적혀 있지 않은 것은 지어내지 않고 전화나 문의로 넘긴다. 켜지 않은 홈페이지는 한 글자도 달라지지 않는다.
import {goods} from './pay-offers.mjs'
import {values} from './orig-render.mjs'
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n)
const js=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,''),code=f=>f.toString().replace(/<\//g,'<\\/')
import {botBrain,botRun} from './bot-view.mjs'
import {timeText,mergeItems,lookOut,lookPics} from '../talk-facts.mjs'
export {cleanBot,QAS} from './extra.mjs'
export {botBrain,botRun}
// 고객이 정하지 않은 예시 금액은 공개할 때 '문의'로 바뀌어 온다(honest.mjs). 숫자가 없는 금액은 모르는 것으로 본다
const won=p=>typeof p==='number'?p.toLocaleString('ko-KR')+'원':/\d/.test(p||'')?clean(p,40):''
// 바로 결제하지 않는 원본 견본의 가격표. 이름과 금액 칸이 있는 목록만 읽고, 단위를 알 수 없는 작은 숫자와 추가 금액은 뺀다
function priced(tpl,doc){
 const v=values(tpl,doc),out=[]
 for(const [k,L] of Object.entries(tpl.l||{})){
  if(L.main===undefined)continue;const at=L.f.find(([,l,s])=>s.t==='num'&&/(가격|금액|요금|수업료|비용)/.test(l)&&!/추가|기준|기본|번호|할인|마다|더함/.test(l)),d=L.f.find(([,l,s])=>s.t==='text'&&l==='설명');if(!at)continue
  const unit=/^(가격|금액|요금)$/.test(at[1])?'':at[1].replace(/(가격|금액|요금|비용)$/,'').trim()
  for(const x of v.rows(k))if(typeof x[at[0]]==='number'&&x[at[0]]>=1000)out.push({n:x[L.main],p:(unit?unit+' ':'')+won(x[at[0]]),d:d&&x[d[0]]})
 }
 return out
}
// 답에 쓰는 사실. 손님 화면에 이미 보이는 값만 싣는다(이메일과 사업자등록번호는 뺀다)
export function botFacts(tpl,doc,plain){
 const i=doc.info||{},t=(k,n=160)=>clean(i[k],n);let items=[]
 try{items=doc.kind==='orig'?(L=>L.length?L.map(x=>({n:x.n,p:x.p,o:x.o})):priced(tpl,doc))(goods(tpl,doc)):(doc.data?.items||[]).map(x=>({n:x.name,p:x.price,d:x.desc}))}catch{}
 const seen=new Set();items=items.map(x=>({n:clean(x.n,40),p:won(x.p),...(x.d?{d:clean(x.d,90)}:x.o?{d:clean(x.o,40)}:{})})).filter(x=>x.n&&!seen.has(x.n)&&seen.add(x.n)).slice(0,40);items=plain?items:mergeItems(items,doc.bot?.items,doc.bot?.only)
 const faq=doc.kind==='orig'?[]:(doc.data?.faq||[]).map(x=>({q:clean(x.title,80),a:clean(x.body,400)})).filter(x=>x.q&&x.a)
 const F={shop:t('shop',40),phone:t('phone',18),address:t('address'),hours:t('hours'),closed:t('closed'),kakao:t('kakao',300),place:t('place',350),booking:t('booking',350),items,qa:[...(doc.bot?.qa||[]).filter(x=>x.q&&x.a),...faq],hi:clean(doc.bot?.hi,120),...(doc.bot?.time?{when:timeText(doc.bot.time)}:{}),...(doc.bot?.staff?{staff:doc.bot.staff}:{})}
 return {...F,look:lookOut(doc.bot?.look,F,doc.bot?.live===true)}
}
// 무엇을 알고 있고 무엇이 비어 있는지. 편집 화면에서 채울 것을 알려 준다
export const botKnows=F=>[['영업시간',F.hours],['쉬는 날',F.closed],['주소',F.address],['전화',F.phone],['가격',F.items.some(x=>x.p)],['직접 적은 답',F.qa.length]].map(([k,v])=>[k,!!v])

// 게시 화면 맨 끝에 붙인다
export function botTail(tpl,doc,{nonce,lead,edit,talk,image}={}){
 if(edit||!doc.bot?.on)return '';const F=botFacts(tpl,doc);if(F.look)F.look=lookPics(F.look,v=>image?.(v.src)||'');const n=nonce?` nonce="${nonce}"`:''
 return `<script${n}>(${code(botRun)})(window,${js(F)},${code(botBrain)},${js({lead:lead||'',...(lead&&talk&&doc.bot.live?{talk:{u:lead,wrap:1,save:'gp-talk',...talk}}:{})})})</script>`
}
