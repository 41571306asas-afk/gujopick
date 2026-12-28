// 프리뷰 전용. 로그인 없이 볼 수 있는 업종별 화면을 만든다. 운영 빌드에서는 실행하지 않는다.
import fs from 'node:fs'
import {packages,latest,industries,media,styles} from '../../templates/registry.mjs'
import {compose,matchIndustry} from './model.mjs'
import {renderPage} from './render.mjs'
import {fixtures} from './fixtures.mjs'
import {originals,original,retired} from './originals.mjs'
import {composeOrig} from './orig-model.mjs'
import {render,csp} from './orig-render.mjs'
import {understand} from './trade.mjs'
import {cross,same} from '../../originals/auto/cross.mjs'
// 견본 모양을 보여주려고 프리뷰에만 넣는 예시. 고객 홈페이지에는 들어가지 않으며 화면 위에 예시라고 적는다.
const PRICE={phone:['1,150,000원','1,050,000원','620,000원','540,000원','980,000원','410,000원','210,000원','110,000원','790,000원','190,000원','430,000원'],pet:['15,000원부터','25,000원부터','45,000원부터','50,000원부터','70,000원부터'],hair:['18,000원','8,000원','90,000원부터','110,000원부터','80,000원부터','50,000원부터'],cafe:['4,000원','5,000원','6,500원','7,000원']}
export const NOTE='견본 화면입니다. 금액, 지점, 후기 자리는 예시입니다.'
const SPOTS=[['강남점','서울'],['성수점','서울'],['인천점','인천'],['수원점','경기']],INNER={hair:['hair-studio','hair-mirror','hair-barber','hair-room'],pet:['pet-towel','pet-scissors','pet-bath','pet-corgi'],cafe:['cafe-room','cafe-bar','cafe-pour','cafe-filter'],phone:['phone-pair','phone-desk','phone-galaxy','phone-ipad'],company:['biz-room','biz-table','biz-chart','biz-sign']}
const won=n=>Math.round(n/1e4)*1e4+''
// 시험용 품목에는 사진이 없으므로 사진이 맞는 업종 기본 품목으로 보여준다.
export const shown=({items,staff,...d})=>d
export function example(doc){
 doc.data.items.forEach((x,i)=>{const v=PRICE[doc.ind.id]?.[i];if(v)x.price=v})
 if(doc.ind.id==='phone')doc.data.items.forEach(x=>{const n=+x.price.replace(/\D/g,'');x.grades=[['외관 깨끗함',1],['생활 흠집',.86],['액정 파손',.42]].map(([k,r])=>k+': '+Number(won(n*r)).toLocaleString('ko-KR')+'원').join('\n')})
 if(['wave','towns','margin'].includes(doc.tpl.id))doc.data.branches=SPOTS.map(([name,group],i)=>({name,group,address:'지점 주소가 들어갑니다',phone:'02-000-0000',hours:'매일 10:00–20:00',...(INNER[doc.ind.id]?{image:{src:'media:'+INNER[doc.ind.id][i],fx:50,fy:50,z:1}}:{})}))
 if(!doc.data.reviews.length)doc.data.reviews=['짧은 제목이 들어갑니다','사진을 함께 넣을 수 있습니다','길이가 달라도 정돈됩니다','비워 두면 이 자리는 숨습니다'].map((title,i)=>({title,body:['실제로 받은 후기를 넣으면 이 모양으로 보입니다.','손님이 보내 준 사진과 글을 그대로 옮겨 적으세요.','한두 줄이어도 괜찮고, 여러 줄로 길게 적어도 카드 높이가 함께 맞춰집니다.','후기가 없을 때는 손님에게 보이지 않으니 나중에 채워도 됩니다.'][i],from:'예시',by:'작성자'}))
 return doc
}
const MAP=[['01','phone-up.co.kr','gauge','phone'],['02','snphone.co.kr','fork','phone'],['03','repercent.com','mall','phone'],['04','kpetacademy.com','class','pet'],['05','theartpet.co.kr','wave','pet'],['06','avahair.co.kr','towns','hair'],['07','gohair.co.kr','look','hair'],['08','pschair.co.kr','margin','hair'],['09','lloydbomb.com','panels','hair']]
// 원본 화면 견본을 고객 업체 정보로 바꾼 모습. 실제 게시 화면과 같은 격리(sandbox)와 보안 규칙으로 띄운다.
export function originalDemo(out){
 const D=out+'/original-demo',info={shop:'바람결상회',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00',owner:'홍길동',registration:'000-00-00000'},box=(src,t)=>`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${t}</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe sandbox="allow-scripts allow-forms allow-popups" src="${src}" title="${t}"></iframe>`
 fs.mkdirSync(D,{recursive:true});const all=originals()
 for(const {id,title} of all){const t=original(id),policy=csp(t,'demo').replace(/sandbox [^;]*; /,'').replace(/ frame-ancestors [^;]*;/,'')
  fs.writeFileSync(`${D}/${id}-page.html`,render(t,composeOrig(t,{info}),{nonce:'demo',head:`<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="robots" content="noindex,nofollow">`}));fs.writeFileSync(`${D}/${id}.html`,box(id+'-page.html',title))}
 fs.writeFileSync(D+'/index.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>편집할 수 있는 견본 ${all.length}종 | 구조픽 프리뷰</title><link rel="stylesheet" href="/maker/app/app.css"><style>.o{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:26px 20px;margin-top:26px}.o img{width:100%;aspect-ratio:4/3;object-fit:cover;object-position:top;border-radius:12px;border:1px solid var(--l);display:block}.o b{display:block;margin-top:9px;font-size:17px}</style></head><body><main class="page"><h1>고객 이름으로 바꾼 견본 ${all.length}종</h1><p>프리뷰에서만 보이는 확인용 화면입니다. 상호 "바람결상회"가 들어간 모습입니다. <a href="/maker.html#/new">직접 만들기</a></p><div class="o">${all.map(o=>`<div><a href="${o.id}.html"><img src="${o.thumbs.pc}" alt="" loading="lazy"></a><b>${o.title}</b><small>${o.category}</small></div>`).join('')}</div></main></body></html>`)
}
// 업종 자동 구성 확인용. 견본마다 관계없는 업종을 넣은 화면과, 여러 화면을 한 번에 보는 판을 만든다.
// /qa-auto/#폭,높이,칸수,시작,개수,내린거리,묶음(a|b)
export function autoDemo(out){
 const D=out+'/qa-auto',full={shop:'바람결상회',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00',owner:'홍길동',registration:'000-00-00000'},L=[],start={shop:'바람결상회',phone:'02-000-0000'} // b 는 고객이 처음 보는 상태: 업체명과 연락처만 넣은 화면
 fs.mkdirSync(D,{recursive:true})
 for(const [id,...qs] of [...cross,...Object.entries(same).map(([id,q])=>[id,,,q])])qs.forEach((q,i)=>{if(!q||retired.has(id))return;const pack=understand(q).pack,name=id+['-a','-b','-n'][i]+'.html',info=i?start:full,head='<meta name="robots" content="noindex,nofollow">';L.push([name,id+' · '+q]);const key=id+'@'+latest[id]
  fs.writeFileSync(D+'/'+name,packages[key]?(d=>renderPage(d,{css:styles[d.tpl.style],media}))(compose(packages[key],pack,{label:q,info})):render(original(id),composeOrig(original(id),{label:q,info,pack}),{head}))})
 fs.writeFileSync(D+'/index.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>업종 자동 구성 확인</title><body aria-hidden="true"><style>body{margin:0;background:#222;overflow:hidden}div{position:absolute;overflow:hidden;background:#fff}iframe{border:0;transform-origin:0 0;display:block}b{position:absolute;left:0;top:0;background:#000c;color:#ff0;font:12px sans-serif;padding:1px 5px;z-index:2}</style><script>const L=${JSON.stringify(L)};function go(){document.querySelectorAll('p').forEach(x=>x.remove());const R=document.body.appendChild(document.createElement('p')).attachShadow({mode:'closed'});R.innerHTML='<style>div{position:absolute;overflow:hidden;background:#fff}iframe{border:0;transform-origin:0 0;display:block}b{position:absolute;left:0;top:0;background:#000c;color:#ff0;font:12px sans-serif;padding:1px 5px;z-index:2}</style>';const [w=390,h=844,c=8,s=0,n=8,y=0,g='a']=location.hash.slice(1).split(',').map((x,i)=>i<6?+x:x),A=L.filter(x=>x[0].endsWith('-'+g+'.html')).slice(s,s+n),W=innerWidth/c,k=(W-4)/w;A.forEach(([f,t],i)=>{const d=document.createElement('div');d.style.cssText='left:'+i%c*W+'px;top:'+Math.floor(i/c)*(h*k+4)+'px;width:'+(W-4)+'px;height:'+h*k+'px';const e=document.createElement('iframe');e.width=w;e.height=h;e.style.transform='scale('+k+')';e.src=f;e.onload=()=>{const go=()=>{const z=e.contentWindow,H=z.document.documentElement.scrollHeight;z.scrollTo({top:y<0?H:y<1&&y>0?(H-h)*y:y,behavior:'instant'})};go();setTimeout(go,900);setTimeout(go,2500)};const b=document.createElement('b');b.textContent=t;d.append(b,e);R.append(d)})}addEventListener('hashchange',go);addEventListener('DOMContentLoaded',go)</script>`)
}
// 견본 고르기에 쓰는 작은 그림을 찍는 화면. /qa-thumb/index.html 에서 PC(1280×800)와 모바일(390×844)을 나란히 본다.
export function thumbDemo(out){
 const D=out+'/qa-thumb',list=[['mall','중고폰 매입'],['gauge','중고폰 매입'],['fork','중고폰 매입']];fs.mkdirSync(D,{recursive:true})
 for(const [id,q] of list){const doc=compose(packages[id+'@'+latest[id]],understand(q).pack,{label:q,info:{shop:'전자마켓',phone:'02-000-0000',hours:'매일 10:00–20:00'}});fs.writeFileSync(`${D}/${id}.html`,renderPage(doc,{css:styles[doc.tpl.style],media,note:NOTE}))}
 fs.writeFileSync(D+'/index.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>견본 그림</title><style>body{margin:0;background:#888;display:flex;gap:10px;align-items:flex-start}iframe{border:0;flex:none;background:#fff}</style></head><body><script>const n=location.hash.slice(1)||'mall';document.write('<iframe scrolling="no" style="width:1280px;height:800px" src="'+n+'.html"></iframe><iframe scrolling="no" style="width:390px;height:844px" src="'+n+'.html"></iframe>')</script></html>`)
}
export function demo(out){
 if(process.env.VERCEL_ENV!=='preview')return
 originalDemo(out);autoDemo(out);thumbDemo(out)
 fs.mkdirSync(out+'/template-demo',{recursive:true})
 for(const id of Object.keys(latest).filter(id=>packages[id+'@'+latest[id]].manifest.public!==false))for(const f of fixtures){
  const pkg=packages[id+'@'+latest[id]],doc=example(compose(pkg,matchIndustry(industries,f.industry),{label:f.industry,info:f.info,data:shown(f.data)}))
  fs.writeFileSync(`${out}/template-demo/${id}-${f.id}.html`,renderPage(doc,{css:styles[doc.tpl.style],media,note:NOTE}))
 }
 const kind=Object.fromEntries(fixtures.map(f=>[f.id,f.industry])),title=id=>packages[id+'@'+latest[id]].manifest.title
 fs.writeFileSync(out+'/template-demo.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>신규 견본 9개 | 구조픽 프리뷰</title><link rel="stylesheet" href="/maker/app/app.css"><style>.d{display:grid;grid-template-columns:repeat(3,1fr);gap:40px 26px;margin-top:30px}.d>div{min-width:0}.d img{width:100%;display:block;border:1px solid var(--l);border-radius:12px;aspect-ratio:16/10;object-fit:cover;object-position:top}.d a{color:inherit}.d .t{text-decoration:none;font-weight:700;font-size:20px;display:block}.d .t img{margin-bottom:12px}.d p{margin:3px 0 0;font-size:15px}.d p a{margin-right:10px}@media(max-width:900px){.d{grid-template-columns:1fr 1fr}}@media(max-width:560px){.d{grid-template-columns:1fr}}</style></head><body><main class="page"><h1>신규 견본 9개</h1><p>주신 링크 순서대로 하나씩입니다. 업체 정보와 금액, 지점, 후기는 예시입니다.</p><p><a class="btnlike" href="/maker.html">직접 만들어 보기</a></p><div class="d">${MAP.map(([n,site,id,ind])=>`<div><a class="t" href="/template-demo/${id}-${ind}.html"><img src="/tpl/${id}/pc.webp" alt="">${n}. ${title(id)}</a><p>참고: ${site}</p><p>${fixtures.map(f=>`<a href="/template-demo/${id}-${f.id}.html">${kind[f.id]}</a>`).join(' ')}</p></div>`).join('')}</div></main></body></html>`)
}
