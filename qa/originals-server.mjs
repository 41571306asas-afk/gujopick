// 견본 원본(/bike/index.html 등)과 편집 묶음으로 그린 화면(/t/<id>?m=base|text|list|list2|photo|xss)을 나란히 띄우는 로컬 시험 서버.
// 실행: GP_PUBLIC=<묶음 자산이 풀린 폴더> node --no-warnings qa/originals-server.mjs 4300
import http from 'node:http';import fs from 'node:fs';import path from 'node:path'
const R=process.cwd(),PUB=process.env.GP_PUBLIC||R+'/public';const type={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',webp:'image/webp',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',glb:'model/gltf-binary'}
const cache={}
http.createServer(async(q,r)=>{try{
 const u=new URL(q.url,'http://x');let p=decodeURIComponent(u.pathname)
 if(p.startsWith('/t/')){
  const id=p.slice(3),mode=u.searchParams.get('m')||'base',v=Date.now()+Math.random()
  const {default:C}=await import(R+'/originals/config.mjs?'+v);const {render,csp}=await import(R+'/studio/site/orig-render.mjs?x='+(cache.r??=v));const {build}=await import(R+'/originals/lib/build.mjs?x='+(cache.b??=v)),{mutate,fresh}=await import(R+'/originals/lib/doc.mjs?x='+(cache.b))
  const tpl=C[id].app||C[id].bundle?JSON.parse(fs.readFileSync(R+'/originals/dist/'+id+'.json')):build(id,C[id],R)
  const doc=fresh(tpl,{shop:C[id].brand?.shop?.[0]||'시험상회',phone:'02-345-6789',address:'서울 마포구 양화로 12',owner:'김하늘',registration:'123-45-67890',hours:'매일 10:00–19:00'});if(mode!=='base')mutate(tpl,doc,mode)
  if(mode==='base')doc.hide=[]
  const nonce='abc';if(u.searchParams.get('csp'))r.setHeader('Content-Security-Policy',csp(tpl,nonce))
  r.setHeader('Content-Type',type.html);return r.end(render(tpl,doc,{nonce,test:1,edit:mode==='edit',calm:u.searchParams.get('calm'),lead:'/lead',image:k=>k.startsWith('/')?k:'/image/custom.webp?'+k}))
 }
 if(p==='/lead'){let b='';for await(const c of q)b+=c;r.setHeader('Access-Control-Allow-Origin','*');return r.end('{"ok":true}')}
 if(p==='/image/custom.webp')p='/site-cards/hair-look.webp'
 let f=path.join(R,p);if(!fs.existsSync(f)&&fs.existsSync(PUB+p))f=PUB+p;if(p.startsWith('/originals/')&&fs.existsSync(R+'/originals/static'+p.slice(10)))f=R+'/originals/static'+p.slice(10)
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f+='/index.html'
 if(!fs.existsSync(f)){r.statusCode=404;return r.end('no')}
 r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Content-Type',type[f.split('.').at(-1)]||'application/octet-stream');const st=fs.statSync(f),m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');if(m){const a=+m[1],b=m[2]?+m[2]:st.size-1;r.statusCode=206;r.setHeader('Content-Range',`bytes ${a}-${b}/${st.size}`);r.setHeader('Content-Length',b-a+1);return fs.createReadStream(f,{start:a,end:b}).pipe(r)}r.setHeader('Accept-Ranges','bytes');r.end(fs.readFileSync(f))
}catch(e){console.error(q.url,e);r.statusCode=500;r.end(String(e.stack))}}).listen(+process.argv[2]||4300,()=>console.log('ready'))
