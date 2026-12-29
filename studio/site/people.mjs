// 총관리자가 고객별 홈페이지를 보는 자리. 읽기만 한다. 고객이 쓰는 처리기에 정해진 읽기 작업만 넘기므로 여기서 고객 자료가 바뀌지 않는다.
// 손님 문의의 이름, 번호, 내용은 주지 않고 건수만 준다. 화면을 열어 본 기록은 남긴다.
import {read,change} from '../database.mjs'
import {check,digest} from '../workflow.mjs'
import {live} from '../trial.mjs'
import {siteAction,card,docId} from './store.mjs'
import {bells} from './alerts.mjs'
import {HITS,today} from './extra.mjs'
const must=(ok,m,c=404)=>check(ok,m,c),SEE=['open','version','stats','qr']
const key=uid=>digest('person|'+uid).slice(0,20)
const service=(s,o)=>o.order?s.orders.find(x=>x.kind==='service'&&x.receipt===o.order):null
const left=(s,o)=>!!service(s,o)?.privacy // 정정이나 탈퇴를 요청한 고객의 화면은 열지 않는다
const step=(s,o)=>{const v=service(s,o);return !v?'draft':v.paid?'paid':live(v)?'free':v.status==='입금 대기'?'wait':v.trial?.start?'end':'draft'}
const all=s=>s.orders.filter(o=>o.kind==='site'&&!o.expired&&!o.wiped)
function group(s,me){
 const by=new Map();for(const o of all(s)){const k=key(o.uid),p=by.get(k)||{key:k,email:o.email||'',me:o.uid===me,shops:[],count:{},first:o.date,last:'',n:0};p.n++;if(o.shop&&!p.shops.includes(o.shop))p.shops.push(o.shop);const t=step(s,o);p.count[t]=(p.count[t]||0)+1;if(o.date<p.first)p.first=o.date;if((o.touched||o.date)>p.last)p.last=o.touched||o.date;p.email||=o.email||'';by.set(k,p)}
 return [...by.values()].sort((a,b)=>a.last<b.last?1:-1)
}
// 최근 7일과 30일의 횟수. 손님을 알아볼 수 있는 값은 없다.
async function counts(id){
 const H=(await read(docId('hits',id))).value?.days||{},R=(await read(docId('leads',id))).value?.rows||[],sum=(n,f)=>{let t=0;for(let i=0;i<n;i++){const d=today(Date.now()-i*86400000);t+=f(d)}return t}
 const v=d=>(H[d]?.v||0)+(H[d]?.q||0),c=d=>H[d]?.c||0,l=d=>R.filter(x=>today(Date.parse(x.at))===d).length
 return {v7:sum(7,v),v30:sum(30,v),c30:sum(30,c),l30:sum(30,l),fresh:R.filter(x=>x.status==='신규').length}
}
export async function peopleAction(u,b){
 must(u?.role==='owner','대표 전용입니다.',403)
 const act=String(b.action).slice(4),s=(await read()).value
 if(act==='list')return {people:group(s,u.id)}
 if(act==='person'){
  const p=group(s,u.id).find(p=>p.key===b.key);must(p,'고객을 찾을 수 없습니다.')
  const rows=all(s).filter(o=>key(o.uid)===p.key).sort((a,b)=>(a.touched||a.date)<(b.touched||b.date)?1:-1).slice(0,40)
  return {person:{...p,bells:await bells(rows[0].uid)},sites:await Promise.all(rows.map(async o=>({...card(s,o),step:step(s,o),shut:left(s,o),n:await counts(o.receipt)})))}
 }
 if(act==='see'){
  const o=all(s).find(o=>o.receipt===b.id);must(o,'홈페이지를 찾을 수 없습니다.');must(!left(s,o),'개인정보 처리를 요청한 고객이라 화면을 열 수 없습니다.',409);must(SEE.includes(b.do),'보기 전용이라 바꿀 수 없습니다.',403)
  const r=await siteAction({id:o.uid,role:'customer',email:''},{action:'site.'+b.do,id:o.receipt,...(b.v!==undefined?{v:b.v}:{})})
  if(b.do!=='open')return r
  const hour=Date.now()-3600000;if(!s.audit.some(x=>x.op==='see'&&x.id===o.receipt&&x.uid===u.id&&Date.parse(x.date)>hour))await change(s=>{s.audit.push({op:'see',id:o.receipt,uid:u.id,date:new Date().toISOString()});return {}})
  return {...r,who:key(o.uid),email:o.email||'',bells:await bells(o.uid)}
 }
 must(false,'지원하지 않는 작업입니다.',400)
}
