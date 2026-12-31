// 마이페이지(#/mypage)를 my/page.js 로 바꾼다. experience/install.mjs 보다 먼저 실행한다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t),hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const file='public/assets/index-vf1xhrg0.js'
let js=read(file)
// 옛 마이페이지를 통째로 바꾼다. 로그인 여부와 로그아웃은 본문이 이미 하던 것을 그대로 쓴다
const start=js.indexOf('function B8(){let{token:e,access:r,query:t}=Sr(),a=Le(),i=Ya()'),end=js.indexOf('var sH=Object.keys(Tt)',start),old=js.slice(start,end)
if(start<0||end<0||old.length>30000||!old.includes('children:"로그인이 필요합니다"')||!old.endsWith('}'))throw Error('Missing my page')
js=js.slice(0,start)+'function B8(){let{access:r,query:t}=Sr(),a=Le(),i=Ya();window.gpMyPage={logout:()=>i.mutate(void 0,{onSettled:()=>{window.location.hash="top"}}),fresh:()=>a.invalidateQueries({queryKey:["viewer-access"]})};return s("gp-my",{at:t.isLoading?"wait":r?.user?"in":"out"},r?.user?.id??"out")}'+js.slice(end)
// 마이페이지에는 회사 소개 바닥글을 붙이지 않는다
const foot='s("main",{children:l==="mypage"?s(B8,{}):s(E8,{mode:l},l)}),s(LH,{showAdmin:a})'
if(js.split(foot).length!==2)throw Error('Missing my page shell')
js=js.replace(foot,()=>'s("main",{children:l==="mypage"?s(B8,{}):s(E8,{mode:l},l)}),l==="mypage"?null:s(LH,{showAdmin:a})')
write(file,js);execFileSync('node',['--check',file])

const pic=n=>{const b=fs.readFileSync('my/'+n+'.webp'),u='/my-'+n+'-'+hash(b)+'.webp';fs.writeFileSync('public'+u,b);return u}
const src=read('my/page.js');if(src.split('/*SRC*/').length!==2)throw Error('Missing my page pictures')
const page=src.replace('/*SRC*/',()=>'SRC='+JSON.stringify({blocks:pic('blocks'),pick:pic('pick')})),url='/my-page-'+hash(page)+'.js'
write('public'+url,page);execFileSync('node',['--check','public'+url])
// 마이페이지로 들어왔을 때만 받는다
const html=read('public/index.html');if(html.split('</head>').length!==2)throw Error('My page head')
write('public/index.html',html.replace('</head>',()=>'<script>(()=>{let on;const go=()=>{if(on||location.hash!=="#/mypage")return;on=1;const s=document.createElement("script");s.src="'+url+'";document.head.append(s)};addEventListener("hashchange",go);go()})()</script></head>'))
console.log('My page installed',page.length)
