// '지금 뜨는 HOT' 다섯 자리, 만들기 첫 화면의 휴대폰 네 자리와 디자인 순서, 메인 첫 화면의 업종별 대표 견본, 메인 맨 아래(푸터) 글자 저장. 누구나 읽고, 바꾸는 것은 대표만 한다. 바꾼 기록은 최근 30번까지 남긴다.
import {read,change} from './database.mjs'
import {check,digest} from './workflow.mjs'
import {fair,mend,fairPhones,mendPhones,phoneName,arrange,fairFront,mendFront} from './showcase.mjs'
import {catalog} from './site/catalog.mjs'
import {SPOTS,spot,clean,mendFoot} from './foot.mjs'
const KEY=k=>'doc-'+digest('showcase|'+k),load=async k=>(await read(KEY(k))).value
const keep=(k,data,u)=>change(old=>({value:{...data,log:[{...data,by:u.id,at:new Date().toISOString()},...(old?.log||[])].slice(0,30)}}),KEY(k))
export async function hotList(){return mend((await load('hot'))?.ids)}
// 만들기 첫 화면이 한 번에 읽는 값. 손님에게 보이는 것만 준다.
export async function startList(){
 const [hot,phones,order,all]=await Promise.all([hotList(),load('phones'),load('order'),catalog()])
 return {ids:hot,phones:mendPhones(phones?.phones),order:arrange(order?.ids,all.map(t=>t.id))}
}
// 메인 첫 화면: 업종마다 대표 견본 세 가지
export async function frontList(){return {front:mendFront((await load('front'))?.front)}}
// 메인 맨 아래(푸터)에서 대표가 고친 글자. 고친 자리만 준다
export async function footList(){return {foot:mendFoot((await load('foot'))?.foot)}}
export const footTool=async()=>({...await footList(),spots:SPOTS})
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
 if(b.action==='hot.front'){
  check(fairFront(b.word,b.ids),'업종과 견본 세 개를 다시 골라 주세요.')
  // 다른 업종을 동시에 바꿔도 서로 지우지 않게, 저장하는 순간의 값에 이 업종만 얹는다.
  await change(old=>({value:{front:{...old?.front,[b.word]:b.ids},log:[{word:b.word,ids:b.ids,by:u.id,at:new Date().toISOString()},...(old?.log||[])].slice(0,30)}}),KEY('front'))
  return frontList()
 }
 if(b.action==='hot.foot'){
  // text 가 null 이면 원래 글로 되돌린다. 여러 자리를 잇달아 고쳐도 서로 지우지 않게 저장하는 순간의 값에 얹는다.
  const {key}=b;check(spot(key),'고칠 수 없는 자리예요. 새로고침한 뒤 다시 눌러 주세요.');const text=b.text===null?null:clean(key,b.text)
  await change(old=>{const foot={...mendFoot(old?.foot)};if(text===null)delete foot[key];else foot[key]=text;return {value:{foot,log:[{key,text,by:u.id,at:new Date().toISOString()},...(old?.log||[])].slice(0,60)}}},KEY('foot'))
  return footList()
 }
 check(b.action==='hot.save'&&fair(b.ids),'견본 다섯 개를 다시 골라 주세요.')
 await keep('hot',{ids:b.ids},u)
 return {ids:b.ids}
}
