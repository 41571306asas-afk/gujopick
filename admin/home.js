// 총관리자 대시보드(#/admin). 사장님 관리페이지(studio/site/app/desk.mjs)와 같은 틀로 그린다.
// 상담과 회원은 관리자 화면이 이미 받아 둔 자료(window.gpAdminHome)를 쓰고, 나머지는 각 화면이 쓰는 대표 전용 통로에서 읽기만 한다.
(()=>{
if(customElements.get('gp-admin-home'))return
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n||0).toLocaleString('ko-KR'),won=n=>num(n)+'원'
const ic=n=>window.gpAdmin.ic(n),pic=d=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const AGAIN=pic('M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3.5v4h-4'),PLUS=pic('M12 5.5v13M5.5 12h13')
const kst=t=>new Date((t?Date.parse(t):Date.now())+324e5).toISOString().slice(0,10),moved=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10)
const D=(d,o={month:'long',day:'numeric',weekday:'short'})=>new Date(d+'T12:00:00').toLocaleDateString('ko-KR',o),S=d=>+d.slice(5,7)+'.'+ +d.slice(8,10)
const T=t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(t))/6e4));return m<1?'방금':m<60?m+'분 전':m<1440?Math.floor(m/60)+'시간 전':Math.floor(m/1440)+'일 전'}
const post=(url,body)=>fetch(url,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw Error(j.error||'불러오지 못했습니다. 새로고침해 주세요.');return j})
const FROM={instagram:'인스타그램',threads:'스레드',kakao:'카카오톡',naver:'네이버',google:'구글',facebook:'페이스북',youtube:'유튜브',daum:'다음',share:'공유 링크',qr:'QR코드',other:'기타',direct:'직접·출처 미상'},from=s=>(FROM[s.replace(/_ad$/,'')]||'기타')+(s.endsWith('_ad')?' 광고':'')
const PAGE={home:'메인',card:'공유 프로필',profile:'프로필 만들기',order:'홈페이지 신청',account:'로그인·회원',photo:'사진 서비스',booth:'실사네컷',sample:'견본',other:'그 밖의 화면'}
const TONE={new:'new',consulting:'go',draft_sent:'go',contracted:'ok',in_progress:'go',completed:'ok',closed:'off'}
const none=t=>'<p class="hq-0">'+t+'</p>',wait='<p class="hq-0" role="status">불러오는 중</p>'
const card=(cls,title,body,more='')=>'<section class="hq-c '+cls+'"><header><h2>'+title+'</h2>'+more+'</header>'+body+'</section>'
const link=(href,t)=>'<a href="'+href+'">'+t+'</a>',go=(tab,t)=>'<button type="button" class="hq-more" data-tab="'+tab+'">'+t+'</button>'

