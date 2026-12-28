import fs from 'node:fs'
import {hosts,corsApis,entries,owner,canonicalPath} from '../studio/service-domains.mjs'
const payload={hosts,corsApis,entries}
const script=`(()=>{const cfg=${JSON.stringify(payload)},host=location.hostname,service=cfg.hosts.indexOf(host)>=0?host.split('.')[0]:null;if(host==='gujo.me'){const admin=()=>{if(location.pathname==='/'&&location.hash.startsWith('#/admin'))location.replace('https://admin.gujo.me/'+location.search+location.hash)};addEventListener('hashchange',admin);admin();return}if(!service)return;
const apex='https://gujo.me',request=window.fetch.bind(window);window.fetch=function(input,init){
 let u;try{u=new URL(input instanceof Request?input.url:input,location.href)}catch{return request(input,init)}
 const endpoint=u.pathname.match(/^\\/api\\/([a-z]+)$/)?.[1];
 if(u.origin===location.origin&&cfg.corsApis[endpoint]?.includes(service)){
  const url=apex+u.pathname+u.search;if(!(input instanceof Request))return request(url,{...init,credentials:init?.credentials==='omit'?'omit':'include',mode:'cors'});const src=new Request(input,init),options={method:src.method,headers:src.headers,credentials:src.credentials==='omit'?'omit':'include',mode:'cors',cache:src.cache,redirect:src.redirect,signal:src.signal,keepalive:src.keepalive};if(['GET','HEAD'].includes(src.method))return request(url,options);return src.arrayBuffer().then(body=>request(url,{...options,body}));
 }
 return request(input,init)
};
function URLFor(a){const raw=a.getAttribute('href');if(!raw||raw.startsWith('#')||raw.startsWith('//')||!raw.startsWith('/'))return;let u;try{u=new URL(raw,location.origin)}catch{return}
 const p=u.pathname;
 // Keep all service-specific SPA actions on their canonical route, including editor
 // and OAuth return state. Ordinary platform and payment routes use the apex.
 if(p==='/me/instagram-dm-automation'){a.href='https://dm.gujo.me/'+u.search+u.hash;return}if(p==='/me/tiktok-comment-dm'){a.href='https://dm.gujo.me'+p+u.search+u.hash;return}if(p==='/me'||p.startsWith('/me/')){a.href='https://me.gujo.me'+(p==='/me'?'/':p)+u.search+u.hash;return}if(p==='/photo'||p.startsWith('/photo/')||p==='/menu-photo'||p.startsWith('/menu-photo/')||p==='/profile'){a.href='https://photo.gujo.me'+(p==='/photo'?'/':p)+u.search+u.hash;return}if(p==='/fashion-mall-homepage'||p==='/services/store-setup'){a.href='https://shop.gujo.me'+(p==='/fashion-mall-homepage'?'/':p)+u.search+u.hash;return}if(p==='/services'||p.startsWith('/services/')){a.href=apex+p+u.search+u.hash;return}
 if(p==='/'&&u.hash.startsWith('#/admin')){a.href='https://admin.gujo.me/'+u.search+u.hash;return}
 if(service==='admin'&&p==='/'&&u.hash.startsWith('#/'))return;
 a.href=apex+p+u.search+u.hash
}
function scan(root=document){if(root.matches?.('a[href]'))URLFor(root);for(const a of root.querySelectorAll?.('a[href]')||[])URLFor(a)}
document.addEventListener('DOMContentLoaded',()=>{scan();new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)scan(n)}).observe(document.body,{childList:true,subtree:true})});
})();`
fs.writeFileSync('public/service-domains.js',script)
