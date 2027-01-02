// 파트너 본인 화면: 등록, 내 링크, 결제별 적립, 매달 20일 정산. 금액은 모두 서버(db/partners.sql)가 계산한다.
{
const $=(s,r=document)=>r.querySelector(s),app=$('#app'),dlg=$('#dlg'),toast=$('#toast')
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n||0).toLocaleString('ko-KR'),won=n=>num(n)+'원'
const said=v=>{const d=new Date(String(v).slice(0,10)+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'},at=v=>said(new Date(Date.parse(v)+324e5).toISOString())
const BANKS=['국민은행','신한은행','우리은행','하나은행','농협은행','기업은행','카카오뱅크','토스뱅크','케이뱅크','새마을금고','우체국','신협','수협은행','SC제일은행','부산은행','대구은행(iM뱅크)','광주은행','전북은행','경남은행','제주은행']
const GOODS={trade:'홈페이지',sample:'홈페이지',shot:'홈페이지',url:'참고 사이트 홈페이지',hub:'웹플랫폼'},STATE={draft:'정산 예정',confirmed:'보낼 준비 중',held:'확인 중',paid:'보냈어요'}
let D,timer
const say=t=>{toast.textContent=t;toast.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('on'),2600)}
async function call(op,p={}){
 const r=await fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'sales.'+op,p})}).catch(()=>{throw Error('인터넷 연결을 확인해 주세요.')}),d=await r.json().catch(()=>({}))
 if(d.auth===false)return d;if(!r.ok||d.error)throw Error(d.error||'처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');return d
}
const back=()=>{try{sessionStorage.setItem('gp-login-back',JSON.stringify({to:location.pathname+location.search,at:Date.now()}))}catch{}}
addEventListener('click',e=>{if(e.target===dlg||e.target.closest?.('[data-close]'))dlg.close();if(e.target.closest?.('[data-login]'))back()})
const page=b=>{app.innerHTML='<section class="box">'+b+'</section>';scrollTo(0,0)}
const copy=async t=>{try{await navigator.clipboard.writeText(t);say('링크를 복사했어요')}catch{const i=$('.url');i.focus();i.select();say('주소를 길게 눌러 복사해 주세요')}}

