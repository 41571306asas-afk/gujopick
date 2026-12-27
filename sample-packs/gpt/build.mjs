// Run from repo root after installing dependencies. Never modifies the live catalog.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
import {drafts} from './collection.mjs'
import {css} from './layouts.mjs'
const root=fs.mkdtempSync(path.resolve('.gp-review-'))
const out=root+'/preview',dir=root+'/templates'
const write=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}
const json=(p,v)=>write(p,JSON.stringify(v,null,1)+'\n')
const read=p=>fs.readFileSync(p,'utf8')
const get=p=>JSON.parse(read(p))
const load=p=>import(pathToFileURL(root+'/'+p).href)
fs.cpSync('templates',dir,{recursive:true})
fs.cpSync('studio/site',root+'/studio/site',{recursive:true})
const src=dir+'/media/media.json',media=get(src)
const all=get(dir+'/industries.json'),generic=all.find(p=>p.id==='general')
const assets=new Set(drafts.flatMap(d=>d.shots).filter(n=>!media.items[n]))
for(let n=1;n<=6&&assets.size;n++){
 const tar='samples'+n+'.tar'
 for(const file of execFileSync('tar',['tf',tar],{encoding:'utf8'}).split('\n')){
  const key=[...assets].find(k=>file.startsWith('assets/'+k+'-')&&file.endsWith('.jpg'))
  if(!key)continue
  const data=execFileSync('tar',['xOf',tar,file],{maxBuffer:16000000})
  for(const [suffix,width] of [['',1550],['-s',650]])await sharp(data).resize({width,withoutEnlargement:true}).webp({quality:84}).toFile(dir+'/media/'+key+suffix+'.webp')
  media.items[key]={scope:'sample',from:tar+'/'+file,alt:'',license:'Internal preview only. Review source rights before release.'}
  assets.delete(key)
 }
}
assert.equal(assets.size,0,[...assets].join())
json(src,media)
const blockFile=root+'/studio/site/blocks.mjs'
const blocks=read(blockFile)
assert(blocks.includes('const STYLES={'))
write(blockFile,blocks.replace('const STYLES={','const STYLES={\n'+drafts.map(d=>JSON.stringify(d.id)+":{frame:{tools:['ask'],foot:'cols',dock:'pair'},only:{...COMMON,inquiry:['steps','form']}},").join('\n')))
const originals=get(dir+'/class/manifest.json')
const manifests=[]
for(const [i,d] of drafts.entries()){
 const {id,order,label,accent,action,menu,title,lead,shop,shots,question}=d
 const style=id+'@1.0.0'
 assert(!fs.existsSync(dir+'/'+id))
 const pack=structuredClone(generic)
 Object.assign(pack,{id,label,match:[],items:d.items,form:[question,...(id==='gp-seminar'?[]:[{k:'date',label:'희망 방문일',type:'date'}])],
 media:{hero:shots[0],items:shots.slice(1),gallery:shots.slice(1)},steps:[{title:'선택',body:menu+'에서 관심 항목을 고르세요.'},{title:'문의',body:question.label+' 항목과 연락처를 남겨 주세요.'},{title:'확인',body:'담당자와 세부 내용을 조율합니다.'}],
 faq:[{title:'신청하면 바로 확정되나요?',body:'담당자가 연락드린 뒤 확정됩니다.'},{title:'언제 상담할 수 있나요?',body:'{hours}'}]})
 Object.assign(pack.vocab,{items:menu,item:'관심 항목',action,inquiry:action,gallery:'사진',steps:'신청 순서'})
 Object.assign(pack.copy,{headline:title,kicker:label,lead,items:menu,price:menu,inquiry:action,inquiryLead:'원하는 항목을 고르고 연락처를 남겨 주세요.',gallery:id==='gp-swatch'?'컬렉션 미리보기':'사진으로 둘러보기'})
 all.push(pack)
 const sec=(type,variant,title,extra={})=>({id:type,type,variant,d:{title,...extra}})
 const choices={
 hero:sec('hero','wide','{cHeadline}',{image:'hero',kicker:'{cKicker}',body:'{cLead}',cta:{to:'inquiry',label:'{action}'},cta2:{to:'#'+order[0],label:order[0]==='gallery'?'{gallery}':'{items}'}}),
 items:sec('items',['index','arch','calm','lesson','estate','paper'].includes(d.layout)?'list':'course','{cItems}'),
 price:sec('price','sheet','{cPrice}'),gallery:sec('gallery',i%2?'look':'strip','{cGallery}'),
 steps:sec('steps',i%2?'cards':'row','{steps}'),inquiry:sec('inquiry','steps','{cInquiry}',{body:'{cInquiryLead}',done:'문의가 접수되었습니다.'}),faq:sec('faq','fold','자주 묻는 질문')}
 if(order[0]==='inquiry')choices.hero.d.cta2.to='#items'
 const manifest={...originals,id,title:shop,category:label,summary:menu+' · '+question.label+' 선택형',industries:[id],style,public:false,order:420+i,thumbs:{pc:'/tpl/'+id+'/pc.jpg',mobile:'/tpl/'+id+'/mobile.jpg'},modules:['inquiry','faq',...(order.includes('gallery')?['gallery']:[]),...(order.includes('price')?['price']:[])]}
 const defaults={theme:{accent,font:['cinema','slow','arch','folio','estate','siam'].includes(d.layout)?'serif':'pretendard',keep:true,motion:true},menu:order.map(to=>({to,label:to==='price'?'{items}':to==='faq'?'FAQ':'{'+to+'}'})),sections:['hero',...order].map(k=>choices[k])}
 const schema=get(dir+'/class/schema.json')
 for(const [key,v] of Object.entries({manifest,schema,defaults}))json(dir+'/'+id+'/'+key+'.json',v)
 write(dir+'/'+id+'/styles/1.0.0.css',css(d))
 manifests.push({id,name:shop,category:label,reference:d.url,preview:id+'/index.html',photo:shots.length?'sample':'typography'})
}
json(dir+'/industries.json',all)
for(const args of [[],['--check']])execFileSync(process.execPath,['templates/pack.mjs',...args],{cwd:root,stdio:'inherit'})
const {packages,styles,industries,media:photos}=await load('templates/registry.mjs')
const {compose,matchIndustry}=await load('studio/site/model.mjs')
const {renderPage}=await load('studio/site/render.mjs')
const {fixtures}=await load('studio/site/fixtures.mjs')
for(const d of drafts){
 const pkg=packages[d.id+'@1.0.0'],css=styles[pkg.manifest.style]
 for(const f of fixtures){
  const doc=compose(pkg,matchIndustry(industries,f.industry),{info:f.info,data:f.data})
  const h=renderPage(doc,{media:photos,css,paid:true})
  assert(h.includes(f.info.shop)&&!h.includes(d.shop)&&!h.includes(d.title))
 }
 const pack=industries.find(p=>p.id===d.id)
 const doc=compose(pkg,pack,{info:{shop:d.shop,hours:'평일 10:00–19:00'}})
 assert.equal(doc.sections.length,d.order.length+1)
 let h=renderPage(doc,{css,media:photos,note:'구조픽 디자인 시안 · 예시 정보이며 실제 접수는 되지 않습니다.'})
 h=h.replace('게시 후 접수할 수 있습니다','시안에서는 접수되지 않습니다').replaceAll('/tpl/media/','../media/').replace(/<link rel="stylesheet"[^>]*>/g,'')
 assert(!/href="(tel:|https?:)|<form[^>]+data-lead="[^"]/.test(h))
 for(const [,img] of h.matchAll(/src="..\/media\/([\w-]+\.webp)"/g)){
  fs.mkdirSync(out+'/media',{recursive:true})
  fs.copyFileSync(dir+'/media/'+img,out+'/media/'+img)
 }
 write(out+'/'+d.id+'/index.html',h)
}
json(root+'/catalog.json',manifests)
write(out+'/index.html',`<!doctype html><html lang="ko"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>구조픽 · 13개 디자인 초안</title><style>body{font:16px/1.55 system-ui;color:#162920;margin:6vw auto;width:min(1160px,90%);background:#f8f9f6}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:36px 20px}h1{font-size:clamp(32px,5vw,60px);letter-spacing:-.06em}p{margin-bottom:42px}a{color:inherit;text-decoration:none}img{width:100%;aspect-ratio:1.6;object-fit:cover;object-position:top;border:1px solid #d4d9d3}small{letter-spacing:.1em}b{display:block;font-size:20px}a:hover{color:#087254}</style><small>GUJOPICK　 /　 DESIGN REVIEW　 01</small><h1>어떤 화면에서 시작할까요?</h1><p>첫 시안 13종 · 카드를 누르면 실제 화면으로 이동합니다. 상담과 예약은 전송되지 않습니다.</p><main>${manifests.map((m,i)=>`<a href="${m.preview}"><img src="${m.id}/pc.jpg" alt=""><small>${String(i+1).padStart(2,'0')}　${m.category}</small><b>${m.name} ↗</b></a>`).join('')}</main></html>`)
console.log('65 cross-industry renders passed. Review root:',root)
