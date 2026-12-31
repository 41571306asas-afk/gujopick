// 로컬 시험 서버. 메모리 저장소만 쓰고 외부로 요청하지 않는다. 실행: node --no-warnings qa/maker-server.mjs 4173
import http from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'
if(process.env.VERCEL)process.exit(1)
process.env.GP_TEST_DB=':memory:'
global.fetch=()=>{throw Error('offline')}
// 참고 사이트 분석 시험: GP_REF 폴더의 <호스트 이름>.html 을 그 사이트의 첫 화면으로 돌려준다. 실제 인터넷에는 나가지 않는다.
if(process.env.GP_REF){
 const [dns,https,hp]=await Promise.all([import('node:dns/promises'),import('node:https'),import('node:http')]),{EventEmitter}=await import('node:events'),{Readable}=await import('node:stream')
 dns.default.lookup=async h=>{if(/^nowhere/.test(h))throw Error('ENOTFOUND');return [{address:/^inside/.test(h)?'10.0.0.5':'93.184.216.34',family:4}]}
 const fake=(o,cb)=>{const q=new EventEmitter();q.destroy=()=>{};q.end=()=>setImmediate(()=>{const f=process.env.GP_REF+'/'+String(o.hostname).replace(/[^\w.-]/g,'')+'.html',ok=o.path==='/'&&fs.existsSync(f),r=Readable.from([Buffer.from(ok?fs.readFileSync(f):'')]);Object.assign(r,{statusCode:ok?200:/^blocked/.test(o.hostname)?403:404,headers:{'content-type':'text/html; charset=utf-8'}});cb(r);r.on('close',()=>q.emit('close'))});return q}
 https.default.request=fake
}
const mod=f=>import(pathToFileURL(process.cwd()+'/'+f)),port=+process.argv[2]||4173
const fns={'/api/projects':(await mod('api/projects.js')).default,'/api/studio':(await mod('api/studio.js')).default,'/api/account':(await mod('api/account.js')).default,'/api/pay':(await mod('api/pay.js')).default,'/api/shop':(await mod('api/shop.js')).default,'/api/hub':(await mod('api/hub.js')).default}
const {change,read}=await mod('studio/database.mjs'),{digest}=await mod('studio/workflow.mjs'),{assets,photoModule}=await mod('studio/site/assets.mjs')
const type={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',webp:'image/webp',json:'application/json',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',svg:'image/svg+xml',woff2:'font/woff2',glb:'model/gltf-binary'}
const server=http.createServer(async(q,r)=>{
 const u=new URL(q.url,'http://localhost:'+port);let path=decodeURIComponent(u.pathname);const query=Object.fromEntries(u.searchParams)
 const m=/^\/site\/([\w-]+)$/.exec(path);if(m){path='/api/projects';query.trial=m[1]}
 const lm=/^\/login\/(kakao|naver|google)$/.exec(path);if(lm){path='/api/shop';query.login=lm[1]}
 const mm=/^\/mall\/([\w-]+)(?:\/(.+))?$/.exec(path);if(mm){path='/api/shop';query.mall=mm[1];if(mm[2])query.item=mm[2]}
 const hm=/^\/app\/([^/]+)$/.exec(path);if(hm){path='/api/hub';query.app=hm[1]} // 웹플랫폼
 const put=r.setHeader.bind(r);r.setHeader=(k,v)=>put(k,/^set-cookie$/i.test(k)&&v?(L=>Array.isArray(v)?L:L[0])([].concat(v).map(v=>v.replace('__Host-gp-qa=','qa=').replace('__Host-gpm_','gpm_').replace('__Host-gph_','gph_').replace('__Host-gpo=','gpo=').replace(' Secure;',''))):v) // 로컬은 http라 쿠키 이름만 바꾼다
 r.status=c=>{r.statusCode=c;return r};r.json=v=>{r.setHeader('Content-Type','application/json');r.end(JSON.stringify(v))};r.send=v=>{if(!r.getHeader('content-type'))r.setHeader('Content-Type',typeof v==='string'?type.html:'application/octet-stream');r.end(v)}
 try{
  if(path==='/qa/login'){ // 시험 계정 만들기: ?who=customer|owner
   const who=query.who||'customer';let cookie;const res={setHeader(k,v){if(/set-cookie/i.test(k))cookie=v.split(';')[0]},status(){return this},json(){},send(){}}
   await fns['/api/account']({method:'POST',headers:{origin:'https://qa.local',host:'qa.local','content-type':'application/json'},query:{},body:{op:'register',p:{email:who+'-'+randomUUID().slice(0,6)+'@example.invalid',password:randomUUID()}}},res)
   if(who==='owner')await change(s=>{s.user.role='owner';return {}},'session-'+digest(cookie.split('=')[1]))
   r.setHeader('Set-Cookie','qa='+cookie.split('=')[1]+'; Path=/; HttpOnly');return r.json({ok:true})
  }
  if(path==='/qa/expire'){await change(s=>{for(const o of s.orders)if(o.trial&&!o.paid)o.trial.end=new Date(Date.now()-1000).toISOString();return {}});return r.json({ok:true})}
  if(path==='/qa/book'){ // 시험 예약 한 건 넣기: ?site=ST-…
   const o=(await read()).value.orders.find(o=>o.kind==='service'&&o.site===query.site),at=Date.now()+86400000;await change(()=>({value:{services:[],version:1,reservations:[{id:'qa-1',key:'k',buyer:'qa',service:'s',label:'시험 커트',contact:'010-2222-3333',amount:20000,status:'confirmed',date:new Date(at).toISOString().slice(0,10),time:'10:00',start:at,end:at+3600000,created:Date.now()}]}}),'doc-'+digest('booking|'+o.receipt));return r.json({ok:true})
  }
  if(path==='/qa/shops'){ // 결제 디자인을 모두 공개해 주소를 돌려준다
   const {SPEC}=await mod('studio/site/pay-offers.mjs'),base=Math.floor(Math.random()*8e6)*100,out={},own=x=>({table:'반찬가게',grocer:'과일가게',closet:'의류 쇼핑몰',scene:'소품샵',flower:'꽃집',engrave:'각인 공방',classes:'온라인 강의',night:'온라인 강의',ember:'요가원',plates:'헬스장',reps:'헬스장',onair:'필라테스',floors:'공유오피스'})[x]||(/^pension|^stay/.test(x)?'펜션':'의류 쇼핑몰');let k=0
   for(const id of [...Object.keys(SPEC),...(query.more||'').split(',').filter(Boolean)]){
    let cookie='';const api=async(fn,body)=>{let v,c=200;const res={setHeader(k,x){if(/set-cookie/i.test(k))cookie=x.split(';')[0]},status(n){c=n;return this},json(x){v=x;return this},send(x){v=x;return this},end(){return this}};await fns[fn]({method:'POST',query:{},headers:{origin:'https://qa.local',host:'qa.local','content-type':'application/json',cookie},body},res);if(c!==200)throw Error(id+' '+body.action+' '+JSON.stringify(v));return v}
    await api('/api/account',{op:'register',p:{email:'shop'+(++k)+'-'+randomUUID().slice(0,6)+'@example.invalid',password:randomUUID()}});const [tpl,label]=id.split(':'),orig=!label||label[0]!=='@'
    const info={shop:'결제시험'+k,owner:'김판매',phone:'010'+String(1e7+base%9e7+k).slice(-8),registration:String(1000000000+base+k)},s=await api('/api/projects',orig?{action:'site.create',way:'sample',template:tpl,asis:!label,industry:label||own(tpl),info}:{action:'site.create',way:'sample',template:tpl,industry:label.slice(1),info});let o=await api('/api/projects',{action:'site.open',id:s.id});await api('/api/projects',{action:'site.save',id:s.id,rev:o.rev,doc:o.draft});o=await api('/api/projects',{action:'site.open',id:s.id})
    out[id]={id:s.id,key:(await api('/api/projects',{action:'site.publish',id:s.id,rev:o.rev,consent:true,facts:true,prices:true})).order.key,qa:cookie.split('=')[1]}
   }
   return r.json(out)
  }
  if(path==='/qa/bill'){ // 두 주가 지난 것처럼 수수료를 청구한다. late 를 주면 기한까지 지난 것으로 만든다: ?late=ST-…
   const O=await mod('shop/orders.mjs'),F=await mod('shop/fees.mjs'),t=Date.now()+15*86400000;const out=await O.billDues(F.kday(t),t);if(query.late)await change(v=>{for(const d of v.dues||[])if(d.state==='unpaid')d.until='2020-01-01';return {value:v}},'doc-'+digest('shop|'+query.late));return r.json(out)
  }
  if(path==='/qa/social'){const m=await mod('shop/social.mjs');await m.saveKey('all',{provider:'kakao',id:'0'.repeat(32),secret:'mocksecret1'});return r.json({ok:1})} // 모의 카카오 로그인 켜기
  if(path==='/qa/host'){const {find,forget}=await mod('hub/server.mjs'),{run}=await mod('hub/store.mjs'),h=await find(query.slug);await run('_',async db=>{const x=await db.get('hubs',h.id);x.host=query.host;await db.put('hubs',x);await db.put('hosts',{id:query.host,hub:h.id})});forget();return r.json({ok:1})} // 시험용 도메인 잇기
  if(path==='/qa/paid'){const {find,forget}=await mod('hub/server.mjs'),h=await find(query.slug);await change(s=>{const o=s.orders.find(o=>o.receipt===h.receipt);o.paid=new Date().toISOString();o.status='정식 운영';o.publicKey=o.trial.key;return {}});forget();return r.json({ok:1})} // 플랫폼을 구매한 것으로 만들기
  if(path==='/qa/nts'){if(query.on)process.env.NTS_SERVICE_KEY='mock';else delete process.env.NTS_SERVICE_KEY;return r.json({ok:1})} // 모의 국세청 조회 켜고 끄기
  if(path==='/qa/conf'){const {find,forget}=await mod('hub/server.mjs'),{run}=await mod('hub/store.mjs'),h=await find(query.slug);await run(h.id,async db=>{const x=await db.get('conf','main');Object.assign(x,JSON.parse(query.set));await db.put('conf',x)});forget();return r.json({ok:1})} // 날짜가 지난 것처럼 설정 바꾸기
  if(path==='/qa/tick'){const {sweepAll}=await mod('hub/daily.mjs');return r.json(await sweepAll())} // 매일 아침 정리를 바로 돌린다
  if(path==='/qa/mail')return r.json(await (await mod('shop/mail.mjs')).outbox())
  if(path==='/qa/state')return r.json((await read()).value.orders)
  if(fns[path]){
   const b=[];for await(const c of q)b.push(c);let body=Buffer.concat(b).toString();if(q.headers['content-type']?.startsWith('application/json'))try{body=JSON.parse(body)}catch{}else if(/urlencoded/.test(q.headers['content-type']||''))body=Object.fromEntries(new URLSearchParams(body))
   const headers={...q.headers,cookie:(q.headers.cookie||'').replace(/\bqa=/,'__Host-gp-qa=').replace(/\bgpm_/g,'__Host-gpm_').replace(/\bgph_/g,'__Host-gph_').replace(/\bgpo=/,'__Host-gpo=')};if(headers.origin==='http://'+headers.host)headers.origin='https://'+headers.host
   return await fns[path]({method:q.method,headers,query,body},r)
  }
  const list=assets(),f=path.slice(1)
  if(/^platform(\/|$)/.test(f)){ // 웹플랫폼 소개와 견본. 볼 때마다 새로 놓는다
   const root='/tmp/gp-platform',x=f==='platform'?'platform.html':f==='platform/demo'?'platform/demo/index.html':f;if(x.endsWith('.html')){const {place}=await mod('hub/build.mjs');place(root)}
   if(x.includes('..')||!fs.existsSync(root+'/'+x))return r.status(404).end();r.setHeader('Content-Type',type[x.split('.').at(-1)]||'application/octet-stream');return r.end(fs.readFileSync(root+'/'+x))
  }
  const ha=/^hub-app\/(?:dev\/([\w.]+)|(img\/[\w/-]+\.webp))$/.exec(f)||f==='hub-sw.js'&&[0,'sw.js'];if(ha){if(process.env.HUB_MIN&&ha[1]&&!/^app\.(js|css)$/.test(ha[1]))return r.status(404).end();let x=ha[1]?'hub/app/'+ha[1]:'hub/'+ha[2];if(process.env.HUB_MIN&&/^app\.(js|css)$/.test(ha[1]||'')){x='/tmp/gp-platform/hub-app/dev/'+ha[1];if(!fs.existsSync(x)){const {place}=await mod('hub/build.mjs');place('/tmp/gp-platform')}};if(!fs.existsSync(x))return r.status(404).end();r.setHeader('Content-Type',type[x.split('.').at(-1)]||'text/plain');return r.end(fs.readFileSync(x))}
  if(!list[f]&&/^[\w-]+\.(html|js|css)$/.test(f)&&fs.existsSync('public/'+f)&&['buy','address','legal','pay','checkout','hub','booking','demo-commerce'].some(n=>f.startsWith(n))){r.setHeader('Content-Type',type[f.split('.').at(-1)]);return r.end(fs.readFileSync('public/'+f))}
  if(f==='maker/photo-process.mjs'){r.setHeader('Content-Type',type.mjs);return r.end(photoModule())}
  if(f==='projects.js'){const t=x=>fs.readFileSync(x,'utf8');r.setHeader('Content-Type',type.js);return r.end(t('studio/projects.js').replace('function assessment()',()=>t('studio/self.mjs').replaceAll('export ','')+'\n'+t('studio/photo-process.js')+'\n'+t('studio/editor.js')+'\n'+t('studio/workbench.js')+'\nfunction assessment()'))}
  const login={'menu-photo':'menu-photo.html','studio-photo.js':'studio/photo.js','studio-session.js':'studio/session.js','members.js':'members.js'}[f]
  // 원본 견본에 딸린 사진과 영상. 빌드로 풀리는 묶음 자산은 GP_PUBLIC 폴더에서 찾는다.
  const built=process.env.GP_PUBLIC&&/^(stay|samples|wear|pension)\/[\w./-]+$/.test(f)&&!f.includes('..')&&fs.existsSync(process.env.GP_PUBLIC+'/'+f)&&fs.statSync(process.env.GP_PUBLIC+'/'+f).isFile()?process.env.GP_PUBLIC+'/'+f:null // 결제를 이어 붙인 빌드본이 있으면 그것을 쓴다
  const site=built||(/^(bike|stay|samples|wear|pension|dealer)\/[\w./-]+$|^(forge|g63)[\w.-]+$/.test(f)&&!f.includes('..')&&fs.existsSync(f)?f:/^(assets|velora)\//.test(f)&&!f.includes('..')&&process.env.GP_PUBLIC&&fs.existsSync(process.env.GP_PUBLIC+'/'+f)?process.env.GP_PUBLIC+'/'+f:null)
  const src=list[f]||login||site||(f==='projects.html'?'studio/projects.html':null)
  r.setHeader('Access-Control-Allow-Origin','*')
  if(!src&&process.env.GP_PUBLIC&&!path.includes('..')){const R=process.env.GP_PUBLIC,g=[path,path+'.html',path+'/index.html'].map(x=>R+x).find(x=>fs.existsSync(x)&&fs.statSync(x).isFile());if(g){r.setHeader('Content-Type',type[g.split('.').at(-1)]||'application/octet-stream');return r.end(fs.readFileSync(g))}} // 빌드한 화면(제작, 견본 목록)까지 이어서 본다
  if(!src)return r.status(404).end('not found')
  r.setHeader('Content-Type',type[src.split('.').at(-1)]||'application/octet-stream');r.end(fs.readFileSync(src))
 }catch(e){console.error(e);if(!r.headersSent)r.status(500).json({error:String(e.message)})}
})
server.listen(port,()=>console.log('ready http://localhost:'+port+'/maker.html'))
