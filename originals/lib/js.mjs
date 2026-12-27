// 원본 스크립트를 문법 단위로 읽어 "고객이 바꿀 값"만 $gp 함수로 감싼다. 동작 코드는 그대로 둔다.
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url);let A;try{A=require('acorn')}catch{A=require('next/dist/compiled/acorn')}
export const KO=/[가-힣]/,IMG=/^(?:https?:\/\/[^\s"']+|[\w./-]+)\.(?:webp|jpe?g|png|svg|avif)(?:\?[^\s"']*)?$|^https:\/\/images\.unsplash\.com\/\S+$/i,HEX=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const q=s=>JSON.stringify(s)
export const NONE=Symbol('none')
export function scan(src,{module=false,skip=()=>false,only=null}={}){
 const ast=A.parse(src,{ecmaVersion:'latest',sourceType:module?'module':'script',allowReturnOutsideFunction:true,allowAwaitOutsideFunction:true})
 const nodes=[];(function go(n,p,key,inOnly){n.p=p;n.k=key;nodes.push(n);for(const k in n){if(k==='p'||k==='k')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&typeof x.type==='string'&&go(x,n,k));else if(v&&typeof v.type==='string')go(v,n,k)}})(ast,null,'')
 return {ast,nodes}
}
const str=n=>n.type==='Literal'&&typeof n.value==='string'?n.value:n.type==='TemplateLiteral'&&!n.expressions.length?n.quasis[0].value.cooked:null
// 바뀌지 않는 이름(const, 한 번만 쓴 var)의 값
export function names(nodes){
 const m=new Map(),dup=new Set()
 for(const n of nodes){if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'){if(m.has(n.id.name))dup.add(n.id.name);m.set(n.id.name,n.init)}if(n.type==='AssignmentExpression'&&n.left.type==='Identifier')dup.add(n.left.name)}
 for(const d of dup)m.delete(d);return m
}
export function value(n,env,deep=0){
 if(!n||deep>8)return NONE
 const s=str(n);if(s!==null)return s
 if(n.type==='Literal')return n.regex?NONE:n.value
 if(n.type==='UnaryExpression'){const v=value(n.argument,env,deep+1);if(v===NONE)return NONE;return n.operator==='!'?!v:n.operator==='-'?-v:NONE}
 if(n.type==='Identifier'){if(n.name==='undefined')return null;const i=env.get(n.name),v=i?value(i,env,deep+1):NONE;return typeof v==='object'?NONE:v}
 if(n.type==='ArrayExpression'){if(n.elements.some(e=>!e||e.type==='SpreadElement'))return NONE;return n.elements.map(e=>value(e,env,deep+1))}
 if(n.type==='ObjectExpression'){const o={};for(const p of n.properties){if(p.type!=='Property'||p.computed||p.kind!=='init')return NONE;o[p.key.name??p.key.value]=p.method?NONE:value(p.value,env,deep+1)}return o}
 return NONE
}
const has=(v,f)=>typeof v==='symbol'?false:Array.isArray(v)?v.some(x=>has(x,f)):v&&typeof v==='object'?Object.values(v).some(x=>has(x,f)):f(v)
// 비교, 찾기, 열쇠로 쓰이는 글자는 바꾸면 동작이 깨진다.
export function meaningful(nodes){
 const S=new Set(),add=n=>{const s=n&&str(n);if(s)S.add(s)}
 for(const n of nodes){
  if(n.type==='BinaryExpression'&&/^[!=]==?$/.test(n.operator)){add(n.left);add(n.right)}
  if(n.type==='SwitchCase')add(n.test)
  if(n.type==='Property'&&n.key.type==='Literal')add(n.key);if(n.type==='Property'&&!n.computed&&n.key.type==='Identifier'&&KO.test(n.key.name))S.add(n.key.name);if(n.type==='CallExpression'&&n.callee.type==='Identifier'&&n.callee.name.length<3&&n.arguments.length===1&&n.p?.type==='VariableDeclarator'&&n.p.id.type==='ArrayPattern')add(n.arguments[0])
  if(n.type==='MemberExpression'&&n.computed)add(n.property)
  if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&/^(includes|indexOf|startsWith|endsWith|split|replace|replaceAll|match|test|getElementById|querySelector|querySelectorAll|closest|matches|addEventListener|setAttribute|getAttribute|removeAttribute|toggleAttribute|add|remove|toggle|contains|setProperty|getPropertyValue|createElement|get|set|has|join|padStart|padEnd|localeCompare)$/.test(n.callee.property.name)&&!(n.callee.property.name==='setAttribute'))n.arguments.forEach(a=>add(a))
 }
 return S
}
const SHOWN=new Set(['children','title','label','eyebrow','sub','subtitle','desc','description','placeholder','headline','text','name','caption','note'])
// HTML이 섞인 글자열에서 화면에 보이는 글자와 설명 속성(alt 등)의 위치만 고른다.
// raws: 이어진 조각들. 첫 조각이 태그나 속성 중간에서 시작하면 앞뒤 기호로 알아낸다.
export function runs(raws,first){
 let tag=false,quote='',name='';const out=[]
 if(first===undefined){const r=raws[0],gt=r.indexOf('>'),lt=r.search(/<[a-zA-Z/!]/);if(gt>=0&&(lt<0||gt<lt)){tag=true;const q=r.slice(0,gt).match(/["']/g)||[];if(q.length%2)quote=q[0]}else if(/^[^<>="']*["'](\s|$)/.test(r)&&/=/.test(r)){tag=true;quote=r.match(/["']/)[0]}}
 raws.forEach((raw,i)=>{
  let from=tag&&!quote?-1:0
  const push=(a,b,at)=>{if(a<0||b<=a)return;const s=raw.slice(a,b);if(!KO.test(s))return;const l=/^\s*/.exec(s)[0].length,r=/\s*$/.exec(s)[0].length;out.push([i,a+l,b-r,at])}
  for(let k=0;k<raw.length;k++){
   const c=raw[k]
   if(tag){
    if(quote){if(c===quote){if(!name||/^(alt|title|aria-label|placeholder)$/.test(name))push(from,k,true);quote='';from=-1;name=''}}
    else if(c==='"'||c==="'"){quote=c;from=k+1;name=/([\w-]+)\s*=\s*$/.exec(raw.slice(0,k))?.[1]||''}
    else if(c==='>'){tag=false;from=k+1}
   }else if(c==='<'&&/[a-zA-Z\/!]/.test(raw[k+1]||'')){push(from,k,false);tag=true;from=-1}
  }
  if(!tag)push(from,raw.length,false);else if(quote&&(!name||/^(alt|title|aria-label|placeholder)$/.test(name)))push(from,raw.length,true)
 })
 return out
}
export const pieces=t=>runs(t.quasis.map(q=>q.value.raw),false).map(([i,a,b,at])=>[t.quasis[i].start+a,t.quasis[i].start+b,at])
export const context=()=>({used:new Set(),seen:new Map(),c:0})
const PHONE=/^0\d{1,3}[-‑ ]?\d{3,4}[-‑ ]?\d{4}$|^\d{3}-\d{2}-\d{5}$|^\d{4}-\d{4}$/
export function transform(src,{id='',module=false,patch=[],fix=[],drop=[],force=[],within=null,latin=false,omit=[],ctx=context()}={}){
 for(const [a,b] of patch){const n=src.split(a).length-1;if(n!==1)throw Error(id+' 원본에서 '+n+'번 나옴: '+a.slice(0,80));src=src.replace(a,()=>b)}
 const {nodes}=scan(src,{module}),env=names(nodes),S=meaningful(nodes),edits=[],lists={},text={},nums={},pics={},colors={},used=ctx.used,sp=i=>/[\w$]/.test(src[i-1]||'')?' ':''
 const inside=n=>!within||within.some(([a,b])=>n.start>=a&&n.end<=b)
 const done=[],covered=n=>done.some(([a,b])=>n.start>=a&&n.end<=b)
 const path=n=>{const out=[];for(let k=n;k;k=k.p){if(k.p?.type==='Property'&&k.k==='value')out.unshift(k.p.key.name??k.p.key.value);if(k.p?.type==='VariableDeclarator'&&k.k==='init'){out.unshift(k.p.id.name||'v');break}if(k.p?.type==='AssignmentExpression'&&k.k==='right'){const l=k.p.left;out.unshift(l.property?.name||l.name||'v');break}if(/Function/.test(k.type))break}return out.join('.')}
 const uniq=(base,box)=>{let k=base||'a',i=2;while(used.has(k))k=base+'_'+i++;used.add(k);return k}
 // 1. 목록
 for(const n of nodes){
  if(n.type==='ObjectExpression'&&n.properties.length>1&&!covered(n)&&inside(n)&&n.p?.type==='VariableDeclarator'&&/^[A-Z]/.test(n.p.id.name||'')&&!drop.includes(n.p.id.name)){
   const v=value(n,env);if(v!==NONE&&Object.values(v).every(x=>x&&typeof x==='object'&&!Array.isArray(x))&&has(v,x=>typeof x==='string'&&KO.test(x))){const key=(id?id+':':'')+uniq(n.p.id.name,lists);lists[key]={rows:Object.values(v),keys:Object.keys(v),kind:'o',fix:fix.includes(n.p.id.name)};edits.push([n.start,n.start,sp(n.start)+`$gp.l(${q(key)},`],[n.end,n.end,')']);done.push([n.start,n.end]);continue}
  }
  if(n.type!=='ArrayExpression'||n.elements.length<2||covered(n)||!inside(n))continue
  if(n.p?.type==='CallExpression'&&n.p.callee?.object?.name==='$gp')continue
  const v=value(n,env);if(v===NONE||v.every(x=>x===NONE))continue
  const kind=v.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&x!==NONE)?'o':v.every(Array.isArray)?'a':v.every(x=>typeof x==='string')?'s':'';if(!kind)continue
  if(kind==='s'&&(!v.some(x=>KO.test(x))||v.some(x=>S.has(x))))continue
  if(!has(v,x=>typeof x==='string'&&KO.test(x)))continue
  const name=path(n).replace(/^Ce\.?/,'');if(drop.includes(name)){done.push([n.start,n.end]);continue}
  const key=(id?id+':':'')+uniq(name||'list',lists),inline=n.p?.type==='MemberExpression'&&n.p.object===n
  lists[key]={rows:v,kind,fix:inline||fix.includes(name)}
  edits.push([n.start,n.start,sp(n.start)+`$gp.l(${q(key)},`],[n.end,n.end,')']);done.push([n.start,n.end])
 }
 // 2. 숫자 규칙: 이름이 전부 대문자인 상수
 for(const n of nodes)if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&/^[A-Z][A-Z_]{2,}$/.test(n.id.name)&&n.init?.type==='Literal'&&typeof n.init.value==='number'&&(n.init.value>=1000||force.includes(n.id.name))&&inside(n)&&!covered(n.init)&&!drop.includes(n.id.name)){const key=(id?id+':':'')+uniq(n.id.name);nums[key]=n.init.value;edits.push([n.init.start,n.init.start,sp(n.init.start)+`$gp.n(${q(key)},`],[n.init.end,n.init.end,')'])}
 for(const n of nodes)if(n.type==='Literal'&&typeof n.value==='number'&&n.p.type==='Property'&&n.k==='value'&&force.includes(path(n))&&!covered(n)){const key=(id?id+':':'')+path(n);nums[key]=n.value;edits.push([n.start,n.start,`$gp.n(${q(key)},`],[n.end,n.end,')'])}
 // 설정에서 직접 써 넣은 자리도 편집 목록에 올린다.
 for(const n of nodes)if(n.type==='CallExpression'&&n.callee.object?.name==='$gp'&&inside(n)&&n.arguments[0]?.type==='Literal'&&n.arguments[1]?.type==='Literal'){const k=n.arguments[0].value,v=n.arguments[1].value;if(n.callee.property.name==='n')nums[k]=v;if(n.callee.property.name==='t')text[k]=v;done.push([n.start,n.end])}
 // 3. 글자와 사진
 const seen=ctx.seen;const labels={};const slot=(v,n)=>{const mark=id+'|'+v;if(seen.has(mark)){text[seen.get(mark)]=v;return seen.get(mark)}const key=(id?id+':':'')+'j'+ ++ctx.c;seen.set(mark,key);text[key]=v;const p=n?.p?.type==='Property'&&n.k==='value'?n.p.key.name:'';const w=n&&force.includes(path(n))?path(n):'';if(w)labels[key]=w;else if(p&&p!=='children')labels[key]=p;return key}
 for(const n of nodes){
  if(covered(n)||!inside(n))continue
  if(n.type==='TemplateLiteral'){
   if(n.p.type==='TaggedTemplateExpression')continue
   if(!n.expressions.length&&!/<[a-z]/i.test(n.quasis[0].value.raw)){const v=str(n);if(KO.test(v)&&!S.has(v)&&!ctxBad(n))edits.push([n.start,n.start,sp(n.start)+`$gp.t(${q(slot(v,n))},`],[n.end,n.end,')']);continue}
   for(const [a,b] of pieces(n)){const raw=src.slice(a,b);if(/\\[^n`]/.test(raw))continue;const v=raw.replace(/&nbsp;/g,'\u00a0');if(S.has(v))continue;edits.push([a,b,'${$gp.t('+q(slot(v))+','+q(v)+')}'])}
   continue
  }
  if(n.type==='Identifier'&&n.p?.type==='Property'&&n.k==='value'&&!n.p.shorthand&&/^(src|photo|detailPhoto|spacePhoto|image|img|poster)$/.test(n.p.key.name)){const x=value(n,env);if(typeof x==='string'&&IMG.test(x)){const key=(id?id+':':'')+'p'+ ++ctx.c;pics[key]=x;labels[key]=n.p.key.name;edits.push([n.start,n.start,`$gp.i(${q(key)},`],[n.end,n.end,')'])}continue}
  const v=str(n);if(v===null||n.type!=='Literal'||S.has(v)||ctxBad(n))continue
  if(HEX.test(v)&&v.length===7&&n.p.type==='Property'&&/^accent/.test(n.p.key.name)){const key=(id?id+':':'')+n.p.key.name;colors[key]=v.toLowerCase();edits.push([n.start,n.start,`$gp.c(${q(key)},`],[n.end,n.end,')']);continue}
  if(IMG.test(v)&&!/\.svg$/.test(v)){const key=(id?id+':':'')+'p'+ ++ctx.c;pics[key]=v;if(n.p.type==='Property')labels[key]=n.p.key.name;edits.push([n.start,n.start,sp(n.start)+`$gp.i(${q(key)},`],[n.end,n.end,')']);continue}
  const own=force.includes(path(n));if(omit.includes(path(n).replace(/^Ce\.?/,'')))continue
  if(own||PHONE.test(v)||KO.test(v)&&!/<\/?[a-z]|["'][^<]*>/i.test(v)||latin&&/[A-Za-z]{2}/.test(v)&&/ |^[A-Z][A-Z]+$/.test(v)&&n.p.type==='Property'&&SHOWN.has(n.p.key.name))edits.push([n.start,n.start,sp(n.start)+`$gp.t(${q(slot(v,n))},`],[n.end,n.end,')'])
  else if(KO.test(v)){ // HTML이 든 글자열: 보이는 조각만
   const raw=src.slice(n.start+1,n.end-1);if(raw.includes('\\'))continue;const Q=src[n.start];for(const [,x,y] of runs([raw])){const a=n.start+1+x,b=n.start+1+y,t=src.slice(a,b);if(S.has(t))continue;edits.push([a,b,Q+'+$gp.t('+q(slot(t))+','+q(t)+')+'+Q])}
  }
 }
 edits.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);let out=src;for(const [a,b,t] of edits)out=out.slice(0,a)+t+out.slice(b)
 A.parse(out,{ecmaVersion:'latest',sourceType:module?'module':'script',allowReturnOutsideFunction:true,allowAwaitOutsideFunction:true})
 return {code:out,lists,text,nums,pics,labels,colors}
}
function ctxBad(n){
 const p=n.p;if(!p)return true
 if(p.type==='Property'&&n.k==='key'||p.type==='ImportDeclaration'||p.type==='ExportNamedDeclaration'||p.type==='ExportAllDeclaration'||p.type==='ExpressionStatement'||p.type==='SwitchCase')return true
 if(p.type==='BinaryExpression'&&/^[!=]==?$|^in$/.test(p.operator))return true
 if(p.type==='MemberExpression'&&(p.computed||n.k==='object'))return true
 if(p.type==='CallExpression'&&n.k==='arguments'){const f=p.callee.type==='MemberExpression'?p.callee.property.name:p.callee.name
  if(/^(getElementById|querySelector|querySelectorAll|closest|matches|addEventListener|getAttribute|removeAttribute|contains|includes|indexOf|split|require|import)$/.test(f))return true
  if(f==='setAttribute')return p.arguments[0]===n}
 if(p.type==='NewExpression'&&p.callee.name==='RegExp')return true
 return false
}
