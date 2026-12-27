// 견본 패키지 규격 검사. 관리자 화면 등록과 저장소 빌드가 같은 규칙을 쓴다.
import {blocks,looks} from './blocks.mjs'
import {normalize,FONTS,DOC,ACTIONS,fail} from './model.mjs'
export const PLACES=['hero','process','store','product','product2','product3','scene1','scene2','scene3','detail']
export const FLAGS={new:'신규',popular:'인기',recommended:'추천'}
const need=(ok,msg)=>{if(!ok)fail(msg)}
const str=(v,n)=>String(v??'').trim().slice(0,n)
// 관리자 화면에서 받는 패키지에는 실행 코드가 들어갈 자리가 없다. 알 수 없는 키가 있으면 특수 견본으로 돌린다.
const KEYS={manifest:['id','version','title','kind','summary','category','industries','style','price','flags','public','order','thumbs','required','modules','media','motion'],schema:['sections','limits','images'],defaults:['theme','menu','sections','data']}
export function validatePackage(pkg,{styles=[]}={}){
 need(pkg&&typeof pkg==='object','패키지를 읽지 못했습니다.')
 for(const [part,keys] of Object.entries(KEYS)){
  need(pkg[part]&&typeof pkg[part]==='object',part+'.json 이 필요합니다.')
  const extra=Object.keys(pkg[part]).filter(k=>k!=='$schema'&&!keys.includes(k));need(!extra.length,part+'에 등록할 수 없는 항목이 있습니다: '+extra.join(', '))
 }
 const extra=Object.keys(pkg).filter(k=>!KEYS[k]);need(!extra.length,'코드나 스크립트가 든 견본은 검수와 빌드 절차로 등록하세요: '+extra.join(', '))
 const m=pkg.manifest
 need(/^[a-z][a-z0-9-]{2,38}$/.test(m.id),'견본 ID는 영문 소문자, 숫자, 하이픈 3~39자입니다.')
 need(/^\d+\.\d+\.\d+$/.test(m.version),'버전은 1.0.0 형식입니다.')
 need(str(m.title,40)&&str(m.category,30),'견본 이름과 카테고리를 입력하세요.')
 need(styles.includes(m.style),'승인된 스타일만 사용할 수 있습니다: '+m.style)
 need(['free','paid'].includes(m.price||'free'),'요금 구분을 확인하세요.')
 need(!/<|javascript:|data:text/i.test(JSON.stringify(pkg)),'패키지에 HTML이나 실행 주소를 넣을 수 없습니다.')
 const seen=new Set(),list=pkg.defaults.sections
 need(Array.isArray(list)&&list.length&&list.length<=24,'섹션 구성을 확인하세요.')
 for(const s of list){
  need(blocks[s.type],'승인되지 않은 섹션입니다: '+s.type);need(looks(m.style,s.type).includes(s.variant),m.style+' 스타일에서 쓸 수 없는 모양입니다: '+s.type+' '+s.variant)
  need(/^[a-z][a-z0-9-]{1,20}$/.test(s.id)&&!seen.has(s.id),'섹션 ID가 겹치거나 잘못됐습니다: '+s.id);seen.add(s.id)
  if(blocks[s.type].once)need(list.filter(x=>x.type===s.type).length===1,blocks[s.type].label+' 섹션은 하나만 둘 수 있습니다.')
  for(const [k,v] of Object.entries(s.d||{})){
   const f=blocks[s.type].fields[k];need(f,s.type+'에 없는 항목입니다: '+k)
   if(f.type==='image')need(typeof v==='string'?PLACES.includes(v):v&&/^(img-[a-f0-9]{64}|media:[a-z0-9-]+)$/.test(v.src),'기본 사진 자리를 확인하세요: '+k)
   if(f.type==='link')need(!v||Object.hasOwn(ACTIONS,v.to)||/^#/.test(v.to)||/^https:/.test(v.to),'버튼 연결을 확인하세요: '+k)
  }
 }
 for(const [k,rows] of Object.entries(pkg.defaults.data||{})){need(k==='banners'&&Array.isArray(rows),'견본에 넣을 수 없는 내용입니다: '+k);for(const x of rows)if(typeof x.image==='string')need(PLACES.includes(x.image),'기본 사진 자리를 확인하세요: 배너')}
 need(list.filter(s=>s.type==='hero').length===1,'첫 화면 섹션이 하나 있어야 합니다.')
 for(const x of pkg.defaults.menu||[])need(seen.has(x.to),'메뉴가 가리키는 섹션이 없습니다: '+x.to)
 need(!pkg.defaults.theme?.font||FONTS[pkg.defaults.theme.font],'글꼴을 확인하세요.')
 normalize({v:DOC,tpl:{id:m.id,version:m.version,title:m.title,style:m.style},theme:pkg.defaults.theme,menu:pkg.defaults.menu,data:pkg.defaults.data,sections:list.map(s=>({...s,d:Object.fromEntries(Object.entries(s.d||{}).filter(([,v])=>typeof v!=='string'||!PLACES.includes(v)))}))})
 return pkg
}
// 섹션별 고객 편집 권한. 지정이 없으면 모두 허용한다.
export const can=(schema,id,what)=>schema?.sections?.[id]?.[what]!==false
