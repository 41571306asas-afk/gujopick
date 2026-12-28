// 한 번에 바꾸기와 전체 디자인 바꾸기에서 고객이 직접 고친 것이 남는지 확인한다. 외부 통신은 하지 않는다.
import assert from 'node:assert/strict'
import {packages,latest} from '../../templates/registry.mjs'
import {compose,normalize} from './model.mjs'
import {originals,original} from './originals.mjs'
import {composeOrig,fit} from './orig-model.mjs'
import {understand} from './trade.mjs'
import {renew,carry,itemsOf} from './renew.mjs'
import {stock} from '../../templates/stock.mjs'
import {PEOPLE,FACE} from './photos.mjs'
const J=JSON.stringify,info={shop:'시험상회',phone:'02-000-0000'},P=id=>packages[id+'@'+latest[id]]||original(id),orig=id=>P(id).kind==='orig'
const make=(id,q)=>{const pkg=P(id),pack=understand(q).pack;return orig(id)?composeOrig(pkg,{label:q,info,pack}):compose(pkg,pack,{label:q,info})},pics=d=>[...new Set(J(d).match(/media:[\w-]+/g)||[])]
let n=0
for(const id of [...Object.keys(latest).filter(x=>!['refer','slip'].includes(x)),...originals().map(o=>o.id)])for(const q of ['중고노트북매입','카페','필라테스']){
 const pkg=P(id),pack=understand(q).pack,d=make(id,q);if(orig(id)&&!d.auto)continue;const items=new Set(pack.shots.i)
 for(const part of ['photos','words','color','shape']){const a=renew(d,part,{pack,pkg});if(!a)continue;const b=orig(id)?fit(a,pkg):normalize(a);n++
  if(part==='photos'){assert.notDeepEqual(pics(b),pics(d),id+q);for(const x of pics(b))assert(!PEOPLE.has(x.slice(6)),x);assert.deepEqual([...pics(b)].filter(x=>items.has(x.slice(6))&&!pics(d).includes(x)),[],id+' 품목 사진이 다른 자리로 갔습니다')}
  if(part==='words')assert.deepEqual(pics(b).sort(),pics(d).sort(),id+' 문구만 바꿨는데 사진이 바뀌었습니다')
  if(part==='color'){const w=({turn,theme,...x})=>J(x);assert.equal(w(b),w(orig(id)?fit(d,pkg):normalize(d)))}}
}
console.log('PASS 한 번에 바꾸기: 사진만, 문구만, 색상만, 섹션 모양만 '+n+'가지')
// 직접 고친 곳은 그대로 남는다
{const pack=understand('중고노트북매입').pack,pkg=P('mall');let d=make('mall','중고노트북매입');const mine={src:'img-'+'a'.repeat(64),fx:50,fy:50,z:1};d.sections[0].d.title='제가 쓴 제목';d.data.banners.length&&(d.data.banners[0].image=mine);d.data.items[0].price='123,000원';d=normalize(d)
 for(let i=0;i<4;i++){for(const part of ['words','photos'])d=normalize(renew(d,part,{pack,pkg})||d)}
 assert.equal(d.sections[0].d.title,'제가 쓴 제목');assert.equal(d.data.items[0].price,'123,000원');if(d.data.banners.length)assert.equal(d.data.banners[0].image.src,mine.src)
 const all=renew(d,'words',{pack,pkg,keep:false});assert.notEqual(J(all),J(d))}
{const pkg=P('cafe'),pack=understand('중고노트북매입').pack;let d=make('cafe','중고노트북매입');const k=Object.keys(d.t).find(k=>d.t[k].length>6);d.t[k]='제가 쓴 문장입니다';d=fit(d,pkg);for(let i=0;i<3;i++)d=fit(renew(d,'words',{pack,pkg})||d,pkg);assert.equal(d.t[k],'제가 쓴 문장입니다')}
console.log('PASS 직접 고친 문구, 사진, 금액 유지')
// 전체 디자인을 바꿔도 품목과 제목이 옮겨 간다
{const q='중고노트북매입',pack=understand(q).pack,edit=d=>{const x=structuredClone(d);x.data.items[0]={...x.data.items[0],name:'레노버 요가 9i',price:'777,000원'};x.data.items.length=5;x.sections[0].d.title='우리 제목';return normalize(x)}
 for(const [a,b] of [['mall','look'],['mall','cafe'],['mall','pension-05'],['cafe','mall'],['cafe','car']]){
  const from=P(a),to=P(b);let old=make(a,q);if(orig(a)){const r=renew(old,'color',{pack,pkg:from})||old;const L=Object.keys(old.l).find(k=>Object.values(old.l[k][0]).includes(pack.items[0].name)&&Object.values(old.l[k][0]).some(v=>v?.src));const c=Object.keys(old.l[L][0]).find(c=>old.l[L][0][c]===pack.items[0].name);old.l[L][0][c]='레노버 요가 9i';old=fit(old,from)}else old=edit(old)
  assert(itemsOf(old,pack,from),a+' 고친 품목을 찾지 못했습니다');const fresh=make(b,q),next=carry(old,!orig(a)&&!orig(b)?compose(to,pack,{label:q,info,data:old.data}):fresh,{pack,from,to}),out=orig(b)?fit(next,to):normalize(next)
  assert(J(out).includes('레노버 요가 9i'),a+' → '+b+' 품목이 옮겨지지 않았습니다');if(!orig(a)&&!orig(b))assert(J(out).includes('우리 제목'),a+' → '+b)}}
