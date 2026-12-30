// 고객 홈페이지를 외국어로 보여 준다. 시안마다 고치지 않고, 다 만들어진 화면의 글을 마지막에 바꿔 낸다.
// 번역본은 {한국어 글: 번역} 한 벌이다. 같은 규칙(speak)을 서버와 손님 화면이 함께 쓴다. 외부 의존성 없음.
export const LANGS={
 en:{label:'English',ko:'영어',html:'en',og:'en_US'},
 ja:{label:'日本語',ko:'일본어',html:'ja',og:'ja_JP'},
 zh:{label:'简体中文',ko:'중국어 간체',html:'zh-Hans',og:'zh_CN'},
 tw:{label:'繁體中文',ko:'중국어 번체',html:'zh-Hant',og:'zh_TW'}
}
export const isLang=k=>typeof k==='string'&&Object.hasOwn(LANGS,k)
const HAN=/[ㄱ-ㅎㅏ-ㅣ가-힣]/
export const hangul=s=>HAN.test(s)
export const tidy=s=>String(s??'').replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim()

// ---- 한 줄 바꾸기. 손님 화면에도 글자 그대로 실리므로 이 함수 밖의 값을 쓰지 않는다.
// T.m 번역본, T.l 언어. 돌려주는 값이 null 이면 아는 번역이 없는 글이다.
export function speak(T){
 const L=T.l,M=new Map(Object.entries(T.m)),N=/\d[\d,.]*\d|\d/g,shape=new Map(),wild=[]
 const lit=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 for(const [k,v] of M){
  // {0} 이 든 문구: 화면이 그때그때 끼워 넣는 이름이나 숫자 자리
  if(k.includes('{0}')){const own=k.replace(/\{\d\}/g,'').replace(/[^가-힣]/g,'').length;if(own)wild.push([new RegExp('^'+k.split(/\{\d\}/).map(lit).join(own>1?'(.+?)':'(\\d[\\d,.]*)')+'$'),v,k.replace(/\{\d\}/g,'').length]);continue}
  // 숫자만 다른 문구(3개 남음, 5개 남음)는 하나만 번역해 두고 숫자를 바꿔 쓴다
  const a=k.match(N);if(!a)continue;const b=v.match(N)||[];if(a.length!==b.length||new Set(a).size!==a.length||!a.every(x=>b.includes(x)))continue
  const key=k.replace(N,'#');if(!shape.has(key))shape.set(key,v.replace(N,x=>'\u0001'+a.indexOf(x)+'\u0001'))
 }
 wild.sort((a,b)=>b[2]-a[2])
 const won=s=>{const m=/^(약\s*)?(\d[\d,]*)?\s*(?:(\d*)만)?\s*(?:(\d)천)?\s*원(부터|~|대)?$/.exec(s);if(!m||!(m[2]||m[3]))return null
  let n;if(/만/.test(s)){n=(Number((m[3]||m[2]||'').replace(/,/g,''))||0)*1e4+(Number(m[4])||0)*1e3}else if(m[4])n=Number(m[4])*1e3;else n=Number((m[2]||'').replace(/,/g,''));if(!n&&n!==0)return null
  const v='₩'+n.toLocaleString('en-US'),from=m[5]==='부터'||m[5]==='~';return from?{en:'From '+v,ja:v+'〜',zh:v+'起',tw:v+'起'}[L]:(m[1]?{en:'About ',ja:'約',zh:'约',tw:'約'}[L]:'')+v}
 const day=s=>{const m=/^(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일(?:\s*\(?([월화수목금토일])(?:요일)?\)?)?$/.exec(s);if(!m){const y=/^(?:(\d{4})년\s*)?(\d{1,2})월$/.exec(s);if(y)return L==='en'?['January','February','March','April','May','June','July','August','September','October','November','December'][y[2]-1]+(y[1]?' '+y[1]:''):(y[1]?y[1]+'年':'')+ +y[2]+'月'
   const e=/^(\d{1,2}\/\d{1,2})\s*\(?([월화수목금토일])\)?$/.exec(s);if(e){const i='일월화수목금토'.indexOf(e[2]);return e[1]+(L==='en'?' '+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]:'('+(L==='ja'?'日月火水木金土':'日一二三四五六')[i]+')')}
   const k=/^(\d+(?:\.\d+)?)만$/.exec(s);return k?L==='en'?+(k[1]*10).toFixed(1)+'K':k[1]+(L==='tw'?'萬':L==='ja'?'万':'万'):null}
  const w=m[4]&&'일월화수목금토'.indexOf(m[4]);if(L==='en')return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m[2]-1]+' '+ +m[3]+(m[1]?', '+m[1]:'')+(m[4]?' ('+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][w]+')':'')
  return (m[1]?m[1]+'年':'')+ +m[2]+'月'+ +m[3]+'日'+(m[4]?'('+(L==='ja'?'日月火水木金土'[w]:L==='zh'?'周'+'日一二三四五六'[w]:'週'+'日一二三四五六'[w])+')':'')}
 const memo=new Map()
 const one=(s,deep)=>{
  if(M.has(s))return M.get(s)
  const r=won(s)||day(s);if(r)return r
  const a=s.match(N);if(a){const v=shape.get(s.replace(N,'#'));if(v)return v.replace(/\u0001(\d+)\u0001/g,(_,i)=>a[i])}
  if(deep<3){// 이름 뒤에 금액이 붙은 줄(커트 35,000원)
   const c=/^(.*[가-힣].*?)[ :]+((?:약 )?\d[\d,만천 ]*원(?:부터|~)?)$/.exec(s);if(c){const a=one(c[1],deep+1),b=won(c[2]);if(a&&b)return a+' '+b}
   for(const [re,v] of wild){const m=re.exec(s);if(!m)continue;let bad=false;const x=m.slice(1).map(x=>{x=(x||'').trim();if(!/[가-힣]/.test(x))return x;const y=one(x,deep+1);if(!y)bad=true;return y});if(!bad)return v.replace(/\{(\d)\}/g,(_,i)=>x[i]??'')}
   // 이름 뒤에 개수가 붙은 단추(상의 7)
   const g=/^(.*[가-힣][^\d]*?)\s+(\d[\d,.\/ ]*)$/.exec(s);if(g){const a=one(g[1],deep+1);if(a)return a+' '+g[2]}
   // 끝의 문장부호나 앞뒤 기호만 다른 글
   const m=/^([^가-힣\w(₩]*)([\s\S]*?)([^가-힣\w)]*)$/.exec(s);if(m&&(m[1]||m[3])&&m[2]!==s){const v=one(m[2],deep+1);if(v)return m[1]+v+(L==='en'?m[3]:m[3].replace('.','。').replace('?','?').replace('!','!'))}
   // 가운뎃점이나 쉼표로 이은 목록은 하나씩
   if(/ [·|/×–—] /.test(s)){const p=s.split(/ ([·|/×–—]) /),o=p.map((x,i)=>i%2||!/[가-힣]/.test(x)?x:one(x,deep+1));if(o.every(x=>x!==null))return o.join(' ')}
   if(s.includes(', ')){const o=s.split(', ').map(x=>/[가-힣]/.test(x)?one(x,deep+1):x);if(o.every(x=>x!==null))return o.join(L==='en'?', ':'、')}
  }
  return null}
 return s=>{const raw=String(s),k=raw.replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim();if(!/[가-힣]/.test(k))return null
  const key=raw.includes('\n')?raw:k
  if(!memo.has(key)){if(memo.size>4000)memo.clear();let v=one(k,0);if(v===null&&key===raw){const p=raw.split('\n').map(x=>x.trim()),o=p.map(x=>/[가-힣]/.test(x)?one(x,0):x);if(p.filter(Boolean).length>1&&o.every(x=>x!==null))v=o.join('\n')}memo.set(key,v)}
  const v=memo.get(key);return v===null?null:(/^\s/.test(raw)?' ':'')+v+(/\s$/.test(raw)?' ':'')}
}

