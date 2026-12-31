// 구조픽 ME 전용 명함. 편집기 블록이 아니라 한 장씩 직접 만든 페이지다. gujo.me/<이름> 으로 열린다
// 새 명함: cards/<이름>/ 폴더를 만들고 studio/profile-address.mjs 의 cardNames 와 vercel.json 의 rewrites 에 같은 이름을 넣는다
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {cardNames} from '../studio/profile-address.mjs'
export function installCards(out='public'){
 const routes=JSON.parse(fs.readFileSync('vercel.json','utf8')).rewrites
 const dirs=fs.readdirSync('cards',{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort()
 if(dirs.join()!==[...cardNames].sort().join())throw Error('cards 폴더와 cardNames 가 다릅니다: '+dirs+' / '+cardNames)
 const wide=routes.findIndex(r=>r.source.startsWith('/:handle('))
 for(const name of dirs){
  const at=routes.findIndex(r=>r.source==='/'+name&&r.destination==='/cards/'+name+'.html')
  if(at<0||wide>=0&&at>wide)throw Error('vercel.json 에 /'+name+' 주소가 회원 주소 규칙보다 앞에 있어야 합니다')
  const from='cards/'+name+'/',files=fs.readdirSync(from).filter(f=>f!=='index.html'),hash=createHash('sha256')
  for(const f of files.sort())hash.update(f).update(fs.readFileSync(from+f))
  const to=out+'/assets/cards/'+name+'/';fs.mkdirSync(to,{recursive:true});fs.mkdirSync(out+'/cards',{recursive:true})
  for(const f of files)fs.copyFileSync(from+f,to+f)
  const html=fs.readFileSync(from+'index.html','utf8').replaceAll('__V__',hash.digest('hex').slice(0,10))
  for(const [,f] of html.matchAll(new RegExp('/assets/cards/'+name+'/([\\w.-]+)','g')))if(!files.includes(f))throw Error(name+' 명함에 없는 파일: '+f)
  if(!html.includes('나도 무료 페이지 만들기 · 구조픽 ME'))throw Error(name+' 명함에 구조픽 ME 배너가 없습니다')
  fs.writeFileSync(out+'/cards/'+name+'.html',html)
 }
}