// ---- 막대그래프. 한 가지 값만 그리고, 누르거나 화살표로 하루씩 읽을 수 있다. 같은 숫자를 표로도 준다.
const nice=v=>{if(v<=4)return 4;const p=10**Math.floor(Math.log10(v)),x=v/p;return (x<=1?1:x<=2?2:x<=3?3:x<=4?4:x<=5?5:x<=8?8:10)*p}
function bars(el,L,key,unit){
 const W=Math.max(240,el.clientWidth),H=W<520?176:226,l=W<520?34:44,b=26,t=12,max=nice(Math.max(...L.map(x=>x[key]))),bw=(W-l)/L.length,w=Math.max(3,Math.min(34,bw-Math.max(2,bw*.36))),y=v=>t+(H-t-b)*(1-v/max),every=Math.max(1,Math.ceil(L.length/(W<520?5:8)))
 const bar=(x,i)=>{const v=x[key];if(v<=0)return '';const X=l+i*bw+(bw-w)/2,Y=Math.min(y(v),H-b-2),r=Math.min(4,w/2,H-b-Y);return '<path data-i="'+i+'"'+(i===L.length-1?' class="now"':'')+' d="M'+X.toFixed(1)+' '+(H-b)+'V'+(Y+r).toFixed(1)+'q0-'+r+' '+r+'-'+r+'h'+(w-2*r).toFixed(1)+'q'+r+' 0 '+r+' '+r+'V'+(H-b)+'z"/>'}
 el.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" tabindex="0" role="img" aria-label="'+D(L[0].d)+'부터 '+D(L.at(-1).d)+'까지. 화살표로 하루씩 읽을 수 있습니다."><g class="grid">'+[0,.5,1].map(f=>'<line x1="'+l+'" x2="'+W+'" y1="'+y(max*f)+'" y2="'+y(max*f)+'"/><text x="'+(l-8)+'" y="'+(y(max*f)+4)+'" text-anchor="end">'+num(max*f)+'</text>').join('')+L.map((x,i)=>(L.length-1-i)%every?'':'<text x="'+(l+i*bw+bw/2).toFixed(1)+'" y="'+(H-6)+'" text-anchor="'+(i===L.length-1&&bw<30?'end':'middle')+'">'+S(x.d)+'</text>').join('')+'</g><g class="mark">'+L.map(bar).join('')+'</g></svg><p class="hq-tip" hidden role="status"></p>'
 const tip=el.querySelector('.hq-tip'),svg=el.querySelector('svg'),marks=()=>el.querySelectorAll('.mark path');let at=-1
 const show=i=>{at=Math.max(0,Math.min(L.length-1,i));const x=L[at];tip.hidden=false;tip.innerHTML='<b>'+num(x[key])+unit+'</b><span>'+D(x.d)+'</span>';const cx=l+at*bw+bw/2,tw=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(W-tw,cx-tw/2))+'px';tip.style.top=Math.max(0,y(x[key])-tip.offsetHeight-8)+'px';marks().forEach(p=>p.classList.toggle('on',+p.dataset.i===at))}
 const hide=()=>{tip.hidden=true;at=-1;marks().forEach(p=>p.classList.remove('on'))}
 svg.onpointermove=svg.onpointerdown=e=>{const r=svg.getBoundingClientRect();show(Math.floor(((e.clientX-r.left)*W/r.width-l)/bw))};svg.onpointerleave=svg.onblur=hide
 svg.onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(!k)return;e.preventDefault();show(at<0?L.length-1:at+k)}
}
const change=(a,b,name)=>b?a===b?name+'과 같습니다':name+'보다 <b class="'+(a>b?'up':'down')+'">'+num(Math.abs(Math.round((a-b)/b*100)))+'% '+(a>b?'늘었습니다':'줄었습니다')+'</b>':a?name+'에는 기록이 없습니다':''
const METRIC={v:['방문자','명'],p:['조회수','회'],a:['상담신청','건'],m:['새 회원','명']}

