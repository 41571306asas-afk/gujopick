// 참고 사이트 분석 한 건의 시작부터 끝까지. 같은 주소는 결과를 나눠 쓰고, 동시에 온 같은 요청은 하나로 합친다.
// 유료 AI와 외부 분석 서비스는 부르지 않는다. 스크립트를 실행하는 브라우저도 띄우지 않는다.
import {read,change as write} from '../../database.mjs'
import {digest} from '../../workflow.mjs'
import {address,budget,Stop,WHY} from './net.mjs'
import {load,styles,measure} from './analyze.mjs'
import {shot} from './shot.mjs'
import {referPackage,features} from '../refer.mjs'
export const LIMIT={day:20,run:4,ms:12000,keep:7*86400000,again:3*60000}
// 여러 분석이 같은 표를 한꺼번에 고칠 때는 잠깐 물러났다가 다시 적는다.
const change=async(fn,id)=>{for(let i=0;;i++)try{return await write(fn,id)}catch(e){if(e.message!=='Busy'||i>4)throw e;await new Promise(r=>setTimeout(r,40+Math.random()*160*(i+1)))}}
const VER=3,run=new Map(),doc=k=>'doc-'+digest(k),RUN=()=>doc('refer-run')
const answer=(key,r)=>r.spec?{ok:true,key,host:r.spec.host,features:features(r.spec),pkg:referPackage(r.spec),at:r.at,...(r.stats?{stats:r.stats}:{})}:{ok:false,code:r.fail,why:WHY[r.fail]||WHY.down}
export async function analyze(raw,{open,look,ms=LIMIT.ms,note}={}){
 let b=budget({ms,open,look}),url=address(raw),got
 try{got=await load(b.get,url)}catch(e){ // https 가 없는 오래된 사이트는 http 로 한 번 더
  if(!(e instanceof Stop)||e.code!=='down'||url.protocol!=='https:'||/^\s*https:/i.test(String(raw)))throw e;url=new URL(url);url.protocol='http:';b=budget({ms:Math.max(3000,b.left()),open,look});got=await load(b.get,url)}
 const css=await styles(b.get,got.doc,got.page.url,b.left),spec=measure(got.doc,css,got.page.url,note);return {spec,stats:b.stats()}
}
const keyOf=u=>digest('refer|'+u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')+u.search)
export async function refer(u,raw,opt={}){
 let url;try{url=address(raw)}catch(e){if(e instanceof Stop)return {ok:false,code:e.code,why:e.message};throw e}
 const key=keyOf(url),id='doc-'+key,fresh=r=>r&&r.ver===VER&&(r.spec&&Date.now()-Date.parse(r.at)<LIMIT.keep||r.fail&&Date.now()-Date.parse(r.at)<LIMIT.again)
 const had=(await read(id)).value;if(fresh(had))return {...answer(key,had),cached:true}
 if(run.has(key))return {...await run.get(key),shared:true}
 const work=(async()=>{
  if(had?.until>Date.now())for(let i=0;i<22;i++){await new Promise(r=>setTimeout(r,700));const r=(await read(id)).value;if(fresh(r))return {...answer(key,r),shared:true};if(!(r?.until>Date.now()))break}
  const day=doc('refer-day|'+u.id+'|'+new Date(Date.now()+32400000).toISOString().slice(0,10));let over=false;await change(v=>{v=v||{n:0};over=v.n>=LIMIT.day;if(!over)v.n++;return {value:v}},day);if(over)return {ok:false,code:'limit',why:WHY.limit}
  let full=false;await change(v=>{const jobs=(v?.jobs||[]).filter(j=>j.until>Date.now());full=jobs.length>=LIMIT.run;if(!full)jobs.push({key,until:Date.now()+LIMIT.ms+6000});return {value:{jobs}}},RUN());if(full)return {ok:false,code:'busy',why:WHY.busy}
  await change(v=>({value:{...v,until:Date.now()+LIMIT.ms+6000}}),id);let r
  try{r=await analyze(raw,opt)}catch(e){if(!(e instanceof Stop))console.error('refer',String(e.message).slice(0,80));r={fail:e instanceof Stop?e.code:'empty'}}
  const row={...r,ver:VER,at:new Date().toISOString()};await change(()=>({value:row}),id);await change(v=>({value:{jobs:(v?.jobs||[]).filter(j=>j.key!==key&&j.until>Date.now())}}),RUN());return answer(key,row)
 })()
 run.set(key,work);try{return await work}finally{run.delete(key)}
}
export async function referShot(u,img){
 const key=digest('refer-shot|'+u.id+'|'+img),src=(await read(img)).value;if(!src)return {ok:false,code:'shot',why:WHY.shot}
 let r;try{r={spec:await shot(Buffer.from(src.split(',')[1],'base64'))}}catch(e){if(!(e instanceof Stop))console.error('refer shot');return {ok:false,code:'shot',why:WHY.shot}}
 await change(()=>({value:{...r,ver:VER,at:new Date().toISOString()}}),'doc-'+key);return answer(key,r)
}
// 만들기와 바꾸기는 저장된 분석 결과로만 한다. 분석에 실패한 주소로는 만들 수 없다.
export async function referSpec(key){if(!/^[a-f0-9]{64}$/.test(key||''))return null;const r=(await read('doc-'+key)).value;return r?.spec&&r.ver===VER?r.spec:null}
