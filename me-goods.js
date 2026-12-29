// 구조픽 ME 상품 상세 화면과 구매 후기. me.html이 도구를 넘겨 부른다
window.GP_ME_GOODS=T=>{
const {$,esc,api,bizWon,payCan,paySeller,copy,toast,modal,shrink,pub,demo}=T
const kinds=['goods','digital','vod'],has=b=>kinds.includes(b.kind),rated=b=>[...kinds,'reservation'].includes(b.kind)&&b.data?.reviews!==false
const cut=x=>x.was>x.price&&x.price?Math.round((1-x.price/x.was)*100):0
const price=x=>{const n=cut(x);return n?'<em>'+n+'%</em> '+bizWon(x.price)+' <s>'+bizWon(x.was)+'</s>':bizWon(x.price)}
const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.600 9.400l6.500-.9z"/></svg>'
const stars=n=>'<span class="gsStars" role="img" aria-label="별점 '+n+'점">'+[1,2,3,4,5].map(i=>'<i'+(i<=Math.round(n)?' class="on"':'')+'>'+star+'</i>').join('')+'</span>'
const day=v=>new Date(v).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric'})
const marks=t=>esc(t).replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__|~~([^~\n]+)~~|==([^=\n]+)==/g,(_,a,b,c,d)=>a?'<strong>'+a+'</strong>':b?'<u>'+b+'</u>':c?'<s>'+c+'</s>':'<mark>'+d+'</mark>')
const css=`
.bizCopy strong em{font-style:normal;color:var(--sale,#d92d3a)}.bizCopy strong s,.gsPrice s{font-weight:450;opacity:.55;font-size:.86em}
.site .bizSummary{position:relative}.bizOpen{position:absolute;inset:-6px;border-radius:12px}.bizOpen:focus-visible{outline:2px solid var(--pop);outline-offset:0}
.bizMark{display:inline-flex!important;flex-wrap:wrap;align-items:center;gap:0 10px;margin-top:6px;font-size:14px;opacity:.86;background:none;border:0;padding:0;color:inherit;font-family:inherit;position:relative;z-index:1}.bizMark[hidden]{display:none!important}.bizMark span{display:inline-flex;align-items:center;gap:4px}.bizMark svg{width:15px;height:15px;fill:#f5a400}
#gsSheet{position:fixed;inset:0;margin:auto;padding:0;border:0;width:min(480px,100vw);height:min(860px,92dvh);max-width:none;max-height:none;border-radius:26px;background:#fff;color:#161a20;overflow:hidden;box-shadow:none;font:500 16px/1.6 "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.015em;word-break:keep-all;overflow-wrap:anywhere;text-align:left}
#gsSheet::backdrop{background:#10182880}#gsSheet[open]{display:grid;grid-template-rows:minmax(0,1fr) auto}
#gsSheet p,#gsSheet h2,#gsSheet h3{padding:0}:where(#gsSheet) :is(p,h2,h3){margin:0}#gsSheet button{font:inherit;color:inherit;cursor:pointer;width:auto;margin:0;letter-spacing:inherit}#gsSheet :focus-visible{outline:2px solid #1f62f2;outline-offset:2px}
.gsBody{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}.gsTop{position:absolute;z-index:3;inset:0 0 auto;height:60px;padding:0 12px;display:flex;align-items:center;gap:10px;pointer-events:none}.gsTop b{flex:1;min-width:0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:680;opacity:0}.gsTop.on{background:#fff}.gsTop.on b{opacity:1}#gsSheet .gsTop.on button{box-shadow:none}.gsTop button{pointer-events:auto;display:grid;place-items:center;width:44px!important;height:44px;border:0;border-radius:50%;background:#fffffff0;box-shadow:0 1px 6px #1018282e;padding:0}.gsTop svg{width:21px;height:21px;fill:none;stroke:#161a20;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gsShots{position:relative;background:#f3f4f7}.gsRoll{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.gsRoll::-webkit-scrollbar{display:none}.gsRoll img{flex:0 0 100%;width:100%;aspect-ratio:1;object-fit:cover;scroll-snap-align:start;display:block}.gsRoll img.whole{object-fit:contain}
.gsCount{position:absolute;right:14px;bottom:14px;padding:3px 11px;border-radius:20px;background:#161a20b8;color:#fff;font-size:14px;font-variant-numeric:tabular-nums}.gsShots>button{position:absolute;top:50%;translate:0 -50%;width:40px!important;height:40px;border:0;border-radius:50%;background:#fffffff0;display:none;place-items:center;padding:0;box-shadow:0 1px 6px #1018282e}.gsShots>button svg{width:19px;height:19px;fill:none;stroke:#161a20;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.gsShots>button:first-of-type{left:12px}.gsShots>button:last-of-type{right:12px}@media(hover:hover){.gsShots>button:not([hidden]){display:grid}}
.gsHead{padding:22px 20px 20px;border-bottom:8px solid #f3f4f7}.gsHead.bare{padding-top:70px}.gsHead h2{font-size:22px;line-height:1.38;font-weight:720;letter-spacing:-.03em}.gsPrice{display:block;margin-top:8px;font-size:24px;font-weight:760;letter-spacing:-.035em;font-variant-numeric:tabular-nums}.gsPrice em{font-style:normal;color:#d92d3a}.gsPrice s{font-size:16px;letter-spacing:-.02em}
.gsMeta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:10px!important;color:#4c5665;font-size:15px}.gsMeta button{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:0;min-height:32px;font-weight:620;color:#161a20}.gsMeta svg{width:17px;height:17px;fill:#f5a400}.gsMeta:empty{display:none}.gsHead>p:last-child:not(.gsMeta){margin-top:12px;color:#38414f}
.gsTabs{position:sticky;top:60px;z-index:2;display:flex;background:#fff;border-bottom:1px solid #e6e8ed;padding:0 8px}.gsTabs button{flex:1;min-height:52px;border:0;background:none;color:#5c6573;font-weight:620;border-bottom:2px solid transparent;padding:0 4px;border-radius:0;font-size:16px}.gsTabs button[aria-selected=true]{color:#161a20;border-bottom-color:#161a20}
.gsPane{padding:22px 20px 34px;min-height:220px}.gsPane[hidden]{display:none}.gsText{white-space:pre-wrap;color:#262c35;line-height:1.75}.gsText mark{background:#fff1b8;color:inherit}.gsNone{color:#5c6573}.gsPane h3{font-size:17px;font-weight:700;letter-spacing:-.025em;margin:0 0 8px}.gsPane h3:not(:first-child){margin-top:26px}
.gsScore{display:grid;grid-template-columns:auto 1fr;gap:4px 22px;align-items:center;padding:0 0 20px;border-bottom:1px solid #eceef2}.gsScore b{font-size:40px;line-height:1.1;font-weight:760;letter-spacing:-.05em;display:block}.gsBars{display:grid;gap:3px}.gsBars div{display:grid;grid-template-columns:30px 1fr 30px;gap:8px;align-items:center;font-size:13.5px;color:#5c6573;font-variant-numeric:tabular-nums}.gsBars i{display:block;height:6px;border-radius:6px;background:#eceef2;overflow:hidden}.gsBars i::after{content:"";display:block;height:100%;width:var(--w);background:#f5a400;border-radius:6px}.gsBars span:last-child{text-align:right}
.gsStars{display:inline-flex;gap:1px;vertical-align:-3px}.gsStars i{display:block;width:17px;height:17px}.gsStars svg{display:block;width:100%;height:100%;fill:#dfe2e8}.gsStars .on svg{fill:#f5a400}
.gsOne{padding:18px 0;border-bottom:1px solid #eceef2}.gsOne .who{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:center;font-size:14.5px;color:#5c6573;margin-top:2px}.gsOne .who b{color:#161a20;font-weight:640}.gsOne>p{margin-top:8px!important;white-space:pre-wrap;color:#262c35}.gsReply{margin-top:12px;padding:13px 15px;border-radius:14px;background:#f3f4f7;font-size:15px;white-space:pre-wrap}.gsReply b{display:block;font-size:14px;color:#4c5665;font-weight:640}
.gsMore{display:block;width:100%!important;min-height:48px;margin-top:16px!important;border:1px solid #d5dae2;border-radius:13px;background:#fff;font-weight:620!important}
.gsBuy{padding:12px 16px max(14px,env(safe-area-inset-bottom));background:#fff;border-top:1px solid #eceef2}#gsSheet .gsBuy button{display:block;width:100%;min-height:54px;border:0;border-radius:16px;background:#1f62f2;color:#fff;font-size:17px;font-weight:700}#gsSheet .gsBuy button:hover{background:#184fc6}#gsSheet .gsBuy button:disabled{background:#d5dae2;color:#5c6573;cursor:default}
@media(max-width:560px){#gsSheet{width:100vw;height:100dvh;border-radius:0}}
.gsSet{margin-top:16px}.gsSet>small{display:block;margin:4px 0 10px}.gsPics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:6px 0 4px}.gsPics>*{position:relative;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#f3f4f7;margin:0!important}.gsPics img{width:100%;height:100%;object-fit:cover;display:block}.gsPics button{position:absolute;top:3px;right:3px;width:24px!important;height:24px;min-width:0!important;min-height:0!important;padding:0!important;border:0;border-radius:50%;background:#161a20c9;color:#fff!important;font-size:12px!important;line-height:1}.gsPics label{display:grid!important;place-items:center;border:1px dashed #b8c0cd;color:#4c5665;cursor:pointer;font-size:14px;text-align:center}.gsPics input{position:absolute;inset:0;opacity:0;cursor:pointer;margin:0!important}.gsCk{display:flex!important;gap:8px;align-items:center;min-height:36px;margin:6px 0 0}.gsCk input{width:auto!important;margin:0}
.gsWrite{text-align:left;margin:18px 0 6px;padding-top:18px;border-top:1px solid #e6e8ed}.gsWrite h2{font-size:18px;margin:0 0 6px}.gsPick{display:flex;gap:4px;border:0;padding:0;margin:8px 0 10px}.gsPick label{position:relative;display:block!important;width:44px;height:44px;margin:0!important;cursor:pointer}.gsPick input{position:absolute;inset:0;width:100%!important;height:100%;opacity:0;margin:0!important;cursor:pointer}.gsPick svg{width:100%;height:100%;fill:#dfe2e8;padding:3px}.gsPick label.on svg{fill:#f5a400}.gsPick label:has(:focus-visible){outline:2px solid #1f62f2;border-radius:10px}
.gsDesk{display:grid;gap:0}.gsDesk .gsOne:first-child{padding-top:6px}.gsDesk .gsAct{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.gsDesk .gsAct button{width:auto;min-height:40px;padding:0 14px;border:1px solid #d5dae2;border-radius:11px;background:#fff;color:#161a20;font-weight:620;font-size:14.5px;margin:0}.gsDesk textarea{width:100%;margin:10px 0 0}`
const style=()=>{if(!document.getElementById('gsCss')){const s=document.createElement('style');s.id='gsCss';s.textContent=css;document.head.append(s)}}
style()
const icon={back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',share:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6"/></svg>',left:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 6-6 6 6 6"/></svg>',right:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.500 6 6 6-6 6"/></svg>'}
let sums={stars:{},sold:{}},open=null
const link=id=>{const u=new URL(location.href);u.searchParams.set('item',id);u.searchParams.delete('paid');return u}
const plain=()=>{const u=new URL(location.href);u.searchParams.delete('item');return u}

// 카드에 붙는 것: 상세 화면을 여는 자리와 별점
const card=b=>(pub&&has(b)?'<a class="bizOpen" data-id="'+esc(b.id)+'" data-item="'+esc(b.id)+'" href="?item='+esc(b.id)+'" aria-label="'+esc((b.label||'상품')+' 자세히 보기')+'"></a>':'')
const mark=b=>rated(b)||b.data?.sold?'<button type="button" class="bizMark" data-stars="'+esc(b.id)+'" hidden></button>':''
function after(root,d,slug,buy){
 const live=pub&&!demo,find=id=>(d.blocks||[]).find(b=>b.id===id&&!b.hidden)
 const go=(b,push=true,tab)=>sheet(b,{slug,live,push,tab,name:d.name,buy:()=>buy(b)})
 for(const a of root.querySelectorAll('a[data-item]'))a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault();go(find(a.dataset.item))}
 if(!pub)return
 const sync=()=>{const id=new URL(location.href).searchParams.get('item'),b=id&&find(id);if(b&&(has(b)||rated(b))){if(open?.id!==id)go(b,false)}else open?.shut(true)}
 if(after.back)removeEventListener('popstate',after.back);after.back=sync;addEventListener('popstate',sync);sync()
 if(!live||!(d.blocks||[]).some(b=>!b.hidden&&(rated(b)||b.data?.sold)))return
 api('reviewSum',{h:slug.toLowerCase()}).then(r=>{
  sums={stars:r.stars||{},sold:r.sold||{}}
  for(const el of root.querySelectorAll('[data-stars]')){
   const b=find(el.dataset.stars),s=sums.stars[b?.id],n=b?.data?.sold&&sums.sold[b.id];if(!s&&!n)continue
   el.hidden=false;el.innerHTML=[s&&'<span>'+star+'<b>'+Number(s[1]).toFixed(1)+'</b> 후기 '+s[0]+'</span>',n&&'<span>구매 '+Number(n).toLocaleString('ko-KR')+'</span>'].filter(Boolean).join(' ')
   el.setAttribute('aria-label',(b.label||'')+' '+el.textContent+' 보기');el.onclick=()=>go(b,true,s?'talk':'info')
  }
  open?.sum()
 }).catch(()=>{})
}

