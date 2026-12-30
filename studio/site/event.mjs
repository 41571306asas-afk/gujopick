// 신년 이벤트: 추적 링크(gujo.me/2027/…)로 들어온 손님의 홈페이지를 결제 없이 평생 무료로 연다. 누가 대상인지는 ads/server.mjs 를 거쳐 DB가 정한다.
import {priceOf} from './price.mjs'
// 플랫폼형 견본(중개, 매칭, 견적 비교)은 이벤트에서 뺀다. 플랫폼형 견본을 등록할 때 견본 정보에 platform:true 를 적거나 여기에 id를 넣는다.
export const PLATFORM=new Set([])
export const isPlatform=(doc,tpl)=>!!tpl?.platform||PLATFORM.has(doc?.tpl?.id)
export const giftTerms=per=>'2027 신년 이벤트 · 홈페이지 제작비와 월 이용료 평생 무료'+(per?' · 한 아이디에 '+per+'개':'')+' · 직접 편집 포함 · 새 도메인 구매 별도 · 쇼핑몰 등 온라인 결제 수수료 별도 · 플랫폼형 사이트 제외'
export const giftQuote=(way,now,per)=>({price:0,discount:priceOf(way),limit:0,date:now,terms:giftTerms(per)})
// 받은 돈이 0원인 채로 정식 운영을 시작한다. 결제한 홈페이지(o.paid)와 같은 길을 쓰므로 주소, 도메인 연결, 플랜이 모두 그대로 된다.
export function openGift(o,gift,way,now){
 delete o.contract;delete o.accepted
 Object.assign(o,{gift:{event:gift.event,at:now},way,quote:giftQuote(way,now,gift.per),deposit:'event:'+gift.event+':'+o.receipt,paid:now,publicKey:o.trial.key,status:'정식 운영'})
 if(!o.trial.start)o.trial={...o.trial,start:now,end:now}
}
