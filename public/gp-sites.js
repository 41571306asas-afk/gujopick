// 마이페이지 맨 위의 '내 홈페이지'. 로그인한 사장님이 만든 홈페이지를 모두 보여 주고, 누르면 그 홈페이지의 관리페이지(/maker.html#/desk/번호)로 간다.
// 홈페이지를 새로 만들면 저절로 여기에 나온다. 불러오지 못해도 관리페이지로 가는 단추는 남긴다.
(()=>{
 const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';')
 const post=(url,body)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>{const v=await r.json().catch(()=>({}));if(!r.ok)throw Error(v.error||'');return v})
 const state=o=>!o?['','공개 전']:o.paid?['on','정식 운영 중']:o.open?['wait','무료 공개 중']:['','지금은 닫혀 있음']
 const CSS=`:host{display:block;margin:0 0 16px;font-family:inherit;letter-spacing:-.025em;color:#191f28}section{background:#fff;border:1px solid #e2e7ef;border-radius:20px;padding:22px}header{display:flex;align-items:center;justify-content:space-between;gap:12px}h2{margin:0;font-size:20px;letter-spacing:-.04em}a{font:inherit;font-weight:700;text-decoration:none;border-radius:12px;min-height:46px;padding:0 18px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;box-sizing:border-box}a:focus-visible{outline:3px solid #9dbdf8;outline-offset:2px}.go{background:#2064e8;color:#fff}.go:hover{background:#1853c8}.sub{background:#eef3fd;color:#1a4fb8}.new{min-height:44px;padding:0 6px;color:#2064e8;font-size:15px}
  ul{list-style:none;margin:10px 0 0;padding:0}li{display:flex;align-items:center;gap:10px;padding:14px 0;border-top:1px solid #edf0f5}li:first-child{border-top:0}li div{flex:1;min-width:0}b{display:block;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}small{display:flex;align-items:center;gap:7px;margin-top:3px;font-size:14px;color:#566173}i{font-style:normal;width:8px;height:8px;border-radius:50%;background:#aeb8c6;flex:none}i.on{background:#12a150}i.wait{background:#e08a00}em{font-style:normal;color:#c9360b;font-weight:700}p{margin:10px 0 16px;color:#566173;font-size:15px;line-height:1.6}
  @media(max-width:560px){section{padding:18px}li{flex-wrap:wrap}li div{flex:1 1 100%}li a{flex:1}}`
 customElements.define('gp-sites',class extends HTMLElement{
  async connectedCallback(){
   if(this.shadowRoot)return
   const root=this.attachShadow({mode:'open'}),draw=(body,add='')=>{root.innerHTML=`<style>${CSS}</style><section aria-label="내 홈페이지"><header><h2>내 홈페이지</h2>${add}</header>${body}</section>`}
   draw('<p role="status">불러오는 중입니다.</p>')
   let L,N={}
   try{L=(await post('/api/projects',{action:'site.list'})).sites}catch{return draw('<p>만든 홈페이지의 주문, 문의, 매출을 한곳에서 봅니다.</p><a class="go" href="/maker.html">관리페이지 열기</a>')}
   if(!L.length)return draw('<p>아직 만든 홈페이지가 없습니다. 업종만 적으면 바로 만들어 볼 수 있습니다.</p><a class="go" href="/maker.html#/new">홈페이지 만들기</a>')
   const show=()=>draw(`<ul>${L.map(s=>{const [c,t]=state(s.order),n=N[s.id]?.todo||0,id=encodeURIComponent(s.id);return `<li><div><b>${h(s.shop||'이름 없는 홈페이지')}</b><small><i class="${c}"></i>${t}${n?` <em>확인할 주문 ${n}건</em>`:''}</small></div><a class="sub" href="/maker.html#/edit/${id}">수정하기</a><a class="go" href="/maker.html#/desk/${id}">관리하기</a></li>`}).join('')}</ul>`,'<a class="new" href="/maker.html#/new">새로 만들기</a>')
   show()
   try{N=await post('/api/shop',{op:'counts'});if(Object.values(N).some(x=>x.todo))show()}catch{}
  }
 })
})()