// 상세 화면
function sheet(b,{slug,live,push,tab='info',name='',buy}){
 open?.shut(true)
 const x={...(b.data||{})},box=document.createElement('dialog');box.id='gsSheet';box.setAttribute('aria-label',b.label||'상품 상세')
 const word={goods:'구매하기',digital:'구매하기',vod:'신청하기',reservation:'예약하기'}[b.kind],talk=rated(b)
 const paint=()=>{
  const pics=[x.photo,...(x.photos||[])].filter(Boolean),tabs=[['info','상품 정보'],talk&&['talk','후기'],['rule',b.kind==='goods'?'배송과 환불':'판매자와 환불']].filter(Boolean)
  box.innerHTML='<div class="gsBody"><div class="gsTop"><button type="button" data-shut aria-label="닫기">'+icon.back+'</button><b aria-hidden="true">'+esc(b.label||'')+'</b>'+(pub?'<button type="button" data-share aria-label="이 상품 공유하기">'+icon.share+'</button>':'<span style="width:44px"></span>')+'</div>'+
  (pics.length?'<div class="gsShots"><div class="gsRoll" tabindex="0" aria-label="상품 사진">'+pics.map((p,i)=>'<img alt="'+esc((b.label||'상품')+' 사진 '+(i+1))+'" src="'+esc(p)+'">').join('')+'</div>'+(pics.length>1?'<button type="button" data-roll="-1" aria-label="앞 사진" hidden>'+icon.left+'</button><button type="button" data-roll="1" aria-label="다음 사진">'+icon.right+'</button><span class="gsCount">1 / '+pics.length+'</span>':'')+'</div>':'')+
  '<div class="gsHead'+(pics.length?'':' bare')+'"><h2>'+esc(b.label||'상품 이름')+'</h2>'+(x.price?'<span class="gsPrice">'+price(x)+'</span>':'<span class="gsPrice" style="font-size:18px">가격은 문의해 주세요</span>')+'<p class="gsMeta"></p>'+(x.description?'<p>'+esc(x.description)+'</p>':'')+'</div>'+
  '<div class="gsTabs" role="tablist">'+tabs.map(([k,t])=>'<button type="button" role="tab" id="gst-'+k+'" aria-controls="gsp-'+k+'" data-tab="'+k+'">'+t+'</button>').join('')+'</div>'+
  '<div class="gsPane" role="tabpanel" id="gsp-info" aria-labelledby="gst-info">'+(x.detail?'<div class="gsText">'+marks(x.detail)+'</div>':'<p class="gsNone">'+(x.description?'위 설명이 전부예요. 더 궁금한 점은 판매자에게 물어보세요.':'아직 자세한 설명이 없어요.')+'</p>')+(x.options?.length&&b.kind!=='reservation'?'<h3>고를 수 있는 옵션</h3><p>'+x.options.map(esc).join(', ')+'</p>':'')+'</div>'+
  (talk?'<div class="gsPane" role="tabpanel" id="gsp-talk" aria-labelledby="gst-talk"><p class="gsNone">'+(live?'후기를 불러오고 있어요.':'산 분이 남긴 별점과 후기가 여기에 보여요.')+'</p></div>':'')+
  '<div class="gsPane" role="tabpanel" id="gsp-rule" aria-labelledby="gst-rule"><h3>'+(b.kind==='goods'?'배송, 교환, 환불':'이용과 환불')+'</h3>'+(x.policy?'<div class="gsText">'+marks(x.policy)+'</div>':'<p class="gsNone">판매자가 아직 적지 않았어요. 사기 전에 물어보세요.</p>')+'<h3>판매자</h3><p data-seller>'+esc(name||slug)+' (gujo.me/'+esc(slug)+')</p></div></div>'+
  '<div class="gsBuy"><button type="button" data-buy>'+(x.price?bizWon(x.price)+' '+word:word)+'</button></div>'
  const q=s=>box.querySelector(s),roll=q('.gsRoll')
  if(roll){for(const i of roll.children)i.onload=()=>i.classList.toggle('whole',Math.abs(i.naturalWidth/i.naturalHeight-1)>.45)
   const at=()=>Math.round(roll.scrollLeft/(roll.clientWidth||1)),turn=()=>{const i=at();if(q('.gsCount'))q('.gsCount').textContent=(i+1)+' / '+pics.length;for(const t of box.querySelectorAll('[data-roll]'))t.hidden=t.dataset.roll<0?i<=0:i>=pics.length-1}
   roll.onscroll=turn;for(const t of box.querySelectorAll('[data-roll]'))t.onclick=()=>roll.scrollTo({left:(at()+ +t.dataset.roll)*roll.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  const pick=(k,move)=>{for(const t of box.querySelectorAll('[data-tab]')){const on=t.dataset.tab===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;q('#gsp-'+t.dataset.tab).hidden=!on}
   aim=!!move;if(move)toTabs();if(k==='talk'&&live)talks();tab=k}
  for(const t of box.querySelectorAll('[data-tab]')){t.onclick=()=>pick(t.dataset.tab);t.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;const a=[...box.querySelectorAll('[data-tab]')],n=a[(a.indexOf(t)+(e.key==='ArrowRight'?1:-1)+a.length)%a.length];pick(n.dataset.tab);n.focus()}}
  q('[data-shut]').onclick=()=>me.shut();if(q('[data-share]'))q('[data-share]').onclick=()=>{const url=link(b.id).href;navigator.share?navigator.share({title:b.label,url}).catch(e=>{if(e.name!=='AbortError')copy(url)}):copy(url)}
  q('[data-buy]').onclick=()=>live||demo?buy():toast('미리보기예요. 공개한 페이지에서 주문을 받을 수 있어요.')
  const body=q('.gsBody'),line=()=>q('.gsTop').classList.toggle('on',body.scrollTop>q('.gsHead').offsetTop-(pics.length?56:0));body.onscroll=line;line()
  me.sum();pick(tab,tab==='talk')
  if(live&&x.stock!=null)api('capacity',{h:slug.toLowerCase(),d:{block:b.id}}).then(r=>{const left=Math.max(0,x.stock-(r.used||0));if(left<=0){q('[data-buy]').disabled=true;q('[data-buy]').textContent='품절됐어요'}else if(left<=10)q('.gsMeta').insertAdjacentHTML('beforeend','<span>'+left+'개 남았어요</span>')}).catch(()=>{})
  if(live)payCan(slug).then(c=>{const s=q('[data-seller]');if(c.open&&s)s.innerHTML=paySeller(c)})
 }
 // 후기로 바로 갈 때: 후기가 늦게 와서 길이가 늘어나면 한 번 더 맞춘다. 손님이 직접 움직이면 그만둔다
 let loaded=false,aim=false;const toTabs=()=>{const h=box.querySelector('.gsHead');box.querySelector('.gsBody').scrollTop=h.offsetTop+h.offsetHeight-60}
 for(const k of ['wheel','touchmove'])box.addEventListener(k,()=>{aim=false},{passive:true})
 const talks=async(page=0)=>{
  if(loaded&&!page)return;loaded=true
  const pane=box.querySelector('#gsp-talk')
  try{
   const r=await api('reviewLook',{h:slug.toLowerCase(),d:{block:b.id,page}});if(!pane.isConnected)return
   if(!page)pane.innerHTML=r.count?'<div class="gsScore"><div><b>'+Number(r.avg).toFixed(1)+'</b>'+stars(r.avg)+'</div><div class="gsBars">'+r.spread.map((n,i)=>'<div><span>'+(5-i)+'점</span><i style="--w:'+Math.round(n/r.count*100)+'%"></i><span>'+n+'</span></div>').join('')+'</div></div><div data-list></div>'+(r.hidden?'<p class="gsNone" style="margin-top:14px;font-size:14.5px">판매자가 가린 후기가 '+r.hidden+'개 있어요. 별점에는 들어가 있어요.</p>':''):'<p class="gsNone">아직 후기가 없어요. 산 분만 접수증에서 후기를 쓸 수 있어요.</p>'
   const list=pane.querySelector('[data-list]');pane.querySelector('.gsMore')?.remove();if(!list)return
   list.insertAdjacentHTML('beforeend',r.rows.map(one).join(''))
   if(aim&&!page){toTabs();aim=false}
   if(list.children.length<r.count-r.hidden){const m=document.createElement('button');m.type='button';m.className='gsMore';m.textContent='후기 더 보기';m.onclick=()=>{m.disabled=true;talks(page+1)};list.after(m)}
  }catch(e){loaded=page>0;if(!page)pane.innerHTML='<p class="gsNone">후기를 불러오지 못했어요. 잠시 후 다시 눌러 주세요.</p>';else{const m=pane.querySelector('.gsMore');if(m)m.disabled=false}}
 }
 let pushed=false
 const me={id:b.id,
  sum(){const m=box.querySelector('.gsMeta');if(!m)return;const s=sums.stars[b.id],n=x.sold&&sums.sold[b.id];m.innerHTML=[s&&'<button type="button">'+star+Number(s[1]).toFixed(1)+' 후기 '+s[0]+'개</button>',n&&'<span>'+Number(n).toLocaleString('ko-KR')+'명이 샀어요</span>'].filter(Boolean).join('');const t=box.querySelector('[data-tab=talk]');if(t&&s)t.textContent='후기 '+s[0];const btn=m.querySelector('button');if(btn)btn.onclick=()=>{t.click();aim=true;toTabs()}},
  shut(quiet){if(open===me)open=null;if(box.open)box.close();box.remove();document.documentElement.style.removeProperty('overflow');if(pub&&!quiet){if(pushed)history.back();else history.replaceState(null,'',plain())}}}
 open=me;document.body.append(box)
 box.addEventListener('cancel',e=>{e.preventDefault();me.shut()});box.onclick=e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)me.shut()}}
 // 창을 먼저 열어야 사진 높이와 탭 자리를 잴 수 있다
 box.showModal();paint();document.documentElement.style.overflow='hidden';box.querySelector('[data-shut]').focus({preventScroll:true})
 if(pub&&push){history.pushState({item:b.id},'',link(b.id));pushed=true}
 if(live&&x.more)api('item',{h:slug.toLowerCase(),d:{block:b.id}}).then(r=>{if(!r.b||open!==me)return;Object.assign(x,r.b.data);loaded=false;const y=box.querySelector('.gsBody').scrollTop,lost=box.contains(document.activeElement);paint();if(tab!=='talk')box.querySelector('.gsBody').scrollTop=y;if(lost)box.querySelector('[data-shut]').focus({preventScroll:true})}).catch(()=>{})
}
const one=r=>'<article class="gsOne">'+stars(r.stars)+'<div class="who"><b>'+esc(r.name)+'</b><span>'+day(r.created)+'</span>'+(r.choice?'<span>'+esc(r.choice)+'</span>':'')+(r.paid?'<span>결제 확인</span>':'')+'</div><p>'+esc(r.body)+'</p>'+(r.reply?'<div class="gsReply"><b>판매자 답글</b>'+esc(r.reply)+'</div>':'')+'</article>'