// ---- 화면 훑기. 태그, 글, 스크립트를 차례로 돌려준다. 태그 모양은 건드리지 않는다.
const PART=/<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1\s*>|<\/?[a-zA-Z!](?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|</g
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',middot:'·',hellip:'…',ndash:'–',mdash:'—',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',copy:'©',rarr:'→',larr:'←',darr:'↓',uarr:'↑',times:'×',bull:'•'}
export const plain=s=>s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi,(a,d,x,n)=>d?String.fromCodePoint(+d):x?String.fromCodePoint(parseInt(x,16)):ENT[n.toLowerCase()]??a)
const safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\u00a0/g,'&nbsp;'),quote=(s,q)=>safe(s).replaceAll(q,q==='"'?'&quot;':'&#39;')
const ATTR=/([^\s"'<>\/=]+)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/g
const SHOWN=/^(alt|title|placeholder|aria-label|aria-description|aria-roledescription|aria-valuetext|label|summary)$/
const META=/\b(?:name|property)\s*=\s*["']?(description|keywords|og:title|og:description|og:site_name|og:image:alt|twitter:title|twitter:description)["'\s]/i
const INLINE=/^<\/?(a|b|i|u|s|em|strong|small|span|mark|br|wbr|sup|sub|font|tspan|abbr|time|label|q|cite|code|ins|del)\b/i
const attrs=(tag,fn)=>{const head=/^<\/?[^\s>\/]+/.exec(tag)[0];return head+tag.slice(head.length).replace(ATTR,(a,k,v)=>{const q=v[0]==='"'||v[0]==="'"?v[0]:'';const x=fn(k.toLowerCase(),plain(q?v.slice(1,-1):v));return x===undefined?a:k+'='+(q||'"')+quote(x,q||'"')+(q||'"')})}
const OPENING=/^<[a-z]+\b(?:"[^"]*"|'[^']*'|[^'">])*>/i
const visible=(tag,k)=>SHOWN.test(k)||k==='content'&&/^<meta\b/i.test(tag)&&META.test(tag)||k==='value'&&/^<input\b/i.test(tag)&&/\btype\s*=\s*["']?(button|submit|reset)/i.test(tag)

// ---- 글 뽑기. 화면 순서대로 {k 글, c 한 줄로 이어 읽은 전체 글} 을 돌려준다. 번역할 때 앞뒤를 함께 보게 한다.
export function gather(html,{t}={}){
 const flat=c=>c.replace(/\$gp\.t\(\s*["'](\w+)["']\s*,\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*\)/g,(_,k,v)=>typeof t?.[k]==='string'?JSON.stringify(t[k]):v).replace(/\$\{\s*("(?:[^"\\`]|\\.)*"|'(?:[^'\\`]|\\.)*')\s*\}/g,(_,v)=>v.slice(1,-1))
 const out=new Map(),add=(k,c)=>{k=tidy(k);if(!hangul(k)||k.length>900)return;if(!out.has(k))out.set(k,c&&tidy(c)!==k?tidy(c).slice(0,300):'')}
 let line=[];const flush=()=>{const all=line.join('');for(const x of line)add(x,line.filter(hangul).length>1?all:'');line=[]}
 for(const [p,tag] of html.matchAll(PART)){
  if(p[0]!=='<'||p==='<'){line.push(plain(p));continue}
  if(p.startsWith('<!--'))continue
  if(tag){
   const t=tag.toLowerCase();if(t==='title')add(plain(p.replace(/^<[^>]*>|<\/[^>]*>$/g,'')));else if(t==='textarea')attrs(OPENING.exec(p)[0],(k,v)=>{if(hangul(v)&&visible('',k))add(v)});else if(t==='script'&&!/^<script[^>]*\b(src\s*=|type\s*=\s*["']?(application\/ld|importmap))/i.test(p)&&hangul(p))for(const k of literals(flat(p.slice(p.indexOf('>')+1,p.lastIndexOf('<')))))add(k)
   continue}
  if(!INLINE.test(p))flush();else if(/^<br/i.test(p))line.push(' ')
  if(hangul(p)||/&#/.test(p))attrs(p,(k,v)=>{if(hangul(v)&&k!=='data-q'&&k!=='value'&&k!=='style'&&!/^(href|src|id|class|for|name|content)$/.test(k)||visible(p,k))add(v)})
 }
 flush();return [...out].map(([k,c])=>c?{k,c}:{k})
}
// 스크립트에 적힌 글. 이어 붙이는 자리는 {0}, {1} 로 남긴다.
export function literals(code){
 const T=[];let i=0;const n=code.length
 const str=q=>{let v='',s=i++;while(i<n){const c=code[i];if(c==='\\'){const x=code[i+1];v+=x==='n'?'\n':x==='t'?' ':x==='u'?String.fromCharCode(parseInt(code.slice(i+2,i+6),16)||32):x;i+=x==='u'?6:2;continue}
   if(q==='`'&&c==='$'&&code[i+1]==='{'){let d=1,j=i+2;while(j<n&&d){if(code[j]==='{')d++;else if(code[j]==='}')d--;else if(code[j]==='`'||code[j]==="'"||code[j]==='"'){const keep=i;i=j;str(code[j]);j=i-1;i=keep}j++}
    v+='\u0001';i=j;continue}
   if(c===q){i++;break}if(c==='\n'&&q!=='`'){i++;break}v+=c;i++}
  T.push({v,s,e:i});return v}
 while(i<n){const c=code[i];if(c==='"'||c==="'"||c==='`')str(c);else if(c==='/'&&code[i+1]==='/'&&code[i-1]!==':'&&code[i-1]!=='\\'){const e=code.indexOf('\n',i);i=e<0?n:e}else if(c==='/'&&code[i+1]==='*'){const e=code.indexOf('*/',i);i=e<0?n:e+2}else i++}
 T.sort((a,b)=>a.s-b.s)
 // '총 '+n+'개' 처럼 더하기로 이은 글을 한 문구로 모은다
 const S=[];for(const t of T){const p=S.at(-1),gap=p&&t.s>=p.e?code.slice(p.e,t.s):null,g=gap&&/^\s*\+([^;'"`{}]*)\+\s*$/.exec(gap)
  if(gap!==null&&/^\s*\+\s*$/.test(gap)){p.v+=t.v;p.e=t.e}else if(g&&(g[1].match(/\(/g)||[]).length===(g[1].match(/\)/g)||[]).length&&!/[?:]/.test(g[1])){p.v+='\u0001'+t.v;p.e=t.e}else if(!p||t.s>=p.e||t.v.includes('<')||hangul(t.v))S.push({...t})}
 const out=[],put=v=>{if(!hangul(v))return;let k=0;v=tidy(v).replace(/\u0001/g,()=>'{'+k+++'}');if(k<=6&&v.length<=400&&!/^[)}\],;]/.test(v))out.push(v)}
 for(const t of S){if(!hangul(t.v))continue
  let v=t.v;if(/^\s*\+/.test(code.slice(t.e,t.e+4))&&!/\u0001$/.test(v)&&!v.includes('<'))v+='\u0001';if(/[^+]\+\s*$/.test(code.slice(Math.max(0,t.s-3),t.s))&&!v.includes('<')&&!/^\u0001/.test(v))v='\u0001'+v
  if(/<[a-z!\/]/i.test(v)){let run='';const end=()=>{put(plain(run));run=''};for(const [p,tag] of v.matchAll(PART)){if(p[0]!=='<'||p==='<')run+=p;else{end();if(!tag&&!p.startsWith('<!--'))attrs(p,(k,x)=>{if(visible(p,k)||/^data-/.test(k))put(x)})}}end()}
  else put(v)}
 return [...new Set(out)]
}

// ---- 바꿔 내기. say 는 speak 가 만든 함수다. 고르는 칸의 값과 data- 값은 한국어로 두어, 사장님은 한국어로 문의를 받는다.
export function dress(html,say){
 const miss=new Set()
 // 값이 적혀 있지 않은 고르기 칸은 보이는 글이 곧 값이다. 한국어를 값으로 적어 두고 보이는 글만 바꾼다
 html=html.replace(/<option\b((?:"[^"]*"|'[^']*'|[^'">])*)>([^<]*)/gi,(a,at,t)=>/\bvalue\s*=/i.test(at)||!hangul(t)?a:'<option'+at+' value="'+quote(plain(t).trim(),'"')+'">'+t)
 const one=s=>{const v=say(s);if(v===null&&hangul(s))miss.add(tidy(s));return v}
 const put=p=>attrs(p,(k,v)=>{if(!hangul(v)||!visible(p,k))return undefined;const x=one(v);return x===null?undefined:x.trim()})
 const body=html.replace(PART,(p,tag)=>{
  if(p[0]!=='<'||p==='<'){if(!/[&가-힣]/.test(p))return p;const t=plain(p);if(!hangul(t))return p;const v=one(t);return v===null?p:safe(v)}
  if(p.startsWith('<!--'))return p
  if(tag&&/^textarea$/i.test(tag)&&/[&가-힣]/.test(p)){const o=OPENING.exec(p)[0];return put(o)+p.slice(o.length)}
  if(tag){if(tag.toLowerCase()!=='title')return p;const m=/^(<[^>]*>)([\s\S]*)(<\/[^>]*>)$/.exec(p),v=one(plain(m[2]));return v===null?p:m[1]+safe(v)+m[3]}
  if(!/[&가-힣]/.test(p))return p
  return put(p)
 })
 return {html:body,miss:[...miss]}
}

// ---- 손님 화면에서 도는 부분. 단추를 누른 뒤 새로 생기는 글, 상담창, 그림으로 그리는 글자(canvas)까지 같은 번역본으로 바꾼다.
export function langRun(w,T,speak){
 const d=w.document,say=speak(T),A=['alt','title','placeholder','aria-label','aria-valuetext','label'],H=/[가-힣]/,skip=/^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/
 // 손님 브라우저의 자동 번역이 우리가 바꾼 글을 다시 한국어로 돌려놓으면 서로 끝없이 고친다. 같은 자리에 같은 글이 자꾸 돌아오면 잠깐 손을 떼고 본다.
 // 그동안에도 글이 계속 새로 적히면 시안의 움직임(올라가는 숫자)이라 계속 바꾸고, 잠잠하다가 바꿀 때만 돌아오면 다른 번역기라 물러난다. 세 군데가 그러면 모두 멈춘다
 const back=new WeakMap();let off=0
 const stuck=(e,v)=>{
  while(e&&e.nodeName==='FONT')e=e.parentNode
  if(!e||off>2)return !!e
  let M=back.get(e);if(!M||M.size>60)back.set(e,M=new Map())
  const t=Date.now();let h=M.get(v);if(!h||!h.ok&&!h.end&&!h.wait&&t-h.t>10000)M.set(v,h={n:0,r:0,s:t})
  h.t=t;if(h.ok)return false;if(h.end)return true
  if(h.wait){if(++h.p<2)return true;w.clearTimeout(h.wait);h.wait=0;h.ok=1;return false}
  const gap=(t-h.s)/++h.n;if(h.n<(gap<250?7:20))return false
  h.p=0;h.wait=w.setTimeout(()=>{h.wait=0;h.n-=2;if(++h.r>3){h.end=1;if(++off>2)eye.disconnect()}else go(e)},Math.max(50,gap*4));return true}
 const text=n=>{const v=n.nodeValue;if(!v||!H.test(v)||n.parentNode&&(skip.test(n.parentNode.nodeName)||n.parentNode.isContentEditable))return;if(n.parentNode?.nodeName==='OPTION'&&!n.parentNode.hasAttribute('value'))n.parentNode.setAttribute('value',n.parentNode.text);const x=say(v);if(x!==null&&x!==v&&!stuck(n.parentNode,v))n.nodeValue=x}
 const attr=(e,k)=>{const v=e.getAttribute(k);if(!v||!H.test(v))return;const x=say(v);if(x!==null&&x.trim()!==v&&!stuck(e,k+v))e.setAttribute(k,x.trim())}
 const go=n=>{if(n.nodeType===3)return text(n);if(n.nodeType!==1&&n.nodeType!==11||skip.test(n.nodeName))return
  if(n.nodeType===1){for(const k of A)if(n.hasAttribute(k))attr(n,k);if(n.dataset?.q&&!n.dataset.gpl){n.dataset.gpl=1;w.setTimeout(()=>{n.dataset.q+=' '+n.textContent.toLowerCase()},0)}}
  for(let c=n.firstChild;c;c=c.nextSibling)go(c)}
 const eye=new w.MutationObserver(L=>{for(const m of L)if(m.type==='characterData')text(m.target);else if(m.type==='attributes')attr(m.target,m.attributeName);else m.addedNodes.forEach(go)}),see=r=>{eye.observe(r,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:A})}
 see(d);const open=w.Element.prototype.attachShadow;w.Element.prototype.attachShadow=function(o){const r=open.call(this,o);if(this.id!=='gp-lang'){see(r);const c=d.createElement('style');c.textContent='*{word-break:normal!important;line-break:strict;overflow-wrap:break-word!important}';w.setTimeout(()=>r.append(c),0)}return r}
 for(const k of ['fillText','strokeText','measureText'])for(const C of [w.CanvasRenderingContext2D,w.OffscreenCanvasRenderingContext2D]){const f=C?.prototype?.[k];if(f)C.prototype[k]=function(s,...a){return f.call(this,H.test(s)?say(s)??s:s,...a)}}
 for(const k of ['alert','confirm']){const f=w[k];w[k]=m=>f.call(w,say(String(m))??m)}
 w.gpLang={say,l:T.l}
}
// 번역할 글을 모으려고 사장님 화면(app/lang.mjs)이 숨겨 연 홈페이지 안에서 도는 부분. 화면을 끝까지 내려 보며 그려진 글을 모아 돌려준다.
export function lookRun(w){
 const d=w.document,S=new Set(),H=/[가-힣]/,A=['alt','title','placeholder','aria-label','aria-valuetext'],add=v=>{v=String(v||'').replace(/\s+/g,' ').trim();if(H.test(v)&&v.length<=400&&S.size<1500)S.add(v)}
 const go=n=>{if(n.nodeType===3){const p=n.parentNode;if(p&&!/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.nodeName))add(n.nodeValue);return}if(n.nodeType!==1&&n.nodeType!==11||/^(SCRIPT|STYLE)$/.test(n.nodeName))return;if(n.nodeType===1){for(const k of A)add(n.getAttribute(k));if(n.shadowRoot)go(n.shadowRoot)}for(let c=n.firstChild;c;c=c.nextSibling)go(c)}
 new w.MutationObserver(L=>{for(const m of L)m.type==='characterData'?go(m.target):m.addedNodes.forEach(go)}).observe(d,{childList:true,subtree:true,characterData:true})
 const end=()=>{go(d.documentElement);w.parent.postMessage({gpSeen:[...S]},'*')};let i=0
 const step=()=>{go(d.documentElement);const H=d.documentElement.scrollHeight,y=i*w.innerHeight*.85;if(y<H&&i<24){w.scrollTo(0,y);i++;w.setTimeout(step,130)}else{w.scrollTo(0,0);w.setTimeout(end,500)}}
 w.setTimeout(step,1200)
}
// 언어 단추. 화면 아래 왼쪽에 두고, 아래에 고정된 단추나 상담창이 있으면 그 위로 올린다. 글은 글자로만 넣는다.
export function langMenu(w,L,now){
 const d=w.document,E=(t,c,v)=>{const e=d.createElement(t);if(c)e.className=c;if(v)e.textContent=v;return e},host=E('div');host.id='gp-lang'
 host.style.cssText='all:initial;position:fixed;left:16px;bottom:16px;z-index:2147483050';const s=host.attachShadow({mode:'open'}),st=E('style')
 st.textContent='*{box-sizing:border-box}.p,.p a,.p small{font-family:FACE}.p{font-size:15px;line-height:1.4}.b.min{padding:0 12px}.b.min span{display:none}[hidden]{display:none!important}.b{display:flex;align-items:center;gap:7px;height:44px;padding:0 15px 0 12px;border:0;border-radius:22px;background:#fffffff2;color:#191f28;font:600 15px/1 FACE;cursor:pointer;white-space:nowrap;transition:padding .18s;box-shadow:0 4px 18px #0003,0 0 0 1px #0000000f}.b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7}.p{position:absolute;left:0;bottom:52px;min-width:176px;padding:6px;border-radius:18px;background:#fff;box-shadow:0 12px 40px #0004,0 0 0 1px #0000000f}.p a{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:46px;padding:0 14px;border-radius:12px;color:#191f28;text-decoration:none;white-space:nowrap}.p a:hover{background:#f2f4f6}.p a[aria-current]{font-weight:700;background:#f2f4f6}.p small{display:block;padding:8px 14px 6px;color:#6b7684;font-size:12.5px;line-height:1.45;max-width:210px;white-space:normal}:focus-visible{outline:3px solid #7ba7ff;outline-offset:2px}@media(prefers-reduced-motion:reduce){.b{transition:none}}'.replaceAll('FACE','"Pretendard Variable",Pretendard,-apple-system,"Segoe UI",Roboto,"Hiragino Sans","PingFang SC","Noto Sans CJK KR",sans-serif')
 const b=E('button','b'),p=E('div','p');b.type='button';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Language');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.400 12h17.200M12 3.400c2.500 2.500 3.700 5.400 3.700 8.600s-1.200 6.100-3.700 8.600c-2.500-2.500-3.700-5.400-3.700-8.600s1.200-6.100 3.700-8.600Z"/></svg>';b.append(E('span','',L.find(x=>x[0]===now)[1]))
 p.hidden=true;for(const [k,t,u,h] of L){const a=E('a','',t);a.href=u;a.lang=h;a.hreflang=h;if(k===now)a.setAttribute('aria-current','true');p.append(a)}
 const note=L.find(x=>x[0]===now)[4];if(note)p.append(E('small','',note))
 // 화면을 내리기 시작하면 지구본만 남겨 글을 덜 가린다
 const small=()=>b.classList.toggle('min',w.scrollY>160&&p.hidden)
 const set=v=>{p.hidden=!v;b.setAttribute('aria-expanded',v);small()};b.onclick=()=>set(p.hidden);d.addEventListener('click',e=>{if(!e.composedPath().includes(host))set(false)});d.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)})
 // 지금 보던 자리(#)를 그대로 가지고 간다
 p.addEventListener('click',e=>{const a=e.composedPath().find(x=>x.tagName==='A');if(a&&w.location.hash)a.href=a.getAttribute('href').split('#')[0]+w.location.hash})
 s.append(st,p,b);d.body.append(host)
 const lift=()=>{if(!p.hidden)return;const bot=d.getElementById('gp-bot');host.style.left='16px';host.style.right='auto';let up=16;for(let n=0;n<4;n++){host.style.bottom=up+'px';const r=b.getBoundingClientRect();if(!r.width)return;let top=0;if(bot&&bot.style.right==='auto'){const q=bot.getBoundingClientRect();if(q.height)top=w.innerHeight-q.top}
   host.style.visibility='hidden';for(const [x,y] of [[r.left+6,r.top+6],[r.right-6,r.top+6],[r.left+6,r.bottom-6],[r.right-6,r.bottom-6]]){let e=d.elementFromPoint(x,y);for(;e&&e!==d.body&&e!==d.documentElement;e=e.parentElement){if(/^(fixed|sticky)$/.test(w.getComputedStyle(e).position)){const q=e.getBoundingClientRect();if(q.height<w.innerHeight*.4&&q.top>w.innerHeight*.5)top=Math.max(top,w.innerHeight-q.top);break}}}
   host.style.visibility='';if(!top||up>=top+12)return;up=top+12}}
 lift();w.setTimeout(lift,900);w.setTimeout(lift,2600);w.addEventListener('resize',lift);let t=0;w.addEventListener('scroll',()=>{small();if(!t)t=w.setTimeout(()=>{t=0;lift()},250)},{passive:true})
}

