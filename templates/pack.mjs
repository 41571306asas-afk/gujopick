// 견본 패키지를 검사하고 templates/registry.mjs 를 만든다.  사용: node templates/pack.mjs [--check]
// 이미 배포한 버전의 내용이 바뀌면 멈춘다. 바꾸려면 manifest.version 과 styles/<버전>.css 를 새로 만든다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {validatePackage} from '../studio/site/package.mjs'
const dir=new URL('.',import.meta.url).pathname,read=f=>fs.readFileSync(dir+f,'utf8'),json=f=>JSON.parse(read(f)),sha=s=>createHash('sha256').update(s).digest('hex').slice(0,24)
const industries=json('industries.json'),media=json('media/media.json').items,releases=fs.existsSync(dir+'releases.json')?json('releases.json'):{}
for(const n of Object.keys(media))for(const s of ['','-s'])if(!fs.existsSync(dir+`media/${n}${s}.webp`))throw Error('사진 없음: '+n+s)
for(const p of industries)for(const n of [p.media.hero,p.media.process,p.media.store,...(p.media.items||[]),...(p.media.gallery||[])].filter(Boolean).map(n=>Array.isArray(n)?n[0]:n))if(!media[n])throw Error(p.id+' 업종 사진 등록 누락: '+n)
const min=c=>c.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n\s*/g,'').replace(/;}/g,'}')
const styles={},packages={}
for(const id of fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory()&&fs.existsSync(dir+x.name+'/manifest.json')).map(x=>x.name).sort()){
 const pkg={manifest:json(id+'/manifest.json'),schema:json(id+'/schema.json'),defaults:json(id+'/defaults.json')}
 if(pkg.manifest.id!==id)throw Error('폴더 이름과 id가 다릅니다: '+id)
 for(const f of fs.readdirSync(dir+id+'/styles')){const v=f.replace(/\.css$/,'');styles[id+'@'+v]=min(read(id+'/styles/'+f))}
 delete pkg.schema.$schema
 validatePackage(pkg,{styles:Object.keys(styles)})
 for(const old of fs.existsSync(dir+id+'/releases')?fs.readdirSync(dir+id+'/releases'):[]){const p=json(id+'/releases/'+old);packages[id+'@'+p.manifest.version]=p}
 packages[id+'@'+pkg.manifest.version]=pkg
}
const now={};for(const [k,v] of Object.entries(packages))now['pkg:'+k]=sha(JSON.stringify([v.schema,v.defaults,v.manifest.style]));for(const [k,v] of Object.entries(styles))now['css:'+k]=sha(v)
for(const [k,h] of Object.entries(releases)){if(!now[k])throw Error('배포된 버전이 사라졌습니다: '+k);if(now[k]!==h)throw Error('배포된 버전의 내용이 바뀌었습니다: '+k+' — 새 버전으로 만드세요.')}
const latest=Object.values(packages).reduce((o,p)=>{const v=p.manifest.version;if(!o[p.manifest.id]||v.localeCompare(o[p.manifest.id],undefined,{numeric:true})>0)o[p.manifest.id]=v;return o},{})
const out='// 자동 생성 파일. 직접 고치지 말고 node templates/pack.mjs 를 실행한다.\nexport const industries='+JSON.stringify(industries)+'\nexport const media='+JSON.stringify(media)+'\nexport const latest='+JSON.stringify(latest)+'\nexport const packages='+JSON.stringify(packages)+'\nexport const styles='+JSON.stringify(styles)+'\n'
if(process.argv.includes('--check')){if(read('registry.mjs')!==out)throw Error('registry.mjs 가 최신이 아닙니다. node templates/pack.mjs 를 실행하세요.');console.log('PASS template registry',Object.keys(packages).join(', '))}
else{fs.writeFileSync(dir+'registry.mjs',out);if(process.argv.includes('--release'))fs.writeFileSync(dir+'releases.json',JSON.stringify(now,null,1)+'\n');console.log('packed',Object.keys(packages).join(', '),Math.round(out.length/1024)+'KB')}
