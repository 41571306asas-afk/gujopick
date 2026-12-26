import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas'
import {card} from './mini-shared.mjs'
import fs from 'node:fs'
for(const [base,file,alias] of [['anton','anton-latin-400-normal','MiniTitle'],['noto-sans-kr','noto-sans-kr-korean-700-normal','MiniKR']]){
 const font='node_modules/@fontsource/'+base+'/files/'+file+'.woff2'
 GlobalFonts.register(fs.readFileSync(font),alias)
}
export async function cards(people,sheets){
 const images=await Promise.all(sheets.map(x=>loadImage(x)))
 return [false,true].map(story=>{const c=createCanvas(1080,story?1920:1080);card(c.getContext('2d'),people,images,story);return c.toBuffer('image/jpeg',94)})
}
export function meta(html,people,image){
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
 const title=escape(people.map(p=>p.name).join(' + ')+' · 구조픽 미니 프로필')
 html=html.replace(/<!--gp-search-->[\s\S]*?<!--\/gp-search-->|<!--gp-nav-->[\s\S]*?<!--\/gp-nav-->|<title[^>]*>[\s\S]*?<\/title>/g,'')
 return html.replace('</head>',()=>'<title>'+title+'</title><meta name="robots" content="noindex,follow"></head>').replace('</head>',()=>'<meta property="og:type" content="profile"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+escape(people.map(p=>p.bio).join(' · '))+'"><meta property="og:image" content="'+escape(image)+'"><meta property="og:image:width" content="1080"><meta property="og:image:height" content="1080"><meta name="twitter:card" content="summary_large_image"></head>')
}
