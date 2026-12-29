// 자동 상담: 고객 홈페이지에 붙는 상담 단추. 홈페이지에 적힌 정보와 사장님이 적어 둔 답만으로 답한다.
// 인공지능을 부르지 않으므로 비용이 없고, 적혀 있지 않은 것은 지어내지 않고 전화나 문의로 넘긴다. 켜지 않은 홈페이지는 한 글자도 달라지지 않는다.
import {goods} from './pay-offers.mjs'
import {values} from './orig-render.mjs'
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n)
const js=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,''),code=f=>f.toString().replace(/<\//g,'<\\/')
export {cleanBot,QAS} from './extra.mjs'
// 고객이 정하지 않은 예시 금액은 공개할 때 '문의'로 바뀌어 온다(honest.mjs). 숫자가 없는 금액은 모르는 것으로 본다
const won=p=>typeof p==='number'?p.toLocaleString('ko-KR')+'원':/\d/.test(p||'')?clean(p,40):''
// 바로 결제하지 않는 원본 견본의 가격표. 이름과 금액 칸이 있는 목록만 읽고, 단위를 알 수 없는 작은 숫자와 추가 금액은 뺀다
function priced(tpl,doc){
 const v=values(tpl,doc),out=[]
 for(const [k,L] of Object.entries(tpl.l||{})){
  if(L.main===undefined)continue;const at=L.f.find(([,l,s])=>s.t==='num'&&/(가격|금액|요금|수업료|비용)/.test(l)&&!/추가|기준|기본|번호|할인|마다|더함/.test(l)),d=L.f.find(([,l,s])=>s.t==='text'&&l==='설명');if(!at)continue
  const unit=/^(가격|금액|요금)$/.test(at[1])?'':at[1].replace(/(가격|금액|요금|비용)$/,'').trim()
  for(const x of v.rows(k))if(typeof x[at[0]]==='number'&&x[at[0]]>=1000)out.push({n:x[L.main],p:(unit?unit+' ':'')+won(x[at[0]]),d:d&&x[d[0]]})
 }
 return out
}
// 답에 쓰는 사실. 손님 화면에 이미 보이는 값만 싣는다(이메일과 사업자등록번호는 뺀다)
export function botFacts(tpl,doc){
 const i=doc.info||{},t=(k,n=160)=>clean(i[k],n);let items=[]
 try{items=doc.kind==='orig'?(L=>L.length?L.map(x=>({n:x.n,p:x.p,o:x.o})):priced(tpl,doc))(goods(tpl,doc)):(doc.data?.items||[]).map(x=>({n:x.name,p:x.price,d:x.desc}))}catch{}
 const seen=new Set();items=items.map(x=>({n:clean(x.n,40),p:won(x.p),...(x.d?{d:clean(x.d,90)}:x.o?{d:clean(x.o,40)}:{})})).filter(x=>x.n&&!seen.has(x.n)&&seen.add(x.n)).slice(0,40)
 const faq=doc.kind==='orig'?[]:(doc.data?.faq||[]).map(x=>({q:clean(x.title,80),a:clean(x.body,400)})).filter(x=>x.q&&x.a)
 return {shop:t('shop',40),phone:t('phone',18),address:t('address'),hours:t('hours'),closed:t('closed'),kakao:t('kakao',300),place:t('place',350),booking:t('booking',350),items,qa:[...(doc.bot?.qa||[]).filter(x=>x.q&&x.a),...faq],hi:clean(doc.bot?.hi,120)}
}
// 무엇을 알고 있고 무엇이 비어 있는지. 편집 화면에서 채울 것을 알려 준다
export const botKnows=F=>[['영업시간',F.hours],['쉬는 날',F.closed],['주소',F.address],['전화',F.phone],['가격',F.items.some(x=>x.p)],['직접 적은 답',F.qa.length]].map(([k,v])=>[k,!!v])

// 물음을 읽고 답을 고른다. 화면 없이도 시험할 수 있게 따로 둔다. botRun 안에 그대로 실려 간다
export function botBrain(F){
 const flat=s=>String(s||'').toLowerCase().replace(/[^0-9a-z가-힣]/g,'')
 // 뜻이 같은 말을 한 낱말로 모은다
 const same=[['소요시간','얼마나걸','얼마나','걸려','걸리','몇분','몇시간'],['변경','바꿀','바꾸','바꿔','수정','미룰','미루','옮길','옮기'],['주차','파킹','차세','차를세','차댈'],['배송','택배','배달'],['환불','취소','반품','교환'],['반려동물','강아지','애견','고양이','반려견','펫'],['아이','아기','유아','키즈','어린이','유모차'],['결제','카드','현금','페이','계좌이체','할부'],['포장','테이크아웃'],['단체','회식','대관','인원'],['와이파이','인터넷','wifi'],['화장실','장애인','휠체어'],['견적','상담비','출장비'],['가격','얼마','비용','요금','금액'],['예약','자리있','당일'],['영업시간','몇시','언제열','언제닫']]
 const norm=s=>{let t=flat(s);for(const g of same)for(const w of g.slice(1))t=t.split(flat(w)).join(g[0]);return t.replace(/(인가요|있나요|되나요|하나요|할까요|될까요|있어요|돼요|되요|가요|나요|까요|어요|에요|예요|세요|해주|주세요|습니까|입니까)$/,'')}
 const pairs=s=>{const o=[];for(let i=0;i<s.length-1;i++)o.push(s.slice(i,i+2));return o}
 const near=(a,b)=>{const x=pairs(a),y=pairs(b);if(!x.length||!y.length)return a&&a===b?1:0;const m=new Map();for(const p of y)m.set(p,(m.get(p)||0)+1);let n=0;for(const p of x){const c=m.get(p)||0;if(c){n++;m.set(p,c-1)}}return Math.max(2*n/(x.length+y.length),n/Math.min(x.length,y.length)*.62)}
 // 주제에 없는 물음은 이름 낱말로 맞춘다(원두도 파나요 → 원두)
 const nouns=q=>String(q).split(/\s+/).map(w=>flat(w).replace(/(에서|으로|이랑|하고|까지|부터|은|는|이|가|을|를|도|에|의|로|와|과|만|랑)$/,'')).filter(w=>w.length>1&&!/^(할|될|있|없|가능|되|돼|하나|하시|해|어떻|어떤|얼마|언제|어디|혹시|그리고|같이|함께|파나|파시|파세|팔|살수|사나|나요|인가|무엇|뭐|몇|오늘|지금)/.test(w))
 const topics=t=>same.map(g=>g[0]).filter(k=>t.includes(k))
 let turn=0;const vary=a=>a[turn++%a.length]
 const call=()=>F.phone?[['call','전화하기']]:[],leave=[['ask','문의 남기기']],more=[...(F.phone?[['call','전화하기']]:[]),['ask','문의 남기기']]
 const lost=k=>({text:vary([k+' 아직 적혀 있지 않습니다. 직접 확인해 드리는 것이 정확합니다.',k+' 제가 아는 내용이 없습니다. 바로 연결해 드리겠습니다.']),act:more,miss:true})
 const list=()=>{const L=F.items.filter(x=>x.p).slice(0,8);return L.map(x=>x.n+' '+x.p).join('\n')+(F.items.length>8?'\n이 밖에 '+(F.items.length-8)+'가지가 더 있습니다.':'')}
 const say={
  hours:()=>F.hours?{text:vary(['영업시간은 ','저희 영업시간입니다. '])+F.hours+(F.closed?'\n쉬는 날: '+F.closed:'')+'\n갑자기 쉬는 날이 있을 수 있으니 멀리서 오시면 전화로 확인해 주세요.',act:call()}:F.closed?{text:'쉬는 날은 '+F.closed+'입니다. 여는 시간은 전화로 확인해 주세요.',act:call()}:lost('영업시간은'),
  place:()=>F.address?{text:vary(['주소는 ','오시는 곳은 '])+F.address+'입니다.',act:[['map','지도 보기'],...call()]}:F.place?{text:'네이버 지도에서 위치를 보실 수 있습니다.',act:[['map','지도 보기']]}:lost('주소는'),
  price:()=>F.items.some(x=>x.p)?{text:vary(['가격을 안내해 드리겠습니다.\n','지금 안내하는 가격입니다.\n'])+list()+'\n정확한 금액은 상황에 따라 달라질 수 있습니다.',act:more}:lost('가격은'),
  book:()=>({text:F.booking?'예약은 아래에서 바로 하실 수 있습니다.':vary(['예약을 도와 드리겠습니다. 원하는 날짜와 시간을 남겨 주시면 확인하고 연락드립니다.','원하는 날짜와 시간을 문의로 남겨 주세요. 확인하는 대로 연락드립니다.']),act:[...(F.booking?[['book','예약하기']]:[]),...more]}),
  call:()=>({text:F.phone?'전화번호는 '+F.phone+'입니다.':'문의를 남겨 주시면 연락드리겠습니다.',act:[...call(),...(F.kakao?[['kakao','카카오톡으로 묻기']]:[]),...leave]}),
  hello:()=>({text:vary(['안녕하세요. 무엇을 도와 드릴까요?','안녕하세요. 궁금한 점을 편하게 적어 주세요.'])}),
  thanks:()=>({text:vary(['도움이 되었다면 다행입니다. 더 궁금한 점이 있으면 적어 주세요.','네, 언제든 다시 물어봐 주세요.'])}),
  person:()=>({text:'저는 정해진 내용을 자동으로 안내합니다. 직접 이야기하시려면 전화하거나 문의를 남겨 주세요.',act:more})
 }
 const rules=[['person',/사람|직원|사장|상담원|로봇|자동응답|챗봇|ai(?![a-z])/],['book',/예약|자리있|자리가|방문하고|신청/],['hours',/영업|운영시간|몇시|언제열|언제닫|언제까지|몇시까지|오픈|마감|휴무|쉬는|쉬나|쉬세|열려|문여|문닫|주말|일요일|토요일|공휴일|명절|설날|추석|브레이크/],['price',/가격|얼마|비용|요금|금액|메뉴|시술표|가격표|단가/],['place',/어디|위치|주소|찾아가|가는길|오시는길|지도|몇층|근처|역에서/],['call',/전화|번호|연락|통화|카톡|카카오/],['thanks',/고마|감사|알겠|수고/],['hello',/^(안녕|하이|반가|hi|hello|저기|여보세요|문의(드|좀|요)?)/]]
 return q=>{
  const t=norm(q),f=flat(q);if(!f)return say.hello()
  // 1. 사장님이 적어 둔 답. 글이 비슷하거나, 같은 주제(주차, 환불 등)를 물으면 그 답을 쓴다
  let best=null,top=0;const mine=topics(t)
  for(const x of F.qa){const k=norm(x.q);let s=near(t,k);const tk=topics(k);if(tk.length)s=tk.every(z=>mine.includes(z))?s+.34:s*.5;else{const W=nouns(x.q);if(W.length)s+=.32*W.filter(z=>t.includes(z)).length/W.length}if(k.length>1&&(t.includes(k)||k.includes(t)&&t.length>2))s+=.3;if(s>top){top=s;best=x}}
  if(best&&top>=.52)return {text:best.a,from:best.q,act:/전화|연락|문의/.test(best.a)?more:undefined}
  // 2. 품목 이름을 부르면 그 품목의 가격과 설명. 긴 이름부터 본다
  const hit=F.items.filter(x=>{const n=flat(x.n);return n.length>1&&(f.includes(n)||n.split(/(?=\()/)[0].length>2&&f.includes(n.split(/(?=\()/)[0]))}).sort((a,b)=>b.n.length-a.n.length).slice(0,3)
  if(hit.length)return {text:hit.map(x=>x.n+(x.p?' '+x.p:'')+(x.d?'\n'+x.d:'')).join('\n\n')+(hit.every(x=>x.p)?'':'\n가격은 문의해 주시면 안내해 드립니다.'),act:more}
  // 3. 자주 묻는 주제
  for(const [k,r] of rules)if(r.test(f))return say[k]()
  if(best&&top>=.4)return {text:best.a,from:best.q}
  return {text:vary(['제가 정확히 답할 수 있는 내용이 아닙니다. 남겨 주시면 확인하고 연락드리겠습니다.','이 내용은 직접 확인해 드리는 것이 좋겠습니다. 전화하거나 문의를 남겨 주세요.']),act:more,miss:true}
 }
}
// 손님 화면에서 실행한다. 견본 모양이 섞이지 않게 따로 떼어 그리고, 글은 글자로만 넣는다
export function botRun(w,F,brain,o){
 const d=w.document,answer=brain(F),E=(t,c,v)=>{const e=d.createElement(t);if(c)e.className=c;if(v!==undefined)e.textContent=v;return e}
 d.getElementById('gp-bot')?.remove();const host=E('div');host.id='gp-bot';host.style.cssText='all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483100';const s=host.attachShadow({mode:'open'}),st=E('style')
 st.textContent='*{box-sizing:border-box}:host{font:16px/1.6 "Pretendard Variable",Pretendard,system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif}button,input,textarea{font:inherit;letter-spacing:-.01em}button{cursor:pointer}[hidden]{display:none!important}:focus-visible{outline:3px solid #7ba7ff;outline-offset:2px}.go{display:flex;align-items:center;gap:8px;height:54px;padding:0 20px 0 17px;border:0;border-radius:27px;background:#191f28;color:#fff;font-size:16px;font-weight:700;box-shadow:0 6px 22px #0004}.go svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.win{position:fixed;right:16px;bottom:16px;width:min(380px,calc(100vw - 32px));height:min(600px,calc(100dvh - 32px));display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;background:#fff;color:#191f28;border-radius:22px;overflow:hidden;box-shadow:0 18px 60px #0005;word-break:keep-all;overflow-wrap:anywhere}header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 10px 14px 20px;border-bottom:1px solid #eef0f3}header b{display:block;font-size:17px;line-height:1.35}header span{display:block;font-size:14px;color:#5b6675}.x{width:44px;height:44px;border:0;border-radius:50%;background:none;color:#191f28;font-size:20px}.log{overflow-y:auto;overscroll-behavior:contain;padding:18px 16px;display:flex;flex-direction:column;gap:10px;background:#f6f7f9}.m{max-width:86%;padding:11px 15px;border-radius:18px;background:#fff;align-self:flex-start;white-space:pre-wrap;border-bottom-left-radius:6px}.m.me{align-self:flex-end;background:#191f28;color:#fff;border-radius:18px;border-bottom-right-radius:6px}.acts{display:flex;flex-wrap:wrap;gap:7px;align-self:flex-start;max-width:100%}.acts button,.acts a{display:inline-flex;align-items:center;min-height:42px;padding:0 15px;border:1px solid #cfd6df;border-radius:21px;background:#fff;color:#191f28;font-size:15px;font-weight:620;text-decoration:none}.acts button:hover,.acts a:hover{border-color:#191f28}.tips{display:flex;gap:7px;overflow-x:auto;padding:10px 14px 0;scrollbar-width:none}.tips::-webkit-scrollbar{display:none}.tips button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:20px;background:#eef1f5;color:#333d4b;font-size:15px;font-weight:600}.say{display:flex;gap:8px;padding:10px 14px max(14px,env(safe-area-inset-bottom))}.say input{flex:1;min-width:0;height:48px;padding:0 16px;border:1px solid #d5dbe3;border-radius:24px;background:#fff;color:#191f28;font-size:16px}.say button{flex:none;width:64px;height:48px;border:0;border-radius:24px;background:#191f28;color:#fff;font-weight:700}form.ask{align-self:stretch;display:grid;gap:10px;padding:16px;border-radius:18px;background:#fff}form.ask label{display:grid;gap:4px;font-size:14px;font-weight:620;color:#4b5666}form.ask input:not([type=checkbox]),form.ask textarea{width:100%;padding:11px 13px;border:1px solid #d5dbe3;border-radius:12px;font-size:16px;color:#191f28;background:#fff;resize:vertical}form.ask .c{display:flex;gap:9px;align-items:flex-start;font-weight:450;line-height:1.5}form.ask .c input{width:20px;height:20px;flex:none;margin:1px 0 0}form.ask>button{min-height:50px;border:0;border-radius:14px;background:#191f28;color:#fff;font-weight:700}form.ask>button:disabled{opacity:.5}.no{color:#b42318;font-size:15px;margin:0}.no:empty{display:none}@media(max-width:520px){.go{width:54px;padding:0;justify-content:center;font-size:0;gap:0}.win{right:0;bottom:0;left:0;width:100%;height:min(82dvh,680px);border-radius:22px 22px 0 0}}@media print{:host{display:none}}'
 const go=E('button','go'),win=E('section','win');go.type='button';go.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.500 11.500a8 8 0 0 1-8.500 7.600 9.700 9.700 0 0 1-3.300-.6L4 20l1.300-3.700a7.200 7.200 0 0 1-1.800-4.800A8 8 0 0 1 12 4a8 8 0 0 1 8.500 7.500Z"/><path d="M8.700 11.700h.1M12 11.700h.1M15.300 11.700h.1"/></svg>';go.append('상담');go.setAttribute('aria-label','상담창 열기')
 win.hidden=true;win.setAttribute('role','dialog');win.setAttribute('aria-label',(F.shop||'홈페이지')+' 상담')
 const head=E('header'),t=E('div'),x=E('button','x','✕'),log=E('div','log'),tips=E('div','tips'),form=E('form','say'),inp=E('input'),send=E('button','','보내기');x.type='button';x.setAttribute('aria-label','상담창 닫기');log.setAttribute('role','log');log.setAttribute('aria-live','polite')
 t.append(E('b','',(F.shop||'홈페이지')+' 상담'),E('span','','자동으로 안내해 드립니다'));head.append(t,x);inp.maxLength=200;inp.placeholder='궁금한 점을 적어 주세요';inp.setAttribute('aria-label','질문');inp.enterKeyHint='send';form.append(inp,send);win.append(head,log,tips,form);s.append(st,go,win)
 const down=()=>{log.scrollTop=log.scrollHeight},said=[],bubble=(v,me)=>{const m=E('div','m'+(me?' me':''),v);log.append(m);down();return m}
 const map=()=>F.place||'https://map.naver.com/p/search/'+encodeURIComponent(F.address||F.shop),tel='tel:'+F.phone.replace(/[^0-9+]/g,'')
 const acts=L=>{if(!L?.length)return;const a=E('div','acts');for(const [k,v] of L){const url={call:tel,map:map(),kakao:F.kakao,book:F.booking}[k];let b;if(url){b=E('a','',v);b.href=url;if(k!=='call'){b.target='_blank';b.rel='noopener noreferrer'}}else{b=E('button','',v);b.type='button';b.onclick=()=>ask()}a.append(b)}log.append(a);down()}
 const reply=q=>{q=q.trim();if(!q)return;bubble(q,true);said.push(q);const r=answer(q);w.setTimeout(()=>{bubble(r.text);acts(r.act)},r.text.length>60?450:300)}
 // 문의 남기기. 홈페이지 문의함으로 들어가고 사장님에게 알림이 간다
 const ask=()=>{
  s.querySelector('form.ask')?.remove();const f=E('form','ask'),row=(l,n,a)=>{const g=E('label','',l),i=E(n==='message'?'textarea':'input');i.name=n;Object.assign(i,a);g.append(i);return g},c=E('label','c'),k=E('input'),no=E('p','no'),b=E('button','','남기기');k.type='checkbox';k.required=true;no.setAttribute('role','alert')
  c.append(k,E('span','','답변을 위해 성함, 연락처, 문의 내용을 '+(F.shop||'업체')+'에 전달하는 데 동의합니다. 분쟁이 생기면 홈페이지 운영사 구조픽도 확인할 수 있습니다. 90일 뒤 삭제합니다.'))
  f.append(row('성함','name',{required:true,maxLength:30,autocomplete:'name'}),row('연락처','phone',{required:true,maxLength:18,type:'tel',autocomplete:'tel',placeholder:'010-0000-0000'}),row('문의 내용','message',{required:true,maxLength:400,rows:3,value:said.slice(-2).join('\n').slice(0,400)}),c,no,b);log.append(f);down();f.elements.name.focus({preventScroll:true})
  f.onsubmit=async e=>{e.preventDefault();no.textContent='';if(!/^\d{8,12}$/.test(f.elements.phone.value.replace(/\D/g,''))){no.textContent='연락처를 확인해 주세요.';return}
   if(!o.lead){no.textContent='미리보기에서는 접수되지 않습니다. 게시하면 문의함으로 들어옵니다.';return}
   b.disabled=true;try{const r=await w.fetch(o.lead,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({name:f.elements.name.value,phone:f.elements.phone.value,item:'자동 상담',message:f.elements.message.value,consent:true})}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'접수하지 못했습니다. 전화로 문의해 주세요.');f.remove();x.focus({preventScroll:true});bubble('문의를 남겼습니다. 확인하고 연락드리겠습니다.'+(j.no?' 접수번호는 '+j.no+'입니다.':''))}catch(err){no.textContent=err.message;b.disabled=false}}
 }
 let first=true;const show=v=>{win.hidden=!v;go.hidden=v;if(v){if(first){first=false;bubble(F.hi||'안녕하세요. '+(F.shop?F.shop+'입니다. ':'')+'궁금한 점을 골라 누르거나 적어 주세요.');if(o.lead)w.fetch(o.lead,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({hit:'b'}),keepalive:true}).catch(()=>{})}down();if(w.matchMedia('(hover:hover)').matches)inp.focus({preventScroll:true})}else go.focus({preventScroll:true})}
 for(const [l,on] of [['영업시간',F.hours||F.closed],['위치',F.address||F.place],['가격',F.items.some(x=>x.p)],['예약',true],...F.qa.slice(0,4).map(x=>[x.q,true])])if(on){const b=E('button','',l);b.type='button';b.onclick=()=>reply(l);tips.append(b)}
 const m=E('button','','문의 남기기');m.type='button';m.onclick=()=>ask();tips.append(m)
 go.onclick=()=>show(true);x.onclick=()=>show(false);form.onsubmit=e=>{e.preventDefault();const q=inp.value;inp.value='';reply(q)};d.addEventListener('keydown',e=>{if(e.key==='Escape'&&!win.hidden)show(false)})
 d.documentElement.append(host)
 // 견본이 화면 아래에 붙여 둔 전화 단추나 메뉴와 겹치면 그 위로 올린다
 const lift=()=>{if(!win.hidden)return;let up=16;for(let n=0;n<4;n++){host.style.bottom=up+'px';const r=go.getBoundingClientRect();if(!r.width)return;let top=0;host.style.visibility='hidden';for(const [px,py] of [[r.left+6,r.top+6],[r.right-6,r.top+6],[r.left+6,r.bottom-6],[r.right-6,r.bottom-6]]){let e=d.elementFromPoint(px,py);for(;e&&e!==d.body&&e!==d.documentElement;e=e.parentElement){const p=w.getComputedStyle(e).position;if(p==='fixed'||p==='sticky'){const q=e.getBoundingClientRect();if(q.height<w.innerHeight*.4&&q.top>w.innerHeight*.5)top=Math.max(top,w.innerHeight-q.top);break}}}host.style.visibility='';if(!top||up>=top+12)return;up=top+12}}
 w.setTimeout(lift,900);w.setTimeout(lift,3000);w.addEventListener('resize',()=>w.setTimeout(lift,200));w.addEventListener('scroll',()=>{w.clearTimeout(lift.t);lift.t=w.setTimeout(lift,160)},{passive:true})
 if(o.open)show(true);return host
}
// 게시 화면 맨 끝에 붙인다
export function botTail(tpl,doc,{nonce,lead,edit}={}){
 if(edit||!doc.bot?.on)return '';const n=nonce?` nonce="${nonce}"`:''
 return `<script${n}>(${code(botRun)})(window,${js(botFacts(tpl,doc))},${code(botBrain)},${js({lead:lead||''})})</script>`
}
