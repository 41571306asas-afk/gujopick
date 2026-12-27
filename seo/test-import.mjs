import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec('create schema booth_private;create table booth_private.receipts(external_id text primary key,request_id bigint,paid_at timestamptz,amount_krw bigint,refunded_krw bigint not null)')
for(let refunded_krw of [0,300,0]){
 const input=JSON.stringify([{external_id:'R-001',request_id:1,amount_krw:1900,refunded_krw,paid_at:'2026-12-27T10:00:00+09:00'}])
 const sql=execFileSync('node',['seo/import-payments.mjs'],{input,encoding:'utf8'})
 await db.exec(sql)
}
assert.equal(+(await db.query('select sum(amount_krw-refunded_krw) n from booth_private.receipts')).rows[0].n,1600)
console.log('PASS reimport and cumulative refund')
await db.close()
