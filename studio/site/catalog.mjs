// 견본 목록과 관리자 견본 등록. 저장소 견본(검수·빌드)과 관리자 화면 견본(데이터 전용)을 함께 관리한다.
import {read,change} from '../database.mjs'
import {check,digest} from '../workflow.mjs'
import {styles as legacy} from '../self.mjs'
import {packages,latest,styles,industries} from '../../templates/registry.mjs'
import {validatePackage,FLAGS} from './package.mjs'
import {images} from './model.mjs'
import {originals,original} from './originals.mjs'
const must=(ok,msg,code=409)=>check(ok,msg,code)
const INDEX=()=>'doc-'+digest('tpl|index'),verId=(id,v)=>'doc-'+digest('tpl|'+id+'@'+v)
const text=(v,n)=>String(v??'').trim().slice(0,n)
const blank=()=>({meta:{},custom:{}})
const index=async()=>({...blank(),...(await read(INDEX())).value})
const repo=id=>latest[id]?packages[id+'@'+latest[id]]:null
function rows(ix){
 const out=[]
 for(const id of Object.keys(latest)){const m=repo(id).manifest;out.push({id,source:'repo',engine:2,title:m.title,summary:m.summary,category:m.category,industries:m.industries,version:m.version,versions:Object.keys(packages).filter(k=>k.startsWith(id+'@')).map(k=>k.split('@')[1]),thumbs:m.thumbs,public:m.public!==false,price:m.price||'free',flags:m.flags||[],order:m.order??50,modules:m.modules,required:m.required,media:m.media,motion:m.motion})}
 for(const [id,c] of Object.entries(ix.custom))if(!c.deleted){const m=c.card;out.push({id,source:'custom',engine:2,title:m.title,summary:m.summary,category:m.category,industries:m.industries,version:c.latest||null,versions:c.versions.map(v=>v.v),draft:c.draftVersion||null,thumbs:m.thumbs||{},public:false,price:m.price||'free',flags:m.flags||[],order:m.order??60,modules:m.modules,required:m.required,media:m.media,motion:m.motion})}
 const O=originals();O.forEach((m,i)=>out.push({id:m.id,source:'orig',engine:2,kind:'orig',title:m.title,summary:m.summary||'원본 화면을 그대로 쓰는 견본',category:m.category,industries:[],version:m.version,versions:[m.version],thumbs:m.thumbs,public:true,price:'free',flags:m.flags||[],order:m.order??100+i}))
 legacy.filter(([id])=>!O.some(m=>m.id===id)).forEach(([id,title,category],i)=>out.push({id,source:'legacy',engine:1,title,summary:'기존 방식 견본',category,industries:[],version:'기존',versions:[],thumbs:{},public:true,price:'free',flags:[],order:300+i}))
 for(const r of out){const m=ix.meta[r.id];if(m)for(const k of ['title','category','industries','price','flags','order','public'])if(m[k]!==undefined)r[k]=m[k]
  if(r.source==='custom'&&!r.version)r.public=false}
 return out.sort((a,b)=>a.order-b.order)
}
export async function catalog(){return rows(await index()).filter(r=>r.public)}
export async function getPackage(id,version,{admin=false}={}){
 const ix=await index(),row=rows(ix).find(r=>r.id===id)
 if(!row||row.engine!==2||!admin&&!row.public)return null
 if(row.source==='orig')return original(id)
 if(row.source==='repo')return packages[id+'@'+(version||latest[id])]||null
 const c=ix.custom[id];if(version==='draft')return c.draft||null
 const v=version||c.latest;return v?(await read(verId(id,v))).value:c.draft&&admin?c.draft:null
}
// 기존 셀프 제작 고객의 입력값을 새 문서 형식으로 읽는다. 원래 기록은 바꾸지 않는다.
export function fromProfile(p={}){
 const items=String(p.items||'').split('\n').map(x=>x.split('|').map(y=>y.trim())).filter(x=>x[0]).map(([name,price,desc])=>({name,price,desc}))
 return {industry:p.industry||'',info:{shop:p.shop,owner:p.representative,registration:p.registration,phone:p.phone,email:p.email,address:p.address,hours:p.hours,closed:p.closed,slogan:p.tagline,intro:p.intro,place:p.place,kakao:p.kakao,instagram:p.instagram},data:{items}}
}
const bump=v=>v.replace(/\d+$/,n=>+n+1)
const card=p=>Object.fromEntries(['title','summary','category','industries','thumbs','price','flags','order','modules','required','media','motion'].map(k=>[k,p.manifest[k]]))
function shots(p){const out=new Set(Object.values(p.manifest.thumbs||{}).filter(x=>/^img-[a-f0-9]{64}$/.test(x)));for(const s of p.defaults.sections)for(const v of Object.values(s.d||{}))if(/^img-/.test(v?.src||''))for(const k of [v.src,v.orig])if(k)out.add(k);return [...out]}
export async function templateAction(u,b){
 must(u.role==='owner','대표 전용입니다.',403)
 const act=b.action.slice(4),id=text(b.id,40),now=new Date().toISOString()
 const ix=await index(),row=rows(ix).find(r=>r.id===id)
 if(act==='list'){
  const s=(await read()).value,uses={};for(const o of s.orders)if(o.kind==='site'&&!o.expired)uses[o.tpl.id]=(uses[o.tpl.id]||0)+1;else if(o.kind==='service'&&o.profile&&!o.profile.v2)uses[o.profile.template]=(uses[o.profile.template]||0)+1
  return {rows:rows(ix).map(r=>({...r,uses:uses[r.id]||0})),styles:Object.keys(styles),flags:FLAGS,industries:industries.map(p=>({id:p.id,label:p.label}))}
 }
 // 실제 고객 정보로 시험해 보기. 읽기만 하고 아무것도 저장하지 않는다.
 if(act==='customers'){const s=(await read()).value;return {rows:s.orders.filter(o=>o.kind==='service'&&o.profile&&!o.expired&&!o.privacy).slice(0,80).map(o=>({id:o.receipt,shop:o.shop,industry:o.profile.industry||'',at:o.date}))}}
 if(act==='sample'){
  const o=(await read()).value.orders.find(o=>o.kind==='service'&&o.receipt===b.id&&o.profile&&!o.privacy);must(o,'고객 홈페이지를 찾을 수 없습니다.')
  if(!o.site)return fromProfile(o.profile)
  const d=(await read('doc-'+digest('site|'+o.site))).value?.live?.doc;must(d,'게시한 내용이 없습니다.');return {industry:d.ind.label,info:d.info,data:d.data,logo:d.logo}
 }
 if(act==='get'){const pkg=await getPackage(id,b.version,{admin:true});must(pkg,'이 견본은 여기에서 열 수 없습니다.');return {pkg}}
 if(act==='meta'){
  must(row,'견본을 확인하세요.');const p=b.patch||{},m={}
  if(p.title!==undefined){m.title=text(p.title,40);must(m.title,'견본 이름을 입력하세요.')}
  if(p.category!==undefined){m.category=text(p.category,30);must(m.category,'카테고리를 입력하세요.')}
  if(p.industries!==undefined)m.industries=(Array.isArray(p.industries)?p.industries:[]).filter(x=>industries.some(i=>i.id===x))
  if(p.price!==undefined){must(['free','paid'].includes(p.price),'요금 구분을 확인하세요.');m.price=p.price}
  if(p.flags!==undefined)m.flags=(Array.isArray(p.flags)?p.flags:[]).filter(x=>FLAGS[x])
  if(p.order!==undefined){must(Number.isInteger(p.order)&&p.order>=0&&p.order<100000,'노출 순서를 확인하세요.');m.order=p.order}
  if(p.public!==undefined){must(p.public===false||row.version,'먼저 버전을 배포한 뒤 공개하세요.');m.public=p.public===true}
  await change(x=>{x={...blank(),...x};x.meta[id]={...x.meta[id],...m};return {value:x}},INDEX());return {}
 }
 if(act==='save'||act==='import'||act==='duplicate'){
  let pkg
  if(act==='duplicate'){
   const src=await getPackage(id,undefined,{admin:true});must(src?.manifest,'새 규격 견본만 복제할 수 있습니다.')
   pkg=structuredClone(src);Object.assign(pkg.manifest,{id:text(b.newId,40),title:text(b.title,40)||src.manifest.title+' 복사본',version:'1.0.0',flags:[],order:60});delete pkg.manifest.public
  }else{pkg=b.pkg;must(JSON.stringify(pkg||'').length<200000,'패키지가 너무 큽니다.')}
  validatePackage(pkg,{styles:Object.keys(styles)});const pid=pkg.manifest.id
  must(!latest[pid]&&!originals().some(m=>m.id===pid)&&!legacy.some(x=>x[0]===pid),'이미 있는 견본 ID입니다. 다른 ID를 쓰세요.')
  if(act!=='save')must(!ix.custom[pid]||ix.custom[pid].deleted,'이미 있는 견본 ID입니다. 다른 ID를 쓰세요.')
  const own=shots(pkg),state=(await read()).value;must(own.every(k=>state.files.some(f=>f.id===k&&!f.deleted&&!f.removing)),'사진을 다시 올려 주세요.')
  await change(x=>{x={...blank(),...x};const c=x.custom[pid]&&!x.custom[pid].deleted?x.custom[pid]:{versions:x.custom[pid]?.versions||[],latest:null}
   const top=c.versions.map(v=>v.v).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).at(-1),v=top?bump(top):'1.0.0'
   pkg.manifest.version=v;x.custom[pid]={...c,draft:pkg,draftVersion:v,card:card(pkg),at:now};delete x.custom[pid].deleted
   if(act!=='save')delete x.meta[pid];return {value:x}},INDEX())
  if(own.length)await change(s=>{let o=s.orders.find(x=>x.kind==='tpl');if(!o){o={kind:'tpl',receipt:'TP-assets',uid:u.id,email:u.email,date:now,status:'보관',photos:[]};s.orders.push(o)}for(const k of own)if(!o.photos.some(p=>p.dataUrl===k))o.photos.push({dataUrl:k,result:''});return {}})
  return {id:pid}
 }
 const c=ix.custom[id]
 if(act==='release'){
  must(c?.draft&&!c.deleted,'배포할 수정본이 없습니다.');const v=c.draftVersion,pkg=c.draft
  validatePackage(pkg,{styles:Object.keys(styles)})
  // 배포한 버전은 다시 쓰지 않는다. 고객 홈페이지는 만들 때의 내용을 복사해 갖는다.
  await change(old=>{must(!old,'이미 배포한 버전입니다. 새로고침해 주세요.');return {value:pkg}},verId(id,v))
  await change(x=>{const y=x.custom[id];y.versions.push({v,at:now});y.latest=v;delete y.draft;delete y.draftVersion;return {value:x}},INDEX());return {version:v}
 }
 if(act==='rollback'){must(c?.versions.some(v=>v.v===b.version),'되돌릴 버전을 확인하세요.');const pkg=(await read(verId(id,b.version))).value;await change(x=>{x.custom[id].latest=b.version;x.custom[id].card=card(pkg);return {value:x}},INDEX());return {}}
 if(act==='remove'){
  must(row,'견본을 확인하세요.')
  if(row.source!=='custom'){await change(x=>{x={...blank(),...x};x.meta[id]={...x.meta[id],public:false};return {value:x}},INDEX());return {hidden:true}}
  await change(x=>{const y=x.custom[id];y.deleted=now;delete y.draft;delete y.draftVersion;return {value:x}},INDEX());return {}
 }
 check(false,'지원하지 않는 작업입니다.',400)
}
export {images}
