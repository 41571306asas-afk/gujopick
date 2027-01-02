// 공개 폴더로 옮기는 화면 모듈이 서로 부르는 파일까지 빠짐없이 옮겨지는지 본다. 하나라도 빠지면 만들기 화면 전체가 열리지 않는다.
import fs from 'node:fs'
import path from 'node:path'
import {assets} from '../studio/site/assets.mjs'
const A=assets(),bad=[];let n=0
for(const [to,src] of Object.entries(A)){
 if(!to.endsWith('.mjs'))continue
 const s=fs.readFileSync(src,'utf8')
 for(const m of s.matchAll(/(?:^|[\s;}])(?:import|export)\s*(?:[\w*{}\s,$]+\s*from\s*)?['"](\.{1,2}\/[^'"]+\.mjs)['"]|import\(['"](\.{0,2}\/[^'"?]+\.mjs)['"]\)/gm)){
  const f=m[1]||m[2],at=f[0]==='/'?f.slice(1):path.posix.join(path.posix.dirname(to),f);n++
  if(!A[at]&&at!=='maker/photo-process.mjs'&&!fs.existsSync('public/'+at))bad.push(to+' → '+at)
 }
}
if(bad.length){console.error('화면 모듈이 부르는 파일이 공개 목록(studio/site/assets.mjs)에 없습니다.\n'+bad.join('\n'));process.exit(1)}
console.log('PASS 화면 모듈 이음 '+n+'곳')
