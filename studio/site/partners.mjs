// 홈페이지를 대신 만들어 사장님에게 넘기는 파트너 명단. 총관리자가 고객별 홈페이지 화면에서 정한다.
// 일반 회원에게는 넘기기 단추가 보이지 않고, 주소를 직접 불러도 넘길 수 없다.
import {read,change} from '../database.mjs'
import {digest} from '../workflow.mjs'
const ID=()=>'doc-'+digest('partners|all')
export const partnerIds=async()=>new Set(Object.keys((await read(ID())).value?.ids||{}))
// 미리보기 배포에서는 누구나 눌러 볼 수 있게 연다
export const isPartner=async u=>u.role==='owner'||process.env.VERCEL_ENV==='preview'||(await partnerIds()).has(u.id)
export const setPartner=(uid,on,by)=>change(v=>{const ids={...v?.ids};if(on)ids[uid]??={at:new Date().toISOString(),by};else delete ids[uid];return {value:{ids}}},ID())