function guest(){
 page(`<h1>파트너로 로그인해 주세요</h1><p>gujo.me에 가입한 계정으로 로그인하면 내 링크와 적립 금액을 볼 수 있어요.</p><div class="go"><a class="btn" data-login href="/#/login">로그인</a><a class="btn soft" data-login href="/#/signup">회원가입</a></div>`)
}
function form(p){
 const s=p||{...D.start,kind:'person'},first=!p
 page(`<h1>${first?'파트너 등록':'정산 받을 정보'}</h1><p>${first?'적어 주신 계좌로 매달 20일에 정산합니다. 구조픽이 확인하면 전용 링크가 만들어져요.':'다음 정산부터 바뀐 정보로 보내 드려요.'}</p>
 <form id="f"><div class="two"><label>이름<input name="name" required minlength="2" maxlength="30" autocomplete="name" value="${h(s.name)}"></label><label>연락처<input name="phone" type="tel" required maxlength="14" autocomplete="tel" placeholder="010-0000-0000" value="${h(s.phone)}"></label></div>
 <fieldset><legend>정산 받는 사람</legend><div class="rd"><label><input type="radio" name="kind" value="person"${s.kind!=='biz'?' checked':''}><span>개인</span></label><label><input type="radio" name="kind" value="biz"${s.kind==='biz'?' checked':''}><span>사업자</span></label></div><p class="hint" id="why"></p></fieldset>
 <div class="two biz"${s.kind==='biz'?'':' hidden'}><label>상호<input name="bizName" maxlength="40" value="${h(s.bizName||'')}"></label><label>사업자등록번호<input name="bizNo" inputmode="numeric" maxlength="12" placeholder="000-00-00000" value="${h(s.bizNo||'')}"></label></div>
 <div class="two"><label>은행<select name="bank" required><option value="">골라 주세요</option>${BANKS.map(b=>`<option${b===s.bank?' selected':''}>${b}</option>`).join('')}</select></label><label>예금주<input name="holder" required minlength="2" maxlength="30" value="${h(s.holder||'')}"></label></div>
 <label>계좌번호<input name="account" inputmode="numeric" maxlength="24" autocomplete="off"${s.account?'':' required'} placeholder="${s.account?h(s.account)+' (바꿀 때만 적어 주세요)':'숫자만 적어 주세요'}"></label>
 ${first?`<div class="terms"><p><b>정산 조건</b>한 건에 결제 금액의 30%, 한 달(20일~다음 달 19일)에 10건 이상이면 그달 모든 건을 40%로 계산해요. 환불된 결제는 빼고, 이미 보낸 뒤에 환불되면 다음 정산에서 뺍니다. 내가 내 홈페이지를 결제한 것은 적립하지 않아요.</p><p><b>지킬 것</b>블로그나 SNS에 링크를 올릴 때는 수수료를 받는 링크라고 적어 주세요. 허락 없이 광고 문자를 보내거나, 매출이나 검색 순위를 약속하면 안 됩니다.</p><p><b>개인정보</b>이름, 연락처, 계좌(사업자는 상호와 사업자등록번호)를 정산과 세금 신고에 쓰고 세법에 따라 5년 동안 보관해요. 개인은 세금 신고 때 주민등록번호를 따로 여쭤보고, 이 화면에는 저장하지 않습니다.</p></div><label class="ag"><input type="checkbox" name="agree" required><span>위 내용을 확인했고 동의합니다.</span></label>`:''}
 <p class="err" id="err" role="alert"></p><div class="go" style="margin-top:0"><button class="btn" type="submit">${first?'등록 신청하기':'저장하기'}</button>${first?'':'<button class="btn soft" type="button" id="no">취소</button>'}</div></form>`)
 const f=$('#f'),kind=()=>{const b=f.kind.value==='biz';$('.biz').hidden=!b;for(const k of ['bizName','bizNo'])f[k].required=b;$('#why').textContent=b?'세금계산서를 받고 전액을 보내 드려요.':'세금 '+(Math.round((D.percent||2.2)*10)/10)+'%를 떼고 보내 드려요. 뗀 세금은 구조픽이 대신 신고합니다.'}
 f.onchange=kind;kind();$('#no')?.addEventListener('click',draw)
 f.onsubmit=async e=>{e.preventDefault();const b=$('.btn[type=submit]',f),v=Object.fromEntries(new FormData(f));b.disabled=true;$('#err').textContent='';try{await call('partner.save',{...v,agree:!!v.agree});await load();say(first?'등록 신청을 받았어요':'저장했어요')}catch(x){$('#err').textContent=x.message;b.disabled=false}}
}
function waiting(p){
 page(`<h1>확인하고 있어요</h1><p>구조픽이 등록 내용을 확인하면 이 화면에 전용 링크가 나타납니다. 궁금한 점이 있으면 전화로 연락드릴게요.</p><ol><li><b>${h(p.name)}</b><span>${p.kind==='biz'?h(p.bizName)+' (사업자)':'개인'}</span></li><li><b>${h(p.bank)} ${h(p.account)}</b><span>예금주 ${h(p.holder)}</span></li></ol><div class="go"><button class="btn soft" id="fix">내용 고치기</button></div>`);$('#fix').onclick=()=>form(p)
}
const line=x=>{const out=x.points<0,t=x.amount==null?x.reason||'조정':GOODS[x.way]||x.product;return `<li><b>${h(x.shop||t)}</b><span class="n${out?' out':''}">${out?'−':''}${won(Math.abs(x.points))}</span><small>${[x.amount!=null&&x.shop?t:'',x.given?'넘긴 홈페이지':x.amount!=null?'내 링크':'',at(x.at)].filter(Boolean).map(h).join(' · ')}</small><small>${x.amount==null?'':!x.earned?'환불 차감':x.refunded>=x.amount?'환불됨':won(x.amount-x.refunded)+'의 '+x.rate+'%'}</small></li>`}
const list=(L,none,top=L.length)=>L.length?'<ul class="list">'+L.slice(0,top).map(line).join('')+'</ul>'+(L.length>top?'<button type="button" class="all" data-all>'+num(L.length)+'건 모두 보기</button>':''):'<p class="none">'+none+'</p>'
function main(p){
 const n=p.now,r=n.rule,full=n.count>=r.many,url=n.link?'https://gujo.me/r/'+n.link:'',off=p.state==='off',biz=p.kind==='biz'
 app.innerHTML=`<section class="grid"><div>
 <section><h1>${said(n.payday)}에 받을 돈</h1><p class="sum">${num(Math.max(0,n.net))}<em>원</em></p>
  <dl class="calc"><div><dt>${said(n.from)}부터 적립</dt><dd>${won(n.gross-n.carry)}</dd></div>${n.carry?`<div><dt>지난 정산에서 넘어온 금액</dt><dd>${won(n.carry)}</dd></div>`:''}<div><dt>${biz?'세금계산서로 정산':'세금 '+String(Math.round(n.percent*10)/10)+'%'}</dt><dd>${biz?'떼지 않아요':won(-(n.tax+n.local))}</dd></div></dl>
  <div class="ticks" aria-hidden="true">${Array.from({length:r.many},(_,i)=>`<i${i<n.count?' class="on"':''}></i>`).join('')}</div><p class="now"><span>이번 정산 ${num(n.count)}건</span><span>${full?`모든 건을 ${r.high}%로 계산하고 있어요`:`${r.many-n.count}건 더 결제되면 모두 ${r.high}%`}</span></p>
  ${n.gross<0?'<p class="hint">환불된 금액이 더 커서, 모자란 만큼은 다음 정산에서 뺍니다.</p>':''}</section>
 <section class="o3"><h2>결제별 적립</h2>${list(p.items,'아직 이번 정산에 들어갈 결제가 없어요. 내 링크로 가입한 손님이나 넘긴 홈페이지가 결제되면 바로 나타납니다.',6)}</section>
 <section class="o4"><h2>지난 정산</h2>${p.statements.length?'<ul class="list">'+p.statements.map(x=>`<li><button type="button" data-st="${x.id}">${said(x.period)} 정산</button><span class="n">${won(x.net)}</span><small>적립 ${won(x.payable)}${x.tax?' · 세금 '+won(x.tax+x.local):''}</small><small>${x.state==='paid'&&x.on?said(x.on)+'에 보냈어요':STATE[x.state]}</small></li>`).join('')+'</ul>':'<p class="none">첫 정산은 '+said(n.payday)+'이에요.</p>'}</section>
 </div><div>
 <section class="o2"><h2>내 링크</h2>${off?'<p class="none">파트너 활동이 끝나 링크를 쓸 수 없어요. 쌓인 금액은 정산일에 보내 드립니다.</p>':`<input class="url" readonly value="${h(url.slice(8))}" aria-label="내 파트너 링크"><div class="acts"><button class="btn" data-copy>링크 복사</button>${navigator.share?'<button class="btn soft" data-share>보내기</button>':''}<button class="btn soft" data-qr>QR</button></div><p class="hint">링크를 누른 뒤 30일 안에 새로 가입한 손님의 홈페이지와 웹플랫폼 결제가 적립돼요. 이미 가입한 손님은 적립되지 않습니다.</p><p class="hint">블로그나 SNS에는 수수료를 받는 링크라고 함께 적어 주세요.</p>`}
  <dl class="info"><div><dt>링크를 누른 사람</dt><dd>${num(n.clicks)}명</dd></div><div><dt>가입한 손님</dt><dd>${num(n.joined)}명</dd></div><div><dt>지금까지 받은 돈</dt><dd>${won(n.paidOut)}</dd></div></dl></section>
 ${off?'':'<section class="o5"><h2>만들어서 넘기기</h2><p class="hint">가게 홈페이지를 먼저 만들어 링크로 넘겨도, 사장님이 결제하면 똑같이 적립돼요.</p><div class="acts"><a class="btn soft" href="/maker.html#/sites">내 홈페이지에서 넘기기</a></div></section>'}
 <section class="o6"><div class="hd"><h2>정산 받을 정보</h2>${off?'':'<button type="button" id="fix">고치기</button>'}</div>${p.account?`<dl class="info"><div><dt>${biz?'사업자':'개인'}</dt><dd>${h(biz?p.bizName:p.name)}</dd></div><div><dt>${h(p.bank)}</dt><dd>${h(p.account)}</dd></div><div><dt>예금주</dt><dd>${h(p.holder)}</dd></div></dl>`:'<p class="none">아직 계좌가 없어요. 고치기를 눌러 적어 주셔야 정산할 수 있습니다.</p>'}</section>
 </div></section>`
 $('[data-all]')?.addEventListener('click',e=>{const s=e.target.parentElement;e.target.remove();$('.list',s).outerHTML=list(p.items)})
 $('[data-copy]')?.addEventListener('click',()=>copy(url));$('.url')?.addEventListener('focus',e=>e.target.select());$('#fix')?.addEventListener('click',()=>form(p))
 $('[data-share]')?.addEventListener('click',()=>navigator.share({title:'구조픽 홈페이지 제작',text:'업종만 적으면 홈페이지가 만들어져요.',url}).catch(()=>{}))
 $('[data-qr]')?.addEventListener('click',async e=>{const b=e.target;b.disabled=true;try{const {src}=await call('qr',{code:n.link+'-q'});dlg.innerHTML=`<h2>내 링크 QR</h2><img src="${src}" alt="내 파트너 링크 QR코드"><p class="hint" style="margin:0">명함이나 전단에 넣어 쓰세요.</p><div class="acts"><a class="btn" download="구조픽_파트너_QR.png" href="${src}">그림으로 저장</a><button class="btn soft" data-close>닫기</button></div>`;dlg.showModal()}catch(x){say(x.message)}b.disabled=false})
 for(const b of app.querySelectorAll('[data-st]'))b.onclick=async()=>{b.disabled=true;try{const x=p.statements.find(s=>String(s.id)===b.dataset.st),{items}=await call('partner.sheet',{id:x.id});dlg.innerHTML=`<h2>${said(x.period)} 정산</h2><dl class="info"><div><dt>적립</dt><dd>${won(x.payable)}</dd></div><div><dt>소득세</dt><dd>${won(-x.tax)}</dd></div><div><dt>지방소득세</dt><dd>${won(-x.local)}</dd></div><div><dt>받는 돈</dt><dd>${won(x.net)}</dd></div></dl>${list(items,'내역이 없어요.')}<div class="acts"><button class="btn soft" data-close>닫기</button></div>`;dlg.showModal();dlg.scrollTop=0}catch(e){say(e.message)}b.disabled=false}
}
function draw(){const p=D.partner;if(D.auth===false)return guest();if(D.owner)return page('<h1>대표 계정이에요</h1><p>파트너 등록과 정산은 영업·정산 화면에서 볼 수 있습니다.</p><div class="go"><a class="btn" href="/sales.html#partner">파트너 관리로 가기</a></div>');if(!p)return form();if(p.state==='wait')return waiting(p);if(p.state==='off'&&!p.began)return page('<h1>등록을 받지 못했어요</h1><p>적어 주신 내용으로는 파트너 등록을 진행하지 못했습니다. 이유가 궁금하거나 다시 신청하고 싶으면 문의해 주세요.</p><div class="go"><a class="btn" href="/contact">문의하기</a></div>');main(p)}
async function load(){D=await call('partner.me');$('#ex').hidden=!D.sample;draw();scrollTo(0,0)}
load().catch(e=>page('<h1>불러오지 못했어요</h1><p>'+h(e.message)+'</p><div class="go"><button class="btn" onclick="location.reload()">다시 불러오기</button></div>'))
}
