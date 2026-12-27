(()=>{
 if(window!==window.top||document.querySelector('gp-quick'))return
 /*BAR*/
 const host=document.createElement('gp-quick')
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 const links=[
 ['AI 무료진단','/diagnosis','M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2V8M16 5H22'],
 ['전화','tel:07080271512','M3 4L8 3L10 8L7 10Q9 15 14 17L16 14L21 16L20 21C11 22 2 13 3 4Z'],
 ['포트폴리오','/portfolio','M3 6H21V21H3ZM8 6V3H16V6M3 11H21M10 11V13H14V11'],
 ['상담문의','/contact','M4 4H20Q22 4 22 7V15Q22 18 19 18H11L5 22V18H4Q2 18 2 15V7Q2 4 4 4ZM7 11H7.1M12 11H12.1M17 11H17.1'],
 ['홈','/','M2 11L12 3L22 11M5 9V21H10V15H14V21H19V9']
 ]
 const sample=document.body.dataset.gpSample
 if(sample)links.splice(2,0,['이 구조로 신청','/order.html?gpForm=1&sample='+encodeURIComponent(sample),'M5 4H19V20H5ZM8 12L11 15L16 9'])
 // 견본은 모두 직접 고칠 수 있다. /sites/ 견본의 편집기 이름은 업종-견본에서 뒤쪽이다.
 const mine=location.pathname.startsWith('/sites/')?(sample||'').split('-')[1]:sample||document.body.dataset.gpDemo
 if(mine)links.splice(3,0,['직접 만들기','/maker.html#/new/'+encodeURIComponent(mine),'M4 20L5 15L16 4L20 8L9 19ZM14 6L18 10'])
 root.innerHTML=`<style>
 :host{all:initial;position:fixed;z-index:39;right:14px;top:48%;transform:translateY(-50%);font-family:Pretendard,"Apple SD Gothic Neo",sans-serif;color:#172339}
 :host([hidden]){display:none}
 nav{padding:6px;background:#fffffff7;border-radius:36px;box-shadow:0 6px 32px #0e275322,0 0 0 1px #15214b0a;display:grid;gap:3px}
 a,button{border:0;text-decoration:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;line-height:1.2;font-family:inherit;font-size:11px;font-weight:700;letter-spacing:-.06em;color:inherit;transition:.2s;width:64px;height:60px;border-radius:32px}
 a:first-child,button{background:#205ef4;color:white}a:nth-child(4){background:#fff06d}a:hover,a:focus-visible{background:#13234c;color:#fff;transform:translateY(-2px)}
 button{display:none;cursor:pointer}svg{width:22px;height:22px}
 @media(max-width:1170px),(max-height:690px){
 :host{top:auto;bottom:calc(100px + env(safe-area-inset-bottom));right:0;transform:none}
 button{display:flex;width:32px;height:54px;letter-spacing:0;writing-mode:vertical-rl;border-radius:14px 0 0 14px;box-shadow:0 5px 22px #00114030;margin-left:auto}
 nav{display:none;margin-bottom:8px}nav.open{display:grid;margin-right:8px;max-height:calc(100dvh - 190px);overflow:auto}
 a{height:52px}
 }
 </style><nav aria-label="빠른 메뉴" id="quick">${links.map(([t,url,d])=>`<a href="${url}" title="${t==='전화'?'070-8027-1512':t}"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>${t}</a>`).join('')}</nav><button aria-label="빠른 메뉴" aria-controls="quick" aria-expanded="false">메뉴</button>`
 const btn=root.querySelector('button'),menu=root.querySelector('nav')
 function toggle(open){menu.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);btn.textContent=open?'닫기':'메뉴'}
 btn.onclick=()=>toggle(!menu.classList.contains('open'))
 menu.onclick=()=>toggle(false)
 function visibility(){host.hidden=/^#\/(admin|my|login|signup|auth)/.test(location.hash)||location.hostname.startsWith('me.')}
 visibility();addEventListener('hashchange',visibility)
 document.addEventListener('click',e=>{if(e.target!==host)toggle(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
})()
