import fs from 'node:fs'
import {createHash} from 'node:crypto'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t)
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const file='public/assets/index-vf1xhrg0.js'
let js=read(file)
function swap(a,b){
 if(js.split(a).length!==2)throw Error('Header anchor '+a.slice(0,38))
 js=js.replace(a,()=>b)
}
swap('className:"sticky top-0 z-40 border-b border-[var(--border)] bg-white/95 pt-safe backdrop-blur"','className:"gp-bar"')
const hero=read('experience/hero.html')
const a=js.indexOf('n("div",{className:`${tr} grid items-center gap-8 pb-8 pt-8')
const b=js.indexOf('s("div",{className:tr,children:s("dl"',a)
if(a<0||b<a)throw Error('Missing home')
// Use the existing brand film and its mobile source with inline playback controls.
swap(js.slice(a,b),`s("div",{className:"gp-stage",children:n("div",{className:"gp-intro",children:[
 s("div",{className:"gp-words",dangerouslySetInnerHTML:{__html:${JSON.stringify(hero)}},onClick:q=>{if(q.target.closest("[data-start]"))e()}}),
 n("div",{className:"gp-visual",children:[
 n("video",{className:"gp-film",poster:oR,muted:!0,autoPlay:!matchMedia("(prefers-reduced-motion: reduce)").matches,loop:!0,playsInline:!0,controls:!0,preload:"metadata","aria-label":"구조픽 브랜드 영상",children:[
 s("source",{src:$R,media:"(max-width: 760px)",type:"video/mp4"}),s("source",{src:dR,type:"video/mp4"})]}),
 s("div",{className:"gp-pixels","aria-hidden":!0})]})
]})}),`)
write(file,js)
const assets=['ui.js','ui.css'].map(f=>{
 const text=read('experience/'+f).replace('/*BAR*/',()=>read('experience/bar.js')),name='gp-'+hash(text)+'.'+f.split('.')[1]
 write('public/'+name,text)
 return '/'+name
})
const inject='<link rel="stylesheet" href="'+assets[1]+'"><script defer src="'+assets[0]+'"></script>'
let count=0
for(const path of fs.readdirSync('public',{recursive:true})){
 if(!path.endsWith('.html')||/^(tm\.html|me-view\.html|mini-|_next\/)/.test(path))continue
 const p='public/'+path
 let html=read(p)
 if(path==='forge13.html')html=html.replace('<html lang="ko">','<html lang="ko"><head>').replace('<header>','</head><body><header>')
 if(!/<\/head>/i.test(html))throw Error('Missing head: '+path)
 const mode=path==='index.html'||path==='portfolio.html'||path.startsWith('portfolio/')||['contact.html','diagnosis.html'].includes(path)?'overlay':
  /^(dealer\/|stay\/|bike\/|pension\/|fashion14|forge13)/.test(path)?'sample':
  /^(me[.-]|me\/|menu-photo|order\.|profile\.|booth\.)/.test(path)?'tools':'simple'
 html=html.replace('<body', '<body data-gp-layout="'+mode+'"').replace(/<link\b[^>]*\brel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]*>/gi,'')
 .replace(/<\/head>/i,()=>'<link rel="icon" href="/favicon.ico"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'+inject+'</head>')
 .replace(/index-vf1xhrg0\.js(\?v=\w+)?/g,'index-vf1xhrg0.js?v='+hash(js))
 .replace(/<link rel="preload" as="image" fetchpriority="high" href="\/assets\/video-brand-poster-[^"]+">/,'')
 write(p,html);count++
}
console.log('Public navigation installed',count)
