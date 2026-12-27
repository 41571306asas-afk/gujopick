import fs from 'node:fs'
import {createHash} from 'node:crypto'

// Each card points to the site itself. Only the layouts shipped inside the
// order bundle need an HTML entry point of their own.
export const standaloneSamples=new Map()
export function samplePages(samples,esc){
 const template=fs.readFileSync('order-page.html','utf8')
 const bundle='assets/index-e56e1dsf.js'
 const version=createHash('sha256').update(fs.readFileSync('public/'+bundle)).digest('hex').slice(0,12)
 const paths=new Set()
 return samples.map(sample=>{
  const {id,name,category}=sample
  if(!/^[a-z0-9-]+$/.test(id))throw Error('Invalid sample id: '+id)
  const site=sample.src||({fashion:'/wear/mono.html',detailing:'/forge13.html'})[id]
  const url=site||'/demo-view-'+id+'.html'
  const file='public'+url
  if(paths.has(url))throw Error('Duplicate demo: '+url)
  paths.add(url)
  if(site){
   if(!fs.existsSync(file))throw Error('Missing sample: '+site)
   standaloneSamples.set(site.slice(1),id)
  }else{
   const title=esc(name+' · '+category+' 견본 | 구조픽')
   const page=template.replace(/<title>.*?<\/title>/,'<title>'+title+'</title>')
    .replace(/<meta (?:property="og:(?:title|description|image)"|name="description")[^>]*>/g,'')
    .replace('</head>','<meta name="robots" content="noindex,follow"><meta property="og:title" content="'+title+'"><script defer src="/paint.js?v=2"></script><script defer src="/site-visits.js?v=3"></script></head>')
    .replace('<body>','<body data-gp-demo="'+id+'">')
    .replace('<script type="module"','<script src="/delivery.js"></script><script src="/members.js?demo=1"></script><script type="module"')
    .replace('./'+bundle,'/'+bundle+'?demo='+version)
   fs.writeFileSync(file,page)
  }
  return {...sample,url:url.replace(/\/index\.html$/,'/')}
 })
}
