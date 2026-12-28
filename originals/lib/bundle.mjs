// 신청 페이지 묶음에 들어 있던 견본 11종. 화면 부품별로 편집 자리를 표시한 스크립트 하나를 함께 쓰고,
// 견본마다 어떤 자리가 화면에 나오는지는 브라우저로 훑어 적어 둔 trace/<id>.json 을 따른다.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {scan,transform,context} from './js.mjs'
import {register} from './build.mjs'
import {settle} from './clean.mjs'
const LAYOUT={cafe:'fR',car:'IR',pilates:'xR',gym:'wR',hair:'RR',nail:'UR',bakery:'PR',company:'qR',bar:'vR',restaurant:'WR',cinematic:'TR'},SHARED=['jt','Nt','In','Bi','Vt']
const ENTRY='const __L={'+Object.entries(LAYOUT).map(([k,f])=>k+':'+f).join(',')+'};Qd(document.querySelector("[data-root]")).render(s(__L[window.__gpid],{sample:Ce.find(v=>v.id===window.__gpid),onBack(){},onApply(){$gp.ask()}}));'
export function bundle(C,root,ids){
 const G=C.$order;let code=fs.readFileSync(path.join(root,'originals/order/source.js'),'utf8')
 for(const [a,b] of G.patch){const n=code.split(a).length-1;if(n!==1)throw Error('묶음에서 고칠 자리가 '+n+'번 나옵니다: '+a.slice(0,90));code=code.replace(a,()=>b)}
 code=code.replaceAll('"./assets/','"/assets/')+'\n'+ENTRY
 const range=name=>{const {ast,nodes}=scan(code,{module:true});if(LAYOUT[name]){for(const n of nodes)if(n.type==='ObjectExpression'&&n.p.type==='ArrayExpression'&&n.p.p?.type==='VariableDeclarator'&&n.p.p.id.name==='Ce'&&n.properties.some(p=>p.key.name==='id'&&p.value.value===name))return [n.start,n.end]}for(const s of ast.body)if(s.type==='FunctionDeclaration'&&s.id.name===name)return [s.start,s.end];throw Error('부품이 없습니다: '+name)}
 const got={};for(const x of [...SHARED,...Object.entries(LAYOUT).flat()]){const o=transform(code,{id:x,module:true,within:[range(x)],latin:true,ctx:context(),force:['name','address','hours','closed'],omit:['category','structureLabel','desc','layout','tagline'],drop:G.drop||[]});code=o.code;got[x]=o}
 const hash=createHash('sha256').update(code).digest('hex').slice(0,12),file='order-'+hash+'.js',out={}
 for(const id of ids){
  const c={...C[id]},M={t:{},i:{},l:{},n:{},c:{},s:[],ask:[],g:{}},hosts={img:new Set()},brand=c.brand||{},tidy=v=>c.set&&Object.hasOwn(c.set,v)?c.set[v]:G.set[v]??settle(v,brand),T=path.join(root,'originals/trace',id+'.json'),trace=fs.existsSync(T)?JSON.parse(fs.readFileSync(T,'utf8')):null
  const lists={};for(const [k,v] of Object.entries({...G.lists,...c.lists}))if(k in G.lists&&!(c.lists&&k in c.lists)&&!(k in got[id].lists||id+':'+k in got[id].lists||[...SHARED,LAYOUT[id]].some(x=>k in got[x].lists)))continue;else lists[k.includes(':')?k:(k in (got[id].lists)?k:id+':'+k)]=v
  c.lists=lists
  for(const x of [id,LAYOUT[id],...SHARED])register(M,c,got[x],tidy,()=>{},hosts)
  for(const [k,v] of Object.entries(lists))if(v&&!M.l[k])throw Error(id+': 목록이 없습니다: '+k+' (있는 목록 '+Object.keys(M.l).join(' ')+')')
  if(trace){
   M.s=trace.s.map(({label,...s},i)=>({...s,label:c.zones?.[i]||(/^맨 위/.test(label)?'맨 위 메뉴':/^맨 아래/.test(label)?'맨 아래':settle(label,brand)).replace(/\{shop[^}]*\}/g,'상호')}))
   const use=new Set(trace.seen);for(const P of ['t','i','l','n'])for(const k of Object.keys(M[P]))if(!use.has(k)&&SHARED.includes(k.split(':')[0]))delete M[P][k];else if(trace.at[k]>=0)M[P][k].s=trace.at[k]
   for(const [k,L] of Object.entries(M.l))if(L.s===undefined&&trace.at[k]>=0)L.s=trace.at[k]
   M.ask=M.ask.filter(k=>M.t[k])
   // 원본 코드가 화면에 쓰지 않는 사진(unused)과 자동 구성에서만 쓰는 사진(spare)을 표시하고, 맨 처음 나오는 사진을 첫 화면 사진으로 부른다.
   for(const [n,list] of [[1,c.unused],[2,c.spare]])for(const k of list||[])if(M.i[k])M.i[k].off=n;else throw Error(id+': 사진 자리가 없습니다: '+k)
   const pics=Object.entries(M.i).filter(([k,s])=>!s.g&&k.startsWith(id+':')).map(([,s])=>s),shown=pics.filter(s=>!s.off&&s.s>=0).sort((a,b)=>a.s-b.s),first=pics.find(s=>s.label==='첫 화면 사진')
   if(shown.length&&first?.off){first.label='아래쪽 사진';shown[0].label='첫 화면 사진'}
  }
  // 이름을 따로 정하지 않은 목록은 놓인 구역 이름으로 부른다.
  for(const [k,L] of Object.entries(M.l))if(L.label===k)L.label=(M.s[L.s]?.label||'화면 안내')+(L.f.some(([,,s])=>s.t==='img')?' 사진':'')
  const n={};for(const L of Object.values(M.l)){n[L.label]=(n[L.label]||0)+1;if(n[L.label]>1)L.label+=' '+n[L.label]}
  const off=(c.hide||[]).map(x=>{const i=M.s.findIndex(s=>s.id===x);if(i<0&&trace)throw Error(id+': 숨길 구역이 없습니다: '+x);return i}).filter(i=>i>=0)
  const css=G.css+(c.css||'')
  const page=['<!doctype html><html lang="ko"><head>',{head:1},'<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Gowun+Dodum&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@500;600;700&family=Noto+Serif+KR:wght@600;700;900&display=swap"><link rel="stylesheet" href="/assets/index-j7k4jy51.css"></head><body><div data-root></div>',{foot:1},'<script',{nonce:1},'>window.__gpid='+JSON.stringify(id)+'</script><script',{nonce:1},' type="module" crossorigin src="/originals/'+file+'"></script></body></html>']
  const pkg={id,title:c.title,category:c.category,summary:c.summary||'',info:brand,words:c.words||[],hosts:{img:[],style:['https://cdn.jsdelivr.net','https://fonts.googleapis.com'],script:[],media:[]},css,...(c.schema?{schema:c.schema}:{}),...(off.length?{off}:{}),pad:84,...M,parts:page}
  pkg.version=createHash('sha256').update(JSON.stringify(pkg)).digest('hex').slice(0,12);pkg.source='order@'+createHash('sha256').update(fs.readFileSync(path.join(root,'originals/order/source.js'))).digest('hex').slice(0,16)
  out[id]=pkg
 }
 return {file,code,out}
}
