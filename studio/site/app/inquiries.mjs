import {dialog,h} from './kit.mjs'
import {quoteConfig} from '../quote.mjs'

export function settings(doc,commit){
 const q=doc.quote||{unit:'회',base:0,rate:0,limit:30,times:[],closed:[]}
 const d=dialog(`<form class="dlg gp-questions">
 <h2>문의 양식</h2><p>성함과 연락처는 기본으로 받습니다. 질문을 최대 8개 추가할 수 있습니다.</p>
 <div data-list></div><button type="button" data-add-question>＋ 질문 추가</button>
 <hr class="sep"><label><input type="checkbox" name="enabled" ${q.enabled?'checked':''}> 예상 견적·예약 문의 사용</label>
 <fieldset data-options><p>기본료에 단가 × 수량을 더합니다. 둘 다 0원이면 금액은 표시하지 않습니다.</p>
 <label>단위<select name="unit">${['회','평','명','개','시간','박'].map(u=>`<option ${q.unit===u?'selected':''}>${u}</option>`).join('')}</select></label>
 ${[['base','기본료 (원)'],['rate','단가 (원)'],['limit','최대 수량']].map(([k,l])=>`<label>${l}<input type="number" required name="${k}" min="${k==='limit'?1:0}" max="${k==='limit'?999:100000000}" value="${q[k]}"></label>`).join('')}
 <div data-visit><label><input type="checkbox" name="schedule" ${q.schedule?'checked':''}> 희망일 받기</label>
 <label data-times>시간대 (쉼표로 구분)<input name="times" placeholder="10:00, 14:00" value="${h(q.times.join(', '))}"></label></div>
 <label data-closed>휴무일 (쉼표로 구분)<textarea name="closed" placeholder="2027-01-01, 2027-01-02">${h(q.closed.join(', '))}</textarea></label>
 <p data-night>입실일부터 퇴실 전날까지 숙박 일수를 계산합니다.</p></fieldset>
 <p role="alert" class="bad"></p><div class="acts"><button type="button" data-close>취소</button><button class="go" type="submit">적용</button></div></form>`)
 const find=s=>d.querySelector(s),form=find('form'),fields=form.elements,list=find('[data-list]'),add=find('[data-add-question]')
 function sync(){
  const night=fields.unit.value==='박'
  find('[data-options]').disabled=find('[data-options]').hidden=!fields.enabled.checked
  find('[data-visit]').hidden=night
  find('[data-times]').hidden=!fields.schedule.checked
  find('[data-night]').hidden=!night
  find('[data-closed]').hidden=!night&&!fields.schedule.checked
  add.disabled=list.children.length>=8
 }
 function insert(f){
  const row=document.createElement('fieldset')
  row.dataset.key=f.k
  row.innerHTML=`<label>질문<input required maxlength="20" data-label value="${h(f.label)}"></label>
  <label>답변 방식<select data-type>${Object.entries({text:'짧은 글',date:'날짜',select:'선택지',photos:'사진'}).map(([k,l])=>`<option value="${k}" ${f.type===k?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>선택지 (한 줄에 하나)<textarea data-choices>${h((f.opts||[]).join('\n'))}</textarea></label>
  <label>입력 예시<input maxlength="40" data-ph value="${h(f.ph||'')}"></label>
  <label><input type="checkbox" data-req ${f.req?'checked':''}> 필수</label>
  <div class="acts"><button type="button" data-up>위로</button><button type="button" data-down>아래로</button><button type="button" data-remove>삭제</button></div>`
  const el=k=>row.querySelector('[data-'+k+']')
  function mode(){
   const type=el('type').value
   el('choices').parentNode.hidden=type!=='select'
   el('req').parentNode.hidden=type==='photos'
   el('ph').parentNode.hidden=type!=='text'
  }
  el('type').onchange=mode
  el('up').onclick=()=>{if(row.previousElementSibling)list.insertBefore(row,row.previousElementSibling)}
  el('down').onclick=()=>{if(row.nextElementSibling)list.insertBefore(row.nextElementSibling,row)}
  el('remove').onclick=()=>{row.remove();sync()}
  list.append(row);mode();sync()
 }
 doc.form.forEach(insert)
 add.onclick=()=>{let n=1;while(list.querySelector('[data-key="custom'+n+'"]'))n++;insert({k:'custom'+n,label:''});list.lastChild.querySelector('input').focus()}
 form.onchange=sync;sync()
 form.onsubmit=e=>{
  e.preventDefault()
  try{
   const questions=Array.from(list.children,row=>{
    const el=k=>row.querySelector('[data-'+k+']')
    const label=el('label').value.trim(),type=el('type').value
    const opts=type==='select'?el('choices').value.split('\n').map(x=>x.trim()).filter(Boolean):[]
    if(!label)throw Error('질문을 입력해 주세요.')
    if(type==='select'&&(!opts.length||opts.length>12||opts.some(o=>o.length>30)||new Set(opts).size!==opts.length))throw Error('선택지는 중복 없이 1~12개, 각각 30자 이내로 입력해 주세요.')
    return {k:row.dataset.key,label,type,opts,ph:el('ph').value,req:type!=='photos'&&el('req').checked}
   })
   if(questions.filter(x=>x.type==='photos').length>1)throw Error('사진 질문은 하나만 사용할 수 있습니다.')
   const split=k=>fields[k].value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean)
   const quote=quoteConfig({enabled:fields.enabled.checked,unit:fields.unit.value,base:+fields.base.value,rate:+fields.rate.value,limit:+fields.limit.value,schedule:fields.schedule.checked,times:split('times'),closed:split('closed')})
   commit(draft=>{draft.form=questions;draft.quote=quote})
   d.close()
  }catch(err){find('[role=alert]').textContent=err.message}
 }
}

export function inbox(box,rows,render){
 box.innerHTML='<input type="search" aria-label="문의 검색" placeholder="이름, 연락처, 답변 검색"><select aria-label="문의 상태"><option value="">전체 상태</option><option>신규</option><option>연락함</option><option>완료</option></select><button type="button" data-export>검색 결과 CSV 저장</button><p aria-live="polite"></p><div></div>'
 const [search,status,save,count,out]=box.children
 let filtered=[]
 function update(){
  const clean=s=>s.toLowerCase().replace(/[\s-]/g,'')
  filtered=rows.filter(r=>(!status.value||r.status===status.value)&&clean([r.name,r.phone,r.item,r.message,...r.answers.flat()].join(' ')).includes(clean(search.value)))
  count.textContent=filtered.length+'건 / 전체 '+rows.length+'건'
  save.disabled=!filtered.length
  out.innerHTML=filtered.map(render).join('')||'<p>표시할 문의가 없습니다.</p>'
 }
 search.oninput=status.onchange=update;update()
 save.onclick=()=>{
  const cell=v=>'"'+String(v??'').replace(/^(?=\s*[=+@-]|[\t\r\n])/,"'").replaceAll('"','""')+'"'
  const data=[['접수번호','접수시각(UTC)','상태','성함','연락처','품목','답변','메시지'],...filtered.map(r=>[r.id,r.at,r.status,r.name,r.phone,r.item,r.answers.map(a=>a.join(' · ')).join('\n'),r.message])]
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  a.download='문의내역.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
}
