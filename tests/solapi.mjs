import {gateway} from '../supabase/functions/gp-tm/sms.js'
import assert from 'node:assert/strict'
let posts=0, fail=false, blocked=false, calls=[]
const db=async(op,p)=>{
 calls.push(op)
 if(op==='overview')return {enabled:true}
 if(op==='credentials')return {key:'test',secret:'testing',from:'01000000000',pending:[]}
 if(op==='sync'){blocked=p.numbers.includes('01000000001');return {}}
 if(op==='reserve')return blocked?{error:'blocked'}:{job:'one',to:'01000000001'}
 return {}
}
global.fetch=async (url,o)=>{
 assert.match(o.headers.Authorization,/signature=[a-f0-9]{64}$/)
 if(o.method==='POST'){
  posts++
  const msg=JSON.parse(o.body).messages[0]
  assert.equal(msg.to,'01000000001')
  assert.match(msg.text,/^\(광고\).*구조픽[\s\S]*무료수신거부 080-500-4233$/)
  return Response.json({groupInfo:{groupId:'G1'},failedMessageList:[]})
 }
 if(fail)throw Error()
 return Response.json({blackList:blocked?[{recipientNumber:'01000000001'}]:[]})
}
assert.equal((await gateway('smsSend',{to:'01011111111'},db)).state,'접수')
blocked=true
assert.ok((await gateway('smsSend',{},db)).error)
fail=true
assert.ok((await gateway('smsSend',{},db)).error)
assert.equal(posts,1)
console.log('Mock SOLAPI OK')