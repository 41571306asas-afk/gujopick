import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {canonicalURL,serviceCors,sameOrOfficial,hosts,entries,corsApis} from '../studio/service-domains.mjs'
const {pathToRegexp,match}=createRequire(import.meta.url)('next/dist/compiled/path-to-regexp')
const cfg=JSON.parse(fs.readFileSync('vercel.json','utf8'))
function route(host,path,rules,query={}){
 for(const r of rules){
  if(r.has?.some(h=>(h.type==='host'&&h.value!==host)||(h.type==='query'&&(h.value===undefined?!(h.key in query):h.value!==query[h.key]))||h.type==='header'))continue
  const m=match(r.source)(path);if(!m)continue
  return r.destination.replace(/:([a-zA-Z]+)\*?/g,(_,k)=>Array.isArray(m.params[k])?m.params[k].join('/'):m.params[k]??'')
 }
}
for(const host of hosts){
 const n=host.split('.')[0]
 assert.equal(route(host,'/',cfg.rewrites),entries[n].file)
 assert.equal(route(host,'/robots.txt',cfg.rewrites),'/_service/'+n+'/robots.txt')
}
const previewHost='gujopick-git-qa-service-domain-split-20261228-itpick.vercel.app'
for(const n of Object.keys(entries)){
 assert.equal(route(previewHost,'/',cfg.rewrites,{qa_service:n}),entries[n].file)
 assert.equal(route(previewHost,'/robots.txt',cfg.rewrites,{qa_service:n}),'/_service/'+n+'/robots.txt')
}
assert.equal(route('gujo.me','/',cfg.rewrites,{qa_service:'me'}),'/_service/root/index.html')
assert.equal(route(previewHost,'/',cfg.rewrites),'/_service/root/index.html')
const redirects=[
 ['gujo.me','/me','https://me.gujo.me/'],
 ['gujo.me','/me/editor','https://me.gujo.me/me/editor'],
 ['gujo.me','/photo','https://photo.gujo.me/'],
 ['gujo.me','/services','https://ad.gujo.me/'],
 ['gujo.me','/fashion-mall-homepage','https://shop.gujo.me/'],
 ['gujo.me','/me/instagram-dm-automation','https://dm.gujo.me/'],
 ['dm.gujo.me','/me/pricing','https://me.gujo.me/me/pricing'],
 ['me.gujo.me','/me/tiktok-comment-dm','https://dm.gujo.me/me/tiktok-comment-dm']
]
for(const [h,p,want] of redirects)assert.equal(route(h,p,cfg.redirects),want,h+p)
assert.equal(route('dm.gujo.me','/me/tiktok-comment-dm',cfg.redirects),undefined)
assert.equal(route('gujo.me','/checkout.html',cfg.redirects),undefined)
assert.equal(route('me-first.gujopick.com','/@bunjive',cfg.rewrites),'/api/me?mehandle=bunjive&legacy=1')
assert.equal(canonicalURL('/me/instagram-dm-automation'),'https://dm.gujo.me/')
assert.equal(canonicalURL('/checkout.html'),'https://gujo.me/checkout.html')
for(const api of Object.keys(corsApis))for(const host of [...hosts,'evil.gujo.me','evil.example','me.gujo.me.evil.example']){
 const req={method:'POST',headers:{host:'gujo.me',origin:'https://'+host}}
 const headers={},res={setHeader:(k,v)=>headers[k]=v,status(n){this.code=n;return this},end(){}}
 const allowed=corsApis[api].some(n=>host===n+'.gujo.me')
 assert.equal(serviceCors(req,res,api),false);assert.equal(sameOrOfficial(req,api),allowed)
 assert.equal(headers['Access-Control-Allow-Origin'],allowed?'https://'+host:undefined)
 if(allowed){
  req.method='OPTIONS';req.headers['access-control-request-method']='POST';req.headers['access-control-request-headers']='content-type'
  assert(serviceCors(req,res,api));assert.equal(res.code,204);assert.equal(headers['Access-Control-Allow-Credentials'],'true')
  req.headers['access-control-request-headers']='authorization';assert(serviceCors(req,res,api));assert.equal(res.code,403)
 }
}
assert.equal(route('gujo.me','/2027',cfg.rewrites),'/2027.html');assert.equal(route('gujo.me','/2027/i',cfg.rewrites),'/api/tm?ad=i')
console.log('PASS service roots, legacy routes, payment destination, strict first-party CORS, preflight and untrusted-origin rejection')
