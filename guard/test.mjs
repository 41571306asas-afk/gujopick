import assert from 'node:assert/strict'
import fs from 'node:fs'
import {isSample,redirects,robots,UA,NOTICE} from './list.mjs'
import {page,squeeze,markOf} from './build.mjs'
import {seal,OURS} from './seal.mjs'
import {hostOk} from './copies.mjs'
import {tools} from './tools.mjs'
const v=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url)));assert.deepEqual(v.redirects.filter(r=>r.destination===NOTICE),redirects(),'vercel.json 의 로봇 규칙이 guard/list.mjs 와 다릅니다')
for(const p of ['/samples/flower/','/wear/mono.html','/demo-cafe.html','/forge13.html','/platform/demo','/platform/demo/js/app.js','pension/01-forest-stay.html'])assert(isSample(p),p)
for(const p of ['/','/examples','/platform','/platform.html','/demo-original.html','/pricing','/app/mychak','/samples.js','/stayhome'])assert(!isSample(p),p)
// 견본 목록(studio/showcase.mjs)에 오른 화면은 하나도 빠지지 않아야 한다
{const {SAMPLES}=await import('../studio/showcase.mjs'),{demoURL}=await import('../seo/pages.mjs');for(const u of SAMPLES.map(demoURL))assert(isSample(u),'막기에서 빠진 견본 '+u+' — guard/list.mjs 의 SAMPLE_DIRS 에 폴더를 더하세요')}
const ua=new RegExp('^'+UA+'$');for(const s of ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)','Mozilla/5.0 (compatible; Claude-User/1.0; +Claude-User@anthropic.com)','python-requests/2.32','Mozilla/4.5 (compatible; HTTrack 3.0x; Windows 98)'])assert(ua.test(s),s)
for(const s of ['Mozilla/5.0 (iPhone; CPU iPhone OS 19_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.2 Mobile/15E148 Safari/604.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36','Mozilla/5.0 (Linux; Android 16; SM-S938N) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36;KAKAOTALK 2612500','Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)','Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/144.0.0.0 Safari/537.36','Mozilla/5.0 (compatible; OAI-SearchBot/1.3; +https://openai.com/searchbot)','facebookexternalhit/1.1;kakaotalk-scrap/1.0','NAVER(inapp; search; 2000; 12.13.1; 16PRO)','node'])assert(!ua.test(s),s)
const R=robots();assert(/User-agent: GPTBot\n(?:Disallow: .*\n)*Disallow: \/samples\/|User-agent: GPTBot\nDisallow: \/samples\//.test(R));assert(R.includes('Allow: /'))
// 표시 코드: 우리 주소에서는 아무것도 하지 않고, 다른 주소에서만 묻는다
const play=(host,protocol='https:',copy=true)=>{const log=[],doc={createElement:()=>({style:{}}),body:{appendChild:d=>log.push('bar')}};const f=new Function('location','fetch','document',seal('samples/flower',markOf('samples/flower')));f({hostname:host,protocol},u=>{log.push(u);return {then:g=>({then:k=>{k({copy});return {catch(){}}}})}},doc);return log}
for(const h of ['gujo.me','me.gujo.me','gujopick.com','gujopick-git-x-itpick.vercel.app','localhost','127.0.0.1',''])assert.equal(play(h).length,0,h);assert.equal(play('copy.kr','file:').length,0)
const c=play('copy.kr');assert(c[0].startsWith('https://gujo.me/api/hub?seal=copy.kr&s=samples/flower&m='));assert.equal(c[1],'bar');assert.equal(play('customer.kr','https:',false).length,1);assert(play('evil-gujo.me.kr').length>0)
assert(hostOk('copy.kr')&&hostOk('a.b-c.example.com')&&!hostOk('<script>')&&!hostOk('a')&&!hostOk('1.2.3.4'))
const T=tools();if(T){
 const h=page('<!doctype html><!-- 설명 --><!--[if IE]>x<![endif]--><style>/* 색 */ .a { color : red }</style><pre><!-- 남김 --></pre><script>// 비밀 설명\nconst 값 = 1; /* 끝 */ window.x = 값</script><script type="application/ld+json">{"a": 1}</script><script type="module">import a from "./a.js" // 설명\na()</script>',T)
 assert(!/설명|비밀|색 \*/.test(h),h);assert(h.includes('<!--[if IE]>')&&h.includes('<pre><!-- 남김 --></pre>')&&h.includes('{"a": 1}')&&h.includes('window.x=값'));assert.equal(squeeze('// 설명\nfunction a ( b ) { return b }','js',T).trim(),'function a(b){return b}')
}
console.log('PASS 베끼기 막기 규칙'+(T?'':' (코드 줄이기는 건너뜀)'))
