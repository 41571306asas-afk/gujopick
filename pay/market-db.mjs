// 구조픽 ME 정산 장부로 가는 길. 운영 서버만 가진 서명(OIDC)으로 부르고, 브라우저는 직접 부를 수 없다.
import {getVercelOidcToken} from '@vercel/oidc'
const url='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-settle'
async function call(body,ms=20000){
 const token=process.env.VERCEL?await getVercelOidcToken():'local'
 const r=await fetch(url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(ms)})
 if(!r.ok)throw Error('정산 장부 '+r.status)
 return r.json()
}
export const work=(op,d={})=>call({fn:'work',op,d})
export const user=(op,sid,d={})=>call({fn:'user',op,sid,d})
export const push=(member,note)=>call({fn:'push',member,note})
// 전자책과 강의 파일(gp_me_files), 결제한 손님에게 보내는 안내 메일
export const files=(op,sid,d={})=>call({fn:'files',op,sid,d})
export const slip=letter=>call({fn:'slip',letter})
// 서울 서버로 보내는 요청. 접수조차 못 했으면 sent=false, 그 뒤의 실패는 결과를 모르는 것이다
export async function relay(job){
 const r=await call({fn:'relay',job},30000)
 if(r.offline)throw Object.assign(Error('서울 서버가 꺼져 있어요.'),{sent:false})
 if(!r.ok)throw Error('relay')
 return r.value
}
