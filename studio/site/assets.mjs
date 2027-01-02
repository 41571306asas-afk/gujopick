// 편집기·관리자·견본 자산을 공개 폴더로 옮기는 목록. 빌드와 로컬 시험 서버가 함께 쓴다.
import fs from 'node:fs'
const from=(dir,to,ok=()=>true)=>fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?from(dir+f.name+'/',to+f.name+'/',ok):ok(f.name)?[[to+f.name,dir+f.name]]:[]):[]
export function assets(){
 // showcase.mjs 는 studio/ 에 있어 made.mjs 를 ./site/ 에서 찾는다. 화면에서도 같은 자리에 둔다.
 const shared=[['maker/showcase.mjs','studio/showcase.mjs'],['maker/site/made.mjs','studio/site/made.mjs'],['talk-facts.mjs','studio/talk-facts.mjs'],['talk-nice.mjs','studio/talk-nice.mjs'],['talk-look.mjs','studio/talk-look.mjs'],...['blocks','model','render','runtime','package','orig-model','orig-render','orig-runtime','orig-bridge','photos','trade','jobs','orig-auto','orig-names','words','price','plans','film','refer','pick','honest','renew','native-hooks','powered','made','try','paper','size','extra','lang','bot','bot-view','pay-offers','pay-hooks','pay-clean','policy-bar'].map(f=>['maker/'+f+'.mjs','studio/site/'+f+'.mjs'])]
 return Object.fromEntries([...shared,...from('studio/site/app/','maker/app/',f=>!f.endsWith('.html')),...from('studio/site/app/','',f=>f.endsWith('.html')).map(([to,src])=>[to==='admin.html'?'maker-admin.html':to,src]),['templates/registry.mjs','templates/registry.mjs'],['templates/stock.mjs','templates/stock.mjs'],...from('templates/kinds/','templates/kinds/',f=>f.endsWith('.mjs')),...from('originals/static/','originals/'),...from('originals/thumbs/','originals/thumbs/'),...from('templates/media/','tpl/media/',f=>f.endsWith('.webp')),
  ...fs.readdirSync('templates',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync('templates/'+d.name+'/preview')).flatMap(d=>from('templates/'+d.name+'/preview/','tpl/'+d.name+'/',f=>/\.(webp|png|jpg)$/.test(f)))])
}
export const photoModule=()=>fs.readFileSync('studio/photo-process.js','utf8')+'\nexport {studioPhoto}\n'
