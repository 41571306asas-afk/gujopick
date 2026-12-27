import {google} from '../studio/google.mjs'
import {identity} from '../studio/identity.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private,no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 try{return await google(req,res,await identity(req))}
 catch(e){return res.status(e.status||503).json({error:'Google 연결을 확인해 주세요.'})}
}
