import {randomUUID} from 'node:crypto'
import {details,registrations} from '../studio/ops.mjs'
import {cleanup} from '../studio/database.mjs'
import {identity,qaAuth} from '../studio/identity.mjs'
import {read,change,saveImage,preview} from '../studio/database.mjs'
import {check,apply,view,digest,fileAccess} from '../studio/workflow.mjs'
import sharp from 'sharp'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  const get=req.method==='GET'
  check(get||req.method==='POST'&&req.headers.origin==='https://'+req.headers.host&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인하세요.',403)
  const b=get?{op:'image'}:req.body
  const {op}=b
  if(preview&&['register','login','logout'].includes(op))return res.json(await qaAuth(req,res,b))
  const user=await identity(req)
  const info={test:!!preview}
  const bank=async()=>preview?{account:'351-****-****-73',bank:'농협',holder:'전자마켓'}:(await read('bank')).value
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
   const key='img-'+digest(user.id+'|'+randomUUID())
   await saveImage(key,src)
   cmd={op,key}
  }else{
   check(['adjust','refund','refunded','denyRefund','voidBuy','seen','order','buy','paid','cancel','status','revision','result'].includes(op),'지원하지 않는 작업입니다.',403)
   if(op==='paid')cmd={op,id:b.id,method:'입금 확인'}
  }
  const {result}=await change(s=>({result:apply(s,user,cmd)}))
  return res.json(result)
 }catch(e){
  const safe=Number.isInteger(e.status)&&e.status>=400&&e.status<500
  if(!safe)console.error('studio',String(e.message).slice(0,60))
  return res.status(safe?e.status:503).json({error:safe?e.message:'서버 확인 실패. 마이페이지에서 접수 여부를 확인해 주세요.'})
 }
}
