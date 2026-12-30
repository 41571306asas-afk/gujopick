// 메인 첫 화면(experience/home.js)에서 적은 업종으로 실제 시안을 만든다. 만들기 2단계와 같은 순서와 같은 렌더러를 쓰고, 손님이 업종을 적기 시작할 때만 불러온다.
import {api,pageOf} from './kit.mjs'
import {compose} from '../model.mjs'
import {composeOrig} from '../orig-model.mjs'
import {understand} from '../trade.mjs'
import {ranked} from '../pick.mjs'
const SAMPLE={shop:'우리 가게',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}
const pkgs=new Map(),pkgOf=id=>{if(!pkgs.has(id))pkgs.set(id,api('site.template',{template:id}).then(r=>r.pkg).catch(e=>{pkgs.delete(id);throw e}));return pkgs.get(id)}
export const know=text=>understand(text)
export async function designs(text,n){
 const {pack,label}=understand(text);if(!pack)return []
 return Promise.all(ranked(pack).slice(0,n).map(async id=>{
  const pkg=await pkgOf(id),doc=pkg.kind==='orig'?composeOrig(pkg,{label,info:SAMPLE,pack}):compose(pkg,pack,{label,info:SAMPLE})
  return {id,html:await pageOf(doc,{tpl:pkg})}
 }))
}