// ---- 어떤 언어로 보일지. 휴대폰 언어를 먼저 보고, 모르는 언어일 때만 접속한 나라를 본다.
// 검색 로봇처럼 언어를 밝히지 않는 방문에는 한국어 원본을 보인다. 그래야 한국어 검색에서 빠지지 않는다.
const LAND={JP:'ja',CN:'zh',SG:'zh',TW:'tw',HK:'tw',MO:'tw'}
export function choose({want,accept,country,have}){
 if(want==='ko')return 'ko';if(have.includes(want))return want
 const L=String(accept||'').split(',').map((x,i)=>{const [t,...q]=x.trim().toLowerCase().split(';'),v=q.map(y=>/^\s*q=([\d.]+)/.exec(y)?.[1]).find(Boolean);return {t,q:v===undefined?1:+v,i}}).filter(x=>x.t&&x.t!=='*'&&x.q>0).sort((a,b)=>b.q-a.q||a.i-b.i).map(x=>x.t)
 if(!L.length||!have.length)return 'ko'
 // 한국에서 접속했고 한국어를 읽는 사람이면 휴대폰이 영어로 되어 있어도 한국어로 보인다
 if(country==='KR'&&L.some(t=>t.startsWith('ko')))return 'ko'
 const zh=t=>/^zh-(tw|hk|mo|hant)/.test(t)?['tw','zh']:['zh','tw']
 for(const t of L){const to=t.startsWith('ko')?['ko']:t.startsWith('en')?['en']:t.startsWith('ja')?['ja']:t.startsWith('zh')?zh(t):[];const hit=to.find(k=>k==='ko'||have.includes(k));if(hit)return hit}
 const near=LAND[country];if(near&&have.includes(near))return near
 return country==='KR'?'ko':have.includes('en')?'en':'ko'
}

