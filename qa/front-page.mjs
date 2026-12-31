// 메인 첫 화면만 따로 띄워 보는 시험용 쪽. experience/install.mjs 와 같은 값으로 채운다.
// 실행: node --no-warnings qa/front-page.mjs /tmp/front && GP_PUBLIC=/tmp/front node --no-warnings qa/maker-server.mjs 4173
import fs from 'node:fs'
import {FRONT,SAMPLES,frontCard} from '../studio/showcase.mjs'
import {homeShelf} from '../hub/site/shelf.mjs'
const out=process.argv[2]||'/tmp/front',read=f=>fs.readFileSync('experience/'+f,'utf8'),write=(f,t)=>fs.writeFileSync(out+'/'+f,t)
fs.mkdirSync(out,{recursive:true})
const hero=read('hero.html').replace('<!--웹플랫폼-->',()=>homeShelf()).replace(/(<\w+ data-count>)\d+/g,(_,x)=>x+SAMPLES.length)
write('front.js',read('home.js').replace('/*FRONT*/[]',()=>JSON.stringify(FRONT.map(([word,ink,ids])=>({word,ink,cards:ids.map(frontCard)})))).replace('/*COUNT*/93',()=>String(SAMPLES.length)))
write('front.css',read('home.css'));write('ui.css',read('ui.css'));write('ui.js',read('ui.js').replace('/*BAR*/',()=>read('bar.js').replace(/\{\{(trade|hub)\}\}/g,'0원')))
write('index.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>첫 화면 시험</title><style>body{margin:0;font-family:"Pretendard Variable",Pretendard,"Noto Sans CJK KR",sans-serif}*,*:before,*:after{box-sizing:border-box}h1,h2,h3,p{margin:0;font-size:inherit;font-weight:inherit}img{display:block;max-width:100%}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}</style><link rel="stylesheet" href="/ui.css"><script defer src="/ui.js"></script><link rel="stylesheet" href="/front.css"><script src="/members.js"></script><script defer src="/front.js"></script></head><body data-gp-layout="overlay" class="gp-unified"><div class="gp-stage"><div>${hero}</div></div><script>addEventListener('load',()=>window.memberActions?.getViewerAccess().catch(()=>{}))</script></body></html>`)
