// '지금 뜨는 HOT' 저장. 누구나 읽고, 바꾸는 것은 대표만 한다. 바꾼 기록은 최근 30번까지 남긴다.
import {read,change} from './database.mjs'
import {check,digest} from './workflow.mjs'
import {fair,mend} from './showcase.mjs'
const KEY='doc-'+digest('showcase|hot')
export async function hotList(){return mend((await read(KEY)).value?.ids)}
export async function hotAction(u,b){
 check(u.role==='owner','대표 전용입니다.',403)
 if(b.action==='hot.check')return {admin:true,ids:await hotList()}
 check(b.action==='hot.save'&&fair(b.ids),'견본 다섯 개를 다시 골라 주세요.')
 await change(old=>({value:{ids:b.ids,log:[{ids:b.ids,by:u.id,at:new Date().toISOString()},...(old?.log||[])].slice(0,30)}}),KEY)
 return {ids:b.ids}
}
