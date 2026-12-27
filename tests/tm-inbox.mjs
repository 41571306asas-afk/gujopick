// Run from repo root with @electric-sql/pglite installed for tests.
import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
import {mailbox,receive} from '../supabase/functions/gp-tm/inbox.js'
import {createHmac} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite({extensions:{pgcrypto}})
await db.exec(`create schema gp;create schema extensions;create extension pgcrypto schema extensions;
 create role anon;create role authenticated;create role service_role;
 create table gp.sessions(member uuid,digest bytea,expires timestamptz);
 create table gp.members(id uuid,active boolean,owner boolean);`)
for(const name of ['tm','tm_solapi','tm_inbox'])await db.exec(readFileSync('db/'+name+'.sql','utf8'))
const c={line:'15550000',url:'https://example.invalid/hook',account:'ACtest',secret:'fixture',key:'fixture'}
const owner='a'.repeat(64),staff='b'.repeat(64)
await db.exec(`insert into gp.members values(gen_random_uuid(),true,true);
 insert into gp.sessions select id,extensions.digest('${owner}','sha256'),now()+interval '1 hour' from gp.members;
 update gp.tm_staff set token=extensions.digest('${staff}','sha256'),pw='fixture',expiry=now()+interval '1 hour';`)
const rpc=(sid='',token='')=>async(op,d)=>(await db.query('select public.gp_tm_mail($1,$2,$3,$4) as r',[op,JSON.stringify({...d,line:c.line}),sid,token])).rows[0].r
const admin=rpc(owner),agent=rpc('',staff)
const p={AccountId:c.account,To:c.line,From:'+821000000000',Body:'문의',MessageId:'MG1',Direction:'inbound',Status:'received',Timestamp:new Date().toISOString()}
const sig=createHmac('sha256',c.secret).update(c.url+Object.keys(p).sort().map(k=>k+p[k]).join('')).digest('base64')
const hook=body=>receive(new Request(c.url,{method:'POST',body:new URLSearchParams(body),headers:{'x-signature':sig}}),c,rpc())
assert.equal((await hook({...p,Body:'bad'})).status,403)
for(let n=0;n<2;n++)assert.equal((await hook(p)).status,204)
assert.equal((await rpc()('mailList',{})).auth,false)
for(const user of [admin,agent])assert.equal((await user('mailList',{})).rows.length,1)
const d={id:1,body:'안녕하세요',to:'01099999999'}
const fake=async(url,opts)=>{
 assert.deepEqual(JSON.parse(opts.body),{From:c.line,To:'01000000000',Body:d.body})
 return Response.json({messageId:'MG2',status:'queued'},{status:201})
}
await db.exec("insert into gp.tm_denied values ('01000000000')")
assert.match((await mailbox('mailReply',d,c,agent,fake)).error,/수신거부/)
await db.exec('delete from gp.tm_denied')
assert.equal((await mailbox('mailReply',d,c,agent,fake)).state,'접수')
assert.ok((await mailbox('mailReply',d,c,admin,fake)).error)
assert.equal((await admin('mailList',{})).rows[0].actor,'유상덕')
await db.exec("update gp.tm_staff set expiry=now()-interval '1 hour'")
assert.equal((await agent('mailList',{})).auth,false)
await db.exec(`insert into gp.tm_lead(phone,data) values('01000000000','{}');
insert into gp.tm_sms(lead,consent,month,actor,body) select id,i::text,to_char(now() at time zone 'Asia/Seoul','YYYY-MM'),'대표','test' from gp.tm_lead,generate_series(1,999)i;`)
await assert.rejects(db.exec("insert into gp.tm_mail(line,phone,actor,body,state) values('15550000','01000000000','대표','문의','test')"),/monthly limit/)
await db.close()
console.log('inbox tests passed')
