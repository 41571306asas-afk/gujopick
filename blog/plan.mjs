// 블로그 올리는 순서표(order.mjs)를 만든다. 이미 올라간 글의 순서와 시각은 바꾸지 않는다.
// 새 견본을 등록했으면 node blog/plan.mjs 를 한 번 돌린다. 새 시안 글이 바로 다음 차례에 들어간다.
import fs from 'node:fs'
const file='blog/order.mjs'
if(!fs.existsSync(file))fs.writeFileSync(file,'export const ORDER={start:"",first:0,slugs:[],skip:[]}\n')
const {ORDER}=await import('./order.mjs')
const {slugs,post,schedule}=await import('./posts.mjs')
const save=o=>fs.writeFileSync(file,'// node blog/plan.mjs 가 만든다. 앞쪽은 이미 올라간 글이므로 손으로 순서를 바꾸지 않는다.\nexport const ORDER='+JSON.stringify(o,null,1)+'\n')
const all=slugs()
if(!ORDER.start||process.argv.includes('--reset')){
 // 업종 글은 자료가 서로 겹치면 한 편만 쓴다
 const bits=t=>{const s=new Set();for(let i=0;i<t.length-14;i++)s.add(t.slice(i,i+14));return s},seen=[],skip=[],keep=[]
 const {SAMPLES}=await import('../studio/showcase.mjs'),{wordsOf}=await import('../seo/words.mjs'),{said}=await import('../seo/trades.mjs')
 const T=all.filter(s=>s.startsWith('trade-')),own=new Set(SAMPLES.map(id=>'trade-'+wordsOf(id).trade))
 for(const s of [...T.filter(s=>own.has(s)||said(s.slice(6))),...T.filter(s=>!own.has(s)&&!said(s.slice(6)))]){
  const b=bits(JSON.stringify(post(s).b).replace(/https:[^"]*/g,'')),hit=seen.some(a=>{let k=0;const [m,n]=a.size<b.size?[a,b]:[b,a];for(const v of m)if(n.has(v))k++;return k/m.size>(own.has(s)||said(s.slice(6))?.85:.62)})
  if(hit)skip.push(s);else{keep.push(s);seen.push(b)}
 }
 // 비슷한 제목이 이어지지 않게 업종 종류를 돌아가며 놓는다. 많이 찾는 업종이 먼저.
 const {trade}=await import('../studio/site/trade.mjs'),hot=['luxury','skinclinic','carwrap','cafe','interior','pilates','dental','flower','academy','law'],T2=new Map();for(const s of keep){const k=trade(s.slice(6)).kind;(T2.get(k)||T2.set(k,[]).get(k)).push(s)}
 const K=hot.map(x=>'trade-'+x).filter(s=>keep.includes(s));while([...T2.values()].some(l=>l.length))for(const l of T2.values()){const x=l.shift();if(x&&!K.includes(x))K.push(x)}
 const by=c=>all.filter(s=>!s.startsWith('trade-')&&!s.startsWith('sample-')&&!s.startsWith('compare-')&&post(s).cat===c)
 // 견본은 카테고리가 겹치지 않게 섞는다
 const {CARDS,makerId}=await import('../studio/showcase.mjs'),pool=new Map();for(const id of SAMPLES){const g=CARDS[makerId(id)].groups[0];(pool.get(g)||pool.set(g,[]).get(g)).push('sample-'+id)}
 const S=[];while([...pool.values()].some(l=>l.length))for(const l of pool.values())if(l.length)S.push(l.pop())
 const F=by('feature'),G=by('guide'),C=all.filter(s=>s.startsWith('compare-')),out=[]
 // 하루 다섯 편: 시안 둘, 업종 둘, 나머지 하나는 기능, 가이드, 비교를 번갈아
 const mix=[];for(let i=0;mix.length<F.length+G.length+C.length;i++)for(const L of [F,G,C])if(L[i])mix.push(L[i])
 while(S.length||K.length||mix.length)for(const L of [S,K,mix,S,K]){const x=L.shift();if(x)out.push(x)}
 save({start:process.argv.find(a=>/^2\d{3}-/.test(a))||new Date(Date.now()+32400000).toISOString().slice(0,16)+':00+09:00',first:10,slugs:out,skip})
 console.log('새 순서표',out.length,'편, 겹쳐서 뺀 업종 글',skip.length)
}else{
 const now=Date.now(),done=schedule().filter(x=>x.at<=now).map(x=>x.slug),rest=ORDER.slugs.filter(s=>!done.includes(s))
 const fresh=all.filter(s=>!ORDER.slugs.includes(s)&&!ORDER.skip.includes(s)&&!done.includes(s))
 save({...ORDER,slugs:[...done,...fresh,...rest]})
 console.log('올라간 글',done.length,'새로 넣은 글',fresh.length,'남은 글',rest.length+fresh.length)
}
