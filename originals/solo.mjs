// 숙소 견본을 숙소가 아닌 업종으로 자동 구성했을 때 쓰는 갈림길.
// $gp.solo(숙소, 날짜 하루만 고르는 업종) · 숙소에서는 원래 코드가 그대로 돈다. 금액이 정해지지 않은 업종은 $gp.won 이 '상담 후 안내'로 보여 준다.
const P=(a,b)=>[a,b],own=(s,alt)=>[s,`$gp.solo(${s},${alt})`]
// 3D 견본의 신청 내용은 화면에 보이는 칸 이름으로 정리한다.
const rows=[['resultList.innerHTML = rows.map(function(r){','rows = $gp.or(rows, ["fName","fPhone","fModel","fTime","fDate"].map(function(id){ var l = form.querySelector("label[for=" + id + "]"), e = $(id), o = e.selectedOptions && e.selectedOptions[0]; return [l ? l.textContent.trim() : "", o ? o.textContent.trim() : e.value]; }));\n    resultList.innerHTML = rows.map(function(r){']]
const hero=[["q('#hero .t :last-child').textContent=(+h.p).toLocaleString()+'원'","q('#hero .t :last-child').textContent=$gp.won(+h.p,(+h.p).toLocaleString()+'원')"]]
export default {
 supercar:rows,'supercar-device':rows,'wear-hood':hero,'wear-tailor':hero,
 detailing:[["$('#total').textContent=(j[2][m]*10000).toLocaleString('ko-KR')+'원'","$('#total').textContent=$gp.won(j[2][m],(j[2][m]*10000).toLocaleString('ko-KR')+'원')"]],
 stay:[["won(d)/1e4+'만'","$gp.solo(won(d)/1e4+'만','&nbsp;')"],
  ['`<b>${d.getMonth()+1}월 ${d.getDate()}일 ${D[d.getDay()]}요일, 1박 ${won(d).toLocaleString()}원</b>다음 날 오전 11시까지 머무실 수 있어요.`','$gp.solo(`<b>${d.getMonth()+1}월 ${d.getDate()}일 ${D[d.getDay()]}요일, 1박 ${won(d).toLocaleString()}원</b>다음 날 오전 11시까지 머무실 수 있어요.`,`<b>${d.getMonth()+1}월 ${d.getDate()}일 ${D[d.getDay()]}요일</b>`)']],
 'pension-01':[
  P('function won(n){return n.toLocaleString("ko-KR")+"원"}','function won(n){return $gp.won(n,n.toLocaleString("ko-KR")+"원")}'),
  own('r.name+" — "+won(r.price)+"/박 (기준 "+r.base+"명 · 최대 "+r.max+"명)"','r.name+" · "+won(r.price)'),
  ['var g=parseInt(guestsEl.value,10);','var g=$gp.solo(parseInt(guestsEl.value,10),1);'],
  own('ci.value+" 체크인 · "+co.value+" 체크아웃 · "+nights+"박 · "+g+"명 (예시)"','ci.value'),
  own('r.name+" "+won(r.price)+" × "+nights+"박"','r.name'),
  ['perNight=o.getAttribute("data-per-night")==="1"','perNight=$gp.solo(o.getAttribute("data-per-night")==="1",false)'],
  ['$("#rOptRow").style.display=optTotal>0?"flex":"none";\n  if(optTotal>0){','var optOn=$gp.solo(optTotal>0,optNames.length>0);$("#rOptRow").style.display=optOn?"flex":"none";\n  if(optOn){'],
  own('res.room.name+" · "+ci.value+"부터 "+res.nights+"박 · "+res.guests+"명 · 예시 총액 "+won(res.total)+" — 실제 예약·결제가 아닌 디자인 견본 체험입니다."','res.room.name+" · "+ci.value+" · "+won(res.total)')],
 'pension-02':[
  P("function won(n){return n.toLocaleString('ko-KR')+'원'}","function won(n){return $gp.won(n,n.toLocaleString('ko-KR')+'원')}"),
  [`'<span class="gray">기준 '+r.base+'명 · 최대 '+r.max+'명</span></div>'`,`$gp.solo('<span class="gray">기준 '+r.base+'명 · 최대 '+r.max+'명</span>','')+'</div>'`],
  [`<div class="per">평일 1박 (예시)</div><div class="amt">'+won(r.weekday)+'</div><div class="per">주말 '+won(r.weekend)+'</div>'`,`'+$gp.solo('<div class="per">평일 1박 (예시)</div><div class="amt">'+won(r.weekday)+'</div><div class="per">주말 '+won(r.weekend)+'</div>','<div class="amt">'+won(r.weekday)+'</div>')`],
  ["(c?nights()+'박 총 '+won(c.total):'날짜 선택 시 총액 표시')","$gp.solo(c?nights()+'박 총 '+won(c.total):'날짜 선택 시 총액 표시','')"],
  ["won(o.price)+(o.perNight?' /박':'')","$gp.won(o.price,won(o.price),1)+(o.perNight?' /박':'')"],
  ["state.guests=+document.getElementById('guests').value;","state.guests=$gp.solo(+document.getElementById('guests').value,1);"],
  own("fmt(state.checkin)+' → '+fmt(state.checkout)+' · '+n+'박 · '+state.guests+'명'","fmt(state.checkin)"),
  own("'<div class=\"line\"><span>평일 1박</span><b>'+won(r.weekday)+'</b></div><div class=\"line\"><span>주말 1박</span><b>'+won(r.weekend)+'</b></div>'","'<div class=\"line\"><span>'+r.name+'</span><b>'+won(r.weekday)+'</b></div>'"),
  own("'<div class=\"line\"><span>객실 '+n+'박</span><b>'+won(c.room)+'</b></div>'","'<div class=\"line\"><span>'+r.name+'</span><b>'+won(c.room)+'</b></div>'")],
 'pension-03':[
  P("function fmt(n){return n.toLocaleString('ko-KR')+'원';}","function fmt(n){return $gp.won(n,n.toLocaleString('ko-KR')+'원');}"),
  ['guests=2;','guests=$gp.solo(2,1);'],
  own("room.name+' '+nights+'박'+(weekendNights?' (주말 '+weekendNights+'박 포함)':'')",'room.name')],
 'pension-04':[
  P("function fmt(n){return n.toLocaleString('ko-KR')+'원';}","function fmt(n){return $gp.won(n,n.toLocaleString('ko-KR')+'원');}"),
  own("room.name+' '+nights+'박'+(weekendNights?' (주말 '+weekendNights+'박)':'')",'room.name'),
  ['var occ=occasionSel.value;','var occ=$gp.or(occasionSel.value,occasionSel.selectedOptions[0].textContent.trim());']],
 'pension-05':[
  P('const fmt = n => n.toLocaleString("ko-KR") + "원";','const fmt = n => $gp.won(n,n.toLocaleString("ko-KR") + "원");'),
  ['<span>1박 · 기준 ${r.base}명</span>','<span>${$gp.solo("1박 · 기준 "+r.base+"명",r.age)}</span>'],
  ['const people = state.adults + state.kids;','const people = $gp.solo(state.adults + state.kids,1);'],
  own('state.room.name + " × " + nights + "박"','state.room.name'),
  own('nights + "박 " + (nights+1) + "일"','""'),own('"어른 " + state.adults + " · 아이 " + state.kids','""'),
  own('state.room.name + " " + result.nights + "박, " + result.people + "명, 총 " + fmt(result.total) + " — 예시 템플릿이라 실제 예약은 되지 않아요."','state.room.name + " · " + fmt(result.total)')],
 'pension-06':[
  P('const fmt = n => n.toLocaleString("ko-KR");','const fmt = n => $gp.won(n,n.toLocaleString("ko-KR"));'),
  ['<span class="won">원</span>','<span class="won">${$gp.unit(r.price,"원")}</span>'],['${fmt(r.price)}원</option>','${fmt(r.price)}${$gp.unit(r.price,"원")}</option>'],
  own('room.name + " · " + nights + "박 · " + guests + "인" + (over ? " (추가 " + over + "인 포함)" : "")','room.name'),
  ['const guests = Number($("bbGuests").value);','const guests = $gp.solo(Number($("bbGuests").value),1);'],
  own('"<b>" + room.name + "</b> · " + nights + "박 · " + guests + "인 · 총 <b>" + fmt(total) + "원</b><br>예시 템플릿으로, 실제 예약은 이루어지지 않습니다."','"<b>" + room.name + "</b> · <b>" + fmt(total) + $gp.unit(total,"원") + "</b>"')],
 'pension-07':[
  P('function fmt(n){return n.toLocaleString("ko-KR")+"원";}','function fmt(n){return $gp.won(n,n.toLocaleString("ko-KR")+"원");}'),
  ['var g=parseInt(guests.value,10);','var g=$gp.solo(parseInt(guests.value,10),1);'],
  own('room.name+" · "+nights+"박"','room.name'),
  ['$("rExtraRow").style.display=extraAmt?"flex":"none";','$("rExtraRow").style.display=$gp.solo(extraAmt,picked.length)?"flex":"none";'],
  ['done.textContent=r.room.name+" 객실 · "+ci.value+"부터 "+r.nights+"박 · "+r.guests+"인 · 총 "+fmt(r.total)+\n      " — 예시 템플릿이라 실제 예약은 접수되지 않았습니다. 이 화면 그대로 실제 숙소 페이지로 바꿔 드릴 수 있습니다.";','done.textContent=$gp.solo(r.room.name+" 객실 · "+ci.value+"부터 "+r.nights+"박 · "+r.guests+"인 · 총 "+fmt(r.total)+\n      " — 예시 템플릿이라 실제 예약은 접수되지 않았습니다. 이 화면 그대로 실제 숙소 페이지로 바꿔 드릴 수 있습니다.",r.room.name+" · "+ci.value+" · "+fmt(r.total));']],
 'pension-08':[
  P('function fmt(n){return n.toLocaleString("ko-KR")+"원";}','function fmt(n){return $gp.won(n,n.toLocaleString("ko-KR")+"원");}'),
  ['var g=parseInt(guests.value,10);','var g=$gp.solo(parseInt(guests.value,10),1);'],
  own('room.code+" "+room.name+" × "+nights+"박"','room.code+" "+room.name'),
  own('extraNames[x.id]+(x.getAttribute("data-per")==="night"?" × "+nights+"박":"")','extraNames[x.id]'),
  ['$("rExtraRow").style.display=extraAmt?"":"none";','$("rExtraRow").style.display=$gp.solo(extraAmt,picked.length)?"":"none";'],
  ['r.room.code+" "+r.room.name+" · "+\n      ci.value+"부터 "+r.nights+"박 · "+r.guests+"인 · 합계 "+fmt(r.total)+','$gp.solo(r.room.code+" "+r.room.name+" · "+\n      ci.value+"부터 "+r.nights+"박 · "+r.guests+"인 · 합계 "+fmt(r.total),r.room.code+" "+r.room.name+" · "+ci.value+" · "+fmt(r.total))+']],
 'pension-09':[
  P('var won = function(n){ return n.toLocaleString("ko-KR") + "원"; };','var won = function(n){ return $gp.won(n,n.toLocaleString("ko-KR") + "원"); };'),
  ['var guests = 2;','var guests = $gp.solo(2,1);'],
  own('room.name + " · " + nights + "박"','room.name'),
  own('"조식 바구니 × " + nights + "박"','$gp.x("o1")'),own('"바베큐 세트 1회"','$gp.x("o2")'),own('"온수풀 가동 × " + nights + "박"','$gp.x("o3")')],
 'pension-10':[
  P('var won = function(n){ return n.toLocaleString("ko-KR") + "원"; };','var won = function(n){ return $gp.won(n,n.toLocaleString("ko-KR") + "원"); };'),
  ['var currentRoom = "suite", guests = 2;','var currentRoom = "suite", guests = $gp.solo(2,1);'],
  own('room.name + " · " + nights + "박"','room.name'),
  own('"플로팅 조식 × " + nights + "박"','$gp.x("o1")'),
  ['guests = ROOMS[roomKey].base;','guests = $gp.solo(ROOMS[roomKey].base,1);'],['guests = ROOMS[currentRoom].base;','guests = $gp.solo(ROOMS[currentRoom].base,1);']]
}
