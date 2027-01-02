// 메인 첫 화면(experience/home.js)에서 적은 업종으로 실제 시안을 만든다. 만들기 2단계와 같은 순서와 같은 렌더러를 쓰고, 손님이 업종을 적기 시작할 때만 불러온다.
import {api,pageOf} from './kit.mjs'
import {compose} from '../model.mjs'
import {composeOrig} from '../orig-model.mjs'
import {understand} from '../trade.mjs'
import {ranked,fits} from '../pick.mjs'
import {turnPack} from '../renew.mjs'
import {CARDS} from '../showcase.mjs'
const SAMPLE={shop:'우리 가게',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}
const pkgs=new Map(),pkgOf=id=>{if(!pkgs.has(id))pkgs.set(id,api('site.template',{template:id}).then(r=>r.pkg).catch(e=>{pkgs.delete(id);throw e}));return pkgs.get(id)}
export const know=(text,choice='')=>understand(text,choice)
// 이 업종에서 고를 수 있는 디자인 수
export const total=(text,choice='')=>{const {pack}=understand(text,choice);return Object.keys(CARDS).filter(id=>fits(pack,id)).length}
// 다른 업종으로 바꾼 화면에서는 원래 업종 이름을 뺀다(만들기 화면의 kindName 과 같다)
const kind=(v,pack)=>{if(pack.kind!=='stay')v=v.replace(/^펜션 /,'');return pack.id==='bakery'?v:v.replace('대표빵','대표상품')}
// 첫 화면이 비슷하게 생긴 견본끼리 묶는다. 나란히 보여 줄 때는 한 묶음에서 하나만 먼저 고른다.
const ALIKE=[['restaurant','bakery','bar','gym','company','stay','towns','panels','detailing','supercar','car','bike','cinematic','pension-01','pension-03','pension-06','pension-07'],['nail','pilates','look','margin','hair','pension-09'],['class','wave','mall','car'],['gauge','fork']]
const mixed=(L,n)=>{const out=[];for(const id of L)if(out.length<n&&!ALIKE.some(g=>g.includes(id)&&out.some(x=>g.includes(x))))out.push(id);for(const id of L)if(out.length<n&&!out.includes(id))out.push(id);return out}
// 첫 화면에 크게 나오는 사진. 원본 견본은 첫 화면 넘김 목록, 첫 화면 자리, 그 밖의 첫 사진 순서로 찾는다
const seen=v=>(JSON.stringify(v??'').match(/media:[\w-]+/)||[''])[0]
const lead=(doc,pkg)=>{
 if(pkg.kind!=='orig')return seen(doc.sections.find(x=>x.type==='hero'&&!x.hide)?.d)||seen(doc.data.banners)
 const front=Object.keys(doc.l).find(k=>/^첫 화면/.test(pkg.l[k]?.label||'')&&seen(doc.l[k])),slot=Object.entries(pkg.auto?.i||{}).find(([k,v])=>v==='hero'&&doc.i[k])?.[0]
 return seen(front?doc.l[front]:slot?doc.i[slot]:doc.i)||seen(doc.l)
}
// 큰 사진이 두 장뿐인 업종은 그 업종 사진 모음에서도 가져온다
const turned=(pack,p)=>{if(!p)return pack;const o=turnPack(pack,{p}),S=pack.shots,g=p>3&&S?(S.g||[]).filter(x=>!(S.i||[]).includes(x))[p-4]:'';return g?{...o,shots:{...o.shots,h:[g,...o.shots.h.filter(x=>x!==g)]}}:o}
// 견본 여러 개를 함께 만들 때는 첫 사진이 겹치지 않게 사진 차례를 돌린다. 디자인이 달라도 사진이 같으면 하나뿐인 것처럼 보인다.
export async function designs(text,n,choice=''){
 const {pack,label}=understand(text,choice);if(!pack)return []
 const used=new Set(),L=mixed(ranked(pack),n),pkgs=await Promise.all(L.map(pkgOf))
 return Promise.all(pkgs.map((pkg,i)=>{
  const make=p=>{const P=turned(pack,p);return pkg.kind==='orig'?composeOrig(pkg,{label,info:SAMPLE,pack:P}):compose(pkg,P,{label,info:SAMPLE})}
  let doc=make(0);if(i)for(let p=1;p<9&&used.has(lead(doc,pkg));p++){const d=make(p);if(!used.has(lead(d,pkg)))doc=d}
  const pic=lead(doc,pkg);used.add(pic);return pageOf(doc,{tpl:pkg}).then(html=>({id:L[i],type:kind(CARDS[L[i]]?.type||'',pack),pic,html}))
 }))
}
