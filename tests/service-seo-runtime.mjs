import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {canonicalURL,entries} from '../studio/service-domains.mjs'
for(const f of ['index.html','robots.txt','sitemap.xml','llms.txt','llms-full.txt']){assert(!fs.existsSync('public/'+f),'static root bypasses rewrites: '+f);assert(fs.existsSync('public/_service/root/'+f))}
const src=fs.readFileSync('public/search/routes.js','utf8')
for(const n of ['me','ad','photo','shop','dm']){
 const path=entries[n].path,canonical=canonicalURL(path),base={href:canonical},meta={name:'og:url',content:'',getAttribute(){return this.name}},robot={content:''},doc={title:'',querySelector(s){return s.includes('canonical')?base:s.includes('robots')?robot:null},head:{querySelectorAll(){return [meta]}}}
 vm.runInNewContext(src,{document:doc,location:new URL(canonical),URL,URLSearchParams,addEventListener(){},setTimeout(){}})
 assert.equal(base.href,canonical,n);assert.equal(meta.content,canonical,n)
 assert.notEqual(doc.title,'소상공인 홈페이지 제작 99,000원 · 시안 먼저 보고 결정 | 구조픽')
 const html=fs.readFileSync('public'+entries[n].file,'utf8');assert(html.includes('href="'+canonical+'"'))
}
const client=fs.readFileSync('public/service-domains.js','utf8')
for(const name of ['me','ad','photo','shop','dm','admin']){
 let hits=[];const location=new URL('https://'+name+'.gujo.me/'),window={fetch:(...x)=>{hits.push(x);return Promise.resolve('ok')}}
 vm.runInNewContext(client,{window,location,URL,Request,document:{addEventListener(){}},MutationObserver:function(){},addEventListener(){}})
 await window.fetch('/api/account',{method:'POST',credentials:'same-origin',body:'{}'})
 assert.equal(hits.at(-1)[0],'https://gujo.me/api/account');assert.equal(hits.at(-1)[1].credentials,'include')
 await window.fetch('/api/booth',{method:'POST',credentials:'omit',body:'{}'})
 assert.equal(hits.at(-1)[0],'https://gujo.me/api/booth');assert.equal(hits.at(-1)[1].credentials,'omit')
 await window.fetch('https://example.com/api/account',{method:'POST',credentials:'omit'})
 assert.equal(hits.at(-1)[0],'https://example.com/api/account');assert.equal(hits.at(-1)[1].credentials,'omit')
}
console.log('PASS runtime canonical/title and first-party-only credentialed fetch on all official hosts')
