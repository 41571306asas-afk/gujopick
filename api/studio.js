import {configured,credential} from '../studio/google.mjs'
import {identity,qaAuth,guestOrder} from '../studio/identity.mjs'
import {read,change,saveImage,preview} from '../studio/database.mjs'
import {check,apply,view,digest,fileAccess} from '../studio/workflow.mjs'
import {paymentKeys,confirm} from '../studio/payments.mjs'
import {searchReport,collectMonthly} from '../studio/reports.mjs'
import sharp from 'sharp'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  const get=req.method==='GET'
  check(get||req.method==='POST'&&req.headers.origin==='https://'+req.headers.host&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인하세요.',403)
  const b=get?{op:'image'}:req.body
  const {op}=b
  if(['register','login','logout'].includes(op))return res.json(await qaAuth(req,res,b))
  let user=await identity(req)
  if(preview&&!user&&op==="website")user=await guestOrder(res)
  const info={test:!!preview,clientKey:paymentKeys()?.clientKey}
  if(op==='state'&&!user)return res.json({...info,user:null})
  check(user,'로그인이 필요합니다.',401)
  if(user.role==='guest')check(['state','website'].includes(op),'시험 계정으로 로그인해 주세요.',401)
  if(op==='buy'||op==='state'){
   const account=preview?'351-****-****-73':(process.env.GP_CREDIT_ACCOUNT||'').replace(/[ -]/g,'')
   const ready=preview||/^351[0-9]{10}$/.test(account)
   if(op==='buy')check(ready,'입금 계좌 설정 전입니다. 관리자에게 문의해 주세요.')
   if(op==='state'&&ready)info.creditBank={bank:'농협',holder:'전자마켓',account}
  }
  if(op==='state'&&user.role==='owner'&&configured())info.google=!!await credential(user)
  if(op==='website')check(preview,'홈페이지 제작 신청서를 이용하세요.')
  if(op==='previewDeposit'){
   check(preview&&user.role==='owner', '프리뷰 관리자 전용입니다.',403)
   const {reconcile,kst}=await import('../studio/deposits.mjs')
   const {result}=await change(s=>{
    const order=s.creditOrders.find(t=>t.receipt===b.id)
    check(order?.bankCode&&order.email.endsWith('@example.invalid'))
    const sample={tid:order.receipt.slice(3).replaceAll('-',''),accIn:String(order.price),accOut:'0',trdt:kst(Date.now()),remark1:order.bankCode}
    return {result:reconcile(s,[sample],'remark1')}
   })
   return res.json(result)
  }
  if(op==='monthly'){
   const {month,commands,failed}=await collectMonthly((await read()).value,user)
   if(!commands.length)return res.json({month,failed,saved:0})
   const {saved}=await change(s=>{
    let count=0
    for(const cmd of commands){
     if(s.reports.some(t=>t.month===month&&t.source==='Google'&&t.id===cmd.id))continue
     apply(s,user,cmd);count++
    }
    return {saved:count}
   })
   return res.json({month,failed,saved})
  }
  if(op==='state')return res.json({...info,...view((await read()).value,user)})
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
  if(op==='sync')cmd=await searchReport((await read()).value,user,b)
  else if(op==='file'){
   check(typeof b.src==='string'&&b.src.length<3650000&&/^data:image\/(jpeg|png|webp);base64,/.test(b.src),'사진 형식 또는 용량을 확인해 주세요.')
   const pic=sharp(Buffer.from(b.src.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate()
   const meta=await pic.metadata()
   check(['jpeg','png','webp'].includes(meta.format),'이미지를 확인하세요.')
   const png=!!meta.hasAlpha
   const data=await (png?pic.png():pic.jpeg({quality:94})).toBuffer()
   check(data.length<2500000,'파일이 큽니다. 2.5MB 미만으로 저장해 주세요.')
   const src='data:image/'+(png?'png':'jpeg')+';base64,'+data.toString('base64')
   const key='img-'+digest(user.id+'|'+src)
   await saveImage(key,src)
   cmd={op,key}
  }else if(op==='confirm'){
   const s=(await read()).value
   const o=[...s.creditOrders,...s.orders].find(t=>t.uid===user.id&&t.paymentId===b.orderId)
   cmd=await confirm(o,b)
  }else{
   if(['me','list','activate','settle','reconcile','listing'].includes(op))check(preview,'프리뷰 전용입니다.',403)
   if(op==='listing'){
    const entry=(await read()).value.listings?.find(l=>l.id===b.id&&l.active)
    check(entry,'판매 중인 상품이 아닙니다.',404)
    return res.json({title:entry.title,shop:entry.shop,price:entry.price})
   }
   check(['list','activate','settle','reconcile','me','website','order','buy','paid','report','cancel','status','revision','result','prepare'].includes(op))
   if(op==='report')cmd={...b,verified:false}
   if(op==='prepare')check(paymentKeys(),'결제사 테스트 키를 확인하세요.')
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
