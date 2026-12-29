// 결제 설정 값 정리. 문서를 저장할 때마다 부르므로 다른 파일을 끌어오지 않게 따로 둔다.
export function cleanPay(p){
 if(!p||typeof p!=='object')return {}
 const o={},int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
 for(const k of ['on','ship','pickup'])if(typeof p[k]==='boolean')o[k]=p[k]
 if(int(p.fee,1000000))o.fee=p.fee;if(int(p.free,100000000))o.free=p.free;if(int(p.far,1000000))o.far=p.far
 const r=String(p.rule??'').replace(/[\u0000-\u0009\u000b-\u001f]/g,'').trim().slice(0,600);if(r)o.rule=r
 return Object.keys(o).length?{pay:o}:{}
}