// 편집기: 상세 화면에 들어갈 내용
const keep=b=>'<label class="gsCk"><input type="checkbox" data-goods="reviews" '+(b.data?.reviews!==false?'checked':'')+'> 산 사람에게 후기 받기</label>'
function fields(b){
 const x=b.data||{};if(b.kind==='reservation')return keep(b);if(!has(b))return ''
 return (b.kind!=='goods'?'<div data-filebox></div><label>산 뒤 볼 수 있는 기간 (일)<input data-goods="days" inputmode="numeric" maxlength="4" value="'+(x.days||'')+'" placeholder="비우면 365일"></label>':'')+'<details class="gsSet" data-goodsset '+(x.detail||x.policy||x.photos?.length||x.was?'open':'')+'><summary>상품 상세 화면 꾸미기</summary><small>상품 사진이나 이름을 누르면 열리는 화면이에요.</small><b style="font-size:14px">사진 더 넣기 (최대 5장)</b><div class="gsPics">'+(x.photos||[]).map((p,i)=>'<div><img alt="추가 사진 '+(i+1)+'" src="'+esc(p)+'"><button type="button" data-drop="'+i+'" aria-label="추가 사진 '+(i+1)+' 지우기">✕</button></div>').join('')+((x.photos||[]).length<5?'<label>추가<input type="file" data-more multiple accept="image/jpeg,image/png,image/webp" aria-label="상품 사진 더 넣기"></label>':'')+'</div>'+
 '<label>할인 전 가격 (원)<input data-goods="was" inputmode="numeric" maxlength="8" value="'+(x.was||'')+'" placeholder="할인할 때만 적어요"></label><small data-was>실제로 팔던 가격만 적어 주세요. 할인율은 자동으로 계산돼요.</small>'+
 '<label>자세한 설명<textarea data-goods="detail" rows="7" maxlength="3000" placeholder="크기, 재료, 구성, 이런 분께 좋아요 같은 내용을 적어 주세요.">'+esc(x.detail)+'</textarea></label><small>**굵게** ==형광펜== 처럼 쓰면 꾸밀 수 있어요.</small>'+
 '<label>'+(b.kind==='goods'?'배송, 교환, 환불 안내':'이용과 환불 안내')+'<textarea data-goods="policy" rows="4" maxlength="800" placeholder="'+(b.kind==='goods'?'예) 결제 후 2일 안에 보내요. 받은 날부터 7일 안에 교환과 환불을 신청할 수 있어요.':'예) 자료를 열기 전에는 전액 환불해 드려요. 이용 기간은 받은 날부터 1년이에요.')+'">'+esc(x.policy)+'</textarea></label>'+keep(b)+
 '<label class="gsCk"><input type="checkbox" data-goods="sold" '+(x.sold?'checked':'')+'> 카드로 결제한 구매 수 보여 주기</label><button type="button" class="btn ghost wide" data-look>상세 화면 미리보기</button></details>'
}
function bind(b,el,{redraw,refresh,busy,slug,name,home}){
 const x=b.data
 for(const t of el.querySelectorAll('[data-goods]'))t.oninput=()=>{
  const k=t.dataset.goods
  if(k==='reviews'){if(t.checked)delete x.reviews;else x.reviews=false}
  else if(k==='sold'){if(t.checked)x.sold=true;else delete x.sold}
  else if(k==='was'){t.value=t.value.replace(/[^0-9]/g,'').slice(0,8);if(Number(t.value))x.was=Number(t.value);else delete x.was;const n=el.querySelector('[data-was]'),bad=x.was&&!(x.was>x.price);n.textContent=bad?'할인 전 가격은 파는 가격보다 커야 해요.':cut(x)?cut(x)+'% 할인으로 보여요. 실제로 팔던 가격만 적어 주세요.':'실제로 팔던 가격만 적어 주세요. 할인율은 자동으로 계산돼요.';n.classList.toggle('warn',!!bad)}
  else if(k==='days'){t.value=t.value.replace(/[^0-9]/g,'').slice(0,4);const n=Math.min(3650,Number(t.value));if(n)x.days=n;else delete x.days}
  else x[k]=t.value
 }
 const store=el.querySelector('[data-filebox]');if(store&&home())loadFiles().then(f=>f.seller(store,{handle:home(),block:b.id})).catch(()=>{})
 const more=el.querySelector('[data-more]')
 if(more)more.onchange=async()=>{
  const files=[...more.files].slice(0,5-(x.photos||[]).length);busy(1)
  try{for(const f of files)(x.photos||=[]).push(await shrink(f,false))}catch(e){toast(e.message)}finally{busy(-1);redraw();refresh()}
 }
 for(const t of el.querySelectorAll('[data-drop]'))t.onclick=()=>{x.photos.splice(+t.dataset.drop,1);if(!x.photos.length)delete x.photos;redraw();refresh()}
 const look=el.querySelector('[data-look]');if(look)look.onclick=()=>sheet(b,{slug:slug()||'내주소',name:name(),live:false,push:false,buy(){}})
}
let lib;const loadFiles=()=>window.GPMeFiles?Promise.resolve(window.GPMeFiles):lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='/me-files.js?v=1';s.onload=()=>ok(window.GPMeFiles);s.onerror=no;document.head.append(s)})
const valid=b=>!b.data?.was||b.data.was>b.data.price

