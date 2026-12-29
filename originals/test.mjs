// 원본 화면 견본의 편집 규칙 시험. 외부 요청 없이 실행한다: node --no-warnings originals/test.mjs
import fs from 'node:fs'
import {originals,original} from '../studio/site/originals.mjs'
import {composeOrig,fit,normalizeOrig,reviewOrig} from '../studio/site/orig-model.mjs'
import {render,csp} from '../studio/site/orig-render.mjs'
import {mutate} from './lib/doc.mjs'
let n=0;const ok=(v,m)=>{if(!v)throw Error('실패: '+m);n++},info={shop:'바람결상회',phone:'010-2222-3333',address:'강원 양양군 현남면 1',owner:'김하늘',registration:'123-45-67891',hours:'매일 09:00–21:00'}
const seen=h=>h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi,' ')
for(const {id} of originals()){
 const t=original(id),base=composeOrig(t,{info}),html=render(t,base,{nonce:'N1',lead:'/lead',image:()=>''}),text=seen(html)
 ok(html.includes('바람결상회')&&html.includes('010-2222-3333'),id+' 상호와 전화');ok(html.includes('123-45-67891'),id+' 사업자 표시')
 ok(!/예시입니다|견본입니다|체험판|시안입니다/.test(text),id+' 견본 안내 문구가 남음: '+(/.{0,30}(예시입니다|견본입니다|체험판|시안입니다)/.exec(text)||[''])[0])
 ok(!/<button class="cta" type="submit">\s*<\/button>/.test(html),id+' 글자가 빈 단추')
 for(const s of html.matchAll(/<script\b[^>]*>/g))ok(s[0].includes('nonce="N1"'),id+' 허용 표시 없는 스크립트 '+s[0].slice(0,80))
 const p=csp(t,'N1');ok(/^sandbox /.test(p)&&!/allow-same-origin/.test(p)&&/default-src 'none'/.test(p),id+' 격리');ok(!!t.d3===/wasm-unsafe-eval/.test(p),id+' 3D 견본에만 추가 허용')
 // 고객이 넣은 코드는 글자로만 나온다
 const bad=mutate(t,structuredClone(base),'xss'),out=render(t,bad,{nonce:'N1',lead:'/lead',image:()=>''});ok(!/<img src=x onerror/i.test(out),id+' 넣은 코드가 화면 구조로 들어감')
 // 견본에 없는 자리와 모양이 다른 값은 저장되지 않는다
 const odd=structuredClone(base);odd.t.nothere='x';odd.n.zzz=5;odd.theme.c.bad='red;}';odd.l.NOPE=[{$:0}];odd.i.zz={src:'https://evil.example/a.png'};const f=fit(odd,t);ok(!('nothere' in f.t)&&!('zzz' in f.n)&&!('bad' in f.theme.c)&&!('NOPE' in f.l)&&!('zz' in f.i),id+' 없는 자리')
 ok(JSON.stringify(fit(f,t))===JSON.stringify(f),id+' 다시 저장해도 같음')
}
// 3D 전시관: 정해진 값만, 견본 등록번호로는 정식 게시 불가
{const t=original('dealer-3d'),d=composeOrig(t,{info});d.l.CARS=structuredClone(t.l.CARS.rows);Object.assign(d.l.CARS[0],{model3d:'../../etc',fuel:'물',status:'판매완료',price:1234});const c=fit(d,t).l.CARS[0];ok(c.model3d===undefined&&c.fuel===undefined&&c.status==='판매완료'&&c.price===1234,'3D 전시관 고르기 값')
 ok(c.photos.length===4,'3D 전시관 사진 목록 유지');ok(reviewOrig(d,t,{paid:true}).block.some(x=>/꼭 표시/.test(x))&&!reviewOrig(d,t).block.length&&reviewOrig(d,t).warn.some(x=>/꼭 표시/.test(x)),'견본 등록번호 안내')}
// 노트북 3D: 치수는 범위 안에서만
{const t=original('supercar-device'),d=composeOrig(t,{info});d.l.ITEMS=structuredClone(t.l.ITEMS.rows);Object.assign(d.l.ITEMS[0],{w:99,screen:[0,0,2,1],quad:Array(12).fill(.5),name:'새 제품'});const c=fit(d,t).l.ITEMS[0];ok(c.w===undefined&&c.screen===undefined&&c.quad.length===12&&c.name==='새 제품','3D 치수 범위')
 ok(render(original('supercar'),composeOrig(original('supercar'),{info}),{}).includes('Lamborghini Huracan Evo'),'3D 모델 저작자 표시')}
// 네일: 손 사진을 바꾼 뒤 맞춘 손톱 자리만 저장하고 화면에 넘긴다. 손톱 찾기 코드는 견본과 편집기가 같아야 한다
{const t=original('tint'),d=composeOrig(t,{info}),q=[.3,.4,.2,.3,.03,-1],src='img-'+'a'.repeat(64);d.i.i1={src,fx:50,fy:50,z:1};d.l.SEAT=[0,1,2,3,4].map(i=>({$:i,...(i===1?{q}:i===2?{q:[1,2]}:i===3?{q:[9,9,9,9,9,9]}:{})}));const c=fit(d,t);ok(JSON.stringify(c.l.SEAT.map(r=>r.q||0))===JSON.stringify([0,q,0,0,0]),'손톱 자리 값');ok(render(t,c,{image:()=>'https://x.example/hand.jpg'}).includes('[0.3,0.4,0.2,0.3,0.03,-1]'),'손톱 자리가 화면에 전달')
 const code=s=>{const a=s.indexOf('const NAIL=');return a<0?'':s.slice(a,s.indexOf('return {load,learn,look',a))},A=code(fs.readFileSync(new URL('../samples/tint/index.html',import.meta.url),'utf8')),B=code(fs.readFileSync(new URL('../studio/site/app/nail-find.mjs',import.meta.url),'utf8'));ok(A.length>4000&&A===B,'손톱 찾기 코드가 견본과 편집기에서 같음')}
try{normalizeOrig({tpl:{}});ok(false,'빈 문서')}catch(e){ok(!/실패/.test(e.message),'빈 문서 거절')}
console.log('PASS 원본 화면 견본 '+originals().length+'종, 확인 '+n+'가지')
