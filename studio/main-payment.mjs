// Internal boundary for the future verified PG adapter. This module is NOT an
// API handler. Only call after server-to-server reconciliation, never with browser data.
// The current production flow remains manual bank confirmation until PG sign-off.
import {createHash} from 'node:crypto'
import {project} from './projects.mjs'
import {check} from './workflow.mjs'
const expect=(ok,msg)=>check(ok,msg,409)
const hash=v=>createHash('sha256').update(v).digest('hex')
const tokenFor=v=>{const h=hash(v);return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20,32)].join('-')}
export function applyMainCapture(s,event,{test=false}={}){
 expect(event?.verified===true&&event.currency==='KRW'&&event.status==='captured','결제사 승인 내역을 확인하세요.')
 expect(event.provider===(test?'local-test':'payple'),'결제 환경이 다릅니다.')
 expect(typeof event.reference==='string'&&/^[A-Za-z0-9._:-]{1,100}$/.test(event.reference)&&Number.isSafeInteger(event.amount)&&event.amount>0,'결제 승인번호와 금액을 확인하세요.')
 const o=s.orders.find(x=>x.kind==='service'&&x.receipt===event.order)
 expect(o?.profile&&!!o.test===test&&o.contract&&o.quote?.price===event.amount,'주문과 승인 금액이 일치하지 않습니다.')
 const ref='pg:'+event.provider+':'+event.reference
 const duplicate=s.orders.find(x=>x.deposit===ref)
 if(duplicate){expect(duplicate.receipt===o.receipt&&o.paid,'중복 승인번호입니다.');return {id:o.receipt,replayed:true}}
 expect(o.status==='입금 대기'&&!o.paid,'이미 처리되었거나 취소된 주문입니다.')
 return project(s,{id:'pg:'+event.provider,role:'owner'},{action:'paid',id:o.receipt,version:o.log.length,price:event.amount,note:ref,token:tokenFor(ref)},test)
}
