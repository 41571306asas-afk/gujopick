// 화면에 되풀이되는 카드·표 줄·질문을 찾아 "더하기, 빼기, 순서 바꾸기"가 되는 목록으로 만든다.
const NAME={h1:'제목',h2:'제목',h3:'제목',h4:'제목',h5:'제목',h6:'제목',summary:'질문',dt:'항목',dd:'내용',blockquote:'내용',cite:'이름',figcaption:'사진 설명',p:'설명',small:'작은 글씨',b:'굵은 글씨',strong:'굵은 글씨',a:'버튼',button:'버튼',time:'시간',th:'항목',td:'내용',option:'이름',em:'강조 글씨'}
const SKIP=/^(script|style|template|noscript|br|hr|source)$/
const within=(a,b)=>{for(let p=a;p;p=p.parent)if(p===b)return true;return false}
const money=n=>n.toLocaleString('en-US')
export function group({M,C,nodes,found,gone,zones,zoneOf,at,body,attr,walk}){
 M.g={};let last=0;const dead=n=>gone.some(g=>within(n,g)),els=n=>n.kids.filter(k=>k.tag&&!SKIP.test(k.tag)&&!gone.includes(k)),taken=[]
 const code=nodes.filter(n=>n.tag==='script'&&n.raw).map(n=>n.raw).join('\n'),wired=n=>[...walk(n)].some(x=>x.tag&&x!==undefined&&attr(x,'id')&&new RegExp('["\'`#]'+attr(x,'id').value.replace(/[^\w-]/g,'')+'["\'`\\s.\\]]').test(code))
 const own=n=>found.filter(s=>s.start>=n.start&&s.start<n.end&&!dead(s.node))
 // 짧은 낱말만 늘어놓은 칸(특징, 꼬리표)은 줄마다 하나씩 쓰는 칸으로 본다.
 const words=n=>{const k=els(n);if(k.length<2||!/^(ul|ol|div|p|span)$/.test(n.tag)||k.some(x=>x.tag!==k[0].tag||!/^(li|span|em|i|b)$/.test(x.tag)))return null;const s=k.map(own);return s.every(x=>x.length===1&&x[0].type==='t'&&x[0].full&&x[0].v.length<46)&&n.kids.every(x=>x.tag||x.comment||!x.text.trim())?s.map(x=>x[0]):null}
 const cells=n=>{const out=[];const go=x=>{if(x.tag){const w=x!==n&&words(x);if(w){out.push({type:'u',node:x,items:w});return}}for(const s of found)if(s.node===x&&!(s.type!=='t'&&x===n&&false))s.type==='t'?0:out.push(s);let done=false;for(const k of x.kids||[]){if(k.text!==undefined||k.tag==='br'){const s=found.find(s=>s.type==='t'&&s.node===x&&(s.full?!done:s.start>=k.start&&s.start<k.end));if(s&&!out.includes(s)){out.push(s);if(s.full)done=true}}else if(k.tag&&!SKIP.test(k.tag)&&!dead(k))go(k)}};go(n);return out}
 const sig=c=>c.map(x=>x.type+(x.type==='u'?'':x.node.tag)).join()
 const names=L=>{if(L.kind==='s')return null;const c=L.f.find(([k,,s])=>s.t==='text'&&new Set(L.rows.map(r=>r[k])).size===L.rows.length&&L.rows.every(r=>r[k]&&/[가-힣]/.test(r[k])));return c?c[0]:null}
 const js=Object.entries(M.l).map(([k,L])=>({k,L,name:names(L)})).filter(x=>x.name!==null&&x.L.rows.length>1)
 const linked=(run,cs)=>js.find(({L,name})=>L.rows.length===run.length&&run.every((_,i)=>cs[i].some(s=>s.type==='t'&&s.v.includes(L.rows[i][name]))))
 const put=(v,s,r)=>v.split(s).join(r)
 let ng=0;const parents=nodes.filter(n=>n.tag&&n.kids.length&&!SKIP.test(n.tag)&&!/^(#root|html|head|svg|table)$/.test(n.tag))
 for(const P of parents){
  if(dead(P)||taken.some(t=>within(P,t)))continue
  const kids=els(P);let i=0
  while(i<kids.length){
   const c0=cells(kids[i]);if(!c0.length||kids[i].tag==='svg'){i++;continue}
   const run=[kids[i]],cs=[c0];let j=i+1;while(j<kids.length&&kids[j].tag===kids[i].tag){const c=cells(kids[j]);if(sig(c)!==sig(c0))break;run.push(kids[j]);cs.push(c);j++}
   const link=run.length>1&&linked(run,cs),z=zoneOf(P),lock=z>=0&&M.s[z].lock,big=P===body||/^(main|body)$/.test(P.tag),texts=c0.filter(x=>x.type!=='i').length
   const okay=link||!C.noGroup&&kids[i].tag!=='th'&&!run.some(wired)&&!run.some(r=>[...walk(r)].some(x=>/^(select|textarea|output)$/.test(x.tag||'')||x.tag==='input'&&!/^(checkbox|radio)$/.test(attr(x,'type')?.value||'text')))&&!lock&&!big&&!/^(select|optgroup|p|label|h[1-6]|svg|thead|colgroup|button|a)$/.test(P.tag)&&run.length>=(c0.length>2||c0.some(x=>x.type==='i')?2:3)&&(texts||c0.length)&&!run.every(x=>/^(span|b|i|em|strong|a|button|br|text|div)$/.test(x.tag)&&c0.length===1&&!attr(x,'class')&&x.tag!=='div')
   if(!okay){i=j;continue}
   make(P,run,cs,link,z);run.forEach(r=>taken.push(r));i=j
  }
 }
 if(last){const n=nodes.find(n=>n.tag==='script'&&n.start>=last),e=n?n.start:body.close||0;at(e,e,{sync:1})}
 function make(P,run,cs,link,z){
  const id='G'+ ++ng,key=link?link.k:id;let L=M.l[key]
  if(!link)L=M.l[key]={label:C.groups?.[id]||(run[0].tag==='details'||cs[0].some(x=>x.node.tag==='summary')?'자주 묻는 질문':z>=0?M.s[z].label:'되풀이되는 칸 '+ng),kind:'g',f:[],rows:run.map((_,i)=>({$:i})),max:Math.max(24,run.length+12),...(z>=0?{s:z}:{})}
  else if(L.s===undefined&&z>=0)L.s=z
  L.g=[...(L.g||[]),id];M.g[id]={l:key,cells:[],attrs:[]};last=Math.max(last,P.end)
  at(P.start+1+P.tag.length,P.start+1+P.tag.length,` data-gpg="${id}"`);run.forEach((r,i)=>at(r.start+1+r.tag.length,r.start+1+r.tag.length,` data-gpr="${id}.${i}"`))
  // 같은 줄의 이름, 금액, 인원이 들어 있는 문구는 따로 적지 않고 그 칸을 따라간다.
  const nums=cs[0].map((x,n)=>x.type==='n'?n:-1).filter(n=>n>=0),count={}
  cs[0].forEach((c,n)=>{
   const col=(link?id+'.':'')+'c'+n,all=cs.map(x=>x[n])
   if(c.type==='u'){L.f.push([col,label('목록 (한 줄에 하나)'),{t:'strs',max:60}]);all.forEach((x,i)=>{L.rows[i][col]=x.items.map(s=>s.v);const u=id+'u'+n+'_'+i;at(x.node.start+1+x.node.tag.length,x.node.start+1+x.node.tag.length,` data-gpu="${u}"`);x.items.forEach((s,j)=>M.t[s.k].g=[key,i,col,j]);M.g[id].cells.push([col,i,'u',u])});return}
   if(c.type==='i'){const same=link&&L.f.find(([k,,s])=>s.t==='img'&&all.every((x,i)=>L.rows[i][k]===x.v));if(!same){L.f.push([col,label('사진'),{t:'img'}]);all.forEach((x,i)=>L.rows[i][col]=x.v)}all.forEach((x,i)=>{M.i[x.k].g=[key,i,same?same[0]:col];M.g[id].cells.push([same?same[0]:col,i,'i',x.k])});return}
   if(c.type==='n'){const same=link&&L.f.find(([k,,s])=>s.t==='num'&&all.every((x,i)=>L.rows[i][k]===x.v));if(!same){L.f.push([col,label('계산 금액'),{t:'num'}]);all.forEach((x,i)=>L.rows[i][col]=x.v)}all.forEach((x,i)=>{M.n[x.k].g=[key,i,same?same[0]:col];M.g[id].cells.push([same?same[0]:col,i,'n',x.k])});return}
   if(c.type==='t'&&all.every((x,i)=>/^0?\d$/.test(x.v)&&+x.v===i+1)){all.forEach((x,i)=>{M.t[x.k].g=[key,i,'#'];M.t[x.k].off=1;M.g[id].cells.push(['#',i,'q',x.k,x.v.length])});return}
   if(all.every(x=>x.v===all[0].v)&&(!link||!L.rows.some(r=>r[link.name]===all[0].v))&&all[0].v.length<24)return
   const refs=L.f.filter(([k,,s])=>k!==col&&(s.t==='text'||s.t==='num')&&(link&&!/^G\d+\.c/.test(k)||s.t==='num')),T=all.map((x,i)=>derive(x.v,L.rows[i],refs)),even=T.every(t=>t===T[0]&&/\{\{/.test(t))
   all.forEach((x,i)=>{const t=even?T[i]:strong(x.v,L.rows[i],refs);if(t!==x.v)M.t[x.k].d=t;M.t[x.k].g=[key,i,/\{\{/.test(t)?/\{\{([^}#]+)/.exec(t)[1]:col]})
   if(!even&&all.some((x,i)=>!M.t[x.k].d)){const max=Math.max(...all.map(x=>M.t[x.k].m));L.f.push([col,label(c.node.tag==='td'&&P.parent?.parent?.tag==='table'?heads(P.parent.parent)[c.node.parent.kids.filter(k=>k.tag).indexOf(c.node)]||'내용':NAME[c.node.tag]||'문구'),{t:'text',max}]);all.forEach((x,i)=>{L.rows[i][col]=x.v})}
   all.forEach((x,i)=>M.g[id].cells.push([col,i,'t',x.k]))
  })
  function label(n){count[n]=(count[n]||0)+1;return count[n]>1?n+' '+count[n]:n}
  function heads(t){const h=[...walk(t)].filter(x=>x.tag==='th'&&x.parent.parent?.tag==='thead');return h.map(x=>found.find(s=>s.node===x)?.v)}
  // 순서 번호나 이름표를 담은 속성(data-room="0")은 순서가 바뀌면 함께 바꾼다.
  const flat=run.map(r=>[...walk(r)].filter(x=>x.tag));if(flat.every(f=>f.length===flat[0].length)||link)for(const [n,e] of flat[0].entries())for(const a of e.attrs){if(/^(class|style|src|alt|width|height|d|id)$/.test(a.name))continue;const v=flat.map(f=>f[n]?.attrs.find(x=>x.name===a.name)?.value);const kind=v.every((x,i)=>x===String(i))?'0':v.every((x,i)=>x===String(i+1))?'1':L.rows[0].$key&&v.every((x,i)=>x===L.rows[i].$key)?'k':v.every((x,i)=>link&&x&&L.rows[i].id===x)?'id':'';if(kind&&!M.g[id].attrs.some(x=>x[0]===a.name))M.g[id].attrs.push([a.name,kind])}
 }
 function derive(v,row,refs){let t=v;for(const [k,,s] of [...refs].sort((a,b)=>String(row[b[0]]??'').length-String(row[a[0]]??'').length)){const x=row[k];if(x===undefined||x==='')continue;if(s.t==='text'){if(x.length>1)t=put(t,x,`{{${k}}}`)}else if(x>=1000)t=put(put(t,money(x),`{{${k}#}}`),String(x),`{{${k}}}`);else t=t.replace(new RegExp('(?<![\\d.,{:])'+x+'(?![\\d.,}:])'),`{{${k}}}`)}return t}
 function strong(v,row,refs){return derive(v,row,refs.filter(([k,,s])=>s.t==='num'?row[k]>=1000:String(row[k]||'').length>1&&/[가-힣]/.test(row[k])))}
}
