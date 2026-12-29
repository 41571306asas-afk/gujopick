// 고객별 홈페이지의 예시 자료. 시험 주소에서 ?sample=1 을 붙였을 때만 쓴다. 서버의 고객 자료를 읽지 않고, 모두 지어낸 예시라고 화면에 적는다.
import {api,TRYHOST} from './kit.mjs'
import {composeOrig} from '../orig-model.mjs'
import {today} from '../extra.mjs'
export const DEMO=TRYHOST&&new URLSearchParams(location.search).has('sample'),Q=DEMO?'?sample=1':''
const H=3600000,at=h=>new Date(Date.now()-h*H).toISOString(),S=[
 {id:'EX-1',p:1,shop:'예시 한식당',industry:'식당',tpl:['restaurant','온밥상'],step:'free',a:30,t:.4,v:2,n:[34,61,9,3,2],left:17},
 {id:'EX-2',p:1,shop:'예시 카페',industry:'카페',tpl:['cafe','로스팅하우스 연남'],step:'draft',a:5,t:2,v:0,n:[0,0,0,0,0]},
 {id:'EX-3',p:2,shop:'예시 미용실',industry:'미용실',tpl:['hair','헤어살롱 온'],step:'paid',a:260,t:26,v:4,n:[88,240,31,7,0]},
 {id:'EX-4',p:3,shop:'예시 숙소',industry:'독채 숙소',tpl:['stay','물낯'],step:'end',a:90,t:70,v:1,n:[12,12,1,0,0]}],BELL={1:1,2:2,3:0}
const mine=p=>S.filter(s=>s.p===p).sort((a,b)=>a.t-b.t),person=p=>{const L=mine(p),count={};for(const s of L)count[s.step]=(count[s.step]||0)+1;return {key:String(p),email:p+'@example.com',me:false,shops:L.map(s=>s.shop),count,first:at(Math.max(...L.map(s=>s.a))),last:at(Math.min(...L.map(s=>s.t))),n:L.length}}
const order=s=>s.step==='draft'?null:{receipt:'',status:'',paid:s.step==='paid',open:s.step!=='end',tried:true,until:at(-(s.left||0)),now:new Date().toISOString(),price:99000,version:0}
const card=s=>({id:s.id,shop:s.shop,industry:s.industry,tpl:{id:s.tpl[0],title:s.tpl[1]},date:at(s.a),touched:at(s.t),published:s.v,way:'sample',price:99000,order:order(s),step:s.step,shut:false,n:{v7:s.n[0],v30:s.n[1],c30:s.n[2],l30:s.n[3],fresh:s.n[4]}})
// 30일치 예시 횟수. 합계가 위 숫자와 맞게 나눈다.
const spread=(week,month)=>{const D=Array(30).fill(0);for(let i=0;i<week;i++)D[29-(i*3)%7]++;for(let i=0;i<month-week;i++)D[22-(i*5)%23]++;return D}
export async function sample(action,b={}){
 if(action==='own.list')return {people:[1,2,3].map(person).sort((a,b)=>a.last<b.last?1:-1)}
 if(action==='own.person'){const p=+b.key;if(!mine(p).length)throw Error('예시 고객을 찾을 수 없습니다.');return {person:{...person(p),bells:BELL[p]},sites:mine(p).map(card)}}
 const s=S.find(s=>s.id===b.id);if(!s)throw Error('예시 홈페이지를 찾을 수 없습니다.')
 const {pkg}=await api('site.template',{template:s.tpl[0]}),doc=composeOrig(pkg,{label:s.industry,info:{shop:s.shop,phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}})
 if(b.do==='open')return {tpl:pkg,site:card(s),rev:1,draft:doc,schema:pkg.schema||null,live:s.v?{v:s.v,at:at(s.t)}:null,history:Array.from({length:Math.max(0,s.v-1)},(_,i)=>({v:s.v-1-i,at:at(s.t+(i+1)*(s.a-s.t)/s.v)})),leads:s.n[4],same:!!s.v,who:String(s.p),email:s.p+'@example.com',bells:BELL[s.p]}
 if(b.do==='version')return {doc,tpl:pkg}
 if(b.do==='stats'){const v=spread(s.n[0],s.n[1]),c=spread(Math.ceil(s.n[2]/2),s.n[2]),l=spread(Math.ceil(s.n[3]/2),s.n[3]);return {days:v.map((x,i)=>({d:today(Date.now()-(29-i)*86400000),v:x,q:0,c:c[i],k:0,m:0,l:l[i]}))}}
 throw Error('예시라 QR코드는 만들지 않습니다.')
}
