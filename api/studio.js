import {companyBank} from '../studio/company.mjs'
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {randomUUID} from 'node:crypto'
import {details,registrations} from '../studio/ops.mjs'
import {cleanup} from '../studio/database.mjs'
import {identity,qaAuth} from '../studio/identity.mjs'
import {read,change,saveImage,preview} from '../studio/database.mjs'
import {check,apply,view,digest,fileAccess} from '../studio/workflow.mjs'
import sharp from 'sharp'
import {room,size} from '../studio/site/plans.mjs'
import {mode as payMode} from '../pay/payple.mjs'
import {photoMail} from '../studio/office.mjs'
export default async function handler(req,res){
 if(serviceCors(req,res,'studio'))return
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  const get=req.method==='GET'
  check(get||req.method==='POST'&&sameOrOfficial(req,'studio')&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인하세요.',403)
  const b=get?{op:'image'}:req.body
  const {op}=b
  if(preview&&['register','login','logout'].includes(op))return res.json(await qaAuth(req,res,b))
  const user=await identity(req)
  const info={test:!!preview,pay:payMode()!=='off'}
  const bank=companyBank
  if(op==='ready'){
   const cfg=await bank()
   return res.json({ready:!!cfg?.account&&cfg.bank==='농협'&&cfg.holder==='전자마켓',test:!!preview})
  }
  if(op==='state'&&!user)return res.json({...info,user:null})
  check(user&&['customer','owner'].includes(user.role),'로그인이 필요합니다.',401)
  if(preview)user.test=true
  if(op==='cleanup'&&preview&&user.role==='owner')return res.json(await cleanup())
  if(op==='alerts')return res.json({alerts:details((await read()).value,user).alerts})
  if(op==='state'){
   const [cfg,state]=await Promise.all([bank(),read()])
   if(user.role==='customer'&&!registrations(state.value).some(x=>x.uid===user.id)){
    await change(s=>{
     if(!registrations(s).some(x=>x.uid===user.id))s.audit.push({op:'member',uid:user.id,email:user.email})
     return {}
    })
   }
   return res.json({...info,creditBank:cfg,...view(state.value,user)})
  }
  if(op==='buy')check((await bank())?.account,'계좌 설정을 확인하세요.')
  if(get){
   const id=req.query.id
   check(/^img-[a-f0-9]{64}$/.test(id))
   fileAccess((await read()).value,user,id)
   const src=(await read(id)).value
   check(src,'파일을 찾지 못했습니다.',404)
   res.setHeader('Content-Type',src.startsWith('data:image/png')?'image/png':'image/jpeg')
   return res.send(Buffer.from(src.split(',')[1],'base64'))
  }
  if(op==='enhance'){
   check(user.role==='owner','대표 전용입니다.',403)
   const pick=s=>s.orders.find(o=>o.kind==='photo'&&o.receipt===b.id&&!['완료','취소됨'].includes(o.status))?.photos[b.index]
   check(Number.isInteger(b.index)&&b.index>=0)
   const state=(await read()).value,p=pick(state)
   check(p?.dataUrl&&!p.result,'보정할 미처리 사진을 확인하세요.',409)
   fileAccess(state,user,p.dataUrl)
   const original=(await read(p.dataUrl)).value
   check(original,'원본 파일이 없습니다.',404)
   const buffer=await sharp(Buffer.from(original.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate().resize(2000,2000,{fit:'inside',withoutEnlargement:true}).flatten({background:'#fff'}).normalize({lower:1,upper:99}).modulate({brightness:1.04,saturation:1.07}).sharpen({sigma:0.7}).jpeg({quality:90}).toBuffer()
   check(buffer.length<2500000,'수동 보정본을 업로드하세요.')
   const file='img-'+digest(user.id+'|'+randomUUID())
   await change(s=>({result:apply(s,user,{op:'file',key:file})}))
   await saveImage(file,'data:image/jpeg;base64,'+buffer.toString('base64'))
   await change(s=>{
    const current=pick(s)
    check(current?.dataUrl===p.dataUrl&&!current.result,'처리 상태가 변경되었습니다.',409)
    return {result:apply(s,user,{op:'result',id:b.id,index:b.index,file})}
   })
   return res.json({file})
  }
  let cmd=b
  if(op==='file'){
   check(typeof b.src==='string'&&b.src.length<3650000&&/^data:image\/(jpeg|png|webp);base64,/.test(b.src),'사진 형식 또는 용량을 확인해 주세요.')
   const invalid=()=>check(false,'사진을 읽지 못했습니다. 다른 JPG, PNG, WebP 파일을 선택해 주세요.')
   const pic=sharp(Buffer.from(b.src.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate()
   const meta=await pic.metadata().catch(invalid)
   check(['jpeg','png','webp'].includes(meta.format),'이미지를 확인하세요.')
   const png=!!meta.hasAlpha
   const data=await (png?pic.png():pic.jpeg({quality:94})).toBuffer().catch(invalid)
   check(data.length<2500000,'파일이 큽니다. 2.5MB 미만으로 저장해 주세요.')
   const src='data:image/'+(png?'png':'jpeg')+';base64,'+data.toString('base64')
   // 홈페이지 편집기에서 올리는 사진은 그 홈페이지의 용량 안에서만 받는다
   let site=''
   if(b.site!==undefined){
    const s=(await read()).value,row=s.orders.find(o=>o.kind==='site'&&o.receipt===b.site&&o.uid===user.id&&!o.expired);check(row,'홈페이지를 확인해 주세요.',404)
    const r=room(s,row,s.orders.find(o=>o.kind==='service'&&o.receipt===row.order));if(r.used+data.length>r.cap)throw Object.assign(Error('사진 용량 '+size(r.cap)+'를 다 썼습니다. 쓰지 않는 사진을 빼거나 용량을 늘려 주세요.'),{status:413})
    site=row.receipt
   }
   const key='img-'+digest(user.id+'|'+randomUUID())
   await saveImage(key,src)
   cmd={op,key,size:data.length,site}
  }else{
   check(['adjust','refund','refunded','denyRefund','voidBuy','seen','order','buy','paid','cancel','status','revision','result'].includes(op),'지원하지 않는 작업입니다.',403)
   if(op==='paid')cmd={op,id:b.id,method:'입금 확인'}
  }
  const {result}=await change(s=>({result:apply(s,user,cmd)}))
  // 충전 신청과 사진 신청은 우리에게, 충전 완료와 사진 완성은 고객에게 이메일로 알린다(studio/office.mjs)
  if(['buy','order','revision','paid','status'].includes(op))try{const s=(await read()).value,id=result?.receipt||b.id;await photoMail([...s.orders.filter(o=>o.kind==='photo'),...s.creditOrders].find(o=>o.receipt===id),op,b.status)}catch{console.warn('photo mail')}
  return res.json(result)
 }catch(e){
  const safe=Number.isInteger(e.status)&&e.status>=400&&e.status<500
  if(!safe)console.error('studio',String(e.message).slice(0,60))
  return res.status(safe?e.status:503).json({error:safe?e.message:'서버 확인 실패. 마이페이지에서 접수 여부를 확인해 주세요.'})
 }
}
