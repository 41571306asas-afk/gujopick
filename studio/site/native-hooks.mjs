// Stable success points in the original calculators. Each hook runs only after
// the original validation, except pension-01 where the checkout collects contact.
const hooks={
 'pension-01':['if(!name||phone.replace','res.room.name,ci.value,document.getElementById("checkout").value'],
 'pension-02':["m.textContent=u.r.name",'u.r.name,state.checkin,state.checkout'],
 'pension-03':["err.textContent=$gp.t(\"j7\"",'ROOMS[+roomSel.value].name,checkin.value,checkout.value'],
 'pension-04':["err.textContent=$gp.t(\"j19\"",'ROOMS[state.room].name,checkin.value,Number(nightsSel.value)'],
 'pension-05':['msg.dataset.done = "1"','state.room.name,document.getElementById("checkin").value,document.getElementById("checkout").value'],
 'pension-06':['showMsg("<b>" + room.name','room.name,document.getElementById("bbIn").value,document.getElementById("bbOut").value'],
 'pension-07':['done.textContent=r.room.name','r.room.name,ci.value,co.value'],
 'pension-08':['done.innerHTML="<b>"','r.room.name,ci.value,co.value'],
 'pension-09':['msg.textContent = r.room.name','r.room.name,inEl.value,outEl.value'],
 'pension-10':['msg.textContent = r.room.name','r.room.name,inEl.value,outEl.value'],
 'stay':["$gp.ask($('at').innerText)",'"",new Date(pick),1']
}
export function nativeHooks(html,id){
 if(id==='detailing')return html.replace("if(e.target.reportValidity()&&slot.value)out.textContent","if(e.target.reportValidity()&&slot.value&&window.$gpCommerce?.appointment(jobs[service.selectedIndex][0],date.value,slot.value))return;if(e.target.reportValidity()&&slot.value)out.textContent")
 if(id==='supercar')return html.replace('window.$gp.ask(lastSummary);','if(window.$gpCommerce?.appointment(model,date,$("fTime").value))return;window.$gp.ask(lastSummary);')
 if(id==='bike')return html.replace("const book=i=>","window.$gpBikeProduct=()=>BIKES[$('f-bike').value]?.[0];const book=i=>").replace("$('fm').textContent=''};","$('fm').textContent='';window.$gpCommerce?.bikeProduct()};").replace("$('f').onsubmit=e=>{e.preventDefault();","$('f').onsubmit=e=>{e.preventDefault();if(kd===1&&window.$gpCommerce?.appointment(BIKES[$('f-bike').value][0],DAYS[day],HRS[hour]))return;")
 const h=hooks[id]
 if(!h)return html
 const at=html.lastIndexOf(h[0])
 return at<0?html:html.slice(0,at)+'if(window.$gpCommerce?.book('+h[1]+'))return;'+html.slice(at)
}
