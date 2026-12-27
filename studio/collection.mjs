import {styles,wearKeys} from './self.mjs'
import {latest,packages} from '../templates/registry.mjs'
import fs from 'node:fs'
export function collection(dir,samples){
 const traditional=styles.map(([id,title,category])=>({id,title,category}))
 const added=Object.entries(latest).map(([id,v])=>packages[id+'@'+v].manifest).filter(m=>m.public)
 const list=[...traditional,...added]
 if(new Set(list.map(t=>t.id)).size!==list.length)throw Error('Duplicate gallery id')
 const card=(t,i)=>{
  const id=t.id,wear=wearKeys[id],newer=i>=traditional.length
  const source=samples.find(x=>x.id===id||newer&&x.id.endsWith('-'+id))
  if(!source)throw Error('Gallery item missing '+id)
  const page='/order.html?sample='+source.id+'#/homepage'
  const edit=(newer?'/maker.html':'/projects.html')+'?sample='+id+(newer?'#/new':'')
  const img=newer?t.thumbs.pc:source.photo
  return `<article><a href="${page}">${img?'<img loading="lazy" src="'+img+'" alt="">':'<div class="tile">'+String(i+1).padStart(2,'0')+'</div>'}<small>${t.category}</small><h2>${t.title}</h2></a><div><a href="${newer?'/template-demo/'+id+'-'+t.industries[0]+'.html':'/demo-'+id+'.html'}">업체 적용 예시 ↗</a><a href="${edit}">이 시안으로 제작</a></div></article>`
 }
 fs.writeFileSync(dir+'/collection.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>구조픽 · 견본 모아보기</title><style>body{max-width:1220px;padding:30px 5%;margin:auto;background:#f6f7f9;color:#17202c;font:16px/1.5 system-ui}a{color:inherit;text-decoration:none;font-weight:650}h1{letter-spacing:-.05em;font-size:clamp(32px,5vw,54px);margin:1em 0 0}h2{margin:4px 0 20px;font-size:22px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr));gap:20px}article{background:white;border-radius:18px;padding:17px}article div{display:flex;justify-content:space-between;align-items:center;font-size:14px}article div a:last-child{background:#205ce2;padding:9px;color:white;border-radius:10px}small{color:#5a6675}img,.tile{width:100%;height:166px;object-fit:cover;object-position:top;margin-bottom:12px;border-radius:10px}.tile{background:#eaf0fc;color:#2f60ba;font-weight:800;font-size:42px;justify-content:center}p{color:#586276;word-break:keep-all}nav{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}</style></head><body><nav><a href="/">구조픽</a><a href="/template-demo.html">업종별 비교</a><a href="/projects.html">내 프로젝트</a></nav><h1>홈페이지 견본 ${list.length}종</h1><p>시안 이름을 누르면 견본이 열립니다. 제작과 저장은 로그인 후 가능합니다. 예시 상품과 주문은 실제 거래로 이어지지 않습니다.</p><h2>새로 추가된 견본 · ${added.length}</h2><main>${added.map((t,i)=>card(t,i+traditional.length)).join('')}</main><h2>기존 견본 · ${traditional.length}</h2><main>${traditional.map(card).join('')}</main></body></html>`)
}
