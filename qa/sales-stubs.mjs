// qa/sales-server.mjs 전용. 로컬에 없는 패키지 대신 쓰는 빈 모듈이다.
import {registerHooks} from 'node:module'
const stub={'@vercel/oidc':'export const getVercelOidcToken=()=>{throw Error("offline")}','npm:jose@6':'export const createRemoteJWKSet=()=>null,jwtVerify=async()=>({payload:{owner_id:"team_HsgS6KzU3AllegPdh6AGdhD8",project:"gujopick",environment:"production"}})','qrcode':'export default {toDataURL:async()=>"data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="}'}
registerHooks({resolve(s,c,next){try{if(s.startsWith('npm:'))throw Error(s);return next(s,c)}catch(e){if(stub[s])return {url:'data:text/javascript,'+encodeURIComponent(stub[s]),shortCircuit:true};throw e}}})
