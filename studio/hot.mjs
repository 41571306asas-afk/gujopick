// '지금 뜨는 HOT' 다섯 자리, 만들기 첫 화면의 휴대폰 네 자리와 디자인 순서 저장. 누구나 읽고, 바꾸는 것은 대표만 한다. 바꾼 기록은 최근 30번까지 남긴다.
import {read,change} from './database.mjs'
import {check,digest} from './workflow.mjs'
import {fair,mend,fairPhones,mendPhones,phoneName,arrange} from './showcase.mjs'
import {catalog} from './site/catalog.mjs'
const KEY=k=>'doc-'+digest('showcase|'+k),load=async k=>(await read(KEY(k))).value
const keep=(k,data,u)=>change(old=>({value:{...data,log:[{...data,by:u.id,at:new Date().toISOString()},...(old?.log||[])].slice(0,30)}}),KEY(k))
export async function hotList(){return mend((await load('hot'))?.ids)}
// 만들기 첫 화면이 한 번에 읽는 값. 손님에게 보이는 것만 준다.
export async function startList(){
 const [hot,phones,order,all]=await Promise.all([hotList(),load('phones'),load('order'),catalog()])
 return {ids:hot,phones:mendPhones(phones?.phones),order:arrange(order?.ids,all.map(t=>t.id))}
}
export async function hotAction(u,b){
 check(u.role==='owner','대표 전용입니다.',403)
 if(b.action==='hot.phones'){
  check(fairPhones(b.phones),'휴대폰 네 자리와 업종 이름을 확인해 주세요.')
  const phones=b.phones.map(x=>({id:x.id,label:phoneName(x.label)}));await keep('phones',{phones},u);return {phones}
 }
 if(b.action==='hot.order'){
  const have=(await catalog()).map(t=>t.id),ids=b.ids
  check(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(x=>have.includes(x)),'디자인 목록이 바뀌었어요. 새로고침한 뒤 다시 옮겨 주세요.')
  const order=arrange(ids,have);await keep('order',{ids:order},u);return {order}
 }
 check(b.action==='hot.save'&&fair(b.ids),'견본 다섯 개를 다시 골라 주세요.')
 await keep('hot',{ids:b.ids},u)
 return {ids:b.ids}
}
