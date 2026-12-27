// Accept an offline JSON export of confirmed payments as stdin. Never execute SQL here.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const rows=JSON.parse(fs.readFileSync(0,'utf8')),ids=new Set()
assert(Array.isArray(rows)&&rows.length>0)
const values=rows.map(({external_id:id,request_id:req,paid_at:date,amount_krw:amount,refunded_krw:refund=0})=>{
 assert(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id)&&!ids.has(id));ids.add(id)
 assert(Number.isSafeInteger(req)&&req>0&&Number.isSafeInteger(amount)&&amount>0&&Number.isSafeInteger(refund)&&refund>=0&&refund<=amount)
 assert(typeof date==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(date)&&Number.isFinite(Date.parse(date)))
 return "('"+id+"',"+req+",'"+new Date(date).toISOString()+"',"+amount+","+refund+")"
})
console.log("begin; insert into booth_private.receipts as r (external_id,request_id,paid_at,amount_krw,refunded_krw) values "+values.join(',')+
 " on conflict(external_id) do update set refunded_krw=case when (r.request_id,r.paid_at,r.amount_krw)=(excluded.request_id,excluded.paid_at,excluded.amount_krw) then greatest(r.refunded_krw,excluded.refunded_krw) else null end; commit;")
