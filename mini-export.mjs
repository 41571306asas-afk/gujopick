import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
import {examples,origin} from './mini-shared.mjs'
import {meta,cards} from './mini-cards.mjs'
const dir='miniapp'
fs.mkdirSync(dir+'/pages',{recursive:true})
fs.writeFileSync(dir+'/next.config.mjs',`export default {output:'export',reactStrictMode:true,devIndicators:false,experimental:{cpus:2},env:{NEXT_PUBLIC_MINI_LIVE:process.env.MINI_LIVE!=='0'&&process.env.GEMINI_API_KEY?'1':'0',NEXT_PUBLIC_KAKAO_JS_KEY:process.env.NEXT_PUBLIC_KAKAO_JS_KEY||''}}`)
fs.writeFileSync(dir+'/pages/_app.jsx',"import './mini.css'; export default function App({Component,pageProps}){return <Component {...pageProps}/>}")
fs.writeFileSync(dir+'/pages/profile.jsx',fs.readFileSync('mini-page.jsx','utf8').replace("import './mini.css'",''))
fs.copyFileSync('mini-shared.mjs',dir+'/pages/mini-shared.mjs')
run(process.execPath,['node_modules/tailwindcss/lib/cli.js','-i','mini.css','-o',dir+'/pages/mini.css','--content','./mini-page.jsx','--minify'],{stdio:'inherit'})
run(process.execPath,['node_modules/next/dist/bin/next','build',dir,'--webpack'],{stdio:'inherit',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}})
fs.cpSync(dir+'/out/_next','public/_next',{recursive:true})
for(let [font,source] of [['kr','noto-sans-kr/files/noto-sans-kr-korean-700-normal'],['title','anton/files/anton-latin-400-normal']])fs.copyFileSync('node_modules/@fontsource/'+source+'.woff2','public/mini-'+font+'.woff2')
for(let f of ['anton','noto-sans-kr'])fs.copyFileSync('node_modules/@fontsource/'+f+'/LICENSE','public/mini-'+f+'-license.txt')
const html=fs.readFileSync(dir+'/out/profile.html','utf8').replace('<html','<html lang="ko"')
fs.writeFileSync('public/profile.html',html)
for(const p of Object.values(examples))fs.copyFileSync('.'+p.atlas,'public'+p.atlas)
for(const id of ['minjun','yuna','minjun+yuna','yuna+minjun']){
 const list=id.split('+').map(k=>examples[k]),parts=await cards(list,list.map(p=>fs.readFileSync('.'+p.atlas)))
 const base='/mini-'+id
 fs.writeFileSync('public'+base+'-feed.jpg',parts[0]);fs.writeFileSync('public'+base+'-story.jpg',parts[1])
 fs.writeFileSync('public'+base+'.html',meta(html,list,origin+base+'-feed.jpg'))
}

for(const f of ['booth.html','booth-client.js','booth-sample.webp','booth-solo.webp'])fs.copyFileSync(f,'public/'+f)
