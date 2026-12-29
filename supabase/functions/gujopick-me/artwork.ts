function cleanArtwork(v:any){
 if(!v||typeof v!=='object'||Array.isArray(v)||typeof v.phone!=='boolean'||!Array.isArray(v.stickers)||v.stickers.length>8)throw Error()
 function num(n:number,min:number,max:number){
  if(!Number.isFinite(n)||n<min||n>max)throw Error()
  return Math.round(n*100)/100
 }
 function pos(p:any,min:number,max:number){return {x:num(p.x,0,100),y:num(p.y,0,100),z:num(p.z,min,max)}}
 const stickers=v.stickers.map((p:any)=>{
  const base:any={...pos(p,4,90),r:num(p.r,-180,180)}
  if(p.kit==='point')base.kit='point' // 무료에서도 공개되는 기본 스티커
  if(typeof p.anchor!=='string'||!/^[a-zA-Z0-9_-]{0,64}$/.test(p.anchor))throw Error()
  const anchor=p.anchor
  if(typeof p.src==='string'&&p.src.length<=65000&&/^data:image\/(?:webp;base64,UklGR|png;base64,iVBORw0KGgo)[a-zA-Z0-9+/]+=*$/.test(p.src))return {...base,anchor,src:p.src}
  if(!['💛','💜','⚡','🌼','🍒','🎧','🦋','✨','🎀','🌈','🫧','🪩'].includes(p.glyph))throw Error()
  return {...base,anchor,glyph:p.glyph}
 })
 return {phone:v.phone,stickers,cover:pos(v.cover,100,300),back:pos(v.back,25,300)}
}
export {cleanArtwork}
