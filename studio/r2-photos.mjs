// 어떤 홈페이지의 사진을 R2에 올리고 지울지 정한다. 결제한 홈페이지만 올리고, 무료 공개 중인 사진은 올리지 않는다.
import {read,change} from './database.mjs'
import {on,nameOf,mirror,drop,later} from './r2.mjs'
import {expired} from './ops.mjs'
const mine=o=>o?.kind==='service'&&o.site&&o.paid&&!(o.test&&process.env.VERCEL_ENV==='production')&&o.status!=='취소됨'&&!expired(o)
const lacks=o=>Object.entries(o.images||{}).some(([slot,id])=>/^img-[a-f0-9]{64}$/.test(id)&&o.cdn?.[slot]!==nameOf(id))
export async function sync(receipt){
 if(!on())return 0
 const o=(await read()).value.orders.find(x=>x.receipt===receipt);if(!mine(o)||!lacks(o))return 0
 const made=await mirror(o.images,o.cdn,read),n=Object.keys(made).length
 // 올리는 동안 고객이 사진을 바꿨을 수 있다. 지금도 쓰는 사진만 적는다
 if(n)await change(s=>{const x=s.orders.find(y=>y.receipt===receipt);if(mine(x)){const keep={...x.cdn};for(const [slot,name] of Object.entries(made))if(x.images?.[slot]&&nameOf(x.images[slot])===name)keep[slot]=name;x.cdn=keep}return {}})
 return n
}
// 결제 직후처럼 아직 안 올린 사진이 있으면 뒤에서 올린다. 한 서버에서 같은 홈페이지를 5분에 한 번만 시도한다.
const tried=new Map()
export function kick(o){
 if(!on()||!mine(o)||!lacks(o)||tried.get(o.receipt)>Date.now())return
 if(tried.size>500)tried.clear()
 tried.set(o.receipt,Date.now()+300000);return later(()=>sync(o.receipt))
}
// 취소, 만료, 사진 교체로 쓰지 않게 된 파일을 지운다. 지우지 못한 것은 적어 둔 채로 두고 다음 날 다시 한다.
export async function clean(max=300){
 if(!on())return 0
 const orders=(await read()).value.orders,used=new Set(),dead=[]
 for(const o of orders)if(o.cdn&&mine(o))for(const [slot,name] of Object.entries(o.cdn))if(o.images?.[slot]&&nameOf(o.images[slot])===name)used.add(name)
 for(const o of orders)for(const [slot,name] of Object.entries(o.cdn||{}))if(!mine(o)||!o.images?.[slot]||nameOf(o.images[slot])!==name)dead.push([o.receipt,slot,name])
 const gone=[];for(const x of dead.slice(0,max))try{if(!used.has(x[2]))await drop(x[2]);gone.push(x)}catch(e){console.warn('r2',e.message)}
 if(gone.length)await change(s=>{for(const [receipt,slot,name] of gone){const o=s.orders.find(y=>y.receipt===receipt);if(o?.cdn?.[slot]===name){delete o.cdn[slot];if(!Object.keys(o.cdn).length)delete o.cdn}}return {}})
 return gone.length
}
