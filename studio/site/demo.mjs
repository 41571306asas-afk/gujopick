// 프리뷰 전용. 로그인 없이 볼 수 있는 업종별 화면을 만든다. 운영 빌드에서는 실행하지 않는다.
import fs from 'node:fs'
import {packages,latest,industries,media,styles} from '../../templates/registry.mjs'
import {compose,matchIndustry} from './model.mjs'
import {renderPage} from './render.mjs'
import {fixtures} from './fixtures.mjs'
// 견본 모양을 보여주려고 프리뷰에만 넣는 예시. 고객 홈페이지에는 들어가지 않으며 화면 위에 예시라고 적는다.
const PRICE={phone:['1,150,000원','1,050,000원','620,000원','540,000원','980,000원','410,000원','210,000원','110,000원','790,000원','190,000원','430,000원'],pet:['15,000원부터','25,000원부터','45,000원부터','50,000원부터','70,000원부터'],hair:['18,000원','8,000원','90,000원부터','110,000원부터','80,000원부터','50,000원부터'],cafe:['4,000원','5,000원','6,500원','7,000원']}
export const NOTE='견본 화면입니다. 금액과 후기 자리는 예시입니다.'
// 시험용 품목에는 사진이 없으므로 사진이 맞는 업종 기본 품목으로 보여준다.
export const shown=({items,...d})=>d
export function example(doc){
 doc.data.items.forEach((x,i)=>{const v=PRICE[doc.ind.id]?.[i];if(v)x.price=v})
 if(!doc.data.reviews.length)doc.data.reviews=['짧은 제목이 들어갑니다','사진을 함께 넣을 수 있습니다','길이가 달라도 정돈됩니다','비워 두면 이 자리는 숨습니다'].map((title,i)=>({title,body:['실제로 받은 후기를 넣으면 이 모양으로 보입니다.','손님이 보내 준 사진과 글을 그대로 옮겨 적으세요.','한두 줄이어도 괜찮고, 여러 줄로 길게 적어도 카드 높이가 함께 맞춰집니다.','후기가 없을 때는 손님에게 보이지 않으니 나중에 채워도 됩니다.'][i],from:'예시',by:'작성자'}))
 return doc
}
export function demo(out){
 if(process.env.VERCEL_ENV!=='preview')return
 fs.mkdirSync(out+'/template-demo',{recursive:true});const links=[]
 for(const id of Object.keys(latest).filter(id=>packages[id+'@'+latest[id]].manifest.public!==false))for(const f of fixtures){
  const pkg=packages[id+'@'+latest[id]],doc=example(compose(pkg,matchIndustry(industries,f.industry),{label:f.industry,info:f.info,data:shown(f.data)})),name=id+'-'+f.id
  fs.writeFileSync(`${out}/template-demo/${name}.html`,renderPage(doc,{css:styles[doc.tpl.style],media,note:NOTE}));links.push([f.industry,name])
 }
 fs.writeFileSync(out+'/template-demo.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>견본 업종별 화면 | 구조픽 프리뷰</title><link rel="stylesheet" href="/maker/app/app.css"><style>.d{display:grid;grid-template-columns:1fr 1fr;gap:34px 26px}.d iframe{border:0;width:1440px;height:900px;transform-origin:0 0;pointer-events:none}.d>a{min-width:0}.d figure{margin:0 0 10px;overflow:hidden;border:1px solid var(--l);border-radius:12px;aspect-ratio:16/10}.d a{text-decoration:none;color:inherit;font-weight:700;font-size:19px}@media(max-width:760px){.d{grid-template-columns:1fr}}</style></head><body><main class="page"><h1>하나의 견본, 다섯 업종</h1><p>같은 견본에 업종만 바꿔 적용한 화면입니다. 업체 정보는 시험용입니다.</p><p><a class="btnlike" href="/maker.html">직접 만들어 보기</a></p><div class="d">${links.map(([k,n])=>`<a href="/template-demo/${n}.html"><figure><iframe src="/template-demo/${n}.html" loading="lazy" tabindex="-1" title="${k}"></iframe></figure>${k}</a>`).join('')}</div></main><script>const f=()=>document.querySelectorAll('.d figure').forEach(x=>x.firstChild.style.transform='scale('+x.clientWidth/1440+')');f();onresize=f</script></body></html>`)
}
