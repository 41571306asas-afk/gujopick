const $=q=>document.querySelector(q),form=$('form')
const key=new URLSearchParams(location.search).get('work')
const selected=Object.hasOwn(catalog,key)?catalog[key]:null
$('#reference').textContent=selected?selected.type+' · '+selected.name:'일반 제작 상담'
let pending=false
form.onsubmit=async e=>{
 e.preventDefault()
 if(pending)return
 const data=new FormData(form),get=k=>data.get(k).trim()
 if(!get('customer')||!get('shop')||!get('industry')){$('#status').textContent='이름, 업체명, 업종을 입력해 주세요.';return}
 pending=true;form.querySelector('button').disabled=true
 $('#status').textContent='접수 중입니다.'
 const ref=$('#reference').textContent
 try{
  const result=await window.sendRequest({type:'제작 상담 · '+ref,services:[({'로고':'logo','홈페이지':'homepage','SNS':'instagram-start','상세페이지':'detail-page','광고영상':'reels'})[selected?.type]||'portfolio'],name:get('customer'),phone:get('phone'),shop:get('shop'),industry:get('industry'),message:(selected?'[참고 시안] '+ref:'[일반 제작 상담]')+' '+get('note')})
  if(!result?.receipt)throw Error()
  form.hidden=true;$('#status').textContent='상담 신청이 접수됐습니다. 접수번호 '+result.receipt
 }catch{$('#status').textContent='접수 결과를 확인하지 못했습니다. 중복 신청 전 접수 내역을 확인해 주세요.'}
 finally{pending=false;form.querySelector('button').disabled=false}
}
