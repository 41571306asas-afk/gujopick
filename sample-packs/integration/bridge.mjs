// Pure adapter. Never posts data or selects a tenant; the existing runtime owns delivery.
import {assignments} from './assignments.mjs'
import {INFO,LIMITS} from '../../studio/site/model.mjs'
const must=(ok,why)=>{if(!ok)throw Error(why)}
export function checkDelivery(team,rows,{complete=false}={}){
 const expected=assignments.filter(a=>a.team===team)
 must(expected.length&&Array.isArray(rows)&&rows.length,'Invalid handoff')
 const ids=new Set()
 const ready=rows.map(r=>{
  const ref=expected.find(x=>x.id===r.id)
  must(ref&&!ids.has(r.id),'Unknown, duplicate or wrong team: '+r.id)
  ids.add(r.id)
  must(typeof r.name==='string'&&r.name.trim()&&r.name.length<=INFO.shop.max,'Check shop name')
  must(Array.isArray(r.questions)&&r.questions.length<=8,'Maximum 8 inquiry questions')
  const keys=new Set()
  const form=r.questions.map(({k,label,type,opts=[],req=false})=>{
   must(typeof k==='string'&&/^[a-z][a-z0-9]{0,15}$/.test(k)&&!keys.has(k),'Invalid or duplicate question key')
   keys.add(k)
   must(typeof label==='string'&&label.trim()&&label.length<=20&&['select','text','date'].includes(type)&&typeof req==='boolean','Check question settings')
   must(Array.isArray(opts)&&opts.length<=12&&opts.every(x=>typeof x==='string'&&x.trim()&&x.length<=30)&&new Set(opts).size===opts.length,'Check choices')
   must(type==='select'?opts.length>0:!opts.length,'Choice list mismatch')
   return {k,label,type,opts,req}
  })
  return {...ref,name:r.name.trim(),form,entry:'sample-packs/'+team+'/'+r.id+'/index.html'}
 })
 const missing=expected.filter(a=>!ids.has(a.id)).map(a=>a.id)
 must(!complete||!missing.length,'Missing: '+missing.join(', '))
 return {ready,missing}
}
// Translate stable field names into the q0...q7 keys expected by receiveLead.
export function toInquiry(doc,input){
 const {name,phone,item='',message='',consent,answers={}}=input
 must(consent===true,'Consent required')
 const text=(v,max)=>{must(typeof v==='string'&&v.trim().length<=max,'Check length');return v.trim()}
 const body={name:text(name,30),phone:text(phone,18),item:text(item,60),message:text(message,500),consent:true,answers:{}}
 must(body.name&&/^[0-9 +()-]+$/.test(body.phone)&&/^\d{8,12}$/.test(body.phone.replace(/\D/g,'')),'Check contact')
 const items=doc.data.items
 must(items.length<=LIMITS.items&&(!body.item||items.some(x=>x.name===body.item)),'Check item')
 must(doc.form.length<=8&&Object.keys(answers).every(k=>doc.form.some(f=>f.k===k)),'Check questions')
 doc.form.forEach((f,i)=>{
  const v=text(Object.hasOwn(answers,f.k)?answers[f.k]:'',80)
  must(!f.req||v,'Missing '+f.k)
  if(!v)return
  if(f.type==='select')must(f.opts.includes(v),'Invalid choice')
  else if(f.type==='date')must(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Invalid date')
  else must(f.type==='text','Unsupported question type')
  body.answers['q'+i]=v
 })
 return body
}
