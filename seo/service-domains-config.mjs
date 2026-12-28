import fs from 'node:fs'
import {names,entries,apex,canonicalURL} from '../studio/service-domains.mjs'
const cfg=JSON.parse(fs.readFileSync('vercel.json','utf8'))
const has=host=>[{type:'host',value:host}]
const serviceHosts=names.map(n=>n+'.'+apex)
const rewrite=[],redirect=[]
const previewHost='gujopick-git-qa-service-domain-split-20261228-itpick.vercel.app'
const rootAssets=['sitemap.xml','robots.txt','llms.txt','llms-full.txt']
for(const n of names){
 const host=n+'.'+apex
 rewrite.push({source:'/',has:has(host),destination:entries[n].file})
 for(const f of rootAssets)rewrite.push({source:'/'+f,has:has(host),destination:'/_service/'+n+'/'+f})
 // An exact preview-branch hostname with a query can exercise the same rewrite pipeline without reassigning production DNS.
 for(const [source,destination] of [['/',entries[n].file],...rootAssets.map(f=>['/'+f,'/_service/'+n+'/'+f])])rewrite.push({source,has:[...has(previewHost),{type:'query',key:'qa_service',value:n}],destination})
}
// Keep '/' and crawler files free of static filesystem matches; fallback preserves apex and custom host behavior.
rewrite.push({source:'/',destination:'/_service/root/index.html'},...rootAssets.map(f=>({source:'/'+f,destination:'/_service/root/'+f})))
rewrite.push({source:'/profiles-sitemap.xml',has:has(apex),destination:'/api/me?directory=1&profiles=1'})
// Exact paths first, then known service groups. Retain all other old routes.
const groups=[
 ['/me/instagram-dm-automation','dm','/'],
 ['/me/tiktok-comment-dm','dm','/me/tiktok-comment-dm'],
 ['/me','me','/'],
 ['/me/:rest*','me','/me/:rest*'],
 ['/photo','photo','/'],
 ['/photo/:rest*','photo','/photo/:rest*'],
 ['/menu-photo','photo','/menu-photo'],
 ['/menu-photo/:rest*','photo','/menu-photo/:rest*'],
 ['/profile','photo','/profile'],
 ['/fashion-mall-homepage','shop','/'],
 ['/services/store-setup','shop','/services/store-setup'],
 ['/services','ad','/'],
 ...['place-setup','review-care','logo','reels','menu-qr','instagram-start','season-campaign','detail-page','subscription-basic','subscription-standard','subscription-premium'].map(s=>['/services/'+s,'ad','/services/'+s])
]
for(const [source,n,target] of groups){
 const host=n+'.'+apex
 for(const oldHost of [apex,...serviceHosts]){
  if(oldHost===host&&source===target)continue
  // Root alias on the correct host also becomes canonical. Avoid self redirects.
  if(oldHost===host&&source.includes(':'))continue
  redirect.push({source,has:has(oldHost),destination:'https://'+host+target,permanent:true})
 }
}
// Cross-service special paths must not be caught by the general ME group on dm.
for(const entry of redirect.filter(r=>r.source==='/me/:rest*')) {
 if(entry.has[0].value==='dm.gujo.me') entry.source='/me/:rest((?!tiktok-comment-dm$|instagram-dm-automation$).*)'
}
redirect.push({source:'/me-sitemap.xml',has:has(apex),destination:'https://me.gujo.me/sitemap.xml',permanent:true})
cfg.rewrites.unshift(...rewrite)
cfg.redirects.unshift(...redirect)
cfg.headers.unshift({source:'/:path*',has:has('admin.gujo.me'),headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Cache-Control',value:'private, no-store'}]})
fs.writeFileSync('vercel.json',JSON.stringify(cfg,null,2)+'\n')
