import {randomUUID} from 'node:crypto'
import {identity} from './identity.mjs'
import {read,change} from './database.mjs'
export async function previewLeads(req,res,op,p){
 const u=await identity(req)
 const error=error=>res.status(400).json({error})
 if(u?.role!=='owner')return res.status(403).json({error:'프리뷰 대표 계정으로 먼저 로그인하세요.'})
 if(op==='smsOverview'||op==='smsStatus'||String(op).startsWith('talk'))return res.json({enabled:false,error:'프리뷰 전용 · 가상 업체만 등록하세요. 문자 발송은 차단됩니다.'})
 if(op==='list'||op==='history'){
  const {value}=await read()
  const events=value.audit.filter(e=>e.op==='lead')
  if(op==='history')return res.json({events:events.filter(e=>e.id===p.id).reverse()})
  const rows=[...new Map(events.map(e=>[e.id,e])).values()];return res.json({owner:true,who:'시험 관리자',account:'시험 전용',staff:[{id:'0000',label:'예시 직원',account:'시험 전용',leads:rows.length}],rows:rows.map(r=>({...r,staff:'0000'}))})
 }
 if(op!=='save')return error('외부 발송 및 계정 변경은 시험 환경에서 차단됩니다.')
 const data={}
 for(const key of ['name','phone','industry','region','source','basis','call','next','deal','amount','sms','proof','memo'])data[key]=String(p.data?.[key]||'').trim().slice(0,1500)
 data.phone=data.phone.replace(/\D/g,'')
 if(!data.name||!data.source||!/^0100000\d{4}$/.test(data.phone))return error('업체명, 연락처 출처와 시험 번호 010-0000-0000~9999를 입력하세요.')
 return res.json(await change(s=>{
  const existing=s.audit.filter(x=>x.op==='lead'&&(x.id===p.id||x.data.phone===data.phone)).at(-1)
  if(existing&&(existing.id!==p.id||existing.version!==p.version||existing.data.phone!==data.phone)||!existing&&p.id)return {error:'중복 또는 변경된 항목입니다.'}
  if(existing?.data.sms==='수신거부'||data.sms==='수신거부'||['거절','수신거부'].includes(data.call)){data.sms='수신거부';data.next=''}
  const id=p.id||randomUUID()
  s.audit.push({op:'lead',data,id,version:(existing?.version||0)+1,actor:u.email,created:new Date().toISOString(),kind:'save'})
  return {id}
 }))
}
