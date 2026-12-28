// 견본 패키지를 검사하고 templates/registry.mjs 를 만든다.  사용: node templates/pack.mjs [--check]
// 이미 배포한 버전의 내용이 바뀌면 멈춘다. 바꾸려면 manifest.version 과 styles/<버전>.css 를 새로 만든다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {validatePackage,PLACES} from '../studio/site/package.mjs'
import {blocks} from '../studio/site/blocks.mjs'
const dir=new URL('.',import.meta.url).pathname,read=f=>fs.readFileSync(dir+f,'utf8'),json=f=>JSON.parse(read(f)),sha=s=>createHash('sha256').update(s).digest('hex').slice(0,24)
const industries=json('industries.json'),media=json('media/media.json').items,releases=fs.existsSync(dir+'releases.json')?json('releases.json'):{}
for(const n of Object.keys(media))for(const s of ['','-s'])if(!fs.existsSync(dir+`media/${n}${s}.webp`))throw Error('사진 없음: '+n+s)
for(const p of industries)for(const n of [p.media.hero,p.media.process,p.media.store,...(p.media.items||[]),...(p.media.gallery||[])].filter(Boolean).map(n=>Array.isArray(n)?n[0]:n))if(!media[n])throw Error(p.id+' 업종 사진 등록 누락: '+n)
const min=c=>c.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n\s*/g,'').replace(/;}/g,'}')
const styles={},packages={},bases={}
for(const id of fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory()&&fs.existsSync(dir+x.name+'/manifest.json')).map(x=>x.name).sort()){
 const pkg={manifest:json(id+'/manifest.json'),schema:json(id+'/schema.json'),defaults:json(id+'/defaults.json')}
 if(pkg.manifest.id!==id)throw Error('폴더 이름과 id가 다릅니다: '+id)
 for(const f of fs.readdirSync(dir+id+'/styles')){const v=f.replace(/\.css$/,'');const raw=read(id+'/styles/'+f),base=/^\/\* @base ([a-z0-9-]+@[\d.]+) \*\//.exec(raw)?.[1];styles[id+'@'+v]=min(raw);if(base)bases[id+'@'+v]=base}
 delete pkg.schema.$schema
 validatePackage(pkg,{styles:Object.keys(styles)})
 for(const old of fs.existsSync(dir+id+'/releases')?fs.readdirSync(dir+id+'/releases'):[]){const p=json(id+'/releases/'+old);packages[id+'@'+p.manifest.version]=p}
 packages[id+'@'+pkg.manifest.version]=pkg
}
for(const f of fs.readdirSync(dir+'base')){const raw=read('base/'+f),k='base@'+f.replace(/\.css$/,'');styles[k]=min(raw);const b=/^\/\* @base ([a-z0-9-]+@[\d.]+) \*\//.exec(raw)?.[1];if(b)bases[k]=b}
const chain=k=>bases[k]?[...chain(bases[k]),k]:[k];for(const k of Object.keys(styles))for(const b of chain(k))if(styles[b]===undefined)throw Error(k+' 의 바탕 스타일을 확인하세요: '+b)
const chains=Object.fromEntries(Object.keys(styles).filter(k=>!k.startsWith('base@')).map(k=>[k,chain(k)]))
const now={};for(const [k,v] of Object.entries(packages))now['pkg:'+k]=sha(JSON.stringify([v.schema,v.defaults,v.manifest.style]));for(const [k,v] of Object.entries(styles))now['css:'+k]=sha(v)
for(const [k,h] of Object.entries(releases)){if(!now[k])throw Error('배포된 버전이 사라졌습니다: '+k);if(now[k]!==h)throw Error('배포된 버전의 내용이 바뀌었습니다: '+k+' — 새 버전으로 만드세요.')}
const latest=Object.values(packages).reduce((o,p)=>{const v=p.manifest.version;if(!o[p.manifest.id]||v.localeCompare(o[p.manifest.id],undefined,{numeric:true})>0)o[p.manifest.id]=v;return o},{})
const out='// 자동 생성 파일. 직접 고치지 말고 node templates/pack.mjs 를 실행한다.\nexport const industries='+JSON.stringify(industries)+'\nexport const media='+JSON.stringify(media)+'\nexport const latest='+JSON.stringify(latest)+'\nexport const packages='+JSON.stringify(packages)+'\nconst css='+JSON.stringify(styles)+'\nconst chains='+JSON.stringify(chains)+'\nexport const styles=Object.fromEntries(Object.entries(chains).map(([k,v])=>[k,v.map(x=>css[x]).join("")]))\n'
// 업종 자동 구성에 실제로 쓰는 사진만 골라 주소 표로 만든다.
const {PEOPLE}=await import('../studio/site/photos.mjs'),KEEP='s842'.split(' ') // 이미 만든 홈페이지가 쓰고 있을 수 있어, 새로 고르지 않는 사진도 주소는 남긴다
const {trades,tradeWords,trade}=await import('../studio/site/trade.mjs'),{neutral}=await import('../studio/site/trade.mjs'),shelf=json('media/stock.json').items,need=new Set([...PEOPLE,...KEEP,...trades().flatMap(t=>Object.values(trade(t.id).shots).flat()),...neutral(),...Object.keys(shelf).filter(k=>/^s\d+$/.test(k)&&+k.slice(1)>=1413||/^(c\d+|x-)/.test(k))]),table={} // 1413번부터는 물건 이름으로 찾아 쓰는 사진이라 모두 담는다

need.delete('');for(const n of [...need].sort()){if(media[n])continue;const x=shelf[n];if(!x)throw Error('업종 사진 등록 누락: '+n);if(!x.alt)throw Error('사진 설명 누락: '+n);table[n]=[x.u||x.a&&'/assets/'+x.a||x.p&&'/tpl/media/v3/'+x.p||`/originals/velora/device/p-${x.v}.webp`,x.alt]
 if(x.p&&!fs.existsSync(dir+'media/v3/'+x.p))throw Error('사진 파일 누락: '+x.p);if(x.p&&!x.ai&&(!x.from||!x.author||!x.title||!x.license||!x.licenseUrl))throw Error('사진 출처 기록 누락: '+n)
 if(x.ai)table[n].push({ai:1});else if(x.license&&x.license!=='CC0')table[n].push({t:x.title.replace(/\.\w{3,4}$/,''),a:x.author,l:x.license,u:x.licenseUrl,s:x.from})} // 표시 의무가 있는 사진은 화면에 적을 내용을 함께 담는다
const urls=Object.values(table).map(x=>x[0]);if(new Set(urls).size!==urls.length)throw Error('같은 사진이 두 번 등록되어 있습니다: '+urls.filter((u,i)=>urls.indexOf(u)!==i).join())
{const seen=new Map();for(const [id,list] of tradeWords())for(const w of list){if(seen.has(w)&&seen.get(w)!==id)throw Error(`업종 낱말이 겹칩니다: ${w} (${seen.get(w)}, ${id})`);seen.set(w,id)}}
const stockOut='// 자동 생성 파일. 직접 고치지 말고 node templates/pack.mjs 를 실행한다. 출처와 이용 조건은 media/stock.json 에 있다.\nexport const stock='+JSON.stringify(table)+'\n'
// 자동 완성용 규격의 섹션 목록도 블록 등록부에서 다시 만들어 서로 어긋나지 않게 한다.
const S=json('package.schema.json'),D=S.$defs.defaults.properties
D.data={type:'object',description:'첫 화면 추가 배너의 기본 문구와 사진 자리',properties:{banners:{type:'array'}}}
D.sections.items.oneOf=Object.entries(blocks).map(([k,b])=>({properties:{type:{const:k},variant:{enum:Object.keys(b.variants)},d:{type:'object',properties:Object.fromEntries(Object.entries(b.fields).map(([n,f])=>[n,f.type==='link'?{type:'object',description:f.label,properties:{label:{type:'string',maxLength:f.max},to:{type:'string'}}}:f.type==='image'?{description:`${f.label} ${f.ratio} · ${PLACES.join(', ')} 또는 올린 사진`}:{type:'string',description:f.label+(f.max?` · 최대 ${f.max}자`:'')}]))}}}))
const rules=JSON.stringify(S,null,1)+'\n'
if(process.argv.includes('--check')){if(read('package.schema.json')!==rules)throw Error('package.schema.json 이 최신이 아닙니다. node templates/pack.mjs 를 실행하세요.');if(read('registry.mjs')!==out)throw Error('registry.mjs 가 최신이 아닙니다. node templates/pack.mjs 를 실행하세요.');if(read('stock.mjs')!==stockOut)throw Error('stock.mjs 가 최신이 아닙니다. node templates/pack.mjs 를 실행하세요.');console.log('PASS template registry',Object.keys(packages).join(', '))}
else{fs.writeFileSync(dir+'registry.mjs',out);fs.writeFileSync(dir+'stock.mjs',stockOut);fs.writeFileSync(dir+'package.schema.json',rules);if(process.argv.includes('--release'))fs.writeFileSync(dir+'releases.json',JSON.stringify(now,null,1)+'\n');console.log('packed',Object.keys(packages).join(', '),Math.round(out.length/1024)+'KB')}
