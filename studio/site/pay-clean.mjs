// 결제 설정 값 정리. 문서를 저장할 때마다 부르므로 다른 파일을 끌어오지 않게 따로 둔다.
export function cleanPay(p){
 if(!p||typeof p!=='object')return {}
 const o={},int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
 for(const k of ['on','ship','pickup'])if(typeof p[k]==='boolean')o[k]=p[k]
 if(int(p.fee,1000000))o.fee=p.fee;if(int(p.free,100000000))o.free=p.free;if(int(p.far,1000000))o.far=p.far
 const r=String(p.rule??'').replace(/[\u0000-\u0009\u000b-\u001f]/g,'').trim().slice(0,600);if(r)o.rule=r
 return Object.keys(o).length?{pay:o}:{}
}
// 공개된 홈페이지는 게시할 때 정해 둔 값만 따른다. 결제 기능이 생기기 전에 게시한 홈페이지는 주인이 다시 게시할 때까지 그대로 문의로 받는다.
export const sealed=doc=>doc&&typeof doc.pay?.on!=='boolean'?{...doc,pay:{...doc.pay,on:false}}:doc
// 손님 회원가입을 받을지. 게시할 때 정해 둔다(own: 사장님이 직접 고름). 이 기능 전에 게시한 홈페이지는 온라인 결제를 켠 곳에서만 저절로 켜진다.
// sell: 관리페이지에서 넣은 결제 항목을 파는 중인지
export const cleanMem=m=>m&&typeof m==='object'&&typeof m.on==='boolean'?{mem:{on:m.on}}:{}
export const memOn=(doc,sell)=>{const m=doc?.mem?.on;return m===true?true:m===false?!(doc.mem.own||doc.pay?.on===true)&&!!sell?.on:doc?.pay?.on===true||!!sell?.on}
