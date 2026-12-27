// 배포 점검. 커밋 메시지에 [store-check] 가 있을 때만 빌드에서 돈다.
// 프리뷰: 시험용 저장소에 실제로 만들기→사진→저장→게시→방문→문의까지 해 보고 public/store-check.json 에 결과를 남긴다.
// 운영: 아무것도 쓰지 않는다. 새 서버 기능이 문서를 읽을 수 있는지만 보고, 안 되면 빌드를 멈춰 이전 운영본을 지킨다.
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {read} from '../studio/database.mjs'
import {digest} from '../studio/workflow.mjs'
const env=process.env.VERCEL_ENV,out=[],step=async(name,fn)=>{const t=Date.now();try{const v=await fn();out.push({name,ok:true,ms:Date.now()-t,note:v??''});return v}catch(e){out.push({name,ok:false,ms:Date.now()-t,note:String(e.message).slice(0,160)});throw e}}
const nobody='doc-'+digest('store-check|none')
if(env==='production'){
 const s=(await read()).value;if(!Array.isArray(s.orders))throw Error('운영 기록을 읽지 못했습니다.')
 if((await read(nobody)).value!==null)throw Error('문서 저장소 응답이 다릅니다.')
 console.log('store-check production ok');process.exit(0)
}
if(env!=='preview')process.exit(0)
const fns={account:(await import('../api/account.js')).default,studio:(await import('../api/studio.js')).default,projects:(await import('../api/projects.js')).default}
const host='store-check.local';let cookie=''
async function call(fn,{method='POST',body,query={}}){
 const r={code:200,headers:{}},res={setHeader(k,v){r.headers[k.toLowerCase()]=v;if(/set-cookie/i.test(k))cookie=v.split(';')[0]},status(c){r.code=c;return this},json(v){r.body=v},send(v){r.body=v},end(){}}
 await fns[fn]({method,query,body,headers:{origin:'https://'+host,host,'content-type':'application/json',cookie}},res);return r
}
const must=(r,code=200)=>{if(r.code!==code||r.body?.error)throw Error(r.code+' '+(r.body?.error||''));return r.body}
const site=b=>call('projects',{body:b}).then(r=>must(r))
try{
 await step('가입과 로그인 상태',async()=>{must(await call('account',{body:{op:'register',p:{email:'check'+Date.now()+'@example.invalid',password:randomUUID(),shopName:'점검가게'}}}));return (await site({action:'site.catalog'})).user.role})
 const reg=String(Date.now()).slice(-10)
 const id=await step('홈페이지 만들기',async()=>(await site({action:'site.create',template:'mall',industry:'중고 전자제품',info:{shop:'점검가게',owner:'시험',registration:reg,phone:'0200000000',address:'서울 중구 세종대로 110',hours:'평일 10시'}})).id)
 let doc=await step('열기',()=>site({action:'site.open',id})).then(v=>{out.at(-1).note='';return v})
 const {default:sharp}=await import('sharp'),px=await sharp({create:{width:900,height:700,channels:3,background:'#88aacc'}}).jpeg().toBuffer()
 const key=await step('사진 올리기',async()=>{const v=must(await call('studio',{body:{op:'file',src:'data:image/jpeg;base64,'+px.toString('base64')}}));return v.key||v.result?.key})
 doc.draft.sections[0].d.title='점검 문구 '+reg;doc.draft.sections[0].d.image={src:key,fx:50,fy:50,z:1}
 const saved=await step('저장',()=>site({action:'site.save',id,rev:doc.rev,doc:doc.draft}));out.at(-1).note='rev '+saved.rev
 await step('다시 열어도 그대로',async()=>{const v=await site({action:'site.open',id});if(!v.draft.sections[0].d.title.includes(reg))throw Error('저장 내용이 다름')})
 const live=await step('게시',()=>site({action:'site.publish',id,rev:saved.rev,consent:true}));out.at(-1).note=live.order.status
 await step('손님이 게시본을 봄',async()=>{const r=await call('projects',{method:'GET',query:{trial:live.order.key}});if(r.code!==200||!r.body.includes('점검 문구 '+reg))throw Error('게시 화면 '+r.code);return r.headers['x-robots-tag']})
 await step('손님 문의 접수',async()=>{const r=await call('projects',{query:{lead:live.order.key},body:{name:'김손님',phone:'010-0000-0000',message:'점검',consent:true}});return must(r).no})
 await step('문의함',async()=>{const v=await site({action:'site.leads',id});if(v.rows?.[0]?.name!=='김손님')throw Error('문의 없음')})
 // 원본 화면 견본도 같은 저장소로 끝까지 확인한다.
 const oid=await step('원본 화면 견본으로 만들기',async()=>(await site({action:'site.create',template:'dealer-3d',industry:'중고차',info:{shop:'점검모터스',owner:'시험',registration:String(+reg+1).padStart(10,'0'),phone:'0200000000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}})).id);out.at(-1).note=''
 const od=await step('원본 견본 열기',async()=>{const v=await site({action:'site.open',id:oid});if(v.tpl?.id!=='dealer-3d')throw Error('편집 묶음 없음');return v});out.at(-1).note='묶음 '+Math.round(JSON.stringify(od.tpl).length/1024)+'KB'
 od.draft.l.CARS=structuredClone(od.tpl.l.CARS.rows);Object.assign(od.draft.l.CARS[0],{model:'점검차 '+reg,price:1230});od.draft.l.CARS[0].photos[0].pic={src:key,fx:50,fy:50,z:1}
 const os=await step('원본 견본 저장',()=>site({action:'site.save',id:oid,rev:od.rev,doc:od.draft}));out.at(-1).note='rev '+os.rev
 const ol=await step('원본 견본 게시',()=>site({action:'site.publish',id:oid,rev:os.rev,consent:true,facts:true}));out.at(-1).note=ol.order.status
 await step('손님이 원본 견본 화면을 봄',async()=>{const r=await call('projects',{method:'GET',query:{trial:ol.order.key}});if(r.code!==200||!r.body.includes('점검차 '+reg)||!r.body.includes('점검모터스'))throw Error('게시 화면 '+r.code);return r.headers['content-security-policy'].slice(0,40)})
}catch(e){console.warn('store-check',e.message)}
fs.writeFileSync('public/store-check.json',JSON.stringify({at:new Date().toISOString(),ok:out.length===15&&out.every(x=>x.ok),out},null,1))
console.log(JSON.stringify(out))