// ---- 완성된 화면(한국어)에 언어를 입힌다. have 열려 있는 언어, now 지금 언어, map 번역본
const js=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,''),code=f=>f.toString().replace(/<\//g,'<\\/')
// 한국어 화면은 낱말 중간에서 줄을 바꾸지 않게 되어 있다. 일본어와 중국어는 띄어쓰기가 없어 그대로 두면 화면 밖으로 나간다
const FACE={ja:'"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","Noto Sans CJK JP"',zh:'"PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC"',tw:'"PingFang TC","Microsoft JhengHei","Noto Sans TC","Noto Sans CJK TC"'}
// 한글 글꼴에는 한자가 일부만 들어 있어서, 그대로 두면 한 문장 안에서 한자마다 굵기와 모양이 달라진다.
// 일본어와 중국어 글자는 기기에 있는 그 나라 글꼴로 모아 그린다. 기기에 없으면 예전처럼 다음 글꼴로 넘어간다. 영어와 숫자는 시안 글꼴 그대로다
const CJK={
 ja:[['HiraginoSans-W3','Hiragino Sans W3','Yu Gothic Medium','YuGothic-Medium','NotoSansCJKjp-Regular','Noto Sans CJK JP'],['HiraginoSans-W6','Hiragino Sans W6','Yu Gothic Bold','YuGothic-Bold','NotoSansCJKjp-Bold','Noto Sans CJK JP Bold'],['HiraMinProN-W3','Hiragino Mincho ProN W3','Yu Mincho Regular','YuMincho-Regular','NotoSerifCJKjp-Regular'],['HiraMinProN-W6','Hiragino Mincho ProN W6','Yu Mincho Demibold','YuMincho-Demibold','NotoSerifCJKjp-Bold']],
 zh:[['PingFangSC-Regular','PingFang SC Regular','Microsoft YaHei','MicrosoftYaHei','NotoSansCJKsc-Regular','Noto Sans CJK SC'],['PingFangSC-Semibold','PingFang SC Semibold','Microsoft YaHei Bold','MicrosoftYaHei-Bold','NotoSansCJKsc-Bold','Noto Sans CJK SC Bold'],['STSongti-SC-Regular','Songti SC Regular','NotoSerifCJKsc-Regular','Microsoft YaHei'],['STSongti-SC-Bold','Songti SC Bold','NotoSerifCJKsc-Bold','Microsoft YaHei Bold']],
 tw:[['PingFangTC-Regular','PingFang TC Regular','Microsoft JhengHei','MicrosoftJhengHeiRegular','NotoSansCJKtc-Regular','Noto Sans CJK TC'],['PingFangTC-Semibold','PingFang TC Semibold','Microsoft JhengHei Bold','MicrosoftJhengHeiBold','NotoSansCJKtc-Bold','Noto Sans CJK TC Bold'],['STSongti-TC-Regular','Songti TC Regular','NotoSerifCJKtc-Regular','Microsoft JhengHei'],['STSongti-TC-Bold','Songti TC Bold','NotoSerifCJKtc-Bold','Microsoft JhengHei Bold']]
}
const faces=l=>(CJK[l]||[]).map((f,i)=>`@font-face{font-family:${i<2?'GpHan':'GpHanSerif'};font-weight:${i%2?'550 1000':'1 549'};src:${f.map(x=>`local("${x}")`).join(',')};unicode-range:U+2E80-9FFF,U+F900-FAFF,U+FE30-FE4F,U+FF00-FFEF,U+20000-3FFFF}`).join('')
// 글꼴 목록(…,sans-serif) 맨 앞에 위 글꼴을 넣는다
const STACK=/(?:\\?["'][^"'<>;{}\\,]+\\?["']|(?<![\w"'-])[A-Za-z][\w-]*)(?:\s*,\s*(?:\\?["'][^"'<>;{}\\,]+\\?["']|[A-Za-z-][\w-]*)){0,9}\s*,\s*(sans-serif|serif|cursive)\b/g
const setFaces=html=>html.replace(STACK,(t,g)=>(g==='serif'?'GpHanSerif,':'GpHan,')+t)
const css=l=>l==='en'?'html[lang] body,html[lang] body *{word-break:normal!important;overflow-wrap:break-word}':'html[lang] body,html[lang] body *{word-break:normal!important;line-break:strict;overflow-wrap:anywhere}html[lang] body :is(h1,h2,h3,p,li,a,button,span,b,strong,em,small,dt,dd,label,legend,input,select,textarea,td,th,div){letter-spacing:normal!important}@supports(word-break:auto-phrase){html[lang=ja] body,html[lang=ja] body *{word-break:auto-phrase!important}}'
export function wear(html,{now='ko',have=[],map={},say,url='',nonce='',phone=true,still=false}={}){
 const n=nonce?` nonce="${nonce}"`:'',L=LANGS[now],to=k=>k==='ko'?'?lang=ko':'?lang='+k,list=['ko',...have]
 let out=html,head=''
 if(L){
  out=dress(html,say).html.replace(/<html\b[^>]*>/i,t=>(/\blang\s*=/i.test(t)?t.replace(/\blang\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i,'lang="'+L.html+'"'):t.replace(/>$/,' lang="'+L.html+'">'))).replace(/(<meta property="og:locale" content=")[^"]*/,'$1'+L.og)
  // 한국어를 쓰는 사람이 외국어 화면을 골라 열었을 때는 브라우저가 다시 한국어로 번역하지 않게 한다
  if(still){out=out.replace(/<html\b/i,'<html translate="no"');head+='<meta name="google" content="notranslate">'}
  // 해외에서도 걸리는 번호로 바꾼다
  if(phone)out=out.replace(/(href\s*=\s*["'])(tel|sms):0(\d{8,10})(?=["'])/gi,'$1$2:+82$3')
  if(CJK[now])out=setFaces(out)
  head+=`<style id="gp-lang-css">${faces(now)}${css(now)}</style><script${n}>(${code(langRun)})(window,${js({l:now,m:map})},${code(speak)})</script>`
 }
 // 검색에는 언어마다 다른 주소로 알린다
 if(url){const at=k=>k==='ko'?url:url+'?lang='+k;head+=list.map(k=>`<link rel="alternate" hreflang="${k==='ko'?'ko':LANGS[k].html}" href="${at(k)}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${at(have.includes('en')?'en':'ko')}">`
  if(L)out=out.replace(/(<link rel="canonical" href=")[^"]*/,'$1'+at(now)).replace(/(<meta property="og:url" content=")[^"]*/,'$1'+at(now))}
 out=/<head\b[^>]*>/i.test(out)?out.replace(/<head\b[^>]*>/i,t=>t+head):head+out
 const menu=`<script${n}>(${code(langMenu)})(window,${js(list.map(k=>[k,k==='ko'?'한국어':LANGS[k].label,to(k),k==='ko'?'ko':LANGS[k].html,k==='ko'?'':NOTE[k]]))},${js(now)})</script>`,at=out.lastIndexOf('</body>')
 return at<0?out+menu:out.slice(0,at)+menu+out.slice(at)
}
const NOTE={en:'Automatically translated from Korean',ja:'韓国語から自動翻訳しています',zh:'由韩语自动翻译',tw:'由韓語自動翻譯'}
export const lookScript=()=>`<script>(${code(lookRun)})(window)</script>`
