// 새 문서 만들기와 시험용 값 바꾸기
export function fresh(tpl,info={}){return {v:2,kind:'orig',tpl:{id:tpl.id,version:tpl.version,title:tpl.title},ind:{id:'general',label:tpl.category||'매장'},info:{...info},theme:{c:{}},t:{},l:{},n:{},i:{},hide:[...(tpl.off||[])]}}
// 시험: 모든 자리를 한꺼번에 바꿔 견본이 멈추지 않는지 본다. text 글자, list 줄 더하기·빼기·바꾸기, photo 사진
export function mutate(tpl,doc,mode){
 const deep=(v,s,f)=>{if(v===undefined)return v;if(s.t==='text')return f.text(v,s);if(s.t==='strs')return v.map(x=>f.text(x,s));if(s.t==='num')return f.num(v);if(s.t==='img')return f.img(v);if(s.t==='color')return f.color(v);if(s.t==='rows')return v.map(r=>one(r,s,f));if(s.t==='tuple'||s.t==='obj')return one(v,s,f);return v}
 const one=(r,s,f)=>{const o={...r};for(const [k,,x] of s.f)if(o[k]!==undefined)o[k]=deep(o[k],x,f);return o},same=v=>v
 const F={text:v=>v,num:same,img:same,color:same},pic=(n=>()=>({src:'img-'+(++n),fx:40,fy:30,z:1}))(0)
 if(mode==='text'){F.text=v=>v?'가'+v:v;for(const [k,s] of Object.entries(tpl.t))if(s.v&&!s.g)doc.t[k]='가'+s.v}
 if(mode==='xss'){const x='<img src=x onerror=window.HIT=1>"\'`${window.HIT=1}</script>';F.text=()=>x;for(const [k,s] of Object.entries(tpl.t))if(s.v&&!s.g)doc.t[k]=x;for(const k of ['shop','address','hours','owner'])doc.info[k]=x}
 if(mode==='photo'){F.img=pic;for(const [k,s] of Object.entries(tpl.i))if(!s.g)doc.i[k]=pic()}
 for(const [k,L] of Object.entries(tpl.l)){
  let rows=structuredClone(L.rows);if(!rows.length){doc.l[k]=[{$:0,0:new Date(Date.now()+3*864e5).toLocaleDateString('sv-SE')}];continue}
  if(mode==='photo'&&L.pic)rows.forEach(r=>r.$pic=pic())
  if(mode==='list'||mode==='list2'){if(L.fix)continue;if(mode==='list')rows.push({...structuredClone(rows.at(-1)),$c:1,...(rows[0].$key?{$key:'new1'}:{})},{...structuredClone(rows[0]),$c:2,...(rows[0].$key?{$key:'new2'}:{})});else{if(rows.length>1)rows.shift();rows.reverse();if(L.min>rows.length)continue}}
  doc.l[k]=rows.map(r=>one(r,L,F))
 }
 return doc
}
