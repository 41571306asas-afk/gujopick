import {change,preview} from '../studio/database.mjs'
import fs from 'node:fs'
if(!preview||process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='preview/visual41')throw Error('preview only')
const key=n=>'qa-abb041ef'+process.env.VERCEL_GIT_COMMIT_SHA+String(n).padStart(16,'0')
export async function record(n,value){
 for(let i=0;i<3;i++)try{return await change(()=>({value}),key(n))}catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,600))}
}

export async function inspect(dir,env){
 await record(0,{stage:'browser'})
 const {spawn}=await import('node:child_process')
 const proc=spawn(process.execPath,['qa/parity.mjs'],{env,stdio:'inherit',timeout:850000})
 const done=new Promise((resolve,reject)=>{proc.on('error',reject);proc.on('close',code=>resolve(code))})
 let index=0
 const submit=async()=>{
  const file=dir+'/batch'+index+'.json'
  if(!fs.existsSync(file))return false
  const rows=JSON.parse(fs.readFileSync(file,'utf8'))
  const group=rows.map(([id,w])=>{
   if(!/^[a-z0-9-]+$/.test(id)||![390,1440].includes(w))throw Error('bad case')
   return [id,w,...[0,1].map(i=>{const f=dir+'/'+id+'-'+w+'-'+i+'.jpg';return fs.existsSync(f)?fs.readFileSync(f,'base64'):''})]
  })
  await record(2+index,{group,rows})
  index++
  return true
 }
 while(proc.exitCode===null&&!proc.signalCode){
  if(!await submit())await new Promise(r=>setTimeout(r,1500))
 }
 const result=await done
 while(await submit()){}
 if(result!==0||index!==21)throw Error('Incomplete browser inspection')
}
