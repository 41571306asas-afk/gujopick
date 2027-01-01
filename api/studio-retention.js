import {purgePublicDemo} from '../studio/public-demo.mjs'
import {health,updateHealth} from '../studio/health.mjs'
import {broadcast,reminders} from '../studio/notices.mjs'
import {cleanup,change,read,preview} from '../studio/database.mjs'
import {purgeBookingContacts} from '../studio/booking.mjs'
import {purgeLeads} from '../studio/site/store.mjs'
import {clean} from '../studio/r2-photos.mjs'
import {on as r2On,probe} from '../studio/r2.mjs'
import {sweep} from '../studio/talk.mjs'
import {cronOk} from '../studio/cron.mjs'
import {expiryNotices} from '../studio/site/expiry.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 // 매시간 40분: 무료 공개가 끝나는 고객에게 알린다
 if(req.query?.job==='trial'){
  if(!await cronOk(req,'trial'))return res.status(403).end()
  const r=await expiryNotices();if(r.sent||r.failed)console.log('expiry',JSON.stringify(r));return res.status(200).json(r)
 }
 if(!await cronOk(req,'retention'))return res.status(403).end()
 if(!preview){
  const status=await health()
  if(r2On())await probe().catch(e=>{console.warn('r2 probe',e.message);status.errors.push('사진 저장소')})
  const {changed}=await change(s=>updateHealth(s,status))
  if(changed)await broadcast((await read()).value,null,true).catch(()=>console.warn('Site alert unavailable'))
 }
 await purgeLeads()
 await purgeBookingContacts()
 await purgePublicDemo()
 const result=await cleanup()
 await clean().catch(()=>console.warn('r2 clean'))
 if(!preview)await sweep().catch(()=>console.warn('talk sweep'))
 const {ids}=await change(s=>reminders(s))
 if(!preview&&ids.length){
  const state=(await read()).value
  await Promise.all([...ids.map(id=>broadcast(state,id,false)),broadcast(state,null,true)])
 }
 res.status(result.failed?503:200).json(result)
}