// 접수증: 산 사람이 쓰는 후기
async function write(slot,token){
 let r;try{r=await api('reviewSlip',{d:{token}})}catch{return}
 if(r.off||!slot.isConnected||!r.ok&&!r.mine&&!r.why)return
 const box=document.createElement('section');box.className='gsWrite';slot.after(box)
 const show=()=>{const m=r.mine;box.innerHTML='<h2>내 후기</h2>'+one({stars:m.stars,name:m.name,body:m.body,reply:m.reply,created:m.created||Date.now()}).replace(/<span>[^<]*<\/span>/,'')+(m.hidden?'<small>판매자가 이 글을 가려서 페이지에는 별점만 반영돼요.</small>':'')+'<div class="row" style="gap:8px;margin-top:12px"><button type="button" class="btn ghost" data-fix>고치기</button><button type="button" class="warn" data-drop>지우기</button></div>'
  box.querySelector('[data-fix]').onclick=form;box.querySelector('[data-drop]').onclick=async()=>{if(!confirm('내 후기를 지울까요?'))return;try{await api('reviewDrop',{d:{token}});r.mine=null;r.ok?form():box.remove()}catch(e){toast(e.message)}}}
 const form=()=>{
  const m=r.mine||{};let n=m.stars||0
  box.innerHTML='<h2>후기 쓰기</h2><form><fieldset class="gsPick"><legend class="sr" style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden">별점</legend>'+[1,2,3,4,5].map(i=>'<label><input type="radio" name="stars" value="'+i+'" required aria-label="'+i+'점" '+(i===n?'checked':'')+'>'+star+'</label>').join('')+'</fieldset><div data-rest '+(n?'':'hidden')+'><label>어떠셨어요?<textarea name="body" required minlength="2" maxlength="500" rows="4" placeholder="써 보니 좋았던 점과 아쉬웠던 점을 적어 주세요.">'+esc(m.body||'')+'</textarea></label><label>보여 줄 이름<input name="name" maxlength="24" value="'+esc(m.name||'')+'" placeholder="비우면 구매자로 보여요"></label><label class="gsCk"><input type="checkbox" required> 이름과 후기가 판매 페이지에 공개되는 데 동의해요.</label><small>전화번호나 주소는 적지 마세요. 후기는 내가 지우거나 판매 페이지가 없어질 때까지 보여요.</small><p class="warn" role="alert"></p><button class="btn wide">'+(r.mine?'고친 후기 올리기':'후기 올리기')+'</button></div></form>'
  const f=box.querySelector('form'),paint=()=>{const v=Number(f.elements.stars.value||0);[...f.querySelectorAll('.gsPick label')].forEach((l,i)=>l.classList.toggle('on',i<v));if(v)f.querySelector('[data-rest]').hidden=false};paint();f.onchange=paint
  f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button'),no=f.querySelector('[role=alert]');btn.disabled=true;no.textContent=''
   try{const v={stars:Number(f.elements.stars.value),body:f.elements.body.value.trim(),name:f.elements.name.value.trim()};await api('reviewWrite',{d:{token,...v,consent:true}});r.mine={...r.mine,...v,name:v.name||'구매자'};show();toast('후기를 올렸어요. 고마워요!')}catch(err){no.textContent=err.message;btn.disabled=false}}
 }
 if(r.mine)show();else if(r.ok)form();else box.innerHTML='<h2>후기</h2><p class="muted">'+esc(r.why)+'</p>'
 try{if(sessionStorage.getItem('gp-me-review')){sessionStorage.removeItem('gp-me-review');box.scrollIntoView({block:'start'})}}catch{}
}

