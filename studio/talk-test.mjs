// 상담 채팅 시험(저장소 없이 되는 것): 실행 node --no-warnings studio/talk-test.mjs
import assert from 'node:assert/strict'
import {nice} from './talk-nice.mjs'
import {cleanConf,cleanTime,timeText,meFacts,josa} from './talk-facts.mjs'
import {botBrain} from './site/bot-view.mjs'
import {visit} from './talk.mjs'
for(const [t,w] of [['3만원','3만 원'],['35,000원','3만 5천 원'],['35000','3만 5천 원'],['내일 2시','내일 2시에'],['ㅇㅇ','가능합니다'],['번호 주세요','연락처를']])assert(nice(t)?.t.includes(w),t)
for(const t of ['01012345678','2026','네 그런데 토요일은 안 돼요','주차 가능합니다',''])assert.equal(nice(t),null,t)
assert.equal(nice('번호 주세요').ask,'contact')
console.log('PASS 짧은 답장 다듬기: 뜻을 아는 말만, 금액과 시각은 그대로')
assert.deepEqual(cleanTime({from:'10:00',to:'19:00',days:[1,2,2,9]}),{from:'10:00',to:'19:00',days:[1,2]});assert.equal(cleanTime({from:'10:00'}),null);assert.equal(cleanTime({days:[0,1,2,3,4,5,6]}),null);assert.equal(timeText({from:'10:00',to:'19:00',days:[0,6]}),'토, 일 10:00~19:00')
const c=cleanConf({on:true,x:1,staff:'<b>',qa:Array(99).fill({q:'a',a:'b',z:1})});assert(c.on&&c.qa.length===30&&!('x' in c)&&!('staff' in c)&&!('z' in c.qa[0]))
assert.equal(josa('담당자','과','와'),'담당자와');assert.equal(josa('사장님','과','와'),'사장님과')
console.log('PASS 설정은 정해진 값만')
const F=meFacts({name:'하나꽃집',blocks:[{kind:'menuList',label:'가격',data:{items:[{label:'꽃다발',price:'35,000원'}]}},{kind:'goods',label:'숨긴 것',hidden:true,data:{price:1000}},{kind:'goods',label:'캔들',data:{price:28000}},{kind:'faq',data:{items:[{question:'주차 되나요?',answer:'네'}]}},{kind:'mail',data:{email:'a@b.kr'}}]},{});assert(F.items.length===2&&F.items[1].p==='28,000원'&&F.qa.length===1&&!JSON.stringify(F).includes('@'))
const A=botBrain(F);assert(A('꽃다발 얼마').text.includes('35,000')&&A('주말에 웨딩 부케도 되나요').miss&&A('주차').text==='네')
console.log('PASS ME 페이지에 보이는 것만으로 답하고, 모르면 지어내지 않음')
const v=visit({headers:{'user-agent':'Mozilla/5.0 (Linux; Android 15; SM-S928N) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36 KAKAOTALK 11','x-vercel-ip-country':'KR','x-vercel-ip-city':'Seoul'}},{ref:'javascript:1',word:'꽃집\u0000'});assert.deepEqual(v,{word:'꽃집',br:'카카오톡 앱',dv:'안드로이드 휴대폰',city:'Seoul'})
console.log('PASS 들어온 길과 기기')
