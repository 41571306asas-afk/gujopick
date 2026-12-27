const looks=[
 [/베이커리|제과|빵집/,'bakery-main-2enp5bs6','bakery-space-njb533pj','빵이 있는 하루','베이커리','제품 안내','방문 문의'],
 [/카페|디저트|커피/,'cafe-space-7hs6xd2a','cafe-latte-w2q1c3r3','커피 한 잔의 여유','커피와 디저트','공간 안내','방문 문의'],
 [/헬스|피트니스|PT/,'gym-main-gvragqwr','gym-pt-ck87r9ss','나를 위한 운동 시간','운동 프로그램','시설 안내','상담 예약'],
 [/요가|필라테스/,'pilates-main-h7pve6ta','pilates-duet-v8f2xxxh','호흡부터 천천히','레슨 안내','스튜디오','체험 문의'],
 [/식당|한식|음식|레스토랑/,'rest-main-0h76fjj8','rest-bibimbap-c2w2msma','한 끼의 즐거움','대표 메뉴','매장 안내','식사 예약'],
 [/미용|헤어/,'hair-main-f5w61w1r','hair-cut-4byh40tt','오늘의 스타일','스타일 안내','살롱 소개','예약 문의'],
 [/네일/,'nail-main-a0zp1pey','nail-art-q0xs29gp','손끝의 작은 변화','네일 아트','케어 안내','예약 문의'],
 [/자동차|세차/,'car-main-9c1afxw0','car-space-pafx3vx2','차를 아끼는 방법','차량 관리','작업 공간','견적 문의'],
 [/.*/,'company-hero-9459z6v8','company-space-9wryx396','함께 시작하는 프로젝트','서비스 소개','회사 안내','상담 문의']
]
const styleFor=o=>looks.find(([re])=>re.test(o.industry||o.shop))
function websiteHTML(o,index,photos,fields={}){
 const [,a,b,tag,service,space,action]=styleFor(o)
 const name=esc(o.shop),headline=esc(fields.headline||tag)
 const phone=String(fields.phone||'').replace(/[^0-9+]/g,'')
 const image=photos||[a,b].map(k=>'/assets/'+k+'.jpg')
 const picture=src=>'<img alt="" src="'+esc(src)+'">'
 const info=esc(fields.info||o.industry||service)
 const address=esc(fields.address||'위치와 이용 시간은 방문 전에 문의해 주세요.')
 const contact=phone?'<a class="btn" href="tel:'+phone+'">'+action+' · '+phone+'</a>':'<span>'+action+' · 연락처 입력 전</span>'
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${name} | ${service}</title><style>
 *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font:16px/1.65 system-ui,sans-serif;letter-spacing:-.035em;word-break:keep-all;overflow-wrap:anywhere;color:#192c27;background:#faf9f5}nav,section,footer{width:min(90%,1120px);margin:auto}nav{display:flex;align-items:center;gap:20px;padding:22px 0;font-size:14px}nav strong{margin-right:auto;font-size:20px}a{color:inherit;text-decoration:none}small{letter-spacing:.12em;font-weight:700}h1,h2{margin:18px 0;font-size:clamp(34px,5.6vw,78px);letter-spacing:-.07em;line-height:1.14}h2{font-size:clamp(26px,4vw,48px)}.btn{display:inline-block;border-radius:36px;padding:13px 24px;background:#173d32;color:#fff;font-weight:bold;margin-top:18px}
 section{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:6%;padding:42px 0}img{width:100%;height:clamp(280px,38vw,510px);border-radius:20px;object-fit:cover}p{white-space:pre-line}.bottom{padding:70px 5%;width:100%;text-align:center;display:block;background:#e9eee5}footer{padding:32px 0;font-size:13px}
 .night{background:#131923;color:white}.night .hero{width:100%;min-height:510px;display:grid;place-items:center;text-align:center;position:relative;padding:48px 6%}.night .hero img{position:absolute;inset:0;height:100%;opacity:.4;border-radius:0}.night .hero div{z-index:1}.night .btn{color:#181d28;background:#f4c47c}.night .bottom{background:#222a39}.night .about img{order:2}
 @media(max-width:650px){section{grid-template-columns:1fr;gap:24px;padding:30px 0}nav{gap:10px}nav a:first-of-type{display:none}.night .hero{min-height:450px}.about img{order:2}}
 </style></head><body class="${index?'night':'day'}"><nav><strong>${name}</strong><a href="#about">${service}</a><a href="#contact">${action} ↘</a></nav>
 <section class="hero"><div><small>${index?service:name}</small><h1>${index?name:headline}</h1><p>${index?headline:info}</p><a class="btn" href="#contact">${action} ↗</a></div>${picture(image[index])}</section>
 <section id="about" class="about">${picture(image[1-index])}<div><small>01 / ${space}</small><h2>${service}</h2><p>${info}</p><a href="#contact">자세히 문의하기 →</a></div></section><section class="bottom" id="contact"><h2>${action}</h2><p>${address}</p>${contact}</section>
 <footer>© ${name}${fields.custom?'':' · 예시 이미지가 포함된 검토용 시안'}</footer></body></html>`
}
window.openDesign=(id,index)=>{
 const o=db.orders.find(t=>t.receipt===id)
 const panel=document.createElement('dialog')
 panel.style='width:min(1200px,96vw);max-width:96vw;border:0;padding:15px;border-radius:18px'
 panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b>시안 '+(index+1)+'</b><button class="btn ghost">닫기</button></div><details><summary>문구와 사진 편집</summary><form class="field"><input name="headline" maxlength="80" placeholder="첫 문장"><textarea name="info" maxlength="800" placeholder="대표 서비스와 소개"></textarea><input name="address" placeholder="위치와 이용 시간"><input name="phone" placeholder="공개할 문의 전화번호"><label>교체할 사진 2장<input type="file" accept="image/*" multiple name="media"></label></form></details><iframe title="시안 미리보기" sandbox="" style="border:0;width:100%;height:57vh"></iframe><p class="muted">입력 내용은 이 창에서만 사용합니다. 내려받은 파일에 공개할 정보가 맞는지 확인하세요.</p><button class="btn">HTML 저장</button>'
 document.body.append(panel)
 panel.addEventListener('close',()=>panel.remove())
 panel.querySelector('button').onclick=()=>panel.close()
 let images
 const form=panel.querySelector('form'),frame=panel.querySelector('iframe')
 const fields=()=>({...Object.fromEntries(new FormData(form)),custom:!!images})
 const draw=()=>frame.srcdoc=websiteHTML(o,index,images,fields())
 form.oninput=draw
 form.elements.media.onchange=async e=>{
  const files=Array.from(e.target.files)
  if(files.length!==2)return alert('교체할 사진 두 장을 선택하세요.')
  images=await Promise.all(files.map(shrink));draw()
 }
 panel.querySelector('button:last-child.btn:not(.ghost)').onclick=async()=>{
  try{
   const assets=images||await Promise.all(styleFor(o).slice(1,3).map(async k=>{
    const r=await fetch('/assets/'+k+'.jpg')
    if(!r.ok)throw Error()
    return shrink(await r.blob())
   }))
   const file=new Blob([websiteHTML(o,index,assets,fields())],{type:'text/html;charset=utf-8'})
   const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='gujopick-'+(index+1)+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }catch{alert('사진을 불러오지 못했습니다. 다시 시도하세요.')}
 }
 draw();panel.showModal()
}
