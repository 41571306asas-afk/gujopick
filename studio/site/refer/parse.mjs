// 공개 HTML과 CSS를 읽어 요소마다 계산된 모양을 구한다. 외부 의존성 없이, 스크립트는 실행하지 않는다.
const VOID=new Set('area base br col embed hr img input link meta param source track wbr'.split(' ')),RAW=new Set('script style textarea title noscript xmp iframe svg'.split(' '))
const SHUT={li:['li'],dt:['dt','dd'],dd:['dt','dd'],tr:['tr','td','th'],td:['td','th'],th:['td','th'],option:['option'],p:['p'],thead:['tr','td','th'],tbody:['thead','tr','td','th']},INP=new Set('div ul ol dl table section article header footer nav form h1 h2 h3 h4 h5 h6 p main aside figure blockquote'.split(' '))
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',nbsp:' ',middot:'·',copy:'©',hellip:'…',raquo:'»',laquo:'«',rarr:'→',bull:'•'}
const text=s=>s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(m,k)=>k[0]==='#'?String.fromCodePoint(Math.min(0x10ffff,parseInt(k[1]==='x'||k[1]==='X'?k.slice(2):k.slice(1),/x/i.test(k[1])?16:10)||32)):ENT[k.toLowerCase()]??m)
export function parseHtml(html,{max=9000}={}){
 const root={tag:'#root',attrs:{},cls:new Set(),kids:[],up:null},scripts=[],styles=[],links=[];let at=root,i=0,n=0
 const add=(tag,attrs)=>{const el={tag,attrs,id:attrs.id||'',cls:new Set((attrs.class||'').split(/\s+/).filter(Boolean)),kids:[],up:at,i:at.kids.filter(k=>k.tag).length};at.kids.push(el);n++;return el}
 const close=t=>{let x=at;while(x.up&&x.tag!==t)x=x.up;if(x.tag===t&&x.up)at=x.up}
 while(i<html.length&&n<max){
  const lt=html.indexOf('<',i);if(lt<0){at.kids.push({text:text(html.slice(i)),up:at});break}
  if(lt>i){const s=text(html.slice(i,lt));if(s.trim())at.kids.push({text:s,up:at})}
  if(html.startsWith('<!--',lt)){const e=html.indexOf('-->',lt+4);i=e<0?html.length:e+3;continue}
  if(html[lt+1]==='!'||html[lt+1]==='?'){const e=html.indexOf('>',lt);i=e<0?html.length:e+1;continue}
  if(html[lt+1]==='/'){const m=/^<\/([a-z0-9-]+)[^>]*>/i.exec(html.slice(lt,lt+200));if(!m){i=lt+2;continue}close(m[1].toLowerCase());i=lt+m[0].length;continue}
  const m=/^<([a-z][a-z0-9:-]*)((?:\s+|\/(?!>))(?:[^"'>]|"[^"]*"|'[^']*')*)?>/i.exec(html.slice(lt,lt+20000));if(!m){at.kids.push({text:'<',up:at});i=lt+1;continue}
  const tag=m[1].toLowerCase(),attrs={};for(const a of (m[2]||'').matchAll(/([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)){const k=a[1].toLowerCase();if(!(k in attrs))attrs[k]=text(a[2]??a[3]??a[4]??'')}
  i=lt+m[0].length
  if(SHUT[tag]){let x=at;while(x.up&&!/^(ul|ol|dl|table|select|div|section)$/.test(x.tag)){if(SHUT[tag].includes(x.tag)){at=x.up;break}x=x.up}}
  if(INP.has(tag)&&at.tag==='p')at=at.up
  if(tag==='html'||tag==='body'||tag==='head'){let x=find(root,tag);if(x){Object.assign(x.attrs,{...attrs,...x.attrs});at=x;continue}}
  if(RAW.has(tag)&&!/\/>$/.test(m[0])){
   const e=html.toLowerCase().indexOf('</'+tag,i),body=html.slice(i,e<0?html.length:e);i=e<0?html.length:html.indexOf('>',e)+1
   if(tag==='script')scripts.push({src:attrs.src||'',code:body.slice(0,200000)});else if(tag==='style')styles.push({css:body,media:attrs.media||''});else{const el=add(tag,attrs);if(tag==='noscript')el.code=body.slice(0,4000);else if(tag==='title')el.kids.push({text:text(body),up:el})}
   continue
  }
  const el=add(tag,attrs);if(tag==='link'&&/stylesheet/i.test(attrs.rel||'')&&attrs.href&&!/print/i.test(attrs.media||''))links.push({href:attrs.href,media:attrs.media||'',at:styles.length+links.length}),styles.push({href:attrs.href,media:attrs.media||''})
  if(!VOID.has(tag)&&!/\/>$/.test(m[0]))at=el
 }
 return {root,body:find(root,'body')||root,head:find(root,'head'),scripts,styles}
}
export function find(n,tag){for(const k of n.kids||[]){if(!k.tag)continue;if(k.tag===tag)return k;const x=find(k,tag);if(x)return x}return null}
export function walk(n,fn){for(const k of n.kids||[])if(k.tag){if(fn(k)===false)continue;walk(k,fn)}}
export const says=n=>n.text!==undefined&&!n.tag?n.text:(n.kids||[]).map(says).join(' ').replace(/\s+/g,' ')
// ---- CSS
export function parseCss(css,base,out={rules:[],imports:[]},media=''){
 css=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/<!--|-->/g,'');let i=0
 const block=()=>{let d=0;for(let j=i;j<css.length;j++){const c=css[j];if(c==='"'||c==="'"){j=css.indexOf(c,j+1);if(j<0)return css.length;continue}if(c==='{')d++;else if(c==='}'&&--d===0)return j}return css.length}
 while(i<css.length&&out.rules.length<30000){
  const m=/[{;}]/g;m.lastIndex=i;let k=m.exec(css);if(!k)break;const pre=css.slice(i,k.index).trim()
  if(k[0]==='}'){i=k.index+1;continue}
  if(k[0]===';'){const im=/^@import\s+(?:url\()?["']?([^"')\s]+)["']?\)?\s*(.*)$/i.exec(pre);if(im&&!/print/.test(im[2])){try{out.imports.push({url:new URL(im[1],base).href,media:[media,im[2]].filter(Boolean).join(' and ')})}catch{}}i=k.index+1;continue}
  i=k.index;const e=block(),body=css.slice(i+1,e);i=e+1
  if(pre[0]==='@'){if(/^@media/i.test(pre))parseCss(body,base,out,[media,pre.slice(6).trim()].filter(Boolean).join(' and '));else if(/^@(supports|layer|container)/i.test(pre))parseCss(body,base,out,media);else if(/^@(-webkit-)?keyframes/i.test(pre)){out.keys=(out.keys||0)+1;(out.kf??=[]).push({name:pre.split(/\s+/)[1],x:/translate(3d|X)?\(\s*-?[\d.]+(px|%|vw)/i.test(body)&&!/translateY/i.test(body)||/margin-left|left\s*:/i.test(body)})}continue}
  const d=decls(body);if(d.length)out.rules.push({sel:pre,d,media,o:out.rules.length})
 }
 return out
}
const KEEP=/^(--[\w-]+|display|flex(-direction|-wrap|-basis|-grow)?|justify-content|align-items|align-self|grid-template-columns|gap|column-gap|grid-gap|grid-column-gap|(min-|max-)?(width|height)|margin(-left|-right|-top|-bottom)?|padding(-left|-right|-top|-bottom)?|background(-color|-image|-attachment|-size)?|color|font(-size|-weight|-family)?|letter-spacing|line-height|text-align|text-transform|border(-radius|-top-left-radius|-color|-width|-style|-top|-bottom|-left|-right)?|box-shadow|position|top|bottom|left|right|inset|z-index|object-fit|aspect-ratio|float|opacity|visibility|animation(-name|-duration|-iteration-count)?|transition|transform|rotate|order|overflow(-x)?|column-count|columns|margin-inline|padding-inline|padding-block)$/
export function decls(s){const out=[];for(const p of s.split(/;(?![^(]*\))/)){const c=p.indexOf(':');if(c<1)continue;const k=p.slice(0,c).trim().toLowerCase();if(!KEEP.test(k))continue;let v=p.slice(c+1).trim(),imp=/!\s*important$/i.test(v);if(imp)v=v.replace(/!\s*important$/i,'').trim();if(v)out.push([k,v,imp])}return out}
export function mediaOk(q,w,print=false){
 if(!q)return true
 return q.toLowerCase().split(',').some(one=>{
  if(/\bprint\b/.test(one)||/^\s*not\b/.test(one))return print
  const min=/min-width\s*:\s*([\d.]+)(px|em|rem)/g,max=/max-width\s*:\s*([\d.]+)(px|em|rem)/g,px=(n,u)=>+n*(u==='px'?1:16);let m;while(m=min.exec(one))if(w<px(m[1],m[2]))return false;while(m=max.exec(one))if(w>px(m[1],m[2]))return false
  const r=/\(\s*width\s*(>=|<=|>|<)\s*([\d.]+)(px|em|rem)/g;while(m=r.exec(one)){const v=px(m[2],m[3]);if(m[1][0]==='>'?w<v:w>v)return false}
  if(/orientation\s*:\s*landscape/.test(one)&&w<700||/orientation\s*:\s*portrait/.test(one)&&w>1000||/prefers-(color-scheme:\s*dark|reduced-motion)|hover\s*:\s*none/.test(one)&&(w>700||/dark|reduced/.test(one)))return false
  return true})
}
// ---- 선택자
function compile(sel){
 if(/::|:(before|after)\b|:(hover|focus|active|visited|checked|disabled|target|placeholder|focus-within|focus-visible|lang|selection)/i.test(sel))return null
 const parts=[];let s=sel.trim(),comb=' ';const re=/^(?:([a-z][\w-]*|\*)|#([\w-]+)|\.((?:[\w-]|\\.)+)|\[([\w-]+)\s*(?:([~|^$*]?=)\s*["']?([^"'\]]*)["']?)?\]|:(root|first-child|last-child|only-child|first-of-type|nth-child|not|is|where|has|empty|last-of-type|nth-of-type)(?:\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\))?)/i
 let cur={t:'',id:'',c:[],a:[],p:[],comb:' '},any=false,spec=0
 while(s){
  const m=re.exec(s);if(m){any=true;s=s.slice(m[0].length);if(m[1]){if(m[1]!=='*'){cur.t=m[1].toLowerCase();spec+=1}}else if(m[2]){cur.id=m[2];spec+=10000}else if(m[3]){cur.c.push(m[3].replace(/\\/g,''));spec+=100}else if(m[4]){cur.a.push([m[4].toLowerCase(),m[5],m[6]]);spec+=100}else if(m[7]){const k=m[7].toLowerCase();if(/^(not|is|where|has)$/.test(k)){const L=split(m[8]||'').map(x=>({up:/^\s*[>+~]/.exec(x)?.[0].trim()||'',c:compile(x.replace(/^\s*[>+~]\s*/,''))})).filter(x=>x.c);if(!L.length&&k!=='not')return null;cur.p.push([k,L]);if(k!=='where')spec+=Math.max(0,...L.map(x=>x.c.spec))}else{cur.p.push([k,m[8]]);spec+=100}}continue}
  const c=/^\s*([>+~])\s*|^\s+/.exec(s);if(!c||!any)return null;parts.push(cur);comb=c[1]||' ';cur={t:'',id:'',c:[],a:[],p:[],comb};any=false;s=s.slice(c[0].length)
 }
 if(!any)return null;parts.push(cur);return {parts,spec}
}
const nth=(v,i)=>{v=String(v||'').trim();if(v==='odd')return i%2===0;if(v==='even')return i%2===1;const m=/^([+-]?\d*)n\s*([+-]\s*\d+)?$/.exec(v);if(m){const a=m[1]===''||m[1]==='+'?1:m[1]==='-'?-1:+m[1],b=+(m[2]||'0').replace(/\s/g,''),k=i+1-b;return a?k/a>=0&&k%a===0:k===0}return +v===i+1}
const sibs=e=>e.up?e.up.kids.filter(k=>k.tag):[e]
function simple(e,p){
 if(p.t&&p.t!==e.tag||p.id&&p.id!==e.id)return false;for(const c of p.c)if(!e.cls.has(c))return false
 for(const [k,op,v] of p.a){const x=e.attrs[k];if(x===undefined)return false;if(op==='='&&x!==v||op==='^='&&!x.startsWith(v)||op==='$='&&!x.endsWith(v)||op==='*='&&!x.includes(v)||op==='~='&&!x.split(/\s+/).includes(v))return false}
 for(const [k,v] of p.p){
  if(k==='root'){if(e.tag!=='html')return false}else if(k==='first-child'){if(e.i)return false}else if(k==='last-child'){if(e.i!==sibs(e).length-1)return false}else if(k==='only-child'){if(sibs(e).length!==1)return false}else if(k==='nth-child'){if(!nth(v,e.i))return false}
  else if(k==='first-of-type'||k==='nth-of-type'||k==='last-of-type'){const s=sibs(e).filter(x=>x.tag===e.tag),j=s.indexOf(e);if(k==='first-of-type'?j:k==='last-of-type'?j!==s.length-1:!nth(v,j))return false}
  else if(k==='empty'){if(e.kids.length)return false}else if(k==='has'){if(!v.some(x=>holds(e,x)))return false}else if(k==='not'||k==='is'||k==='where'){const hit=v.some(x=>match(e,x.c.parts));if(k==='not'?hit:!hit)return false}
 }
 return true
}
// :has() — 안에 그런 요소가 있는지. 같은 물음이 되풀이되므로 요소마다 답을 적어 둔다.
const HAD=new WeakMap()
function holds(e,x){
 let m=HAD.get(e);if(!m)HAD.set(e,m=new Map());if(m.has(x))return m.get(x);let r=false
 if(x.up==='+'||x.up==='~'){const s=sibs(e);r=s.slice(e.i+1,x.up==='+'?e.i+2:undefined).some(k=>match(k,x.c.parts))}
 else if(x.up==='>')r=e.kids.some(k=>k.tag&&match(k,x.c.parts))
 else walk(e,k=>{if(r)return false;if(match(k,x.c.parts))r=true});m.set(x,r);return r
}
function match(e,parts,i=parts.length-1){
 if(!simple(e,parts[i]))return false;if(!i)return true;const c=parts[i].comb
 if(c==='>')return !!e.up?.tag&&match(e.up,parts,i-1);if(c===' '){for(let x=e.up;x&&x.tag;x=x.up)if(match(x,parts,i-1))return true;return false}
 const s=sibs(e);if(c==='+')return e.i>0&&match(s[e.i-1],parts,i-1);for(let j=e.i-1;j>=0;j--)if(match(s[j],parts,i-1))return true;return false
}
// ---- 화면 너비별로 적용되는 값
const INHERIT=new Set('color font-size font-weight font-family letter-spacing line-height text-align visibility text-transform'.split(' '))
const UA={h1:[['font-size','2em'],['font-weight','700']],h2:[['font-size','1.5em'],['font-weight','700']],h3:[['font-size','1.17em'],['font-weight','700']],b:[['font-weight','700']],strong:[['font-weight','700']],th:[['font-weight','700'],['text-align','center']],center:[['text-align','center']],small:[['font-size','.83em']]}
const BLOCK=new Set('div p ul ol dl dt dd section article header footer nav main aside form h1 h2 h3 h4 h5 h6 table figure figcaption blockquote body html fieldset details summary address center hr pre'.split(' ')),GONE=new Set('script style link meta title head template noscript base'.split(' '))
export function cascade(doc,sheets,w){
 const H={id:new Map(),c:new Map(),t:new Map(),any:[]};let order=0;const put=(m,k,r)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(r)}
 for(const s of sheets){if(!mediaOk(s.media,w))continue;for(const r of s.rules){if(!mediaOk(r.media,w))continue;for(const raw of split(r.sel)){const pe=/::?(before|after)\s*$/i.exec(raw),one=pe?raw.slice(0,pe.index)||'*':raw;if(pe&&!r.d.some(d=>/^background/.test(d[0])||d[0]==='inset'))continue;const c=compile(one);if(!c)continue;const x={...c,d:r.d,o:order++,...(pe?{pe:pe[1].toLowerCase()}:{})},l=c.parts.at(-1);if(l.id)put(H.id,l.id,x);else if(l.c[0])put(H.c,l.c[0],x);else if(l.t)put(H.t,l.t,x);else H.any.push(x)}}}
 const vw=w,vh=w>700?900:800;let vars0={}
 const go=(e,P,vars)=>{
  const hit=[];const take=l=>{if(l)for(const r of l)if(match(e,r.parts))hit.push(r)};if(e.id)take(H.id.get(e.id));for(const c of e.cls)take(H.c.get(c));take(H.t.get(e.tag));take(H.any)
  hit.sort((a,b)=>a.spec-b.spec||a.o-b.o);const s={},imp={},ps={};for(const [k,v] of UA[e.tag]||[])s[k]=v
  if(e.attrs.width&&/^(img|table|td|th|iframe)$/.test(e.tag))s.width=/%$/.test(e.attrs.width)?e.attrs.width:parseFloat(e.attrs.width)+'px';if(e.attrs.bgcolor)s['background-color']=e.attrs.bgcolor;if(e.attrs.align==='center')s['text-align']='center'
  for(const r of hit)for(const [k,v,i] of r.d)if(r.pe)(ps[r.pe]??={})[k]=v;else if(i)imp[k]=v;else s[k]=v;if(e.attrs.style)for(const [k,v,i] of decls(e.attrs.style))if(i)imp[k]=v;else s[k]=v;Object.assign(s,imp)
  let V=vars;for(const k in s)if(k.startsWith('--')){if(V===vars)V={...vars};V[k]=s[k]}
  const sub=(v,d=0)=>d>6||!/var\(/.test(v)?v:sub(v.replace(/var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/g,(_,k,f)=>V[k]??f??''),d+1)
  const c={};for(const k in s)if(!k.startsWith('--'))c[k]=sub(s[k]).trim();for(const n in ps)for(const k in ps[n])ps[n][k]=sub(ps[n][k]).trim()
  if(c.font){const m=/([\d.]+(?:px|em|rem|%|vw))(?:\s*\/\s*[\w.%]+)?\s+(.+)$/.exec(c.font);if(m){c['font-size']??=m[1];c['font-family']??=m[2]}const b=/\b(bold|[1-9]00)\b/.exec(c.font);if(b)c['font-weight']??=b[1]}
  const pf=P?.fs||16,fs=len(c['font-size']||'',{em:pf,rem:e.tag==='html'?16:REM,vw,vh,pct:pf})??KW[c['font-size']]??pf
  if(e.tag==='html')REM=c['font-size']?/%$/.test(c['font-size'])?parseFloat(c['font-size'])*.16:fs:16
  const S={...(P?Object.fromEntries([...INHERIT].map(k=>[k,P.s[k]]).filter(x=>x[1]!==undefined)):{}),...Object.fromEntries(Object.entries(c).filter(([,v])=>v!=='inherit'))}
  for(const k in S)if(/^(initial|unset|revert)$/.test(S[k]))delete S[k]
  const L=(v,W)=>len(v,{em:fs,rem:REM,vw,vh,pct:W})
  let d=S.display||(GONE.has(e.tag)?'none':BLOCK.has(e.tag)?'block':e.tag==='li'?'list-item':e.tag==='img'?'inline-block':e.tag==='td'||e.tag==='th'?'table-cell':'inline');if('hidden' in e.attrs)d='none'
  const x={s:S,ps,fs,fw:/bold/.test(S['font-weight'])?700:+S['font-weight']||400,d,hide:d==='none'||S.visibility==='hidden',L,P};x.off=x.hide||!!P?.off
  e[w>700?'pc':'m']=x;const PW=P?.w??vw,mw=L(S['max-width'],PW),wd=L(S.width,PW),pos=S.position||'static'
  const pad=box(S,'padding',x,PW),mar=box(S,'margin',x,PW);let W=wd??PW-(mar[1]||0)-(mar[3]||0);if(mw!==undefined)W=Math.min(W,mw);x.box=Math.max(0,W);x.w=Math.max(0,W-pad[1]-pad[3]);x.pad=pad;x.pos=pos;x.h=L(S.height,undefined)??L(S['min-height'],undefined)
  // 가로로 늘어놓는 칸이면 자식의 기준 너비를 나눈다
  const kids=e.kids.filter(k=>k.tag);x.n=columns(e,x,kids);for(const k of kids)go(k,{...x,w:x.w},V)
  if(e.tag==='html')vars0=V
 }
 let REM=16;for(const k of doc.root.kids)if(k.tag)go(k,null,{});return vars0
}
const KW={small:13,medium:16,large:18,'x-large':24,'xx-large':32,smaller:13,larger:19}
function columns(e,x,kids){
 const s=x.s,g=x.L(s.gap||s['grid-gap']||s['column-gap'],x.w)||0;if(/grid/.test(x.d)){const t=s['grid-template-columns'];if(!t||t==='none')return 1
  const r=/repeat\(\s*(auto-fi[lt]|\d+)\s*,\s*((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/.exec(t);if(r){const each=r[2].trim().split(/\s+(?![^(]*\))/).length;if(/\d/.test(r[1]))return +r[1]*each+(t.replace(r[0],'').trim()?t.replace(r[0],'').trim().split(/\s+(?![^(]*\))/).length:0);const m=/minmax\(\s*(.+?)\s*,/.exec(r[2]),q=x.L(m?.[1]?.replace(/^min\((.+),.*$/,'$1')||r[2],x.w)||240;return Math.max(1,Math.floor((x.w+g)/(q+g)))}
  return t.trim().split(/\s+(?![^(]*\))/).length}
 if(/flex/.test(x.d))return /column/.test(s['flex-direction']||'')?1:-1;return 0 // -1: 자식 너비로 나중에 센다
}
export function box(s,k,x,W){const v=[0,0,0,0],L=t=>/auto/.test(t)?0:x.L(t,W)||0,a=s[k];if(a){const p=a.split(/\s+(?![^(]*\))/).map(L);v[0]=p[0];v[1]=p[1]??p[0];v[2]=p[2]??p[0];v[3]=p[3]??p[1]??p[0]}['top','right','bottom','left'].forEach((n,i)=>{if(s[k+'-'+n]!==undefined)v[i]=L(s[k+'-'+n])});if(s[k+'-block']!==undefined){const p=s[k+'-block'].split(/\s+/).map(L);v[0]=p[0];v[2]=p[1]??p[0]}if(s[k+'-inline']!==undefined){const p=s[k+'-inline'].split(/\s+/).map(L);v[3]=p[0];v[1]=p[1]??p[0]}return v}
// 길이를 px로. 모르는 값은 undefined
export function len(v,c){
 if(v===undefined||v===null)return undefined;v=String(v).trim().toLowerCase();if(v==='0')return 0
 const m=/^([+-]?[\d.]+)(px|rem|em|%|vw|vh|svh|dvh|lvh|pt|ch)$/.exec(v);if(m){const n=+m[1];switch(m[2]){case 'px':return n;case 'pt':return n*1.333;case 'rem':return n*(c.rem||16);case 'em':return n*c.em;case 'ch':return n*c.em*.5;case '%':return c.pct===undefined?undefined:n*c.pct/100;case 'vw':return n*c.vw/100;default:return n*c.vh/100}}
 const f=/^(calc|min|max|clamp)\((.*)\)$/s.exec(v);if(!f)return undefined
 if(f[1]!=='calc'){const p=split(f[2]).map(x=>len(/[+*/]|\s-\s/.test(x)&&!/^(calc|min|max|clamp)\(/.test(x.trim())?'calc('+x+')':x,c));if(p.some(x=>x===undefined))return p.find(x=>x!==undefined);return f[1]==='min'?Math.min(...p):f[1]==='max'?Math.max(...p):Math.min(Math.max(p[0],p[1]),p[2]??p[1])}
 const t=[];let bad=false;f[2].replace(/((?:calc|min|max|clamp)\((?:[^()]|\([^()]*\))*\))|([\d.]+(?:px|rem|em|%|vw|vh|svh|dvh|lvh|pt|ch)?)|([()+*/-])/g,(_,a,b,o)=>{if(o)t.push(o);else{const n=/^[\d.]+$/.test(b||'')?+b:len(a||b,c);if(n===undefined)bad=true;t.push(n)}});if(bad||!t.length)return undefined
 let i=0;const prim=()=>{const x=t[i++];if(x==='('){const r=sum();i++;return r}if(x==='-')return -prim();if(x==='+')return prim();return +x||0},mul=()=>{let r=prim();while(t[i]==='*'||t[i]==='/'){const o=t[i++],n=prim();r=o==='*'?r*n:n?r/n:r}return r},sum=()=>{let r=mul();while(t[i]==='+'||t[i]==='-'){const o=t[i++],n=mul();r=o==='+'?r+n:r-n}return r};return sum()
}
const split=s=>{const o=[];let d=0,p=0;for(let i=0;i<s.length;i++){if(s[i]==='(')d++;else if(s[i]===')')d--;else if(s[i]===','&&!d){o.push(s.slice(p,i));p=i+1}}o.push(s.slice(p));return o.map(x=>x.trim())}
// 색을 #rrggbb 와 투명도로
const NAME={white:'#ffffff',black:'#000000',red:'#ff0000',blue:'#0000ff',navy:'#000080',gray:'#808080',grey:'#808080',orange:'#ffa500',yellow:'#ffff00',green:'#008000',silver:'#c0c0c0',gold:'#ffd700',pink:'#ffc0cb',purple:'#800080',teal:'#008080',skyblue:'#87ceeb',tomato:'#ff6347',crimson:'#dc143c',whitesmoke:'#f5f5f5',lightgray:'#d3d3d3',lightgrey:'#d3d3d3',darkgray:'#a9a9a9',dimgray:'#696969',ivory:'#fffff0',beige:'#f5f5dc'}
export function color(v){
 if(!v)return null;v=String(v).trim().toLowerCase();const n=NAME[v];if(n)return {hex:n,a:1};let m=/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/.exec(v);const h=x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')
 if(m){let x=m[1];if(x.length<5)x=[...x].map(c=>c+c).join('');return {hex:'#'+x.slice(0,6),a:x.length===8?parseInt(x.slice(6),16)/255:1}}
 m=/rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)(?:[\s,/]+([\d.]+%?))?/.exec(v);if(m){const p=x=>/%/.test(x)?parseFloat(x)*2.55:+x;return {hex:'#'+h(p(m[1]))+h(p(m[2]))+h(p(m[3])),a:m[4]===undefined?1:/%/.test(m[4])?parseFloat(m[4])/100:+m[4]}}
 m=/hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?/.exec(v);if(m){const H=+m[1]/30,S=+m[2]/100,l=+m[3]/100,a=S*Math.min(l,1-l),f=k=>{const j=(k+H)%12;return 255*(l-a*Math.max(-1,Math.min(j-3,9-j,1)))};return {hex:'#'+h(f(0))+h(f(8))+h(f(4)),a:m[4]===undefined?1:+String(m[4]).replace('%','')/(/%/.test(m[4])?100:1)}}
 m=/oklch\(\s*([\d.]+)(%?)\s+([\d.]+)(%?)\s+([\d.]+)?(?:deg)?(?:\s*\/\s*([\d.]+%?))?/.exec(v);if(m){const L=+m[1]/(m[2]?100:1),C=+m[3]*(m[4]?.004:1),H=(+m[5]||0)*Math.PI/180,a=C*Math.cos(H),b=C*Math.sin(H),l=(L+.3963377774*a+.2158037573*b)**3,M=(L-.1055613458*a-.0638541728*b)**3,S=(L-.0894841775*a-1.291485548*b)**3,g=x=>255*(x<=.0031308?12.92*x:1.055*Math.max(0,x)**(1/2.4)-.055);return {hex:'#'+h(g(4.0767416621*l-3.3077115913*M+.2309699292*S))+h(g(-1.2684380046*l+2.6097574011*M-.3413193965*S))+h(g(-.0041960863*l-.7034186147*M+1.707614701*S)),a:m[6]===undefined?1:parseFloat(m[6])/(/%/.test(m[6])?100:1)}}
 const k=/\b(white|black|navy|orange|gold|crimson|tomato|red|blue|green|gray|whitesmoke)\b/.exec(v);return k?{hex:NAME[k[1]],a:1}:null
}
