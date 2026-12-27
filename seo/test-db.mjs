import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec("create role anon;create role authenticated;create schema booth_private;create schema gp;create table gp.requests(id bigint primary key,removed timestamptz);create table booth_private.activity(day date,vid text,source text,campaign text);create table booth_private.goals(day date,vid text,request_id bigint);insert into gp.requests values (1,null),(2,null),(3,now());insert into booth_private.activity values(current_date,'t','naver','abc'),(current_date,'u','naver','abc');insert into booth_private.goals values(current_date,'t',1),(current_date,'t',2),(current_date,'u',3);")
for(let i=0;i<2;i++)await db.exec(fs.readFileSync('seo/conversion.sql','utf8'))
await db.exec("insert into booth_private.receipts values ('1',1,now(),10000,500),('2',1,now(),2000,0),('3',2,now(),900,900)")
const row=(await db.query('select * from booth_private.search_funnel')).rows[0]
console.log(row);assert.equal(+row.net_krw,11500);assert.equal(+row.applications,2);assert.equal(+row.paid_requests,1);assert.equal(+row.paid_visitor_pct,50)
await assert.rejects(db.exec("insert into booth_private.receipts values ('1',1,now(),10000,500)"))
await db.exec("set role anon")
await assert.rejects(db.query("select * from booth_private.search_funnel"))
await db.close()
