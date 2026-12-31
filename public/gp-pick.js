// 구조픽 ME 페이지 맨 아래 '나도 무료 페이지 만들기' 배너를 누르면 구조픽 ME와 구조픽 중에 고르게 한다
// 일반 페이지(me.html), 앱 화면형 페이지(me-acts.js), 전용 명함(cards/)이 함께 쓴다. 창을 못 띄우면 전처럼 구조픽 ME로 간다
(()=>{
const CSS=`dialog{box-sizing:border-box;width:100%;max-width:100%;margin:auto 0 0;padding:26px 20px calc(20px + env(safe-area-inset-bottom));border:0;border-radius:26px 26px 0 0;background:#fff;color:#17191c;font:500 16px/1.5 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;letter-spacing:-.025em;word-break:keep-all;text-align:left}
dialog::backdrop{background:rgba(16,20,28,.5)}dialog[open]{animation:up .32s cubic-bezier(.2,.8,.2,1)}dialog[open]::backdrop{animation:in .2s}@keyframes up{from{transform:translateY(60px);opacity:0}}@keyframes in{from{opacity:0}}
h2{margin:0 48px 18px 4px;font-size:22px;line-height:1.35;font-weight:700;letter-spacing:-.04em}
a{display:flex;align-items:center;gap:14px;box-sizing:border-box;padding:16px 14px 16px 16px;border-radius:18px;background:#f3f5f8;color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent}a+a{margin-top:10px}
a>svg:first-child{flex:none;width:48px;height:48px;padding:11px;box-sizing:border-box;border-radius:14px;background:#1f5fe8;color:#fff}a+a>svg:first-child{background:#17191c}a>svg:last-child{flex:none;width:20px;height:20px;color:#6b727b}
span{flex:1;min-width:0}b{display:block;font-size:18px;line-height:1.35;font-weight:700}small{display:block;margin-top:2px;font-size:14.500px;line-height:1.45;color:#4a5058}
button{position:absolute;top:18px;right:12px;display:grid;place-items:center;width:46px;height:46px;padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer}
:focus-visible{outline:3px solid #0a84ff;outline-offset:2px}@media(hover:hover){a:hover{background:#e9edf3}button:hover{background:#f3f5f8}}
@media(min-width:540px){dialog{width:400px;margin:auto;padding:26px 22px 22px;border-radius:26px}}@media(prefers-reduced-motion:reduce){dialog[open],dialog[open]::backdrop{animation:none}}`
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>',go=icon('<path d="m9 5 7 7-7 7"/>')
let box,me,pick
function make(){
 const host=document.createElement('div');host.id='gpPick';document.body.append(host)
 host.attachShadow({mode:'open'}).innerHTML='<style>'+CSS+'</style><dialog aria-labelledby="t"><h2 id="t">어떤 걸 만들어 볼까요?</h2><a rel="nofollow">'+icon('<rect x="6.500" y="2.500" width="11" height="19" rx="2.800"/><path d="M10 7.500h4M10 11h4M10 14.500h4"/>')+'<span><b>구조픽 ME</b><small>무료로 만드는 프로필 링크</small></span>'+go+'</a><a rel="nofollow">'+icon('<rect x="2.500" y="4" width="19" height="13" rx="2"/><path d="M2.500 8h19M9 20.500h6"/>')+'<span><b>구조픽</b><small>우리 가게 홈페이지 제작</small></span>'+go+'</a><button type="button" aria-label="닫기">'+icon('<path d="M6 6l12 12M18 6 6 18"/>').replace('<svg','<svg width="22" height="22"')+'</button></dialog>'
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
