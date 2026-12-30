// 견본 만들기. 실제 플랫폼과 같은 화면 코드에 예시 자료를 얹어, 서버 없이 이 기기 안에서만 움직이는 한 벌을 만든다.
// 실행: node hub/demo.mjs 폴더   (kind 하나만: node hub/demo.mjs 폴더 dent)
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {tools} from '../guard/tools.mjs'
const here=path.dirname(fileURLToPath(import.meta.url))
// 화면 코드를 한 파일로 묶고 이름을 줄인다. 실제 플랫폼에는 거래 규칙과 예시 자료를 넣지 않는다(규칙은 서버에만 있다).
// 시험하는 곳에서는 고치기 쉽게 원본 그대로 쓰고, HUB_MIN=1 이면 배포와 똑같이 묶는다
export const small=()=>!!(process.env.VERCEL||process.env.HUB_MIN)
export function pack(out,{live=false}={}){
 const T=tools();if(!T){if(process.env.VERCEL)throw Error('esbuild 가 없어 화면 코드를 묶을 수 없습니다');return false}
 T.buildSync({entryPoints:[here+'/app/app.js'],outfile:out+'/app.js',bundle:true,format:'esm',minify:true,legalComments:'none',charset:'utf8',target:'es2022',banner:{js:'/* (c) 구조픽 gujo.me. 허락 없는 복제, AI 학습, 비슷한 상품 제작을 금지합니다 */'},...(live?{external:['./demo.js','./local.js']}:{})});return true
}
export const cssOf=()=>{const s=fs.readFileSync(here+'/app/app.css','utf8'),T=small()&&tools();return T?T.transformSync(s,{loader:'css',minifyWhitespace:true,legalComments:'none',charset:'utf8'}).code:s}
export function demo(out,{img='',at='',title='웹플랫폼 여섯 개 체험판'}={}){
 fs.rmSync(out+'/js',{recursive:true,force:true});fs.mkdirSync(out+'/js',{recursive:true});if(!(small()&&pack(out+'/js')))for(const f of fs.readdirSync(here+'/app'))if(f.endsWith('.js')&&f!=='sw.js')fs.copyFileSync(here+'/app/'+f,out+'/js/'+f)
 fs.writeFileSync(out+'/app.css',cssOf());if(!img)fs.cpSync(here+'/img',out+'/img',{recursive:true})
 fs.writeFileSync(out+'/index.html',`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${title}</title>
${img?"":`<meta name="claude:search" content="손님, 업체, 운영자로 바꿔 가며 써 보는 웹플랫폼 체험판 여섯 개. 값어치는 명품 견적 비교, 문콕은 차 수리 견적, 솜씨장은 재능 장터, 일손은 동네 일손 찾기, 방구경은 집 꾸미기와 시공, 차구경은 자동차 꾸미기와 예약이다. 요청, 견적, 채팅, 거래, 후기, 입점 승인, 수수료, 꾸미기가 움직인다.">`}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<style>@font-face{font-family:Pretendard;src:url(${img}img/pretendard.woff2) format("woff2");font-weight:45 920;font-display:swap}</style>
<link rel="stylesheet" href="${at}app.css">${img?`<script>window.HUB_BASE=${JSON.stringify(img)}</script>`:""}
</head>
<body class="lobby">
<div id="bar"></div>
<div id="app"><p class="boot">여는 중이에요</p></div>
<div id="sheet"></div>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module" src="${at}js/app.js"></script>
</body>
</html>
`)
}
if(process.argv[1]===fileURLToPath(import.meta.url))demo(process.argv[2]||'public/platform-demo')
