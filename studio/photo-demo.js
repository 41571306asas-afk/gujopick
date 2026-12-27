;(()=>{
 const find=id=>document.getElementById(id)
 const frame=document.querySelector('iframe'),design=find('design')
 for(const [key,title] of styles)design.append(new Option(title,key))
 design.value='supercar'
 let current,original,request=0
 function toggle(pair){
  find('pair').hidden=!pair;frame.hidden=pair
  find('site').setAttribute('aria-pressed',String(!pair));find('compare').setAttribute('aria-pressed',String(pair))
 }
 function render(){
  if(!current)return
  const {src,...effect}=current
  const profile=business({template:design.value,shop:'전자마켓',industry:'중고 노트북 매입',phone:'00000000000',registration:'0000000000',representative:'시험 대표',hours:'상담 시간 문의',address:'인천광역시',items:'레노버 노트북 | 상태별 견적 | 모델명과 제품 상태를 알려주세요.',tagline:'쓰던 노트북, 얼마에 팔 수 있을까요?',intro:'모델명과 사양, 외관 상태를 알려주시면 매입 조건을 안내해 드립니다.',treatment:{cover:effect}})
  frame.srcdoc=businessPage(profile,{cover:src})
  toggle(false)
 }
 async function apply(file){
  const run=++request
  find('error').textContent='';find('state').textContent='사진 처리 중'
  const result=await studioPhoto(file)
  if(run!==request)return
  current=result
  if(original)URL.revokeObjectURL(original)
  original=URL.createObjectURL(file)
  find('before').src=original;find('after').src=result.src
  find('after').style.background='radial-gradient(ellipse at 65% 35%,#'+result.color+'80,#191b21 70%)'
  find('result').textContent=result.cut?'배경 분리 · 밝기와 색상 보정':'배경 유지 · 밝기와 색상 보정'
  find('state').textContent=(result.cut?'배경 분리':'배경 유지')+' · 예시 업체 정보'
  render()
 }
 function fail(){find('state').textContent='사진을 선택하세요';find('error').textContent='전체 링크로 열거나 직접 사용할 제품 사진을 선택하세요.'}
 find('site').onclick=()=>toggle(false);find('compare').onclick=()=>toggle(true)
 design.onchange=render
 find('input').onchange=e=>{if(e.target.files.length)apply(e.target.files[0]).catch(fail)}
 async function load(){
  const key=location.hash.slice(1)
  if(!/^[a-f0-9]{64}$/.test(key))return fail()
  const secret=await crypto.subtle.importKey('raw',Uint8Array.from(key.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['decrypt'])
  const res=await fetch('/preview-photo.txt',{credentials:'omit'})
  const bytes=Uint8Array.from(atob(await res.text()),c=>c.charCodeAt(0))
  const photo=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},secret,bytes.slice(12))
  if(!request)await apply(new File([photo],'notebook.webp',{type:'image/webp'}))
 }
 load().catch(fail)
})()
