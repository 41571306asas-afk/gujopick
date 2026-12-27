// Staging only. Use an inert DOM or reviewed template. Never execute a handoff as code.
import {normalize,words,fill,INFO,LISTS} from '../../studio/site/model.mjs'
import {checkDelivery} from './bridge.mjs'

export function prepare(team,row,base){
 const {ready:[sample]}=checkDelivery(team,[row])
 const doc=normalize({...base,form:sample.form,info:{...base.info,shop:base.info.shop||sample.name}})
 return {sample,doc}
}

export function bind(root,raw,resolveImage=()=>null){
 const doc=normalize(raw),w=words(doc),hero=doc.sections.find(x=>x.type==='hero')?.d
 const pending=[],missing=new Set(),bound=new Set()
 for(const el of root.querySelectorAll('[data-field]')){
  const path=el.getAttribute('data-field'),[group,k,field]=path.split('.')
  const tag=el.tagName.toLowerCase()
  let value
  if(/^info\.[a-z]+$/.test(path)&&Object.hasOwn(INFO,k))value=doc.info[k]
  else if(/^hero\.(title|kicker|body|image)$/.test(path))value=hero?.[k]
  else if(/^[a-z]+\.(0|[1-9]\d?)\.[a-z]+$/.test(path)&&Object.hasOwn(LISTS,group)&&Object.hasOwn(LISTS[group].fields,field))value=doc.data[group]?.[+k]?.[field]
  else throw Error('Unsupported data-field: '+path)
  if(!value)missing.add(path)
  if(path.endsWith('.image')){
   if(tag!=='img')throw Error('Bind images to img: '+path)
   const src=value?.src&&resolveImage(value.src)
   if(src&&!/^\/(?!\/)[^\\\s]+$/.test(src))throw Error('Expected local image: '+path)
   if(!src)missing.add(path)
   pending.push(()=>{el.removeAttribute('srcset');if(src)el.setAttribute('src',src);else el.removeAttribute('src')})
  }else{
   if(el.children.length||!['span','p','strong','b','em','a','h1','h2','h3','h4','h5','h6','small','div','li','td','dd','dt','address','button','label'].includes(tag))throw Error('Use a text element without nested controls: '+path)
   const text=group==='info'?value||'':fill(value||'',w)
   pending.push(()=>{
    el.textContent=text
    if(tag==='a'&&group==='info'){
     const url=k==='phone'&&text?'tel:'+text.replace(/[^+0-9]/g,''):INFO[k].kind==='url'&&/^https:\/\//.test(text)?text:''
     if(url)el.setAttribute('href',url);else el.removeAttribute('href')
    }
   })
  }
  bound.add(path)
 }
 for(const apply of pending)apply()
 return {bound:[...bound],missing:[...missing]}
}
