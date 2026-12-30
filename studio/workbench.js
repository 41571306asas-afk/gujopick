// Inserted within projects.js so all fields use the same request and HTML escaping helpers.
let metricMonth=''
function score(m){
 const ratio=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—'
 const list=[['오늘 순입금',won(m.todayNet)],['월 입금',won(m.paid)],['월 환불',won(m.returned)],['월 추정 이익',won(m.profit)],['월 반복 계약액',won(m.mrr)],['미입금',won(m.unpaid)],['제작 중·대기',m.pending+'건'],['수정 요청',m.revisions+'건'],['납기 3일 이내',m.soon+'건'],['납기 초과',m.late+'건'],['신규 신청',m.leads+'건'],['견적 동의율',ratio(m.won,m.leads)],['갱신율',ratio(m.renewals,m.eligible)],['신규 결제 고객',m.first+'명'],['고객당 광고비',m.cac==null?'—':won(m.cac)],['AI 사용료',won(m.ai)]]
 const max=Math.max(1,...m.trend.map(Math.abs))
 return `<section class="exec"><div class="row"><h2>경영 현황</h2><span>${m.test?'시험 집계':'운영 집계'}</span><input aria-label="조회 월" type="month" id="period" value="${m.month}"></div>
 <div class="kpis">${list.map(([l,v],i)=>`<div class="${i===3?'accent':''}"><small>${l}</small><strong>${v}</strong></div>`).join('')}</div>
 <h3>일별 순입금</h3><div class="chart">${m.trend.map((v,i)=>`<button type="button" data-day="${i+1}일 · ${won(v)}" aria-label="${i+1}일 · ${won(v)}" style="background:${v<0?'#db5747':v?'#2863e4':'#dae3ef'};height:${Math.max(4,100*Math.abs(v)/max)}%"></button>`).join('')}</div>
 <div style="display:flex;justify-content:space-between"><small>1일</small><small id="dayInfo">막대를 선택하면 금액이 표시됩니다</small><small>${m.trend.length}일</small></div>
 <p>직접 원가 ${won(m.cost)} · 공통 비용 ${won(m.overhead)} · 광고비 ${won(m.ads)} 포함</p>
 <small>한국 시간 기준 · 월 추정 이익은 순입금에서 입력 원가와 공통 비용을 뺀 값입니다. 계약액·미입금·제작 상태는 현재 기준입니다. ${m.unknown?'원가 또는 거래일 확인 필요 '+m.unknown+'건':''}</small>
 ${fold('계산 기준', '<p>포토는 충전 시에만 입금으로 집계합니다. 제작비는 처음 원가를 등록한 달에 반영하며 종전 기록은 신청일 기준입니다. 고객당 광고비는 월 광고비를 첫 결제 고객 수로 나눈 값입니다. 견적 동의율은 해당 월 신청 중 동의 비율이며, 갱신율은 해당 월 만료일이 지난 건 중 갱신한 비율입니다. 빨간 막대는 환불 초과입니다.</p>')}
 ${fold('공통 비용 등록 · '+m.expenses.length+'건',m.expenses.map(x=>'<p>'+x.date+' '+h(x.label)+' · '+won(x.amount)+'</p>').join('')+form('expense','비용 등록',text('date','비용 발생일',today(),'date')+text('item','항목')+text('amount','금액 (원)','','number')+'<label><input name="ad" value="yes" type="checkbox"> 광고비</label><small>프로젝트에 입력한 원가는 제외하세요.</small>'))}
 <h3>확인할 작업 · ${m.alerts.length}</h3>${m.alerts.map(l=>`<button type="button" class="urgent" data-jump="${h(l.id)}">${h(l.shop)} · ${h(l.reason)} ${h(l.date)}</button>`).join(' ')||'<small>기한이 임박한 작업이 없습니다.</small>'}</section>`
}
function site(d,layout,image){
 const b=layout===1,c=d.color
 const points=d.detail.split('\n').map(x=>x.trim()).filter(Boolean).map((x,i)=>'<div class="point"><small>'+String(i+1).padStart(2,'0')+'</small><p>'+h(x)+'</p></div>').join('')
 return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h(d.one)}</title>
 <style>*{box-sizing:border-box}body{margin:0;font:16px/1.65 system-ui,sans-serif;color:${b?'#fff':'#161e2a'};background:${b?'#121820':'#fff'};word-break:keep-all;overflow-wrap:anywhere}nav{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:22px 6%;font-weight:800}header{display:grid;grid-template-columns:${b?'1fr':'1fr 1fr'};align-items:center;position:relative;margin:${b?'0':'2% 6%'};min-height:56vh}figure{margin:0;min-height:320px;align-self:stretch;border-radius:${b?'0':'28px'};background:linear-gradient(135deg,${c},#111924);overflow:hidden;position:${b?'absolute':'relative'};inset:0}img{position:absolute;object-fit:cover;width:100%;height:100%;inset:0}main{z-index:1;padding:${b?'12% 7%':'10% 8% 10% 0'};background:${b?'linear-gradient(90deg,#07111bd9,#07111b55)':'transparent'};align-self:stretch;display:grid;align-content:center;justify-items:start}h1{font-size:clamp(32px,5vw,76px);line-height:1.18;letter-spacing:-.05em;margin:15px 0}a{background:${b?'#fff':c};color:${b?'#151e2a':'white'};display:inline-block;border-radius:99px;text-decoration:none;font-weight:750;padding:12px 21px;margin-top:14px}section{padding:6%} .points{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:24px;margin:28px 0}.point{border-top:1px solid #8392a755;padding-top:22px}.point small{opacity:.7}.point p{font-size:19px}strong{font-size:24px}footer{padding:5% 6%;border-top:1px solid #8795a844}@media(max-width:610px){header{grid-template-columns:1fr}figure{min-height:270px}main{min-height:300px}}</style>
 <nav>${h(d.one)}<small>${h(d.price)}</small></nav><header><main><small>${h(b?d.one:d.subtitle)}</small><h1>${h(b?d.headline:d.one)}</h1><div>${h(b?d.subtitle:d.headline)}</div><a href="${h(d.target||'#info')}" rel="noreferrer">${h(d.cta)} ↗</a></main><figure>${image?'<img src="'+h(image)+'" alt="'+h(d.one)+'">':''}</figure></header>
 <section id="info"><strong>${h(d.subtitle)}</strong><div class="points">${points}</div>${h(d.price)}</section><footer>${h(d.one)}</footer></html>`
}
const imgSrc=d=>d.hero?.startsWith('img-')?'/api/studio?id='+d.hero:d.hero||''
function work(o,a){
 const d=o.draft,p=o.production||{},num=(k,l,v)=>text(k,l,v??0,'number')
 let ui=''
 if(a){
  ui=fold('납기 · 제작 원가 · 배포 관리',form('production','제작 정보 저장','<div class="prodGrid">'+text('due','납기',p.due,'date',false)+num('ai','AI 사용료 (원)',p.ai)+num('outside','외주·기타 원가 (원)',p.outside??o.staff?.cost)+num('hosting','호스팅 원가 (원)',p.hosting)+num('minutes','작업 시간 (분)',p.minutes)+num('hourly','시간당 인건비 (원)',p.hourly)+text('domain','도메인',p.domain,'text',false)+text('host','호스팅 업체',p.host,'text',false)+text('expiry','갱신 기한',p.expiry,'date',false)+'<label>배포 상태<select name="stage">'+['준비','프리뷰','운영','중지'].map(k=>'<option '+(p.stage===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label></div><p data-sum>예상 원가 '+won(p.cost??o.staff?.cost)+'</p>'))
  if(d&&o.status!=='취소됨'){
   const fields=text('one','상호 · 제품명',d.one)+text('headline','제목',d.headline)+text('subtitle','소개 문구',d.subtitle,'text',false)+text('price','가격 표기',d.price,'text',false)+text('cta','버튼 문구',d.cta)+text('target','버튼 주소 (https:// 또는 tel:)',d.target,'text',false)+text('color','강조 색상',d.color,'color')+'<label>사진 교체<input type="file" name="picture" accept="image/png,image/jpeg,image/webp"></label>'
   ui+=fold('제작실 · 시안과 광고 소재',`<form data-action="saveDraft"><small>신청 문구를 분류한 초안입니다. 기본 사진은 예시입니다. 사실과 사진 사용 권한을 확인하세요.</small><div class="prodGrid">${fields}</div>
   <label>상품 설명과 제공 내용<textarea name="detail" maxlength="600">${h(d.detail)}</textarea></label>
   <div class="row"><button type="button" data-work="assist">기기 AI로 문구 작성</button><button type="button" data-work="revise">수정 요청 반영</button><button type="button" data-work="enhance">사진 자동 보정</button></div>
   <select name="layout" aria-label="디자인"><option value="0">사진 옆 글 (분할형)</option><option value="1" ${d.layout?'selected':''}>사진 위 글 (전면형)</option></select>
   <div class="row">${[['view','미리보기'],['html','홈페이지 HTML'],['menu','메뉴 사진'],['detail','상세페이지 PNG'],['banner','광고 배너'],['video','세로 영상 6초']].map(([k,l])=>'<button type="button" data-work="'+k+'">'+l+'</button>').join('')}</div><p data-note role="status"></p>
   <button type="submit">초안 저장</button> ${o.service==='홈페이지'&&!o.paid&&!o.trial&&['견적 제안','시안 선택'].includes(o.status)?'<button type="submit" data-share="1">'+(o.status==='시안 선택'?'고친 시안 다시 보내기':'이 시안 보내고 확인받기')+'</button>':''}</form>
   ${o.paid&&['홈페이지','상세페이지'].includes(o.service)&&['제작 중','시안 확정','수정 요청'].includes(o.status)?form('sendFinal','저장된 홈페이지 납품'):''}`)
  }
 }
 if(o.trial&&o.status!=='취소됨'&&(o.design||!o.paid)){
  const opened=o.trial.start!==null,active=o.paid||opened&&Date.parse(o.trial.end)>Date.now()
  ui+='<section><strong>'+(o.paid?'입금 확인 · 정식 게시':active?'무료 공개 중':opened?'무료 공개 종료':'공개 전 · 결제 신청')+'</strong>'+
   (o.paid?'':opened?'<p>공개 마감 · '+date(o.trial.end)+' (한국 시간)<br>자동 결제 없이 닫히고, 입금을 확인하면 같은 주소로 다시 열립니다.</p>':'<p>입금을 확인하면 바로 공개됩니다.</p>')+
   '<a href="/api/projects?trial='+encodeURIComponent(o.trial.key)+'" target="_blank" rel="noreferrer">홈페이지 열기 ↗</a>'+
   (a&&!o.paid?form('extendTrial','공개 시간 연장','<label>추가 시간<input type="number" name="hours" min="1" max="8760" value="1" required></label><small>만료된 경우 지금부터 연장합니다.</small>'):'')+'</section>'
 }else if(!a&&!o.trial&&o.design&&!o.paid&&Number.isInteger(o.choice)&&['견적 제안','입금 대기'].includes(o.status)){
  ui+=form('publishTrial','하루 무료 게시','<label><input type="checkbox" name="consent" required> 확인한 시안의 사진과 내용을 링크가 있는 누구나 볼 수 있도록 공개합니다.</label><small>게시 즉시 24시간 시작 · 자동 결제 없음</small>')
 }
 if(o.design){
  if(o.delivered)ui+='<button data-final="open">완성본 보기</button> <button data-final="download">홈페이지 다운로드</button>'
  else if(o.single)ui+='<button data-sample="'+(o.design.layout===1?1:0)+'">시안 보기</button>'
  else ui+='<button data-sample="0">1안 보기</button> <button data-sample="1">2안 보기</button>'
 }
 return ui
}
const images=new WeakMap()
function fields(f){
 const x=Object.fromEntries(new FormData(f));delete x.picture
 return {...x,layout:Number(x.layout),color:/^#[0-9a-f]{6}$/i.test(x.color)?x.color:'#2255aa',target:/^(https:\/\/[^\s]+|tel:[+0-9-]+)$/i.test(x.target)?x.target:''}
}
async function picked(f,d){
 if(!images.has(f)&&!f.picture.files[0]&&!imgSrc(d))return ''
 if(images.has(f))return images.get(f)
 const file=f.picture.files[0]
 if(file&&file.size>12000000)throw Error('12MB 이하의 사진을 선택하세요.')
 const src=file||await fetch(imgSrc(d)).then(r=>{if(!r.ok)throw Error('사진을 열 수 없습니다.');return r.blob()})
 const bitmap=await createImageBitmap(src)
 const canvas=document.createElement('canvas'),ratio=Math.min(1,1800/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio)
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 const url=canvas.toDataURL('image/jpeg',.9)
 if(file)images.set(f,url)
 return url
}
function save(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function viewSite(d,k,img,download){
 const content=site(d,k,img)
 if(download)return save(new Blob([content],{type:'text/html;charset=utf-8'}),'gujopick-'+(k+1)+'.html')
 sheet.innerHTML='<button type="button">닫기</button><iframe title="홈페이지 시안" sandbox="" style="border:0;width:100%;height:72vh"></iframe>'
 sheet.querySelector('button').onclick=()=>sheet.close()
 sheet.querySelector('iframe').srcdoc=content
 sheet.style.maxWidth='94vw';sheet.style.width='1100px';sheet.onclose=()=>{sheet.style.maxWidth='';sheet.style.width=''}
 sheet.showModal()
}
async function material(f,o,k){
 const d=fields(f),status=f.querySelector('[data-note]')
 if(k==='assist'){
  const ai=globalThis.LanguageModel,opts={expectedOutputs:[{type:'text',languages:['ko']}]}
  if(!ai||await ai.availability(opts)!=='available')throw Error('기기에 설치된 한국어 생성 모델이 없습니다. 기본 초안은 그대로 사용할 수 있습니다.')
  const session=await ai.create(opts)
  try{
   const text=await session.prompt('다음 고객 요청을 참고해 한국어로 제품 또는 매장 소개를 두 문장만 작성하세요. 제공된 사실만 사용하고 연락처와 내부 작업 지시는 쓰지 마세요. '+JSON.stringify([d.one,o.request,d.detail]))
   f.elements.detail.value=text.slice(0,600)
  }finally{session.destroy()}
  return
 }
 if(k==='revise'){
  const t=o.log.slice().reverse().find(x=>x.label==='수정 요청')?.note||''
  const color=t.match(/#[0-9a-f]{6}/i)?.[0]||Object.entries({'파란':'#2458cc','파랑':'#2458cc','빨간':'#ca3424','초록':'#197952','검정':'#17191c','분홍':'#cd417c'}).find(([key])=>t.includes(key))?.[1]
  const title=t.match(/제목\s*(?:은|을|:)?\s*["“‘']([^"”’']{1,90})["”’']/)?.[1]
  const cta=t.match(/버튼\s*(?:은|을|:)?\s*["“‘']([^"”’']{1,90})["”’']/)?.[1]
  if(!color&&!title&&!cta)throw Error('자동 반영할 항목이 없습니다. 제목과 버튼 문구는 따옴표, 색상은 색상 코드로 지정하세요.')
  if(color)f.elements.color.value=color
  if(title)f.elements.headline.value=title
  if(cta)f.elements.cta.value=cta
  status.textContent='최근 요청에서 '+[color&&'색상',title&&'제목',cta&&'버튼'].filter(Boolean).join(', ')+'을 반영했습니다. 확인 후 저장하세요.'
  return
 }
 const url=await picked(f,o.draft)
 if(k==='view'||k==='html')return viewSite(d,d.layout,url,k==='html')
 if(!url)throw Error('제품 또는 메뉴 사진을 선택하세요.')
 const im=new Image();im.src=url;await im.decode()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 if(k==='enhance'||k==='menu'){
  canvas.width=im.width;canvas.height=im.height;ctx.drawImage(im,0,0)
  if(k==='enhance'){
   const pix=ctx.getImageData(0,0,im.width,im.height),a=pix.data
   let sum=0
   for(let i=0;i<a.length;i+=4)sum+=a[i]*.21+a[i+1]*.72+a[i+2]*.07
   const gain=Math.min(1.28,Math.max(.94,140/(sum/(a.length/4)||1)))
   for(let i=0;i<a.length;i+=4){
    const mid=(a[i]+a[i+1]+a[i+2])/3
    for(let n=i;n<i+3;n++)a[n]=((a[n]+(a[n]-mid)*.08)*gain-128)*1.06+128
   }
   ctx.putImageData(pix,0,0);images.set(f,canvas.toDataURL('image/jpeg',.91))
   status.textContent='밝기·대비·채도를 보정했습니다. 미리보기로 확인하세요.'
   return
  }
  return canvas.toBlob(b=>save(b,'menu.jpg'),'image/jpeg',.94)
 }
 const video=k==='video',detail=k==='detail',w=canvas.width=video?720:1080
 const lines=(text,max,size)=>{
  ctx.font='bold '+size+'px sans-serif'
  const arr=[]
  for(const row of text.split('\n')){
   let s=''
   for(const ch of row){if(ctx.measureText(s+ch).width>max){arr.push(s);s=''}s+=ch}
   arr.push(s)
  }
  return arr
 }
 const body=lines(d.detail,w-140,34)
 const height=canvas.height=detail?1480+body.length*53:video?1280:1080
 if(height>10000)throw Error('상세 설명의 줄 수를 줄여 주세요.')
 function draw(t){
  const imageH=detail?920:height,scale=Math.max(w/im.width,imageH/im.height)*(1+t*.08)
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,height)
  ctx.save();ctx.beginPath();ctx.rect(0,0,w,imageH);ctx.clip()
  ctx.drawImage(im,(w-im.width*scale)/2,(imageH-im.height*scale)/2,im.width*scale,im.height*scale);ctx.restore()
  const grad=ctx.createLinearGradient(0,0,0,imageH)
  grad.addColorStop(0,'#0006');grad.addColorStop(.37,'#0001');grad.addColorStop(1,'#000e')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,imageH)
  const print=(v,size,x,y,c,max=w-136)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.fillText(v,x,y,max)}
  print(d.one,36,68,100,'white')
  const title=lines(d.headline,w-135,video?54:70)
  if(title.length>4)throw Error('제목을 네 줄 이내로 줄여 주세요.')
  title.forEach((v,i)=>print(v,video?54:70,68,imageH-193-(title.length-1-i)*86+30*(1-Math.min(1,t*6))*(video?1:0),'white'))
  print(d.price||(![d.headline,d.cta].includes(d.subtitle)?d.subtitle:''),36,68,imageH-97,'white')
  if(detail){
   print(d.subtitle===d.headline?d.one:d.subtitle,51,68,1050,'#182230')
   body.forEach((v,i)=>print(v,34,68,1150+i*53,'#344359'))
   ctx.fillStyle=d.color;ctx.fillRect(65,height-200,w-130,106)
   print(d.cta,40,95,height-132,'white',w-190)
  }else if((d.price||d.subtitle!==d.headline)&&(!video||t>.6)){
   ctx.font='bold 32px sans-serif'
   const bw=Math.min(w-136,Math.ceil(ctx.measureText(d.cta).width)+76)
   ctx.fillStyle=d.color;ctx.beginPath();ctx.roundRect(68,136,bw,75,38);ctx.fill();print(d.cta,32,106,185,'white',bw-72)
  }
 }
 draw(0)
 if(!video)return canvas.toBlob(b=>save(b,k+'.png'))
 const fps=15,frames=[]
 const size=n=>new Uint8Array([0x10|n>>>24,n>>>16,n>>>8,n])
 const bytes=n=>{const arr=[];do{arr.unshift(n&255);n>>>=8}while(n);return Uint8Array.from(arr)}
 const el=(id,...chunks)=>{
  const blob=new Blob(chunks)
  return new Blob([bytes(id),size(blob.size),blob])
 }
 const field=(id,n)=>el(id,bytes(n))
 const header=el(0x1a45dfa3,field(0x4286,1),field(0x42f7,1),field(0x42f2,4),field(0x42f3,8),el(0x4282,'webm'),field(0x4287,2),field(0x4285,2))
 const duration=new DataView(new ArrayBuffer(8));duration.setFloat64(0,6000)
 const info=el(0x1549a966,field(0x2ad7b1,1000000),el(0x4489,duration),el(0x4d80,'Gujopick'),el(0x5741,'Gujopick'))
 const track=el(0x1654ae6b,el(0xae,field(0xd7,1),field(0x73c5,1),field(0x83,1),field(0x23e383,Math.round(1e9/fps)),el(0x86,'V_VP8'),el(0xe0,field(0xb0,w),field(0xba,height))))
 function frame(ms,key,data){frames.push(el(0xa3,Uint8Array.of(129,ms>>8,ms,key?128:0),data))}
 const config={codec:'vp8',width:w,height,framerate:fps,bitrate:3000000,hardwareAcceleration:'prefer-software'}
 let encoder,err
 if(window.VideoEncoder&&(await VideoEncoder.isConfigSupported(config)).supported){
  encoder=new VideoEncoder({output:chunk=>{const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);frame(Math.round(chunk.timestamp/1000),chunk.type==='key',data)},error:e=>err=e})
  encoder.configure(config)
 }
 try{
  for(let i=0;i<6*fps;i++){
   const ms=Math.round(i*1000/fps)
   draw(i/(6*fps-1))
   if(encoder){
    const v=new VideoFrame(canvas,{timestamp:ms*1000,duration:Math.round(1e6/fps)})
    encoder.encode(v,{keyFrame:i%(2*fps)===0});v.close()
    if(encoder.encodeQueueSize>=6)await encoder.flush()
   }else{
    const block=await new Promise(r=>canvas.toBlob(r,'image/webp',.8))
    const raw=new Uint8Array(await block.arrayBuffer())
    if(String.fromCharCode(...raw.slice(12,16))!=='VP8 ')throw Error('이 브라우저에서는 WebM을 지원하지 않습니다.')
    frame(ms,true,raw.slice(20,20+new DataView(raw.buffer).getUint32(16,true)))
   }
   if(i%5===0){status.textContent='영상 저장 '+Math.round((i+1)*100/(fps*6))+'%';await new Promise(r=>setTimeout(r,0))}
  }
  if(encoder)await encoder.flush()
  if(err||frames.length!==fps*6)throw Error('영상 인코딩 실패')
  const cluster=el(0x1f43b675,field(0xe7,0),...frames)
  save(new Blob([header,el(0x18538067,info,track,cluster)],{type:'video/webm'}),'short.webm')
  status.textContent='영상 저장 완료 · 6초'
 }finally{if(encoder&&encoder.state!=='closed')encoder.close()}
}
