// 맨 아래(푸터) 글자. 대표가 메인에서 고친 값을 모든 쪽의 푸터와 이용약관에 입힌다. 저장: studio/foot.mjs, 고치는 도구: studio/site/app/foot-edit.mjs
(()=>{
 if(window.gpFoot)return
 const D=document,Q=(s,r=D)=>r.querySelector(s),A=(s,r=D)=>[...r.querySelectorAll(s)]
 const BIZ=['name','owner','number','address'],YEAR=String(new Date().getFullYear())
 let map={},seen=[],base={},ready=null,tool=null
 const main=()=>Q('nav[aria-label="푸터 메뉴"]')?.closest('footer')||null
 // 리액트가 그린 글 조각에는 자리표를 붙일 수 없어서 한 겹 감싼다
 const wrap=n=>{if(!n||n.nodeType!==3||!n.data.trim())return null;const s=D.createElement('span');n.before(s);s.append(n);return s}
 function find(){
  const L=[],add=(k,e)=>{if(e&&!seen.some(x=>x.e===e))L.push({k,e,was:e.textContent})}
  for(const box of A('.gp-company')){const b=A('.gp-data b',box);[Q('summary strong',box),...b.slice(0,3)].forEach((e,i)=>add(BIZ[i],e))}
  const f=main();if(f){
   const p=Q('p.max-w-sm',f),nav=Q('nav',f),mail=Q('a[href^="mailto:"]',f)
   add('tag',p&&A('span',p.parentElement).filter(e=>!e.children.length).at(-1));add('intro',p);A('h3',nav).forEach((e,i)=>add('h'+(i+1),e))
   for(const a of A('li a,p a',f)){const k=a.getAttribute('href');if(/^[#/]/.test(k)&&k!=='#/admin'&&!a.children.length)add('link:'+k,a)}
   if(mail&&!seen.some(x=>x.e===mail)){add('lead',wrap(mail.previousSibling));add('ask',wrap(mail.nextSibling));add('email',mail)}
   const tail=mail?.closest('div')?.parentElement;if(tail){const ps=A(':scope>p',tail);add('note',ps.at(-2));add('copy',ps.at(-1))}
  }
  for(const x of L)if(BIZ.includes(x.k)&&!base[x.k])base[x.k]=x.was
  seen=seen.filter(x=>x.e.isConnected).concat(L);return L
 }
 const now=x=>map[x.k]===undefined?x.was:x.k==='copy'?map.copy.replace('{년}',YEAR):x.k==='ask'&&map.ask?' '+map.ask:x.k==='lead'&&map.lead?map.lead+' ':map[x.k]
 function put(x){
  const t=now(x),e=x.e;if(e.isContentEditable)return
  if(e.textContent!==t)e.textContent=t
  // 비운 자리는 손님에게 숨긴다. 메뉴는 줄째로
  const row=e.closest('li')||e;row.hidden=!t.trim()&&!tool?.on;if(tool)e.classList.toggle('ft-0',!t.trim())
  if(x.k==='email')e.href='mailto:'+t
 }
 // 이용약관의 계약 정보 문장
 function terms(){
  if(!base.number||!BIZ.some(k=>map[k]!==undefined))return
  for(const p of A('main p,.gp-prerender p')){
   const old=p.dataset.gpWas||p.textContent;if(p.children.length||!old.includes('사업자등록번호 '+base.number))continue
   p.dataset.gpWas=old;let t=old.replace('운영사 '+base.name.replace(' (','('),()=>'운영사 '+(map.name||base.name.replace(' (','(')))
   for(const [k,w] of [['owner','대표자 '],['number','사업자등록번호 '],['address','사업장 소재지 ']])if(map[k])t=t.replace(w+base[k],()=>w+map[k])
   if(p.textContent!==t)p.textContent=t
  }
 }
 const paint=()=>{find();seen.forEach(put);terms();tool?.at(main())}
 const load=()=>ready??=fetch('/api/projects?hot=foot').then(r=>r.ok?r.json():null).then(v=>{if(v?.foot&&!tool)map=v.foot;paint()}).catch(()=>{})
 // 푸터가 보이거나 화면을 내리기 시작했을 때 한 번만 묻는다. 약관처럼 본문에 회사 정보가 있는 쪽은 바로 묻는다
 let eye=null
 function watch(){
  find();const e=main()||Q('.gp-company');if(ready){paint();return}
  if(!e)return;if(/terms/.test(location.pathname+location.hash))return load()
  if(!('IntersectionObserver' in window))return load();eye?.disconnect();eye=new IntersectionObserver(L=>{if(L.some(x=>x.isIntersecting)){eye.disconnect();load()}},{rootMargin:'1200px'});eye.observe(e)
  addEventListener('scroll',load,{once:true,capture:true,passive:true})
 }
 // 메인은 화면을 옮길 때마다 푸터를 새로 그린다. 보던 푸터가 사라졌을 때만 다시 찾는다
 let last=null,timer=0;const again=()=>{const e=main()||Q('.gp-company');if(e!==last){last=e;watch()}else if(ready)terms()}
 async function role(){
  if(window.gpRole!=='owner'){const t=tool;tool=null;t?.off();if(t)paint();return}
  if(tool||!main())return
  try{const m=await import('/maker/app/foot-edit.mjs');if(tool||window.gpRole!=='owner')return;const t=await m.edit({root:main,list:()=>seen,paint,map:v=>{if(v)map=v;return map},year:YEAR});if(!t)return;tool=t;ready=Promise.resolve();paint()}catch{tool=null}
 }
 window.gpFoot={paint}
 const go=()=>{again();if(Q('script[src*="/assets/index-"]')){new MutationObserver(()=>{if(last?.isConnected&&!/terms/.test(location.hash)||timer)return;timer=setTimeout(()=>{timer=0;again();role()},150)}).observe(D.body,{childList:true,subtree:true});addEventListener('gp-role',role);role()}}
 D.readyState==='loading'?addEventListener('DOMContentLoaded',go):go()
})()
