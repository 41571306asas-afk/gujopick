// 신년 이벤트 화면을 공개 폴더로 옮기고, 비밀 배너를 메인과 홈페이지 만들기에 붙인다. admin/install.mjs 다음에 실행한다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t),v=t=>createHash('sha256').update(t).digest('hex').slice(0,12)
export function install(count){
 fs.mkdirSync('public/ads',{recursive:true});for(const f of fs.readdirSync('ads/img'))fs.copyFileSync('ads/img/'+f,'public/ads/'+f)
 const js=read('ads/event.js'),src='/ads/event.js?v='+v(js);write('public/ads/event.js',js);execFileSync('node',['--check','public/ads/event.js'])
 let page=read('ads/2027.html');if(page.split('src="/ads/event.js"').length!==2||page.split('<!--N-->').length!==2)throw Error('Event page anchors')
 page=page.replace('src="/ads/event.js"','src="'+src+'"').replace(/<!--N-->\d+<!--\/N-->/,String(count));write('public/2027.html',page)
 for(const f of ['index.html','maker.html']){const t=read('public/'+f);if(t.split('</head>').length!==2)throw Error('Event banner '+f);write('public/'+f,t.replace('</head>',()=>'<script defer src="'+src+'"></script></head>'))}
 write('public/ads.html',read('public/ads.html').replace(/ads\.js(?:\?v=\w+)?"/,'ads.js?v='+v(read('public/ads.js'))+'"'));execFileSync('node',['--check','public/ads.js'])
 console.log('Event 2027 installed')
}