console.log('PASS 전체 디자인을 바꿔도 고친 품목과 제목 유지')
assert([...PEOPLE].every(k=>Object.hasOwn(stock,k)))
// 출처를 확인할 수 없는 인물 사진은 새로 만드는 홈페이지 어디에도 들어가지 않는다
for(const id of [...Object.keys(latest).filter(x=>!['refer','slip'].includes(x)),...originals().map(o=>o.id)])for(const q of ['카페','한식당','미용실','필라테스','헬스장','중고차','회사','네일샵','술집','빵집','한복대여','펜션','옷가게','노트북공장','수영장','사진관']){const d=make(id,q),t=P(id);for(const x of pics(d))assert(!PEOPLE.has(x.slice(6)),id+' '+q+' '+x);if(orig(id)){assert(!FACE.test(JSON.stringify([d.i,d.l])),id+' '+q);for(const [k,s] of Object.entries(t.i))if(!s.g&&FACE.test(s.v||''))assert(d.i[k],id+' '+q+' '+k);for(const [k,L] of Object.entries(t.l))if(FACE.test(JSON.stringify(L.rows)))assert(d.l[k],id+' '+q+' '+k)}}
console.log('PASS 확인되지 않은 인물 사진 없음')
// 표시 의무가 있는 사진이 들어오면 저자, 제목, 원본, 라이선스를 적고, AI 예시 그림은 예시라고 적는다. (지금은 표시 의무가 없는 사진만 쓴다)
assert(Object.values(stock).every(x=>!x[2]),'출처 표시가 필요한 사진을 넣었다면 아래 검사를 실제 화면으로 넓히세요')
{const {renderPage}=await import('./render.mjs'),{render}=await import('./orig-render.mjs'),{media}=await import('../../templates/registry.mjs')
 stock.c1=['/tpl/media/v3/c1.webp','시험 사진',{t:'Test <photo>',a:'A & B',l:'CC BY 4.0',u:'https://creativecommons.org/licenses/by/4.0',s:'https://example.com/p'}];stock['x-shop1']=['/tpl/media/v3/x-shop1.webp','예시 그림',{ai:1}]
 const swap=(d,f)=>{let n=0;return JSON.parse(J(d),(k,v)=>v&&typeof v==='object'&&/^media:/.test(v.src||'')?f(v,n++):v)},id='img-'+'b'.repeat(64),opts={css:'',media,image:u=>u===id?'/api/studio?id='+u:''},at={fx:50,fy:50,z:1}
 for(const t of ['mall','cafe']){const page=d=>orig(t)?render(P(t),d,{base:'',image:opts.image}):renderPage(d,opts),d=make(t,'중고노트북매입');assert(!page(d).includes('id="gp-credit"')&&!page(d).includes('<!--gp-credit-->'),t)
  const h=page(swap(d,(v,n)=>({...at,src:n%2?'media:c1':'media:x-shop1'})));assert.equal(h.split('id="gp-credit"').length,2,t);for(const v of ['Test &#60;photo&#62;','A &#38; B','CC BY 4.0','https://creativecommons.org/licenses/by/4.0','https://example.com/p','AI로 생성한 매장 예시 이미지입니다'])assert(h.includes(v),t+' 표시 누락 '+v)
  assert(!page(swap(d,()=>({...at,src:id}))).includes('id="gp-credit"'),t+' 내 사진으로 바꿨는데 출처가 남았습니다');assert(page(swap(d,()=>({...at,src:id,orig:'media:c1'}))).includes('id="gp-credit"'),t+' 잘라 쓴 사본에 출처가 없습니다')}
 delete stock.c1;delete stock['x-shop1'];console.log('PASS 사진 출처와 AI 예시 표시')}
