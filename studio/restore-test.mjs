import {DatabaseSync,backup} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Only use temporary local fixtures')
const dir=mkdtempSync(join(tmpdir(),'gp-check-'))
try{
 process.env.GP_TEST_DB=join(dir,'test.sqlite')
 global.fetch=()=>{throw Error('No network access permitted')}
 const {change,saveImage}=await import('./database.mjs')
 const {project}=await import('./projects.mjs')
 const user={id:'fixture',role:'customer',email:'test@example.invalid'}
 const {id}=await change(s=>project(s,user,{action:'create',shop:'백업 테스트',service:'영상',consent:true,note:'검증',token:randomUUID()},true))
 await saveImage('img-'+'a'.repeat(64),'sample')
 const src=new DatabaseSync(process.env.GP_TEST_DB)
 const rows=db=>db.prepare('SELECT id,rev,data FROM records ORDER BY id').all()
 const before=rows(src)
 await backup(src,join(dir,'copy.sqlite'))
 src.close()
 const tmp=new DatabaseSync(join(dir,'copy.sqlite'),{readOnly:true})
 await backup(tmp,join(dir,'restored.sqlite'))
 tmp.close()
 const restored=new DatabaseSync(join(dir,'restored.sqlite'),{readOnly:true})
 assert.deepEqual(rows(restored),before)
 assert.equal(JSON.parse(rows(restored).find(r=>r.id==='state').data).orders[0].receipt,id)
 assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 restored.close()
 console.log('PASS isolated SQLite snapshot, restore, integrity and row equality')
}finally{rmSync(dir,{force:true,recursive:true})}
