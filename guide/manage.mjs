// Private workstation only. This directory is never copied to public/.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import http from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {approve,day,due,generate,seed,verify} from './editorial.mjs'
import {topics} from './topics.mjs'
const file='review-queue.json',book='seo/articles.json',env=process.env
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):[]
function save(f,rows){fs.writeFileSync(f+'.tmp',JSON.stringify(rows,null,2)+'\n',{mode:0o600});fs.renameSync(f+'.tmp',f)}
const lock='.guide-lock'
async function exclusive(fn){
 fs.mkdirSync(lock)
 try{return await fn()}finally{fs.rmdirSync(lock)}
}
const audit=(action,id)=>fs.appendFileSync('.guide-audit',JSON.stringify({time:new Date(),action,id})+'\n',{mode:0o600})
const rev=r=>createHash('sha256').update(JSON.stringify(r)).digest('hex')
const run=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8',timeout:300000,env:{...env,OPENAI_API_KEY:'',GUIDE_STATS_DB:''}}).trim()
const git=(...args)=>run('git',...args)
const node=script=>run(process.execPath,script)
async function collect(){
 console.log(node('seo/collect.mjs'))
 const q=read(file)
 let budget=3-q.filter(r=>r.attempted===day()).length
 for(const r of q){
  if(env.GUIDE_AI!=='yes'||budget<=0||r.status!=='needs_review'||r.article||r.attempted===day()||!r.excerpt)continue
  if(!env.OPENAI_API_KEY||!env.GUIDE_MODEL)throw Error('AI 설정 필요')
  r.attempted=day();budget--;save(file,q)
  try{
   const a=await generate(r)
   if(a){r.article=verify(r,a,read(book));r.status='draft'}else r.status='hold'
  }catch{r.status='hold';audit('AI 검토 필요',r.id)}
  save(file,q)
 }
}
async function publish(){
 const q=read(file),old=read(book)
 const batch=due(q,old,Date.now(),true)
 console.log({eligible:batch.map(t=>t.slug),mode:env.GUIDE_PUBLISH||'off'})
 if(!batch.length||env.GUIDE_PUBLISH!=='approved')return
 // Dedicated clean clone only. A rejected push never advances queue status.
 const branch=git('branch','--show-current')
 if((branch!=='main'&&!branch.startsWith('preview/'))||branch!==env.GUIDE_BRANCH||branch==='main'&&env.GUIDE_PRODUCTION!=='approved')throw Error('발행 대상 확인')
 if(git('status','--porcelain','--untracked-files=no')||git('diff','--cached','--name-only'))throw Error('전용 작업 폴더 필요')
 const start=git('rev-parse','HEAD')
 if(git('ls-remote','origin','refs/heads/'+branch).split(/\s/)[0]!==start)throw Error('원격 변경 확인')
 const copy=fs.mkdtempSync('.guide-build-')
 try{
  const dest=fs.realpathSync(copy)
  const tar=execFileSync('git',['archive','HEAD'],{maxBuffer:512*1024*1024})
  execFileSync('tar',['-xf','-','-C',dest],{input:tar})
  fs.symlinkSync(fs.realpathSync('node_modules'),dest+'/node_modules','dir')
  save(dest+'/'+book,[...batch,...old])
  for(const script of ['build.mjs','seo/check.mjs','seo/regression.mjs'])execFileSync(process.execPath,[script],{cwd:dest,timeout:300000,env:{PATH:env.PATH,HOME:env.HOME}})
  if(git('rev-parse','HEAD')!==start||git('branch','--show-current')!==branch||git('status','--porcelain','--untracked-files=no'))throw Error('검사 중 변경 발생')
  fs.copyFileSync(dest+'/'+book,book)
  git('add','--',book)
  git('commit','-m','Publish reviewed guides '+day(),'--',book)
  git('push','origin','HEAD:refs/heads/'+branch)
  for(const r of q)if(batch.some(t=>t.slug===r.article?.slug)&&r.status==='scheduled'){r.status='published';r.published=day();audit('git-push',r.id)}
  save(file,q)
 }finally{fs.rmSync(copy,{recursive:true,force:true})}
}
function serve(){
 const token=randomBytes(24).toString('hex'),host='127.0.0.1:4876'
 http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; style-src 'unsafe-inline'; script-src 'nonce-"+token+"'")
  if(req.headers.host!==host)return res.writeHead(403).end()
  if(req.url==='/'&&req.method==='GET')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync('guide/review.html','utf8').replaceAll('NONCE',token))
  if(req.method!=='POST'||req.url!=='/review'||req.headers.origin!=='http://'+host||req.headers['x-review']!==token)return res.writeHead(403).end()
  try{
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;if(body.length>48000)throw Error('입력 크기 초과')}
   const {id,action,article,checks,at,version}=JSON.parse(body)
   await exclusive(async()=>{
    const q=read(file)
    if(action!=='list'){
     const i=q.findIndex(x=>x.id===id),r=q[i]
     if(!r||r.status==='published'||rev(r)!==version)throw Error('새로고침 후 상태 확인')
     if(action==='approve')q[i]=approve(r,article,[...read(book),...q.filter(x=>x!==r&&x.status==='scheduled').map(x=>x.article)],at,checks)
     else if(['draft','hold'].includes(action))q[i]={...r,article,status:action,approved:null,at:null}
     else throw Error('요청 확인')
     audit(action,id);save(file,q)
    }
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({topics:topics.map(t=>t[0]),rows:q.map(r=>({...r,version:rev(r),article:r.article||seed(r)}))}))
   })
  }catch(e){res.writeHead(400).end(e.message.slice(0,160))}
 }).listen(4876,'127.0.0.1',()=>console.log('http://'+host))
}
const mode=process.argv[2]
if(mode==='daemon'){
 // Run in one dedicated private checkout. All times are in Korea.
 const cycle=async()=>{
  try{
   await exclusive(async()=>{
    const now=Date.now(),today=day(now),stamp='.guide-collected'
    if(new Date(now+32400000).getUTCHours()>=9&&(!fs.existsSync(stamp)||fs.readFileSync(stamp,'utf8')!==today)){
     try{await collect();fs.writeFileSync(stamp,today)}catch(e){audit('수집 확인',today);console.error(e.message.slice(0,100))}
    }
    await publish()
   })
  }catch(e){console.error(e.message.slice(0,140))}
  finally{setTimeout(cycle,15*60*1000)}
 }
 serve()
 await cycle()
}
else if(mode==='review')serve()
else if(['collect','publish','tick'].includes(mode))await exclusive(async()=>{
 if(mode!=='publish')await collect()
 if(mode!=='collect')await publish()
})
else throw Error('collect | review | publish | tick | daemon')