// 대시보드: 받은 후기에 답글 달기
async function desk(h,page=0){
 try{
  const r=await api('reviewDesk',{h,d:{page}});if(r.login)throw Error('다시 로그인해 주세요.')
  if(!page)modal('받은 후기','<p>'+(r.count?'후기 '+r.count+'개, 평균 '+Number(r.avg).toFixed(1)+'점'+(r.wait?', 답글을 기다리는 후기 '+r.wait+'개':''):'아직 받은 후기가 없어요. 산 분의 접수증에 후기 쓰기가 보여요.')+'</p>'+(r.count?'<small>가리면 글만 안 보이고 별점은 평균에 그대로 들어가요. 페이지에는 가린 후기 수가 표시돼요.</small>':'')+'<div class="gsDesk"></div>')
  const list=$('dialogContent').querySelector('.gsDesk');list.parentElement.querySelector('.gsMore')?.remove()
  for(const x of r.rows){
   const el=document.createElement('div');list.append(el)
   const draw=()=>{el.innerHTML=one(x).replace('</article>','<div class="gsAct"><button type="button" data-re>'+(x.reply?'답글 고치기':'답글 쓰기')+'</button><button type="button" data-hide>'+(x.hidden?'다시 보이기':'가리기')+'</button></div></article>').replace('<div class="who">','<div class="who"><span>'+esc(x.label)+(x.hidden?' (가림)':'')+'</span>')
    el.querySelector('[data-hide]').onclick=async e=>{e.target.disabled=true;try{await api('reviewHide',{h,d:{id:x.id,on:!x.hidden}});x.hidden=!x.hidden;draw()}catch(err){toast(err.message);e.target.disabled=false}}
    el.querySelector('[data-re]').onclick=()=>{el.querySelector('.gsAct').outerHTML='<form><textarea rows="3" maxlength="300" aria-label="답글" placeholder="고마운 마음이나 안내를 적어 주세요.">'+esc(x.reply||'')+'</textarea><button class="btn wide">답글 올리기</button></form>';const f=el.querySelector('form'),t=f.querySelector('textarea');t.focus();f.onsubmit=async e=>{e.preventDefault();f.querySelector('button').disabled=true;try{await api('reviewReply',{h,d:{id:x.id,text:t.value.trim()}});x.reply=t.value.trim()||null;draw()}catch(err){toast(err.message);f.querySelector('button').disabled=false}}}}
   draw()
  }
  if((page+1)*20<r.count){const m=document.createElement('button');m.type='button';m.className='btn ghost wide gsMore';m.textContent='더 보기';m.onclick=()=>{m.disabled=true;desk(h,page+1)};list.after(m)}
 }catch(e){toast(e.message)}
}
return {price,card,mark,after,fields,bind,valid,write,desk,loadFiles}
}
