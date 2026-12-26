(()=>{
 async function call(op,args={}){
  const r=await fetch('/api/booth',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...args})})
  if(!r.ok)throw Error(r.status===403?'대표 관리자 계정으로 다시 로그인해 주세요.':'불러오지 못했어요. 다시 시도해 주세요.')
  return op==='viewprint'?r.blob():r.json()
 }
 class BoothReport extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.urls=[];this.version=0}
  clear(){
   this.version++
   this.urls.forEach(u=>URL.revokeObjectURL(u));this.urls=[]
   this.shadowRoot.replaceChildren()
  }
  disconnectedCallback(){this.clear();clearInterval(this.timer);window.removeEventListener('pagehide',this.hide)}
  connectedCallback(){
   this.hide=()=>this.clear()
   window.addEventListener('pagehide',this.hide)
   this.timer=setInterval(()=>{if(!document.hidden)this.load(this.day)},300000)
   this.load()
  }
  async load(day){
   this.clear()
   const root=this.shadowRoot,v=this.version
   root.innerHTML=`<style>
    :host{display:block;background:white;border:1px solid #e0e6ef;border-radius:20px;color:#14213a;padding:clamp(14px,3vw,24px);margin-bottom:24px;font:14px/1.5 system-ui}
    header,.tools{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    h2{font-size:19px;margin:0}p,small{color:#576680}button,select{border:0;padding:9px 12px;border-radius:10px;font:inherit;cursor:pointer;background:#edf3ff;color:#1851cd}
    #cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:14px 0}
    #cards div{background:#f5f8fe;border-radius:14px;padding:12px}strong{display:block;font-size:24px}
    #gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr));gap:14px;margin:14px 0}
    img{display:block;width:100%;border-radius:10px;margin:8px 0}#gallery button{width:100%;font-size:13px}
    .table{max-height:230px;overflow:auto;margin-bottom:14px}table{width:100%;text-align:center;font-size:13px;white-space:nowrap}
    th{position:sticky;top:0;background:white}td,th{padding:6px;border-bottom:1px solid #edf1fa}
    summary{cursor:pointer;margin:12px 0;font-weight:bold}
   </style><header><h2>실사네컷 · 오늘</h2><button>새로고침</button></header>
   <div id="cards"></div><small>한국 시간 · 완성한 브라우저 기준으로 중복을 제외해요. 초대 촬영은 양쪽을 집계해요.</small>
   <details><summary>최근 30일 이용 내역</summary><div class="table"><table><thead><tr><th>날짜</th><th>이용자</th><th>완성</th><th>원본</th><th>초대</th><th>보관 중</th></tr></thead><tbody></tbody></table></div></details>
   <div class="tools"><b>보관 사진 · 7일</b><select aria-label="사진 날짜" hidden></select></div>
   <p role="status">기록 확인 중…</p><div id="gallery"></div>`
   const q=s=>root.querySelector(s),status=q('p'),dates=q('select')
   q('button').onclick=()=>this.load()
   try{
    const data=await call('report',{date:day})
    if(v!==this.version)return
    this.day=data.selected
    const t=data.days[0]
    for(const [label,count] of [['이용자(추정)',t.users],['완성 건수',t.total],['친구 초대 완성',t.invite],['보관 사진',t.saved]]){
     const card=document.createElement('div')
     card.textContent=label;card.append(document.createElement('strong'));card.lastChild.textContent=count;q('#cards').append(card)
    }
    for(const [i,d] of data.days.entries()){
     const row=q('tbody').insertRow()
     for(const val of [d.day,d.users,d.total,d.local,d.invite,d.saved])row.insertCell().textContent=val
     if(i<8)dates.add(new Option(d.day+' · '+d.saved+'장',d.day,false,d.day===data.selected))
    }
    dates.hidden=false;dates.onchange=()=>this.load(dates.value)
    status.textContent=data.pictures.length?'보관에 동의한 완성 사진 축소본만 표시해요.':'해당 날짜에 보관 중인 사진이 없어요.'
    let page=0
    const more=document.createElement('button');more.textContent='더 보기';root.append(more)
    const list=async()=>{
     more.disabled=true
     for(const item of data.pictures.slice(page,page+8)){
      if(v!==this.version)return
      const box=document.createElement('div'),pic=new Image(),del=document.createElement('button')
      box.textContent=new Date(item.time).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'})+' · '+({solo:'솔로',join:'초대',single:'함께','local-solo':'원본 솔로','local-single':'원본 함께'}[item.kind]||'네컷')
      pic.alt='보관 사진';del.textContent='보관 사진 삭제'
      del.onclick=async()=>{
       if(!confirm('관리자 보관 사진을 삭제할까요? 이용 통계는 유지돼요.'))return
       try{await call('forgetprint',{id:item.id});if(this.version===v)this.load(this.day)}catch(e){status.textContent=e.message}
      }
      box.append(pic,del);q('#gallery').append(box)
      try{
       const blob=await call('viewprint',{id:item.id})
       if(v!==this.version)return
       pic.src=URL.createObjectURL(blob);this.urls.push(pic.src)
      }catch(e){pic.alt=e.message}
     }
     page+=8;more.disabled=false;more.hidden=page>=data.pictures.length
    }
    more.onclick=list;await list()
   }catch(e){status.textContent=e.message}
  }
 }
 customElements.define('gp-booth-report',BoothReport)
})()
