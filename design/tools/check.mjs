// 견본 데이터와 고유 인터랙션 검사. 외부 의존성 없음.
//   node design/tools/check.mjs                         저장소 원본 검사
//   node design/tools/check.mjs --built public          빌드 결과까지 검사(화면형 견본 11종, supercar)
//   node design/tools/check.mjs --page 파일 --sample bike  엔진이 만든 고객 페이지에 고유 연출이 남아 있는지 검사(파일은 쉼표로 여러 개)
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..'),arg=k=>{const i=process.argv.indexOf(k);return i<0?null:process.argv[i+1]}
const read=f=>fs.readFileSync(path.resolve(root,f),'utf8'),dir='design/samples/',ids=fs.readdirSync(path.join(root,dir)).filter(f=>/^[a-z].*\.json$/.test(f)).map(f=>f.slice(0,-5))
let app
const bundle=()=>app??=(()=>{const a=path.resolve(built,'assets');for(const f of fs.readdirSync(a))if(/^index-.*\.js$/.test(f)){const s=fs.readFileSync(path.join(a,f),'utf8');if(s.includes('function yR('))return s}throw Error('견본 묶음 파일을 찾지 못함')})()
const bad=[],skip=[];let tokens=0,texts=0
const page=arg('--page'),only=arg('--sample')
if(page){
 const d=JSON.parse(read(dir+only+'.json')),s=page.split(',').map(f=>fs.readFileSync(path.resolve(f),'utf8')).join('\n')
 for(const x of d.interactions){const miss=x.code.filter(c=>!s.includes(c));console.log((miss.length?'빠짐  ':'있음  ')+x.label+(miss.length?'  → '+miss.join(' , '):''));if(miss.length)bad.push(x.label)}
 process.exit(bad.length?1:0)
}
const built=arg('--built'),flat=s=>s.replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,'')
if(ids.length!==32)bad.push('견본 수가 32가 아님: '+ids.length)
const nos=new Set
for(const id of ids){
 const d=JSON.parse(read(dir+id+'.json'));if(d.id!==id)bad.push(id+': id 불일치');nos.add(d.no)
 for(const k of['source','business','theme','text','images','videos','collections','rules','interactions'])if(!d[k])bad.push(id+': '+k+' 없음')
 if(!d.interactions.length)bad.push(id+': 인터랙션이 비어 있음')
 const inBundle=d.source.file.startsWith('public/');let main
 if(inBundle){if(!built){skip.push(id);continue}main=bundle()}else main=read(d.source.file)
 for(const x of d.interactions){const s=x.files?x.files.map(read).join('\n'):main;for(const c of x.code){tokens++;if(!s.includes(c))bad.push(`${id}: '${x.label}' 핵심 코드가 없음 → ${c}`)}}
 if(d.source.kind==='html'){const s=flat(main);for(const t of d.text){texts++;if(!s.includes(t.value.replace(/\s+/g,'')))bad.push(`${id}: 문구가 원본과 다름 → ${t.key} ${t.value.slice(0,30)}`)}
  for(const x of d.images)if(x.src&&!/^https?:|\$\{/.test(x.src)){const f=path.join(path.dirname(d.source.file),x.src.split('?')[0]);if(!fs.existsSync(path.join(root,f)))bad.push(`${id}: 사진 파일 없음 → ${f}`)}}
}
if(nos.size!==32)bad.push('견본 번호가 겹침')
for(const b of bad)console.error('실패',b)
console.log(`견본 ${ids.length}개 · 핵심 코드 ${tokens}곳 · 문구 ${texts}개 확인`+(skip.length?` · 빌드 결과가 필요해 건너뜀 ${skip.length}개(${skip.join(', ')})`:''))
process.exit(bad.length?1:0)
