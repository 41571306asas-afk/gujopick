// 견본 원본 한 벌 → 편집 묶음(화면 조각 + 편집 자리 목록). 디자인과 동작 코드는 바꾸지 않는다.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {parse,texts,walk,attr,wordy,inSvg,decode} from './html.mjs'
import {transform,context,scan,value,names,KO,HEX} from './js.mjs'
import {row,labelOf} from './shape.mjs'
import {group} from './group.mjs'
import {settle,ASK} from './clean.mjs'
const MEDIA=/^(img|svg|video|audio|iframe|canvas|input|select|textarea|button|picture|source|hr|object|embed|output|progress|meter)$/
const LOCAL=/^(?![a-z][\w+.-]*:|\/\/|\/|#|\?|\$|$)/i
const FIELD={headline:'첫 화면 큰 문구',sub:'첫 화면 설명',desc:'설명',title:'제목',aboutTitle:'소개 제목',about:'소개 글',menuTitle:'목록 제목',menuSub:'목록 설명',eyebrow:'작은 제목',cta:'문의 버튼',subCta:'두 번째 문의 버튼',cardAction:'카드 버튼',navLabel:'메뉴 이름',ctaLabel:'위쪽 버튼',leftLabel:'아래쪽 버튼',label:'문구',photo:'첫 화면 사진',detailPhoto:'소개 사진',spacePhoto:'공간 사진',primary:'문의 버튼',secondary:'두 번째 문의 버튼'}
// 색 이름: 이름표만으로 쓰임을 알 수 없을 때 보이는 색으로 부른다.
const hue=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),L=(M+m)/2,d=M-m;if(d<.09)return L>.95?'흰색':L<.12?'검은색':L>.7?'옅은 회색':'회색';const H=(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)*60,n=H<14||H>345?'빨간색':H<42?(L<.55&&d<.5?'갈색':'주황색'):H<66?'노란색':H<165?'초록색':H<200?'청록색':H<255?'파란색':H<290?'보라색':'분홍색';return (L>.82?'옅은 ':L<.3?'진한 ':'')+n}
// 바뀐 문구의 원래 글자(견본 안내 등)는 고객 화면 소스에 남기지 않는다. 바뀐 값은 화면을 만들 때 따로 넘긴다.
export function hush(code,M){for(const [k,s] of Object.entries(M.t))if(s.j&&s.v!==s.o.trim()){const h='$gp.t('+JSON.stringify(k)+',';for(let i=code.indexOf(h);i>=0;i=code.indexOf(h,i+h.length)){const a=i+h.length,q=code[a];if(!/["'`]/.test(q))continue;let j=a+1;while(code[j]!==q||code[j-1]==='\\')j++;code=code.slice(0,a)+q+q+code.slice(j+1)}}return code}
export const cut=(v,n)=>[...v].length>n?[...v].slice(0,n-1).join('')+'…':v
export const room=v=>{const n=[...v].length;return Math.min(600,Math.max(n+10,Math.ceil(n*1.7)))}
const COLOR={bg:'배경',background:'배경',paper:'배경',ivory:'배경',white:'흰색 자리',cream:'배경',ink:'글자',text:'글자',charcoal:'글자',fg:'글자',dim:'옅은 글자',grey:'옅은 글자',gray:'옅은 글자',muted:'옅은 글자',mu:'옅은 글자',line:'선',border:'선',accent:'포인트',gold:'포인트',red:'포인트',point:'포인트',main:'포인트',brand:'포인트',lamp:'조명',k:'어두운 배경',dark:'어두운 배경',sb:'매장 배경',si:'매장 글자',sm:'매장 옅은 글자',sl:'매장 선',sa:'포인트',sac:'포인트 위 글자',sa2:'진한 포인트',sn:'알림 줄',snc:'알림 줄 글자',as:'첫 화면 배경',pa:'첫 화면 글자',so:'첫 화면 포인트'}
const colorName=k=>{const s=k.replace(/^--/,'').toLowerCase();return COLOR[s]||COLOR[s.replace(/[\d-]+$/,'')]||Object.entries(COLOR).find(([x])=>x.length>2&&s.includes(x))?.[1]||null}
export function build(id,C,root){
 const file=path.join(root,C.file),dir='/'+path.posix.dirname(C.file.replace(/^\.\//,''))+'/';let src=C.read?C.read():fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
 const base=C.base||(dir==='/./'?'/':dir),need=(ok,m)=>{if(!ok)throw Error(id+': '+m)}
 // 1. 같은 폴더의 스크립트와 스타일을 화면 안으로 옮겨 한 벌로 고정한다.
 const local=p=>fs.readFileSync(path.join(root,base,p.split('?')[0]),'utf8')
 if(!C.app){
  src=src.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi,m=>{const h=/href=["']?([^"'\s>]+)/i.exec(m)?.[1];return h&&LOCAL.test(h)?'<style>'+local(h)+'</style>':m})
  src=src.replace(/<script\b([^>]*)\ssrc=["']?([^"'\s>]+)["']?([^>]*)><\/script>/gi,(m,a,h,b)=>LOCAL.test(h)&&!/type=["']?module/.test(a+b)?'<script'+a+b+'>'+local(h).replace(/<\/script/gi,'<\\/script')+'</script>':m)
 }
 for(const [a,b] of C.patch||[]){const n=src.split(a).length-1;need(n===1,'고칠 자리가 '+n+'번 나옵니다: '+a.slice(0,90));src=src.replace(a,()=>b)}
 for(const [a,b] of C.patchAll||[]){need(src.includes(a),'고칠 자리가 없습니다: '+a.slice(0,90));src=src.replaceAll(a,b)}
 // 2. 상대 주소를 절대 주소로
 const dirs=C.dirs||[...new Set([...src.matchAll(/["'`(=\s,]((?:\.\/)?[a-z0-9_-]+)\/[\w$][\w$./{}-]*\.(?:webp|jpe?g|png|svg|mp4|webm|glb|woff2?|js|mjs|css)/gi)].map(m=>m[1].replace('./','')).filter(d=>fs.existsSync(path.join(root,base,d))))]
 for(const d of dirs)src=src.replace(new RegExp('(["\'`(=\\s,])(?:\\./)?'+d+'/(?=[\\w$])','g'),(m,q)=>q+base+d+'/')
 if(!C.app)for(const f of fs.readdirSync(path.join(root,base)))if(/\.(webp|jpe?g|png|svg|mp4|webm|glb)$/i.test(f)&&src.includes(f))src=src.replace(new RegExp('(["\'`(\\s,])'+f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=["\'`)?\\s,])','g'),(m,q)=>q+base+f)
 // 3. 화면 구조 읽기
 const tree=parse(src),nodes=[...walk(tree)],T=texts(tree),edits=[],at=(s,e,...p)=>edits.push([s,e,p])
 const M={t:{},i:{},l:{},n:{},c:{},s:[],ask:[]},brand=C.brand||{},ctx=context()
 const tidy=(v,k)=>C.set&&Object.hasOwn(C.set,v)?C.set[v]:settle(v,brand)
 let nt=0,na=0,ni=0,nn=0
 // 화면 구역: 바깥쪽 section, header, footer 등
 const area=n=>/^(section|header|footer|nav|aside|dialog)$/.test(n.tag)||attr(n,'role')?.value==='dialog'
 const body=nodes.find(n=>n.tag==='body')||tree,zones=[]
 for(const n of nodes){if(!n.tag||!area(n)||C.zone===false)continue;let p=n.parent,out=true,inBody=body===tree;for(;p;p=p.parent){if(p.tag==='body')inBody=true;if(area(p)&&zones.includes(p)&&p.tag!=='header'){out=false;break}}if(out&&inBody)zones.push(n)}
 // 구역 표시 없이 div로만 묶인 칸(첫 화면 등)도 글자가 있으면 한 구역으로 본다.
 const wrap=n=>n===body||body===tree&&n.tag==='#root'||n.tag==='main'&&!zones.includes(n)||n.tag==='div'&&zones.some(z=>within(z,n))&&(n.parent===body||n.parent.tag==='main')
 if(C.zone!==false)for(const n of nodes)if(/^(div|article|form)$/.test(n.tag)&&n.parent&&wrap(n.parent)&&!zones.some(z=>within(z,n)||within(n,z))&&T.some(t=>within(t.node,n)))zones.push(n)
 function within(a,b){for(let p=a;p;p=p.parent)if(p===b)return true;return false}
 zones.sort((a,b)=>a.start-b.start)
 const zoneOf=n=>{let z=-1;for(let p=n;p;p=p.parent){const i=zones.indexOf(p);if(i>=0)z=i}return z}
 const headline=z=>{const t=T.filter(t=>within(t.node,z)),H=t.filter(t=>{for(let p=t.node;p&&p!==z;p=p.parent)if(/^h[1-6]$/.test(p.tag))return true}),h=H.find(t=>KO.test(t.value))||t.find(t=>KO.test(tidy(t.value))&&t.value.length<30&&!H.length)||H[0],v=attr(z,'aria-label')&&tidy(attr(z,'aria-label').value)||h&&tidy(h.value)||t.map(t=>tidy(t.value)).find(Boolean)||'';return v.replace(/\{shop(\|[^}]*)?\}/g,'상호').replace(/\{\w+\}/g,'').replace(/\n/g,' ').trim()}
 zones.forEach((z,i)=>{const idv=attr(z,'id')?.value||'',tag={header:'맨 위',footer:'맨 아래',nav:'메뉴',dialog:'열리는 창'}[z.tag]||(attr(z,'role')?.value==='dialog'?'열리는 창':'');const l=headline(z);M.s.push({id:idv,label:C.zones?.[idv||i]||[tag||(i<3&&/^(top|hero|home|main|intro)$/i.test(idv)?'첫 화면':''),cut(l,24)].filter(Boolean).join(' · ')||'구역 '+(i+1),lock:z.tag==='header'||z.tag==='nav'||z.tag==='footer'&&C.foot||tag==='열리는 창'||C.lock?.includes(idv)?true:undefined});at(z.start+1+z.tag.length,z.start+1+z.tag.length,` data-gps="${i}"`)})
 // 4. 글자
 const blank=new Set(),alive=new Set(),found=[]
 for(const t of T){
  let v=tidy(t.value);if(t.node.tag==='text'||inSvg(t.node))t.svg=true
  if(!wordy(v)&&!/\{/.test(v)){if(v!==t.value.trim()){at(t.start,t.end,'');blank.add(t.node)}else alive.add(t.node);continue}
  alive.add(t.node)
  if(C.skipText?.includes(t.value))continue
  if(t.full&&t.node.attrs.some(x=>/^data-(count|to|target|num)$/.test(x.name)&&/^\d+(\.\d+)?$/.test(x.value))){alive.add(t.node);continue} // 숫자가 올라가는 칸: 숫자 자리로만 고친다
  if(C.keep?.some(x=>t.value.includes(x))){at(t.start,t.end,v.replace(/[&<>]/g,c=>'&#'+c.charCodeAt(0)+';'));alive.add(t.node);continue} // 저작자 표시처럼 지우면 안 되는 문구
  const k='h'+ ++nt,z=zoneOf(t.node);M.t[k]={v,m:room(v),...(z>=0?{s:z}:{}),...(!t.full?{part:1}:{}),...(/\n/.test(v)?{lines:1}:{}),...(/^h[1-6]$/.test(t.node.tag)?{h:1}:{}),...(!/\p{L}/u.test(v)&&v.length<3?{tiny:1}:{})}
  at(t.start,t.end,{t:k,c:1,...(t.svg?{svg:1}:{})});found.push({k,type:'t',node:t.node,start:t.start,full:t.full,v})
  if(t.full&&/\p{L}{2}|\d{3}/u.test(t.value))for(const x of t.node.attrs)if(/^data-/.test(x.name)&&decode(x.value).trim()===t.value.trim())at(x.start,x.end,x.name+'="',{t:k},'"') // 스크립트가 다시 써 넣는 글자
 }
 // 글자가 모두 안내 문구였던 칸은 통째로 숨긴다.
 const gone=[],live=n=>{if(n.comment)return false;if(n.text!==undefined)return wordy(decode(n.text))&&!(blank.has(n.parent)&&!alive.has(n.parent)||[...edits].some(e=>e[0]<=n.start+n.text.length&&e[1]>=n.start&&e[1]>e[0]&&e[2][0]===''));if(/^(script|style|template)$/.test(n.tag))return false;if(MEDIA.test(n.tag))return true;const k=n.kids.filter(x=>!x.comment&&!(x.text!==undefined&&!x.text.trim()));if(!k.length)return !!(attr(n,'id')||attr(n,'class')||attr(n,'style'));return k.some(live)}
 const sweep=n=>{for(const k of n.kids||[]){if(!k.tag||/^(script|style|head|html|body|main)$/.test(k.tag)){if(k.kids)sweep(k);continue}if([...walk(k)].some(x=>x.tag&&blank.has(x))&&!live(k)){gone.push(k);continue}sweep(k)}}
 sweep(tree)
 // "이 페이지는 <b>예시</b>입니다"처럼 문장 가운데만 비는 안내는 토막이 남지 않게 문장째 숨긴다.
 for(const n of blank){let b=n;while(b.parent&&/^(b|strong|em|i|span|a|small|mark|u)$/.test(b.tag))b=b.parent;if(!b.tag||/^(#root|html|body|main|section|header|footer)$/.test(b.tag)||gone.some(g=>within(b,g)))continue
  const all=[...walk(b)].filter(x=>x.text!==undefined&&!x.comment).map(x=>decode(x.text)).join('');if(all.length<220&&/^\s*이 (페이지|사이트|화면)[은는]/.test(all)){for(let i=gone.length-1;i>=0;i--)if(within(gone[i],b))gone.splice(i,1);gone.push(b)}}
 for(const n of gone)at(n.start+1+n.tag.length,n.start+1+n.tag.length,' data-gp-gone')
 // 5. 속성: 설명 글, 사진, 전화, 단추 동작, 옵션 금액
 const hosts={img:new Set(),style:new Set(),script:new Set(),media:new Set()},host=(k,u)=>{const m=/^https:\/\/[^/"'\s]+/.exec(u);if(m)hosts[k].add(m[0])}
 const pics=[],on=[],pictures=new Map(),slots=[]
 for(const n of nodes){
  if(!n.tag||n.tag==='#root')continue
  for(const a of n.attrs){
   if(/^on[a-z]+$/.test(a.name)&&a.value){on.push(decode(a.value));const i=on.length-1,all=n.attrs.filter(x=>/^on[a-z]+$/.test(x.name));at(a.start,a.end,all[0]===a?`data-gp-on="${all.map((x,j)=>x.name.slice(2)+':'+(i+j)).join(' ')}"`:'')}
   else if(/^(alt|aria-label|aria-roledescription|placeholder|title)$/.test(a.name)&&n.tag!=='meta'&&wordy(a.value)){const old=decode(a.value),v=tidy(old),k='a'+ ++na;M.t[k]={v,m:room(v),a:a.name,...(zoneOf(n)>=0?{s:zoneOf(n)}:{})};at(a.start,a.end,a.name+'="',{t:k},'"')}
   else if(a.name==='href'&&/^tel:/.test(a.value))at(a.start,a.end,'href="',{tel:1},'"')
   else if(n.tag==='link'&&a.name==='href'&&/stylesheet/.test(attr(n,'rel')?.value||''))host('style',a.value)
   else if(n.tag==='script'&&a.name==='src')host('script',a.value)
   else if(/^data-(count|to|target|num)$/.test(a.name)&&/^\d+(\.\d+)?$/.test(a.value)){const k='m'+ ++nn,lab=label(n);M.n[k]={v:+a.value,label:lab||'숫자 '+nn,...(zoneOf(n)>=0?{s:zoneOf(n)}:{})};at(a.start,a.end,{nmark:k},a.name+'="',{n:k},'"');found.push({k,type:'n',node:n,start:a.start,v:+a.value,label:lab})}
   else if(/^(value|data-[a-z-]*(price|won|cost|fee|amount)[a-z-]*|data-p|data-v)$/.test(a.name)&&/^\d{4,7}$/.test(a.value)&&+a.value>=1000&&!/^(option)$/.test('')){const lab=label(n),k='m'+ ++nn;M.n[k]={v:+a.value,label:lab||'금액 '+nn,...(zoneOf(n)>=0?{s:zoneOf(n)}:{})};at(a.start,a.end,{nmark:k},a.name+'="',{n:k},'"');found.push({k,type:'n',node:n,start:a.start,v:+a.value,label:lab})}
  }
  const s=attr(n,'src'),ss=attr(n,'srcset')
  if(n.tag==='img'&&s&&s.value&&!/\.svg(\?|$)|^data:/.test(s.value)){const pic=n.parent.tag==='picture'?n.parent:null,k=C.same?.[s.value]||'i'+ ++ni;pics.push([n,s,k]);if(pic)pictures.set(pic,k);const alt=decode(attr(n,'alt')?.value||'');if(!M.i[k])M.i[k]={v:s.value,label:cut(settle(alt,brand).replace(/\{shop[^}]*\}/g,'상호'),40)||'사진 '+ni,...(zoneOf(n)>=0?{s:zoneOf(n)}:{})};host('img',s.value);found.push({k,type:'i',node:n,start:s.start,v:s.value});at(s.start,s.end,{mark:k},'src="',{i:k,d:s.value},'"');if(ss)at(ss.start,ss.end,{i:k,d:ss.value,full:'srcset'})}
 }
 for(const n of nodes)if(n.tag==='source'&&pictures.has(n.parent)){const ss=attr(n,'srcset');if(ss)at(ss.start,ss.end,'srcset="',{i:pictures.get(n.parent),d:ss.value},'"')}
 function label(n){const l=(()=>{for(let p=n;p;p=p.parent)if(p.tag==='label')return p})()||nodes.find(x=>x.tag==='label'&&attr(x,'for')?.value&&attr(x,'for').value===attr(n,'id')?.value)||(()=>{let p=n.parent;for(let i=0;i<3&&p.parent&&!T.some(t=>within(t.node,p)&&KO.test(t.value));i++)p=p.parent;return p})();const t=T.filter(t=>within(t.node,l)&&t.node!==n).map(t=>tidy(t.value)).join(' ').replace(/\{\w+\}/g,'').trim();return cut(t,34)}
 // 인라인 스타일과 <style>의 배경 사진
 const cssPics=(text,from,z)=>{for(const m of text.matchAll(/url\((["']?|&quot;)([^"')]+\.(?:webp|jpe?g|png|avif)(?:\?[^"')]*)?|https:\/\/images\.unsplash\.com\/[^"')]+)\1\)/gi)){const st=from+m.index+m[0].indexOf(m[2]),k='i'+ ++ni;M.i[k]={v:decode(m[2]),label:'배경 사진 '+ni,css:1,...(z>=0?{s:z}:{})};host('img',m[2]);at(st,st+m[2].length,{i:k,d:m[2],css:1})}}
 for(const n of nodes){if(!n.tag)continue;const st=attr(n,'style');if(st&&/url\(/.test(st.value))cssPics(src.slice(st.vs,st.ve),st.vs,zoneOf(n))}
 // 색
 for(const n of nodes)if(n.tag==='style'&&n.raw){
  cssPics(n.raw,n.open,-1);for(const m of n.raw.matchAll(/@import\s+(?:url\()?["']?(https:[^"')]+)/g))host('style',m[1])
  for(const r of n.raw.matchAll(/:root\s*\{([^}]*)\}/g))for(const m of r[1].matchAll(/(--[\w-]+)\s*:\s*(#(?:[0-9a-f]{3}|[0-9a-f]{6}))(?=\s*[;}]|\s*$)/gi)){const pos=n.open+r.index+r[0].indexOf(r[1])+m.index+m[0].lastIndexOf(m[2]),key=m[1];const hex=m[2].length===4?'#'+[...m[2].slice(1)].map(x=>x+x).join(''):m[2].toLowerCase();if(M.c[key])continue;M.c[key]={v:hex,label:C.colors?.[key]||colorName(key)||null};at(pos,pos+m[2].length,{c:key})}
 }
 // 색 이름표(:root)가 없는 견본은 가장 많이 쓴 또렷한 색 하나를 포인트색으로 삼는다.
 if(!Object.keys(M.c).length){const n={};for(const s of nodes)if(s.tag==='style'&&s.raw)for(const m of s.raw.matchAll(/#[0-9a-f]{6}\b/gi)){const h=m[0].toLowerCase(),c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),S=Math.max(...c)-Math.min(...c);if(S>90)n[h]=(n[h]||0)+1}
  const top=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]>3){M.c['_main']={v:top[0],label:'포인트'};for(const s of nodes)if(s.tag==='style'&&s.raw)for(const m of s.raw.matchAll(new RegExp(top[0],'gi')))at(s.open+m.index,s.open+m.index+7,{c:'_main'})}}
 for(const c of Object.values(M.c))c.label??=hue(c.v);const seen={};for(const c of Object.values(M.c)){seen[c.label]=(seen[c.label]||0)+1;if(seen[c.label]>1)c.label+=' '+seen[c.label]}
 // 6. 스크립트
 const addJs=o=>register(M,C,o,tidy,host,hosts)
 for(const n of nodes)if(n.tag==='script'&&!attr(n,'src')&&n.raw?.trim()){
  const type=attr(n,'type')?.value||'';if(/json/.test(type)){at(n.start,n.end,'');continue}if(type==='importmap')continue
  const o=transform(n.raw,{module:type==='module',fix:C.fix||[],drop:C.drop||[],force:C.force||[],ctx});addJs(o);at(n.open,n.close,hush(o.code,M))
 }
 for(const n of nodes)if(n.tag==='script')at(n.start+7,n.start+7,{nonce:1})
 // 되풀이되는 카드, 표 줄, 질문과 답을 목록으로 묶는다. 스크립트 목록과 같은 내용이면 하나로 합친다.
 group({M,C,nodes,found:found.sort((a,b)=>a.start-b.start),gone,zones,zoneOf,at,src,body,attr,walk})
 // 7. 머리말 비우고 공용 자리 넣기
 for(const n of nodes)if(n.tag==='title'||n.tag==='meta'&&!/^(viewport|color-scheme|format-detection)$/.test(attr(n,'name')?.value||'')||n.tag==='link'&&/canonical|icon|manifest/.test(attr(n,'rel')?.value||''))at(n.start,n.end,'')
 const head=nodes.find(n=>n.tag==='head'),html=nodes.find(n=>n.tag==='html'),first=head?head.open:html?html.open:(/<!doctype[^>]*>/i.exec(src)?.[0].length||0);at(first,first,{head:1})
 const end=src.toLowerCase().lastIndexOf('</body>');at(end<0?src.length:end,end<0?src.length:end,{foot:1})
 if(on.length)at(first,first,'<script',{nonce:1},'>$gp.on=['+on.map(x=>'function(event){'+x+'}').join(',')+']</script>')
 // 8. 조각으로 나누기
 const inside=(e)=>gone.some(g=>e[0]>g.start+g.tag.length+1&&e[1]<g.end)
 edits.sort((a,b)=>a[0]-b[0]||(a[1]-a[0])-(b[1]-b[0]));const parts=[];let pos=0
 for(const [s,e,p] of edits){need(s>=pos,'편집 자리가 겹칩니다: '+src.slice(s-30,s+50).replace(/\n/g,' '));parts.push(src.slice(pos,s),...p);pos=e}
 parts.push(src.slice(pos));const out=[];for(const p of parts){if(p==='')continue;if(typeof p==='string'&&typeof out.at(-1)==='string')out[out.length-1]+=p;else out.push(p)}
 // 숨긴 칸 안의 글자는 편집 목록에서 뺀다.
 for(const e of edits)if(inside(e))for(const p of e[2])if(p.t)M.t[p.t].off=1
 for(const k of C.off||[])if(M.t[k])M.t[k].off=1
 for(const [k,L] of Object.entries(C.extra||{}))M.l[k]={kind:'s',rows:[],max:200,...L}
 for(const [k,c] of Object.entries(C.lists||{}))if(c&&M.l[k]?.kind==='g'||c&&c.cols&&M.l[k]?.g)for(const x of ['label','fix','max','min','fact','hint','main'])if(c[x]!==undefined)M.l[k][x]=c[x]
 for(const [k,c] of Object.entries(C.lists||{})){need(c===false||M.l[k],'목록이 없습니다: '+k);if(c&&M.l[k].g)M.l[k].f=label2(M.l[k].f,c);if(c===false)delete M.l[k]}
 const off=(C.hide||[]).map(x=>{const i=M.s.findIndex(s=>s.id===x||s.label===x);need(i>=0,'숨길 구역이 없습니다: '+x);return i})
 for(const [k,c] of Object.entries(C.lists||{}))if(c?.mustIn&&M.l[k]){const i=M.s.findIndex(s=>s.id===c.mustIn);need(i>=0,'구역이 없습니다: '+c.mustIn);M.l[k].mz=i}
 // 스크립트가 다른 글자로 덮어쓰는 자리는 고쳐도 보이지 않으므로 편집 칸을 만들지 않는다. (trace.py 가 찾아 둔다)
 for(const s of Object.values(M.t))if(!s.j&&!s.a&&!s.g&&C.dead?.includes(s.v))s.off=1
 const tf=path.join(root,'originals/trace',id+'.json');if(fs.existsSync(tf)){const dead=new Set(JSON.parse(fs.readFileSync(tf,'utf8')).dead.filter(x=>!C.live?.includes(x)));for(const s of Object.values(M.t))if(!s.j&&!s.a&&!s.g&&dead.has(s.v))s.off=1}
 // 값이 업체 정보 하나뿐인 자리는 업체 정보에서 고친다.
 const pkg={id,title:C.title,category:C.category,group:C.group,summary:C.summary||'',info:brand,words:C.words||[],hosts:Object.fromEntries(Object.entries(hosts).map(([k,v])=>[k,[...v]])),law:C.law!==false,...(C.foot?{foot:C.foot}:{}),...(off.length?{off}:{}),...(C.css?{css:C.css}:{}),...(C.pad?{pad:C.pad}:{}),...(C.d3?{d3:C.d3}:{}),...(C.reads?{reads:1}:{}),...(C.schema?{schema:C.schema}:{}),...M,parts:out}
 pkg.version=createHash('sha256').update(JSON.stringify(pkg)).digest('hex').slice(0,12);pkg.source=createHash('sha256').update(src).digest('hex').slice(0,16)
 return pkg
}
const label2=(f,cfg)=>f.map(([k,l,s])=>{const c=cfg.cols?.[k],o=typeof c==='string'?{label:c}:c||{};const sh={...s};if(c===false)sh.t='id';if(o.t)sh.t=o.t;for(const x of ['base','ext','ref','hint','unit','fact','max','lo','hi','n','made','opts','need','bad'])if(o[x]!==undefined)sh[x]=o[x];if(sh.f)sh.f=label2(sh.f,o);return [k,o.label||l||labelOf(k)||(typeof k==='number'?null:String(k)),sh]})
// 스크립트에서 찾은 자리를 목록에 올린다.
export function register(M,C,o,tidy,host,hosts){for(const [k,v] of Object.entries(o.text)){const l=/^\s*/.exec(v)[0],r=v.trim()?/\s*$/.exec(v)[0]:'',t=tidy(v.trim()),ask=ASK.test(v)&&!C.noask?.some(x=>v.includes(x));if(ask)M.ask.push(k);M.t[k]={v:t,o:v,m:room(t),j:1,...(t?{...(l?{l}:{}),...(r?{r}:{})}:{blank:1}),...(C.names?.[o.labels?.[k]]||FIELD[o.labels?.[k]]?{n:C.names?.[o.labels[k]]||FIELD[o.labels[k]]}:{})}}
  for(const [k,v] of Object.entries(o.colors||{}))M.c[k]={v,label:/Soft/.test(k)?'옅은 포인트':'포인트',j:1}
  for(const [k,v] of Object.entries(o.nums))M.n[k]={v,label:C.nums?.[k]||'계산 금액',j:1}
  for(const [k,v] of Object.entries(o.pics)){M.i[k]={v,label:FIELD[o.labels?.[k]]||'움직이는 화면 사진 '+k.replace(/\D/g,''),j:1};host('img',v)}
  for(const [k,L] of Object.entries(o.lists)){const cfg=C.lists?.[k]||{};if(cfg===false)continue;const s=row(L.rows);for(const [c,x] of Object.entries(cfg.plus||{}))s.f.push([c,x.label,x]);s.f=label2(s.f,cfg);const plain=toRows(L.rows,s,tidy);if(L.keys)plain.rows.forEach((r,i)=>r.$key=L.keys[i]);M.l[k]={label:cfg.label||k,kind:L.keys?'m':s.kind,f:s.f,rows:plain.rows,...(plain.changed?{changed:1}:{}),...(L.fix||cfg.fix?{fix:1}:{}),...(cfg.pic?{pic:cfg.pic}:{}),...(cfg.fact?{fact:cfg.fact}:{}),...(cfg.main!==undefined?{main:cfg.main}:{}),...(cfg.hint?{hint:cfg.hint}:{}),...(cfg.laptop?{laptop:1}:{}),...(cfg.nails?{nails:cfg.nails}:{}),...(cfg.add?{add:cfg.add}:{}),...(cfg.min?{min:cfg.min}:{}),max:cfg.max||Math.max(30,L.rows.length),...(cfg.s!==undefined?{s:cfg.s}:{})};for(const u of JSON.stringify(L.rows).matchAll(/https:\/\/[^/"\\]+/g))hosts.img.add(u[0])}}
// 원본 줄 → 편집용 줄. {$:원래 순서, 칸:값}
function toRows(rows,s,tidy){
 let changed=false;const T=v=>{const x=tidy(v);if(x!==v)changed=true;return x}
 const cell=(v,sh)=>{if(v===undefined||v===null||typeof v==='symbol'||sh.t==='id')return undefined;if(sh.t==='img'&&typeof v!=='string')return undefined;if(sh.t==='text')return T(v);if(sh.t==='strs')return v.map(T);if(sh.t==='rows')return v.map((r,i)=>one(r,sh,i));if(sh.t==='tuple'||sh.t==='obj')return one(v,sh);return v}
 const one=(r,sh,i)=>{const o=i===undefined?{}:{$:i};for(const [k,,x] of sh.f){const v=typeof r==='string'||typeof r==='number'?r:r[k];const c=cell(v,x);if(c!==undefined)o[k]=c}return o}
 return {rows:rows.map((r,i)=>one(r,s,i)),changed}
}
