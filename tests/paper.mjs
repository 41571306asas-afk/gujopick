// 배경색 고르기: 공개한 디자인마다 바탕을 바꿀 수 있거나, 바꾸지 않는 까닭이 적혀 있어야 한다. 고른 색이 화면과 저장본에 그대로 들어가는지도 본다.
import assert from 'node:assert/strict'
process.env.GP_TEST_DB=':memory:';delete process.env.VERCEL
const {catalog,getPackage}=await import('../studio/site/catalog.mjs'),{paperOf,papers,fitPaper,fixed,LIGHT,DARK}=await import('../studio/site/paper.mjs')
const {composeOrig,fit}=await import('../studio/site/orig-model.mjs'),{compose,normalize,contrast}=await import('../studio/site/model.mjs'),{render,colors}=await import('../studio/site/orig-render.mjs'),{renderPage,themeCss}=await import('../studio/site/render.mjs')
const {understand}=await import('../studio/site/trade.mjs'),{styles}=await import('../templates/registry.mjs'),{renew,carry}=await import('../studio/site/renew.mjs'),{referPackage}=await import('../studio/site/refer.mjs')
const pack=understand('카페').pack,info={shop:'시험 가게',phone:'02-000-0000'},make=p=>p.kind==='orig'?composeOrig(p,{label:'카페',info,pack}):compose(p,pack,{label:'카페',info}),html=(p,d)=>d.kind==='orig'?render(p,d,{}):renderPage(d,{css:styles[d.tpl.style]||''})
let n=0,still=0
for(const t of (await catalog()).filter(t=>t.engine===2)){
 const p=await getPackage(t.id),o=paperOf(p),d=make(p)
 if(fixed(t.id)){assert.equal(o,null,t.id);assert.deepEqual(papers(p),[]);assert.equal(fitPaper(p,'#ffffff'),'');still++;continue}
 assert(o,t.id+': studio/site/paper.mjs 에 바탕으로 쓰는 색 자리를 적어 주세요. 3D나 영상이 바탕까지 이어진 시안이면 WHOLE 에 적습니다.')
 const plain=html(p,d),L=papers(p);assert(L.length>4,t.id);assert(L.every(([,c])=>(o.light?LIGHT:DARK).some(x=>x[1]===c)))
 for(const [name,c] of L){
  assert([c,''].includes(fitPaper(p,c)),t.id+' '+name+' 색은 맞추지 않아도 읽혀야 한다')
  const x=structuredClone(d);x.theme.bg=c;const y=d.kind==='orig'?fit(normalize(x),p):normalize(x);assert.equal(y.theme.bg,c,t.id+' 저장');const out=html(p,y);assert(out.includes(c),t.id+' '+name+' 색이 화면에 없습니다.');assert.notEqual(out,plain)
  if(d.kind==='orig')for(const [k,s] of Object.entries(p.c))if(/^(--ink|--dim)$/.test(k)&&contrast(s.v,o.b)>=4.5)assert(contrast(colors(p,y)[k]||s.v,c)>=4.49,t.id+' '+name+' '+k+' 글자가 흐립니다.')
 }
 for(const c of ['#2244cc','#000000','#ffffff','#7f7f7f']){const f=fitPaper(p,c)||o.b;assert(contrast(f,o.light?'#15161a':'#f6f5f2')>10,t.id+' '+c+' '+f)}
 for(const c of ['red','#fff','<b>',null,{}])assert.equal(fitPaper(p,c),'')
 const x=structuredClone(d);x.theme.bg='javascript:1';assert.equal(normalize(x).theme.bg,undefined)
 const y={...structuredClone(d),theme:{...d.theme,bg:L[0][1]}},r=renew(y,'color',{pack,pkg:p});if(r)assert.equal(r.theme.bg,L[0][1],t.id+' 색상만 바꾸기는 배경색을 지킨다');n++
}
assert(n>=40&&still>=6,n+' '+still)
// 다른 디자인으로 바꿔도 읽히는 색이면 이어진다
{const a=await getPackage('hair'),b=await getPackage('mall'),z=await getPackage('supercar'),d=make(a);d.theme.bg='#e8f1fb';assert.equal(carry(d,make(b),{pack,from:a,to:b}).theme.bg,'#e8f1fb');assert.equal(carry(d,make(z),{pack,from:a,to:z}).theme.bg,undefined)}
// 참고 사이트 디자인
{const p=referPackage({c:{bg:'#fafafa',ink:'#222222',soft:'#eeeeee',accent:'#0f5132'},hero:{k:'full'},head:{k:'row'},order:[]}),d=make(p);d.theme.bg='#faf6ec';const css=themeCss(normalize(d));assert(css.includes('--bg:#faf6ec'));assert(!css.includes('--soft:#eeeeee'))}
// 저장: 고른 색은 만들 때부터 들어가고, 읽기 어려운 색은 서버도 맞춘다
const {change}=await import('../studio/database.mjs'),{digest}=await import('../studio/workflow.mjs'),{default:api}=await import('../api/projects.js')
await change(()=>({value:{user:{id:'p',role:'customer',email:'p@example.invalid'},until:Date.now()+9e6}}),'session-'+digest('c'.repeat(64)))
if(!process.env.VERCEL_ENV||process.env.VERCEL_ENV==='preview'){
 const send=async body=>{const out={code:200},res={setHeader(){},status(c){out.code=c;return res},json(v){out.body=v;return res},send(v){out.body=v;return res},end(){return res}};await api({method:'POST',query:{},headers:{host:'gujo.me',origin:'https://gujo.me','content-type':'application/json',cookie:'__Host-gp-qa='+'c'.repeat(64)},body},res);return out}
 for(const [template,bg,want] of [['hair','#e8f1fb','#e8f1fb'],['mall','#2244cc',null],['supercar','#e8f1fb',undefined],['gym','#101a30','#101a30'],['mall','x',undefined]]){
  const r=await send({action:'site.create',way:'sample',template,industry:'미용실',info,bg});assert.equal(r.code,200,JSON.stringify(r.body));const o=await send({action:'site.open',id:r.body.id}),got=o.body.draft.theme.bg;want===null?assert(got&&got!==bg&&contrast(got,'#15161a')>10):assert.equal(got,want,template)
 }
}
console.log('PASS 배경색 고르기 '+n+'종, 바꾸지 않는 디자인 '+still+'종')
