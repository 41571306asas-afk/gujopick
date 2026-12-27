// 원본 HTML을 고치지 않고 글자, 사진, 링크, 색의 "자리"(시작·끝 위치)만 찾는다. 외부 패키지를 쓰지 않는다.
const VOID=new Set('area base br col embed hr img input link meta param source track wbr'.split(' ')),RAW=new Set(['script','style','textarea','title','noscript'])
const AUTO={li:['li'],p:['p'],dt:['dt','dd'],dd:['dt','dd'],option:['option'],tr:['tr','td','th'],td:['td','th'],th:['td','th']}
const BLOCK=/^(address|article|aside|blockquote|div|dl|fieldset|footer|form|h[1-6]|header|hr|main|nav|ol|p|pre|section|table|ul)$/
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',nbsp:'\u00a0',copy:'©',middot:'·',hellip:'…',mdash:'—',ndash:'–',times:'×',rarr:'→',larr:'←',uarr:'↑',darr:'↓',apos:"'",ldquo:'“',rdquo:'”',lsquo:'‘',rsquo:'’',deg:'°',bull:'•',reg:'®',trade:'™',ensp:'\u2002',emsp:'\u2003',thinsp:'\u2009'}
export const decode=s=>s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,k)=>k[0]==='#'?String.fromCodePoint(k[1]==='x'||k[1]==='X'?parseInt(k.slice(2),16):+k.slice(1)):ENT[k]??m)
// 트리: {tag,attrs:[{name,value,start,end,q}],start,open,close,end,kids,parent} · 글자: {text,start,end}
export function parse(src){
 const root={tag:'#root',attrs:[],kids:[],start:0,open:0,close:src.length,end:src.length,parent:null};let cur=root,i=0
 const close=(n,at,end)=>{n.close=at;n.end=end}
 while(i<src.length){
  const lt=src.indexOf('<',i),stop=lt<0?src.length:lt
  if(stop>i)cur.kids.push({text:src.slice(i,stop),start:i,end:stop,parent:cur})
  if(lt<0)break
  if(src.startsWith('<!--',lt)){const e=src.indexOf('-->',lt);i=e<0?src.length:e+3;cur.kids.push({comment:1,start:lt,end:i,parent:cur});continue}
  if(src[lt+1]==='!'||src[lt+1]==='?'){i=src.indexOf('>',lt)+1;continue}
  const m=/^<\/([a-zA-Z][\w:-]*)\s*>/.exec(src.slice(lt,lt+80))
  if(m){const t=m[1].toLowerCase();let n=cur;while(n&&n.tag!==t)n=n.parent;const e=lt+m[0].length;if(n&&n!==root){let k=cur;while(k!==n){close(k,lt,lt);k=k.parent}close(n,lt,e);cur=n.parent}i=e;continue}
  const o=/^<([a-zA-Z][\w:-]*)/.exec(src.slice(lt,lt+60));if(!o){cur.kids.push({text:'<',start:lt,end:lt+1,parent:cur});i=lt+1;continue}
  const tag=o[1].toLowerCase(),attrs=[];let j=lt+o[0].length
  for(;;){
   while(/\s/.test(src[j]))j++
   if(src[j]==='>'||j>=src.length)break
   if(src[j]==='/'){j++;continue}
   const a=/^[^\s=>\/]+/.exec(src.slice(j,j+200))[0],at={name:a.toLowerCase(),value:'',start:j,end:j+a.length,vs:0,ve:0,q:''};j+=a.length
   const eq=/^\s*=\s*/.exec(src.slice(j,j+20))
   if(eq){j+=eq[0].length;const q=src[j];if(q==='"'||q==="'"){const e=src.indexOf(q,j+1);at.q=q;at.vs=j+1;at.ve=e;at.value=src.slice(j+1,e);j=e+1}else{const v=/^[^\s>]+/.exec(src.slice(j))[0];at.vs=j;at.ve=j+v.length;at.value=v;j+=v.length}at.end=j}
   attrs.push(at)
  }
  const self=src[j-1]==='/';j++
  if(AUTO[tag]){let n=cur;while(n!==root&&!/^(ul|ol|dl|select|table|tbody|div|section)$/.test(n.tag)){if(AUTO[tag].includes(n.tag)){let k=cur;while(k!==n){close(k,lt,lt);k=k.parent}close(n,lt,lt);cur=n.parent;break}n=n.parent}}
  if(BLOCK.test(tag)&&cur.tag==='p'){close(cur,lt,lt);cur=cur.parent}
  const n={tag,attrs,start:lt,open:j,close:j,end:j,kids:[],parent:cur};cur.kids.push(n);i=j
  if(VOID.has(tag)||self&&cur.tag!=='#root'&&inSvg(n))continue
  if(RAW.has(tag)){const e=src.toLowerCase().indexOf('</'+tag,j),z=e<0?src.length:e;n.raw=src.slice(j,z);const g=src.indexOf('>',z);close(n,z,g<0?src.length:g+1);i=n.end;continue}
  cur=n
 }
 while(cur!==root){close(cur,src.length,src.length);cur=cur.parent}
 return root
}
const inSvg=n=>{for(let k=n;k;k=k.parent)if(k.tag==='svg')return true;return false}
export const attr=(n,k)=>n.attrs?.find(a=>a.name===k)
export function*walk(n){yield n;for(const k of n.kids||[])yield* walk(k)}
export {inSvg}
export const wordy=s=>/[\p{L}\p{N}]/u.test(s)
const flat=s=>decode(s).replace(/[ \t\r\n\f]+/g,' ')
// 글자 자리. 글자와 <br>만 든 요소는 통째로 한 자리, 섞여 있으면 글자 조각마다 한 자리.
export function texts(root){
 const out=[]
 for(const n of walk(root)){
  if(!n.kids||n.raw!==undefined||/^(script|style|head|#root)$/.test(n.tag)&&n.tag!=='#root')continue
  if([...function*(){for(let k=n;k;k=k.parent)yield k.tag}()].some(t=>/^(head|script|style|noscript)$/.test(t)))continue
  const svg=inSvg(n);if(svg&&!/^(text|tspan)$/.test(n.tag))continue
  const kids=n.kids.filter(k=>!k.comment),t=kids.filter(k=>k.text!==undefined&&wordy(decode(k.text)));if(!t.length)continue
  if(n.tag!=='#root'&&kids.every(k=>k.text!==undefined||k.tag==='br'&&!k.attrs.length)){
   const first=kids[0].start,last=kids.at(-1).end;let value='';for(const k of kids)value+=k.tag==='br'?'\n':flat(k.text)
   out.push({node:n,start:first,end:last,value:value.split('\n').map(x=>x.trim()).join('\n').replace(/^\n+|\n+$/g,''),full:true});continue
  }
  for(const k of t){const lead=/^(?:\s|&nbsp;)*/.exec(k.text)[0].length,tail=/(?:\s|&nbsp;)*$/.exec(k.text)[0].length;out.push({node:n,start:k.start+lead,end:k.end-tail,value:flat(k.text).trim()})}
 }
 return out
}
