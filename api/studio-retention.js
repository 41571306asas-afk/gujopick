import {cleanup} from '../studio/database.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='GET'||!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(403).end()
 const result=await cleanup()
 res.status(result.failed?503:200).json(result)
}
