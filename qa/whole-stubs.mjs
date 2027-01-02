// qa/whole-server.mjs 전용. 로컬에 없는 서버 전용 모듈만 대신한다.
import {registerHooks} from 'node:module'
const stub={'@vercel/oidc':'export const getVercelOidcToken=async()=>"local"','npm:jose@6':'export const createRemoteJWKSet=()=>null,jwtVerify=async()=>({payload:{owner_id:"team_HsgS6KzU3AllegPdh6AGdhD8",project:"gujopick",environment:"production"}})'}
registerHooks({resolve(s,c,next){if(stub[s])return {url:'data:text/javascript,'+encodeURIComponent(stub[s]),shortCircuit:true};return next(s,c)}})
