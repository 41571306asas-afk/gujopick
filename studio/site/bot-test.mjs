// 자동 상담 시험: 실행 node --no-warnings studio/site/bot-test.mjs
import assert from 'node:assert/strict'
import {botBrain,botFacts,botTail,botKnows,cleanBot} from './bot.mjs'
import {originals,original} from './originals.mjs'
import {composeOrig} from './orig-model.mjs'
import {render} from './orig-render.mjs'
const F={shop:'하늘미용실',phone:'02-123-4567',address:'서울시 성동구 연무장길 1',hours:'평일 10:00–19:00',closed:'매주 월요일',kakao:'',place:'',booking:'',hi:'',items:[{n:'여자 커트',p:'25,000원',d:'샴푸 포함'},{n:'남자 커트',p:'18,000원'},{n:'클리닉',p:''}],
 qa:[['주차할 수 있나요?','건물 뒤에 두 대까지 무료로 댈 수 있습니다.'],['예약을 바꿀 수 있나요?','하루 전까지는 전화로 바꿔 드립니다.'],['배송비는 얼마인가요?','3,000원입니다.'],['얼마나 걸리나요?','커트는 40분쯤 걸립니다.'],['두피 케어도 하나요?','두피 케어는 4만원입니다.']].map(([q,a])=>({q,a}))}
const ask=botBrain(F)
for(const [q,want] of [['주차 되나요','건물 뒤'],['차 댈 곳 있어요?','건물 뒤'],['몇 시까지 해요?','평일 10'],['일요일도 여나요','평일 10'],['어디에 있어요','연무장길'],['여자커트 얼마예요','25,000원'],['가격','여자 커트 25,000원'],['예약하고 싶어요','날짜'],['예약 변경 가능해요?','하루 전'],['배송비','3,000원'],['커트 얼마나 걸리나요','40분'],['두피케어 받고 싶어요','4만원'],['클리닉 얼마','문의'],['사장님 바꿔줘','자동으로'],['전화번호','02-123']])assert(ask(q).text.includes(want),q+' → '+ask(q).text)
for(const q of ['오늘 날씨 어때','환불되나요','카드 되나요'])assert(ask(q).miss,q+' 는 모른다고 해야 합니다')
console.log('PASS 물음에 맞는 답, 모르는 것은 모른다고 하고 연결')
const none=botBrain({...F,phone:'',address:'',hours:'',closed:'',items:[],qa:[]});for(const q of ['몇시까지','어디','얼마'])assert(none(q).miss&&!/undefined|null/.test(none(q).text),q)
assert.deepEqual(cleanBot('x'),{});assert.deepEqual(cleanBot({on:false,qa:[{q:'',a:''}]}),{});assert.deepEqual(cleanBot({on:true,z:1,qa:[{q:'a\u0000',a:'b',c:1}]}),{bot:{on:true,qa:[{q:'a',a:'b'}]}});assert.equal(cleanBot({qa:Array(99).fill({q:'a',a:'b'})}).bot.qa.length,30)
console.log('PASS 비어 있는 업체, 저장할 값 정리')
const o=original(originals()[0].id),d=composeOrig(o,{info:{shop:'</script><b>하늘'}}),plain=render(o,d,{nonce:'n',lead:'/l'}),on=render(o,{...d,bot:{on:true,qa:[]}},{nonce:'n',lead:'/l'})
assert(!plain.includes('gp-bot'));assert.equal(render(o,{...d,bot:{qa:[{q:'a',a:'b'}]}},{nonce:'n',lead:'/l'}),plain);assert.equal(render(o,{...d,bot:{on:true,qa:[]}},{edit:true}),render(o,d,{edit:true}));assert(on.includes('gp-bot')&&on.split('</script>').length===plain.split('</script>').length+1)
assert(!botTail(o,{...d,info:{...d.info,email:'a@b.kr',registration:'1234567890'},bot:{on:true,qa:[]}}).match(/a@b\.kr|1234567890/))
let n=0;for(const {id} of originals()){const x=original(id),f=botFacts(x,composeOrig(x,{info:{shop:'하늘'}}));for(const i of f.items)assert(i.n&&!/NaN|undefined|object/.test(i.n+i.p+(i.d||'')),id+JSON.stringify(i));if(botKnows(f)[4][1])n++}
console.log('PASS 켜지 않으면 화면 그대로, 가격을 읽는 견본 '+n+'종')
