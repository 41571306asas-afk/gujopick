// 구조픽 ME 페이지 맨 아래 '나도 무료 페이지 만들기' 배너를 누르면 구조픽 ME와 구조픽 중에 고르게 한다
// 일반 페이지(me.html), 앱 화면형 페이지(me-acts.js), 전용 명함(cards/)이 함께 쓴다. 창을 못 띄우면 전처럼 구조픽 ME로 간다
(()=>{
const CSS=`dialog{box-sizing:border-box;width:264px;max-width:calc(100% - 32px);margin:auto auto calc(24px + env(safe-area-inset-bottom));padding:8px;border:0;border-radius:24px;background:#fff;color:#14171c;font:500 12px/1.4 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;letter-spacing:-.025em;word-break:keep-all;text-align:center;overflow:hidden;box-shadow:0 24px 60px -16px rgba(8,16,40,.5)}
dialog::backdrop{background:rgba(13,18,30,.4);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
h2,button{position:absolute;width:1px;height:1px;margin:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
button:focus-visible{top:10px;right:10px;width:auto;height:auto;padding:5px 10px;border-radius:9px;clip-path:none;background:#14171c;color:#fff;font:inherit}
div{display:grid;grid-template-columns:1fr 1fr;gap:6px}
a{display:block;min-width:0;padding:7px 4px 11px;border-radius:17px;background:radial-gradient(95% 62% at 50% 34%,#fff,#eef2f9);color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent;transition:box-shadow .3s,transform .25s cubic-bezier(.2,.8,.2,1)}
a:active{transform:scale(.96)}
img{display:block;width:66px;height:66px;margin:0 auto 1px;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
b{display:block;font-size:14.500px;line-height:1.35;font-weight:700;letter-spacing:-.04em}small{display:block;margin-top:1px;font-size:12px;color:#59616c}
:focus-visible{outline:3px solid #0a6cff;outline-offset:-2px}
dialog[open]{animation:pop .38s cubic-bezier(.16,1,.3,1)}dialog[open]::backdrop{animation:in .25s}dialog[open] img{animation:rise .7s cubic-bezier(.16,1,.3,1) .04s backwards}dialog[open] a+a img{animation-delay:.1s}
@keyframes pop{from{opacity:0;transform:translateY(16px) scale(.94)}}@keyframes in{from{opacity:0}}@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.8)}}
@media(hover:hover){a:hover{box-shadow:0 0 0 2px #1a5cf0}a:hover img{transform:translateY(-3px) scale(1.06)}}
@media(min-width:540px){dialog{margin:auto}}
@media(prefers-reduced-motion:reduce){dialog[open],dialog[open]::backdrop,dialog[open] img{animation:none}a,img{transition:none}}`
const art=['me','home'].map(n=>'/assets/pick/'+n+'.webp?v=1'),load=()=>{for(const u of art)new Image().src=u}
// 그림은 손님이 화면을 내리거나 누르기 시작할 때 미리 받아 둔다
for(const t of ['scroll','pointerdown'])addEventListener(t,load,{once:true,capture:true,passive:true})
let box,me,pick
function make(){
 const host=document.createElement('div');host.id='gpPick';document.body.append(host)
 const card=(i,name,text)=>'<a rel="nofollow"><img src="'+art[i]+'" width="560" height="560" alt="" draggable="false"><b>'+name+'</b><small>'+text+'</small></a>'
 host.attachShadow({mode:'open'}).innerHTML='<style>'+CSS+'</style><dialog aria-labelledby="t"><h2 id="t">무엇을 만들어 볼까요?</h2><div>'+card(0,'구조픽 ME','무료 프로필 링크')+card(1,'구조픽','가게 홈페이지')+'</div><button type="button">닫기</button></dialog>'
 box=host.shadowRoot.querySelector('dialog');[me,pick]=box.querySelectorAll('a')
 box.querySelector('button').onclick=()=>box.close()
 box.addEventListener('click',e=>{const r=box.getBoundingClientRect();if(e.target===box&&(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right))box.close()})
 addEventListener('pagehide',()=>box.close())
}
addEventListener('click',e=>{
 if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 const a=e.composedPath().find(x=>x.nodeName==='A');if(!a||a.getRootNode().host?.id==='gpPick')return
 let u;try{u=new URL(a.href)}catch{return}
 const sent=u.pathname==='/api/account'&&u.searchParams.get('mevia')&&u.searchParams.get('src')==='profile'
 // 견본 페이지의 같은 배너는 소개한 사람이 없어 바로 만들기로 간다. 편집 화면의 미리보기에서는 띄우지 않는다
 if(!sent&&!(u.pathname==='/me/editor'&&document.body.classList.contains('public')&&a.textContent.includes('나도 무료 페이지 만들기')))return
 try{
  if(!box)make()
  me.href=u.href;if(sent)u.searchParams.set('to','pick');pick.href=sent?u.href:'https://gujo.me/'
  box.showModal();e.preventDefault();e.stopImmediatePropagation()
 }catch{}
},true)
})()
