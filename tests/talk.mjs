// 구조픽 카톡: 채널 연결, 문구 등록과 심사 요청, 승인 뒤 보내기. 솔라피는 흉내만 낸다
import assert from 'node:assert/strict'
import {setup,notice,TALK} from '../supabase/functions/gp-tm/talk.js'
global.Deno={env:{get:()=>'mock'}}
let S={channel:null,templates:{},enabled:false},sent=[],log={},channels=[],list=[],stale=true,asked=[]
const db=async(op,d)=>{
 if(op==='look')return {channel:S.name,templates:S.templates,enabled:S.enabled,used:sent.length,cap:1000}
 if(op==='creds'||op==='mark'&&!d.templates)return {key:'test',secret:'testing',from:'01000000000',channel:S.channel}
 if(op==='mark'){S.templates=d.templates;stale=false;return {}}
 if(op==='save'){Object.assign(S,{channel:d.channel,name:d.name,templates:d.templates});return {}}
 if(op==='switch'){if(d.on==='yes'&&!S.channel)return {error:'구조픽 채널을 먼저 연결해 주세요.'};S.enabled=d.on==='yes';return {}}
 if(op==='take'){if(!S.enabled)return {skip:'off'};if(S.templates[d.kind]?.status!=='APPROVED')return {skip:'review',stale};if(log[d.key])return {skip:'sent'};log[d.key]='결과 미확인';return {to:'01012345678',from:'01000000000',key:'test',secret:'testing',channel:S.channel,template:S.templates[d.kind].id}}
 if(op==='finish'){log[d.key]=d.state;return {}}
}
const api=({path,body,method})=>{
 asked.push((method||(body?'POST':'GET'))+' '+path.split('?')[0])
 if(path.startsWith('/kakao/v2/channels'))return {channelList:channels}
 if(path==='/kakao/v2/templates/categories')return [{code:'003001',name:'주문/결제'},{code:'004001',name:'이용안내/공지'}]
 if(path.startsWith('/kakao/v2/templates/?'))return {templateList:list}
 if(path==='/kakao/v2/templates'){assert.equal(body.categoryCode,'004001');assert(body.content.length<1000&&!/#\{(?!가게|시각|번호)/.test(body.content));const t={...body,templateId:'KA01TP0000000'+list.length,status:'PENDING'};list.push(t);return t}
 if(method==='PUT'){const t=list.find(x=>path==='/kakao/v2/templates/'+x.templateId+'/inspection');t.status='INSPECTING';return t}
 if(path==='/messages/v4/send-many/detail'){sent.push(body.messages[0]);return {groupInfo:{groupId:'G1'},failedMessageList:[]}}
 throw Error(path)
}
let job
global.fetch=async(url,o)=>{const d=JSON.parse(o.body);if(url.endsWith('/gp_seoul_enqueue')){job=d.payload;assert(/signature=[a-f0-9]{64}$/.test(job.auth));return Response.json('job')}return Response.json({ok:true,value:api(job)})}
assert.match((await setup('talkLink',{},db)).error,/구조픽 채널을 먼저 연결/);assert.match((await setup('talkSwitch',{on:'yes'},db)).error,/먼저 연결/)
channels=[{channelId:'KA01PF1',channelName:'다른 가게'}];assert.equal((await setup('talkLink',{},db)).choose.length,1);assert.equal(S.channel,null) // 하나뿐이어도 구조픽이 아니면 묻는다
channels=[{channelId:'KA01PF1',channelName:'다른 가게'},{channelId:'KA01PF2',channelName:'전자마켓'}];assert.equal((await setup('talkLink',{},db)).choose.length,2)
channels.push({channelId:'KA01PF300000',channelName:'구조픽'});let r=await setup('talkLink',{},db)
assert.equal(r.channel,'구조픽');assert.deepEqual(Object.values(r.templates).map(x=>x.status),['INSPECTING','INSPECTING']);assert.equal(asked.filter(x=>x.startsWith('PUT')).length,2)
await setup('talkLink',{},db);assert.equal(list.length,2) // 다시 눌러도 문구가 또 생기지 않는다
const p={uid:'u',kind:'soon',key:'GP-1|soon|x',vars:{가게:'소담#{빵}집\n',시각:'1월 2일 오후 3시',번호:'site1'}}
assert.deepEqual(await notice(p,db),{ok:false,skip:'off'});assert.equal((await setup('talkSwitch',{on:'yes'},db)).enabled,true)
assert.deepEqual(await notice(p,db),{ok:false,skip:'review'});assert.equal(sent.length,0) // 심사 전에는 보내지 않는다
list.forEach(t=>t.status='APPROVED');stale=true;assert.equal((await notice(p,db)).ok,true) // 승인되면 저절로 나간다
assert.deepEqual(sent[0],{type:'ATA',to:'01012345678',from:'01000000000',kakaoOptions:{pfId:'KA01PF300000',templateId:list[0].templateId,disableSms:true,variables:{'#{가게}':'소담  빵 집','#{시각}':'1월 2일 오후 3시','#{번호}':'site1'}}})
assert.deepEqual(await notice(p,db),{ok:false,skip:'sent'});assert.equal(sent.length,1)
for(const t of Object.values(TALK))assert(!/결제|할인|원\b|이벤트/.test(t.content),'카톡 문구에는 정보만 담는다')
console.log('PASS 구조픽 카톡')
