// 프리뷰 전용. 로그인 없이 볼 수 있는 업종별 화면을 만든다. 운영 빌드에서는 실행하지 않는다.
import fs from 'node:fs'
import {packages,latest,industries,media,styles} from '../../templates/registry.mjs'
import {compose,matchIndustry} from './model.mjs'
import {renderPage} from './render.mjs'
import {fixtures} from './fixtures.mjs'
export function demo(out){
 if(process.env.VERCEL_ENV!=='preview')return
 fs.mkdirSync(out+'/template-demo',{recursive:true});const links=[]
 for(const id of Object.keys(latest))for(const f of fixtures){
  const pkg=packages[id+'@'+latest[id]],doc=compose(pkg,matchIndustry(industries,f.industry),{label:f.industry,info:f.info,data:f.data}),name=id+'-'+f.id
  fs.writeFileSync(`${out}/template-demo/${name}.html`,renderPage(doc,{css:styles[doc.tpl.style],media}));links.push([f.industry,name])
 }
 fs.writeFileSync(out+'/template-demo.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>견본 업종별 화면 | 구조픽 프리뷰</title><link rel="stylesheet" href="/maker/app/app.css"><style>.d{display:grid;grid-template-columns:1fr 1fr;gap:34px 26px}.d iframe{border:0;width:1440px;height:900px;transform-origin:0 0;pointer-events:none}.d>a{min-width:0}.d figure{margin:0 0 10px;overflow:hidden;border:1px solid var(--l);border-radius:12px;aspect-ratio:16/10}.d a{text-decoration:none;color:inherit;font-weight:700;font-size:19px}@media(max-width:760px){.d{grid-template-columns:1fr}}</style></head><body><main class="page"><h1>하나의 견본, 다섯 업종</h1><p>같은 견본에 업종만 바꿔 적용한 화면입니다. 업체 정보는 시험용입니다.</p><p><a class="btnlike" href="/maker.html">직접 만들어 보기</a></p><div class="d">${links.map(([k,n])=>`<a href="/template-demo/${n}.html"><figure><iframe src="/template-demo/${n}.html" loading="lazy" tabindex="-1" title="${k}"></iframe></figure>${k}</a>`).join('')}</div></main><script>const f=()=>document.querySelectorAll('.d figure').forEach(x=>x.firstChild.style.transform='scale('+x.clientWidth/1440+')');f();onresize=f</script></body></html>`)
}
