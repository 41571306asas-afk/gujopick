// 상품 상세 사진과 후기 사진. 홈페이지 편집기의 사진과 따로 둔다. 다시 저장하면서 촬영 위치 같은 사진 속 정보는 지운다.
// R2가 켜져 있으면 거기에 두고(전송비가 없다), 아니면 비공개 저장소에 두고 /api/shop?pic= 으로 보여 준다.
import {createHash,randomBytes} from 'node:crypto'
import {read,change,preview} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import * as r2 from '../studio/r2.mjs'
const doc=(k,v)=>'doc-'+digest(k+'|'+v),quota=site=>doc('mpics',site)
export const picId=()=>randomBytes(16).toString('hex')
const nameOf=id=>'m/'+id+'.webp'
export async function put(site,src,{by='seller',cap=3000,wide=1400}={}){
 check(typeof src==='string'&&src.length<3300000&&/^data:image\/(jpeg|png|webp);base64,/.test(src),'JPG, PNG, WebP 사진을 골라 주세요.',400)
 const {default:sharp}=await import('sharp');let out
 try{out=await sharp(Buffer.from(src.split(',')[1],'base64'),{limitInputPixels:40000000}).rotate().resize(wide,6000,{fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});if(Buffer.isBuffer(out))out={data:out,info:{}}}catch{check(false,'사진을 읽지 못했습니다. 다른 사진을 골라 주세요.',400)}
 check(out.data.length<2000000,'사진이 너무 큽니다. 나눠서 올려 주세요.',413)
 const id=createHash('sha256').update('mall|'+site+'|').update(out.data).digest('hex').slice(0,32)
 await change(v=>{v=v?.n!==undefined?v:{n:0,b:0,c:0};const k=by==='buyer'?'c':'n';check(v[k]<cap,by==='buyer'?'지금은 사진을 더 올릴 수 없습니다. 글만 남겨 주세요.':'상품 사진은 '+cap+'장까지 올릴 수 있습니다.',413);v[k]++;v.b+=out.data.length;return {value:v}},quota(site))
 const at=new Date().toISOString();let far=false
 if(!preview&&r2.on())try{await r2.put(nameOf(id),out.data,'image/webp');far=true}catch(e){console.warn('mall pic',String(e.message).slice(0,60))}
 await change(v=>({value:v?.site===site&&(v.d||v.far)?v:{site,by,at,w:out.info.width||0,h:out.info.height||0,...(far?{far:1}:{d:out.data.toString('base64')})}}),doc('mpic',id))
 return {id,w:out.info.width||0,h:out.info.height||0}
}
export async function serve(req,res){
 const id=String(req.query.pic||'');if(!/^[a-f0-9]{32}$/.test(id))return res.status(404).end()
 const v=(await read(doc('mpic',id))).value;if(!v||v.gone)return res.status(404).end()
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Access-Control-Allow-Origin','*')
 if(v.far&&r2.base()){res.setHeader('Cache-Control','public, max-age=86400, s-maxage=86400');res.setHeader('Location',r2.base()+'/'+nameOf(id));return res.status(302).end()}
 if(!v.d)return res.status(404).end()
 res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control','public, max-age=31536000, s-maxage=31536000, immutable');return res.send(Buffer.from(v.d,'base64'))
}
// 그 홈페이지에 지금까지 올린 사진의 크기와 장수
export const used=async site=>{const v=(await read(quota(site))).value||{};return {n:(v.n||0)+(v.c||0),b:v.b||0}}
// 그 홈페이지에 올린 사진인지
export const owns=async(site,ids)=>(await Promise.all(ids.map(id=>read(doc('mpic',id))))).every(r=>r.value?.site===site&&!r.value.gone)
