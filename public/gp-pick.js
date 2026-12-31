// 구조픽 ME 페이지 맨 아래 '나도 무료 페이지 만들기' 배너를 누르면 구조픽 ME와 구조픽 중에 고르게 한다
// 일반 페이지(me.html), 앱 화면형 페이지(me-acts.js), 전용 명함(cards/)이 함께 쓴다. 창을 못 띄우면 전처럼 구조픽 ME로 간다
(()=>{
const CSS=`dialog{box-sizing:border-box;width:100%;max-width:100%;max-height:94%;margin:auto 0 0;padding:34px 16px calc(18px + env(safe-area-inset-bottom));border:0;border-radius:32px 32px 0 0;background:#fff;color:#14171c;font:500 15px/1.5 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;letter-spacing:-.025em;word-break:keep-all;text-align:left;overflow:hidden auto}
dialog::before{content:"";position:absolute;top:10px;left:50%;width:38px;height:4px;margin-left:-19px;border-radius:9px;background:#d5dae1}
dialog::backdrop{background:rgba(13,18,30,.46);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px)}
h2{margin:0 52px 20px 8px;font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-.045em}
div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
a{position:relative;display:block;min-width:0;padding:0 18px 20px;border-radius:26px;background:radial-gradient(95% 62% at 50% 34%,#fff,#eef2f9);color:inherit;text-decoration:none;overflow:hidden;-webkit-tap-highlight-color:transparent;transition:box-shadow .3s,transform .25s cubic-bezier(.2,.8,.2,1)}
a:active{transform:scale(.975)}
img{display:block;width:calc(100% + 28px);height:auto;aspect-ratio:1;margin:2px -14px 4px;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
b{display:block;font-size:19px;line-height:1.3;font-weight:700;letter-spacing:-.04em}small{display:block;margin-top:5px;font-size:14.500px;line-height:1.45;color:#59616c}
button{position:absolute;top:26px;right:14px;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:#7b838e;cursor:pointer}button svg{width:20px;height:20px}
:focus-visible{outline:3px solid #0a6cff;outline-offset:2px}button:focus:not(:focus-visible){outline:0}
dialog[open]{animation:up .46s cubic-bezier(.16,1,.3,1)}dialog[open]::backdrop{animation:in .3s}dialog[open] img{animation:rise .8s cubic-bezier(.16,1,.3,1) .06s backwards}dialog[open] a+a img{animation-delay:.13s}
@keyframes up{from{transform:translateY(100%)}}@keyframes in{from{opacity:0}}@keyframes rise{from{opacity:0;transform:translateY(34px) scale(.86)}}@keyframes pop{from{opacity:0;transform:translateY(18px) scale(.97)}}
@media(hover:hover){a:hover{box-shadow:0 0 0 2px #1a5cf0}a:hover img{transform:translateY(-6px) scale(1.035)}button:hover{color:#14171c}}
@media(max-width:350px){a{padding:0 14px 16px}b{font-size:17px}small{font-size:13.500px}h2{font-size:21px}}
@media(min-width:540px){dialog{width:480px;margin:auto;padding:28px 20px 20px;border-radius:34px;box-shadow:0 40px 90px -24px rgba(8,16,40,.5)}dialog::before{display:none}button{top:20px}dialog[open]{animation-name:pop}a{padding:0 22px 24px}b{font-size:20px}small{font-size:15px}}
@media(prefers-reduced-motion:reduce){dialog[open],dialog[open]::backdrop,dialog[open] img{animation:none}a,img{transition:none}}`
const art=['me','home'].map(n=>'/assets/pick/'+n+'.webp?v=1'),load=()=>{for(const u of art)new Image().src=u}
// 그림은 손님이 화면을 내리거나 누르기 시작할 때 미리 받아 둔다
for(const t of ['scroll','pointerdown'])addEventListener(t,load,{once:true,capture:true,passive:true})
let box,me,pick
function make(){
 const host=document.createElement('div');host.id='gpPick';document.body.append(host)
 const card=(i,name,text)=>'<a rel="nofollow"><img src="'+art[i]+'" width="560" height="560" alt="" draggable="false"><b>'+name+'</b><small>'+text+'</small></a>'
 host.attachShadow({mode:'open'}).innerHTML='<style>'+CSS+'</style><dialog aria-labelledby="t"><h2 id="t">무엇을 만들어 볼까요?</h2><div>'+card(0,'구조픽 ME','무료로 만드는<br>프로필 링크')+card(1,'구조픽','우리 가게<br>홈페이지 제작')+'</div><button type="button" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></dialog>'
 box=host.shadowRoot.querySelector('dialog');[me,pick]=box.querySelectorAll('a')
 box.querySelector('button').onclick=()=>box.close()
 box.addEventListener('click',e=>{const r=box.getBoundingClientRect();if(e.target===box&&(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right))box.close()})
 addEventListener('pagehide',()=>box.close())
}
addEventListener('click',e=>{
 if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 const a=e.composedPath().find(x=>x.nodeName==='A');if(!a||a.getRootNode().host?.id==='gpPick')return
 let u;try{u=new URL(a.href)}catch{return}
 if(u.pathname!=='/api/account'||!u.searchParams.get('mevia')||u.searchParams.get('src')!=='profile')return
 try{
  if(!box)make()
  me.href=u.href;u.searchParams.set('to','pick');pick.href=u.href
  box.showModal();e.preventDefault();e.stopImmediatePropagation()
 }catch{}
},true)
})()
