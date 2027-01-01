// 가입·로그인·신청 횟수는 손님마다 따로 센다. Supabase 에는 우리 서버(Vercel)의 주소만 보이므로,
// 손님의 실제 주소를 서버 서명과 함께 보낸다. 서명이 없거나 틀리면 받는 쪽이 예전처럼 부른 곳의 주소로 센다.
import {getVercelOidcToken} from '@vercel/oidc'
export const LIMITED=new Set(['login','register','claimApplication','submit','changePassword','submitRevisionRequest','meRefer'])
export const ipOf=req=>String(req?.headers?.['x-vercel-forwarded-for']||req?.headers?.['x-real-ip']||'').split(',')[0].trim().slice(0,45)
export async function visitor(req){
 const ip=ipOf(req)
 if(!ip||process.env.VERCEL_ENV!=='production')return null
 try{return {ip,headers:{Authorization:'Bearer '+await getVercelOidcToken()}}}catch{return null}
}