// 메뉴를 옮겼다가 돌아오면 받아 둔 자료로 바로 그리고 뒤에서 새로 받는다.
const kept={},view={range:7,metric:'v',day:0}
class Home extends HTMLElement{
 static observedAttributes=['stamp']
 attributeChangedCallback(a,old){if(this.on&&old!==null)this.own()}
 connectedCallback(){
  if(this.on)return;this.on=true
  const steps=this.H.steps.filter(s=>s.id!=='closed')
  this.innerHTML='<div class="hq"><header class="hq-top"><h1>'+D(kst(),{month:'long',day:'numeric'})+' <span>'+D(kst(),{weekday:'long'})+'</span></h1><button type="button" class="hq-live" data-tab="visits"><i></i><span>접속 확인 중</span></button><span class="hq-sp"></span><button type="button" class="hq-b" data-again aria-label="새로고침">'+AGAIN+'</button><button type="button" class="hq-b main" data-add>'+PLUS+'<span>상담 등록</span></button></header><div class="hq-body">'
   +'<section class="hq-c hq-now"><div class="hq-today"></div><div class="hq-chart"></div></section>'
   +'<section class="hq-flow" aria-label="상담 진행 단계"><ol style="--n:'+steps.length+'"></ol><button type="button" class="hq-claim" data-tab="revisions"></button></section>'
   +'<div class="hq-col a">'+card('hq-recent','최근 상담신청','<div data-at="recent"></div>',go('applications','전체 보기'))
   +'<div class="hq-two">'+card('hq-from','들어온 곳','<div data-at="from">'+wait+'</div>','<span class="hq-seg" role="group" aria-label="날짜"><button type="button" data-day="0">오늘</button><button type="button" data-day="1">어제</button></span>')+card('hq-pages','많이 본 화면','<div data-at="pages">'+wait+'</div>',go('visits','방문 통계'))+'</div>'
   +card('hq-sites','고객 홈페이지','<div data-at="sites">'+wait+'</div>',link('/maker-admin.html#/people','전체 보기'))+'</div>'
   +'<div class="hq-col b">'+card('hq-todo','지금 할 일','<div data-at="todo"></div>')+card('hq-staff','직원별 실적','<div data-at="staff">'+wait+'</div>',link('/sales.html#staff','전체 보기'))
   +card('hq-me','구조픽 ME','<div data-at="me">'+wait+'</div><form class="hq-find"><label><span>gujo.me/</span><input name="q" aria-label="구조픽 ME 아이디" placeholder="아이디" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="hq-b">조회</button></form>',link('/me-admin.html','전체 보기'))
   +card('hq-go','바로 열기','<ul>'+[['/projects.html','홈페이지 신청·납품','doc'],['/menu-photo#/admin','포토 입금 확인','photo'],['/tm.html','TM 영업관리','phone'],['/sales.html#pay','인센티브 정산','wallet'],['/sales.html#report','유입·결제 보고서','score']].map(([u,t,i])=>'<li><a href="'+u+'">'+ic(i)+'<span>'+t+'</span></a></li>').join('')+'</ul>')+'</div></div></div>'
  this.addEventListener('click',e=>this.click(e))
  this.q('.hq-find').onsubmit=e=>{e.preventDefault();const v=e.target.elements.q.value.trim().normalize('NFC').toLowerCase().replace(/^(https?:\/\/)?((www\.)?(gujo\.me|gujopick\.com)\/)?@?/,'').replace(/[/?#].*$/,'');if(v)location.assign('/me-admin.html#'+(/[@.\s]/.test(v)?'q=':'@')+encodeURIComponent(v))}
  this.own();for(const k of Object.keys(kept))this.paint(k)
  this.load();this.online()
  this.timer=setInterval(()=>{if(!document.hidden)this.online()},15000);this.slow=setInterval(()=>{if(!document.hidden)this.load()},300000)
 }
 disconnectedCallback(){clearInterval(this.timer);clearInterval(this.slow);this.watch?.disconnect()}
 get H(){return window.gpAdminHome}
 q(s){return this.querySelector(s)}
 at(k,html){const el=this.q('[data-at='+k+']');if(el)el.innerHTML=html}
 async click(e){
  const b=e.target.closest('button,[data-app]');if(!b||!this.contains(b))return
  if(b.dataset.step){this.H.tab('applications');return this.H.status(b.dataset.step)} // 메뉴를 옮기면 고르기가 풀리므로 옮긴 뒤에 고른다
  if(b.dataset.app){this.H.tab('applications');this.H.status('all');const n=b.dataset.app;return void setTimeout(()=>{const li=[...document.querySelectorAll('.gpa ul.space-y-3>li')].find(x=>x.textContent.includes(n));if(li){li.scrollIntoView({block:'center'});li.classList.add('gpa-hit');setTimeout(()=>li.classList.remove('gpa-hit'),2200)}},120)}
  if(b.dataset.tab){this.H.tab(b.dataset.tab);if(b.dataset.tab==='applications')this.H.status('all');return}
  if('add' in b.dataset)return this.H.add()
  if(b.dataset.m){view.metric=b.dataset.m;return this.chart()}
  if(b.dataset.r){view.range=+b.dataset.r;return this.chart()}
  if(b.dataset.day){view.day=+b.dataset.day;this.days();this.traffic();return this.insights()}
  if('again' in b.dataset){b.disabled=true;b.classList.add('spin');await Promise.allSettled([this.H.refresh(),this.load(true),this.online()]);b.disabled=false;b.classList.remove('spin')}
 }
 // ---- 자료. 한 곳이 안 되어도 나머지는 그대로 보인다.
 get(k,fn){return fn().then(v=>{kept[k]={v}},e=>{if(!kept[k]?.v)kept[k]={e:e.message}}).then(()=>{if(this.isConnected)this.paint(k)})}
 load(again){return Promise.all([this.get('report',()=>post('/api/booth',{op:'report'})),this.insights(),this.get('sales',()=>window.gpAdmin.sales(again)),this.get('sites',()=>post('/api/projects',{action:'own.list'})),this.get('me',()=>window.gpCall('meOverview'))])}
 insights(){const d=moved(kst(),-view.day);return this.get('in'+d,()=>post('/api/booth',{op:'insights',date:d}))}
 async online(){const el=this.q('.hq-live');try{const {count}=await post('/api/booth',{op:'online'});el.classList.toggle('on',count>0);el.lastChild.textContent='지금 접속 '+num(count)+'명'}catch{el.classList.remove('on');el.lastChild.textContent='접속 확인 안 됨'}}
 paint(k){if(k==='report'){this.today();this.chart();this.traffic()}else if(k.startsWith('in'))this.traffic();else if(k==='sales'){this.staff();this.todo()}else if(k==='sites'){this.sites();this.todo()}else if(k==='me'){this.me();this.today();this.todo()}}
 own(){this.today();this.chart();this.flow();this.recent();this.days();this.todo()}
 days(){for(const b of this.querySelectorAll('[data-day]'))b.setAttribute('aria-pressed',+b.dataset.day===view.day)}
 list(){
  const {applications:A,members:M}=this.H.data,R=kept.report?.v?.traffic||[],now=kst(),by=(L,d)=>L.filter(x=>x.createdAt&&kst(x.createdAt)===d).length
  return Array.from({length:30},(_,i)=>{const d=moved(now,i-29),t=R.find(x=>x.day===d&&x.page===null);return {d,v:t?.visitors||0,p:t?.views||0,a:by(A,d),m:by(M,d)}})
 }
 today(){
  const L=this.list(),t=L.at(-1),y=L.at(-2),r=kept.report,me=kept.me?.v,md=me?.daily?.find(x=>x.day===y.d)
  const rows=[['조회수',r?.v?num(t.p)+'회':'-',r?.v?num(y.p)+'회':'-'],['상담신청',num(t.a)+'건',num(y.a)+'건'],['새 회원',num(t.m)+'명',num(y.m)+'명'],['ME 방문자',me?num(me.traffic.today.visitors)+'명':'-',me?num(md?.visitors)+'명':'-']]
  this.q('.hq-today').innerHTML='<h2>오늘 방문자</h2><p class="hq-hero">'+(r?.v?num(t.v)+'명':r?.e?'확인 안 됨':'-')+'</p><p class="hq-was">'+(r?.e?h(r.e):'어제 '+(r?.v?num(y.v)+'명':'-'))+'</p><dl>'+rows.map(([a,b,c])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd><small>어제 '+c+'</small></div>').join('')+'</dl>'
 }
 chart(){
  const box=this.q('.hq-chart'),{metric:k,range}=view,all=this.list(),L=all.slice(-range),[name,unit]=METRIC[k],add=X=>X.reduce((n,x)=>n+x[k],0),sum=add(L),off=['v','p'].includes(k)&&!kept.report?.v
  box.innerHTML='<div class="hq-ch"><div class="hq-seg" role="group" aria-label="볼 값">'+Object.entries(METRIC).map(([m,[l]])=>'<button type="button" data-m="'+m+'" aria-pressed="'+(m===k)+'">'+l+'</button>').join('')+'</div><div class="hq-seg" role="group" aria-label="기간">'+[7,30].map(r=>'<button type="button" data-r="'+r+'" aria-pressed="'+(r===range)+'">'+r+'일</button>').join('')+'</div></div>'
   +(off?kept.report?.e?none(h(kept.report.e)):wait:'<p class="hq-sum"><b>'+num(sum)+unit+'</b><span>'+(range===7?change(sum,add(all.slice(-14,-7)),'그 전 7일'):'최근 30일')+'</span></p>'+(sum?'<div class="hq-plot"></div><details class="hq-tb"><summary>숫자로 보기</summary><div><table><thead><tr><th>날짜</th><th>'+name+'</th></tr></thead><tbody>'+L.slice().reverse().map(x=>'<tr><th>'+D(x.d)+'</th><td>'+num(x[k])+unit+'</td></tr>').join('')+'</tbody></table></div></details>':none(range+'일 동안 '+name+' 기록이 없습니다.')))
  this.watch?.disconnect();const plot=box.querySelector('.hq-plot');if(!plot)return
  const paint=()=>bars(plot,L,k,unit);paint();let w=plot.clientWidth;this.watch=new ResizeObserver(()=>{if(plot.isConnected&&Math.abs(plot.clientWidth-w)>8){w=plot.clientWidth;paint()}});this.watch.observe(plot)
 }
 flow(){
  const {data,steps}=this.H,S=steps.filter(s=>s.id!=='closed'),n=data.revisionRequests.filter(r=>r.status==='new').length
  this.q('.hq-flow ol').innerHTML=S.map((s,i)=>{const v=data.applications.filter(a=>a.status===s.id).length;return '<li class="'+(v&&i<S.length-1?'has ':'')+(v&&!i?'first':'')+'"><button type="button" data-step="'+s.id+'"><span>'+s.label+'</span><b>'+num(v)+'</b></button></li>'}).join('')
  const c=this.q('.hq-claim');c.classList.toggle('hot',n>0);c.innerHTML='<span>수정 요청</span><b>'+num(n)+'</b>'
 }
 recent(){
  const {data,steps,label}=this.H,L=data.applications.slice().sort((a,b)=>a.createdAt<b.createdAt?1:-1).slice(0,6)
  this.at('recent',L.length?'<div class="hq-tw"><table class="hq-t"><thead><tr><th>접수 시각</th><th>업체</th><th>신청한 분</th><th>서비스</th><th>상태</th></tr></thead><tbody>'+L.map(a=>'<tr><td class="t">'+T(a.createdAt)+'</td><td class="p"><button type="button" data-app="'+h(a.receipt||a.shopName)+'"><b>'+h(a.shopName||'이름 없는 업체')+'</b>'+(a.industry?'<small>'+h(a.industry)+'</small>':'')+'</button></td><td class="w">'+h(a.name)+'</td><td class="v">'+h(a.services.map(x=>label[x]||{portfolio:'제작 상담'}[x]||x).join(', ')||'-')+'</td><td class="s"><span class="hq-p '+(TONE[a.status]||'')+'">'+h(steps.find(s=>s.id===a.status)?.label||a.status)+'</span></td></tr>').join('')+'</tbody></table></div>':none('아직 상담신청이 없습니다.'))
 }
 // ---- 할 일. 실제로 남은 일만 적고, 누르면 바로 그 자리로 간다.
 todo(){
  const {data}=this.H,L=[],put=(t,s,l,to,hot)=>{const tag=to.startsWith('/')?'a href="'+to+'"':'button type="button" '+to;L.push('<li'+(hot?' class="hot"':'')+'><'+tag+'><span><b>'+t+'</b><small>'+s+'</small></span><em>'+l+'</em></'+tag.split(' ')[0]+'></li>')}
  const N=data.applications.filter(a=>a.status==='new').sort((a,b)=>a.createdAt<b.createdAt?-1:1),R=data.revisionRequests.filter(r=>r.status==='new').length
  if(N.length)put('새 상담신청 '+num(N.length)+'건에 연락해 주세요','가장 오래된 신청은 '+h(N[0].shopName||N[0].name)+', '+ago(N[0].createdAt),'확인하기','data-step="new"',1)
  if(R)put('수정 요청 '+num(R)+'건을 확인해 주세요','고객이 답을 기다리고 있습니다.','확인하기','data-tab="revisions"',1)
  const d=kept.sales?.v,n=d?window.gpAdmin.todo(d):0;if(n)put('정산 할 일이 '+num(n)+'건 있습니다','확인하면 적립과 정산이 이어집니다.','확인하기','/sales.html'+(d.sample?'?as=owner':'')+'#todo')
  if(d?.partnerTodo)put('파트너 할 일이 '+num(d.partnerTodo)+'건 있습니다','등록 신청, 확인할 손님, 보낼 정산입니다.','확인하기','/sales.html'+(d.sample?'?as=owner':'')+'#partner')
  // 사진 충전은 포토 관리에서, 나머지는 신청·납품에서 입금을 확인한다
  const wait=(f,what,to)=>{const P=(kept.sites?.v?.people||[]).filter(p=>f(p)>0);if(P.length)put(what+' 입금 대기 '+won(P.reduce((a,p)=>a+f(p),0)),'고객 '+num(P.length)+'명의 입금을 확인해 주세요.','보기',to,1)}
  wait(p=>p.fee.wait-(p.fee.photo||0),'홈페이지','/projects.html');wait(p=>p.fee.photo||0,'사진 충전','/menu-photo#/admin')
  const E=kept.me?.v?.plans.ending;if(E)put('ME 이용권이 곧 끝나는 회원 '+num(E)+'명','연장하려면 이용권을 다시 켜 주세요.','보기','data-tab="plans"')
  const head=this.q('.hq-todo header');head.querySelector('.hq-n')?.remove();if(L.length)head.insertAdjacentHTML('beforeend','<span class="hq-n">'+L.length+'</span>')
  this.at('todo',L.length?'<ul>'+L.join('')+'</ul>':none('밀린 일이 없습니다.'))
 }
 // ---- 방문
 traffic(){
  const d=moved(kst(),-view.day),r=kept['in'+d],p=kept.report
  if(r?.v){const by=new Map();for(const s of r.v.sources){const k=from(s.source),x=by.get(k)||{n:0,a:0};x.n+=+s.visitors;x.a+=+s.leads;by.set(k,x)}
   const L=[...by].sort((a,b)=>b[1].n-a[1].n).slice(0,6),top=Math.max(1,...L.map(x=>x[1].n))
   this.at('from',L.length?'<ul class="hq-acts"><li class="hd"><span></span><i></i><b>방문</b><b>신청</b></li>'+L.map(([k,x])=>'<li><span>'+h(k)+'</span><i><u style="width:'+100*x.n/top+'%"></u></i><b>'+num(x.n)+'</b><b>'+num(x.a)+'</b></li>').join('')+'</ul>':none((view.day?'어제':'오늘')+' 들어온 기록이 없습니다.'))
  }else this.at('from',r?.e?none(h(r.e)):wait)
  if(p?.v){const L=p.v.traffic.filter(t=>t.page&&t.day===d).sort((a,b)=>b.visitors-a.visitors).slice(0,6),top=Math.max(1,...L.map(x=>x.visitors))
   this.at('pages',L.length?'<ul class="hq-acts"><li class="hd"><span></span><i></i><b>방문</b><b>조회</b></li>'+L.map(x=>'<li><span>'+(PAGE[x.page]||'그 밖의 화면')+'</span><i><u style="width:'+100*x.visitors/top+'%"></u></i><b>'+num(x.visitors)+'</b><b>'+num(x.views)+'</b></li>').join('')+'</ul>':none((view.day?'어제':'오늘')+' 본 기록이 없습니다.'))
  }else this.at('pages',p?.e?none(h(p.e)):wait)
 }
 // ---- 고객 홈페이지
 sites(){
  const r=kept.sites;if(!r?.v)return this.at('sites',none(h(r?.e||'')))
  const P=r.v.people,sum=f=>P.reduce((n,p)=>n+f(p),0),K=[['paid','결제 완료'],['free','무료 공개 중'],['wait','입금 대기'],['draft','작성 중'],['end','공개 끝남']].map(([k,l])=>[k,l,sum(p=>p.count[k]||0)]),all=sum(p=>p.n)
  if(!P.length)return this.at('sites',none('아직 홈페이지를 만든 고객이 없습니다.'))
  this.at('sites','<div class="hq-site"><div><p class="hq-sum"><b>'+num(all)+'개</b><span>만든 사람 '+num(P.length)+'명</span></p><p class="hq-stack" aria-hidden="true">'+K.filter(x=>x[2]).map(([k,,n])=>'<i class="'+k+'" style="flex-grow:'+n+'"></i>').join('')+'</p><ul>'+K.map(([k,l,n])=>'<li><i class="'+k+'"></i><span>'+l+'</span><b>'+num(n)+'</b></li>').join('')+'</ul></div><dl class="hq-pay"><div><dt>구조픽 매출 이번 달</dt><dd>'+won(sum(p=>p.fee.month))+'</dd><small>누적 '+won(sum(p=>p.fee.all))+'</small></div><div><dt>고객 매출 이번 달</dt><dd>'+won(sum(p=>p.sold.month))+'</dd><small>누적 '+won(sum(p=>p.sold.all))+'</small></div></dl></div>')
 }
 staff(){
  const r=kept.sales;if(!r?.v)return this.at('staff',none(h(r?.e||'')))
  const d=r.v,q=d.sample?'?as=owner':''
  this.at('staff',d.staff.length?'<ul class="hq-people">'+d.staff.map(s=>'<li><a href="/sales.html'+q+'#staff/'+h(s.id)+'"><span class="hq-who"><i>'+h(s.label.slice(0,1))+'</i><b>'+h(s.label)+'</b><strong>'+num(s.expected)+'P<small>이번 정산 예정</small></strong></span><span class="hq-steps">'+[['링크 클릭',s.funnel.clicks],['가입',s.funnel.joined],['신청',s.funnel.applied],['결제',s.funnel.paid]].map(([l,n])=>'<span>'+l+'<b>'+num(n)+'</b></span>').join('')+'</span></a></li>').join('')+'</ul>':none('등록한 직원이 없습니다.'))
 }
 me(){
  const r=kept.me;if(!r?.v)return this.at('me',none(h(r?.e||'')))
  const d=r.v,m=d.money
  this.at('me','<dl class="hq-four">'+[['만든 사람',num(d.makers)+'명','페이지 '+num(d.pages)+'개'],['오늘 방문자',num(d.traffic.today.visitors)+'명','조회 '+num(d.traffic.today.views)+'회'],['총방문자',num(d.traffic.all.visitors)+'명','링크 클릭 '+num(d.traffic.all.clicks)+'회'],['확인된 결제금액',won(m.gross-m.refund+m.stripe),'이용권 회원 '+num(d.plans.plus+d.plans.premium)+'명']].map(([a,b,c])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd><small>'+c+'</small></div>').join('')+'</dl>')
 }
}
customElements.define('gp-admin-home',Home)
})()
