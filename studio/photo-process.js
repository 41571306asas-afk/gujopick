// Process once on the customer's device. Never upload the source for segmentation.
async function studioPhoto(file,mode='auto'){
 if(!file||file.size>12000000)throw Error('12MB 이하의 이미지를 선택하세요.')
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPEG, WebP 사진을 선택하세요.')
 const bmp=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,(mode==='logo'?480:1440)/Math.max(bmp.width,bmp.height))
 const w=canvas.width=Math.max(1,Math.round(scale*bmp.width)),h=canvas.height=Math.max(1,Math.round(scale*bmp.height))
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(bmp,0,0,w,h);bmp.close()
 const pixels=ctx.getImageData(0,0,w,h),d=pixels.data,n=w*h
 const edges=[[],[],[]],hist=new Uint32Array(256)
 let clear=0,opaque=0
 for(let i=0;i<n;i++){
  const j=i*4
  if(d[j+3]<16){clear++;continue}
  opaque++
  hist[(d[j]*54+d[j+1]*183+d[j+2]*19)>>8]++
  if(i<w||i>=n-w||i%w===0||i%w===w-1)for(let k=0;k<3;k++)edges[k].push(d[j+k])
 }
 if(!opaque)throw Error('사진에 보이는 내용이 없습니다.')
 function quantile(q){let count=0;for(let i=0;i<256;i++){count+=hist[i];if(count>=q*opaque)return i}return 255}
 const auto=mode==='auto',original=mode==='original'||mode==='logo'
 let cut=clear>n*.04
 const rgb=edges.map(a=>a.sort((a,b)=>a-b)[a.length>>1]||0)
 const dist=j=>Math.max(Math.abs(d[j]-rgb[0]),Math.abs(d[j+1]-rgb[1]),Math.abs(d[j+2]-rgb[2]))
 const border=[]
 for(let x=0;x<w;x++)border.push(x,n-w+x)
 for(let y=1;y<h-1;y++)border.push(y*w,y*w+w-1)
 // Only segment a contiguous, low-variance studio backdrop. Preserve enclosed highlights.
 const diffs=border.map(i=>dist(i*4)).sort((a,b)=>a-b)
 const scatter=diffs[Math.floor(diffs.length*.86)]
 if(auto&&!cut&&scatter<39&&Math.min(w,h)>80){
  const threshold=Math.max(23,Math.min(48,scatter+18)),mask=new Uint8Array(n),queue=new Int32Array(n)
  let length=0
  function visit(i){
   if(mask[i]||dist(4*i)>threshold)return
   mask[i]=1;queue[length++]=i
  }
  border.forEach(visit)
  for(let r=0;r<length;r++){
   const i=queue[r],x=i%w
   if(x)visit(i-1)
   if(x<w-1)visit(i+1)
   if(i>=w)visit(i-w)
   if(i<n-w)visit(i+w)
  }
  let best=0,id=0,chosen=0
  const labels=new Int32Array(n)
  for(let start=0;start<n;start++){
   if(mask[start]||labels[start])continue
   id++;let end=0
   function label(i){if(!labels[i]&&!mask[i]){queue[end++]=i;labels[i]=id}}
   label(start)
   for(let j=0;j<end;j++){
    const i=queue[j],x=i%w
    if(x)label(i-1)
    if(x<w-1)label(i+1)
    if(i>=w)label(i-w)
    if(i<n-w)label(i+w)
   }
   if(end>best){best=end;chosen=id}
  }
  let perimeter=0,touch=0
  for(let i=w;i<n-w;i++)if(labels[i]===chosen)perimeter+=mask[i-1]+mask[i+1]+mask[i-w]+mask[i+w]
  for(const i of border)if(labels[i]===chosen)touch++
  if(best>n*.08&&best<n*.86&&best>(n-length)*.94&&touch<border.length*.008&&perimeter<10*Math.sqrt(best)){
   cut=true
   for(let i=0;i<n;i++){
    const j=4*i
    if(labels[i]!==chosen){d[j+3]=0;continue}
    if(Math.min(...rgb)>190&&dist(j)<threshold+50&&i>n*.58&&mask[i+Math.round(h*.015)*w])d[j+3]=Math.round(255*((dist(j)-threshold)/50)**1.7)
    if(i>w&&i<n-w-1&&(mask[i-1]||mask[i+1]||mask[i+w]||mask[i-w]))d[j+3]=Math.min(d[j+3],Math.round(45+(dist(j)-threshold)*4))
   }
  }
 }
 const low=Math.min(10,quantile(.01)),high=Math.max(241,quantile(.99))
 const gain=original?1:Math.min(1.085,255/(high-low)),offset=original?0:Math.min(9,Math.max(-6,(122-quantile(.5))*.075))-low*.45
 const bins=new Map()
 for(let i=0;i<n;i++){
  const j=i*4
  if(!d[j+3])continue
  for(let k=0;k<3;k++)d[j+k]=d[j+k]*gain+offset
  if(i%7)continue
  const r=d[j],g=d[j+1],b=d[j+2],max=Math.max(r,g,b),min=Math.min(r,g,b)
  if(max<60||max-min<25)continue
  const bin=(r>>5)*64+(g>>5)*8+(b>>5),v=bins.get(bin)||[0,0,0,0,0]
  v[0]++;v[1]+=r;v[2]+=g;v[3]+=b;v[4]+=max-min;bins.set(bin,v)
 }
 const top=[...bins.values()].sort((a,b)=>b[4]-a[4])[0]
 const color=top&&top[0]>opaque/7000?top.slice(1,4).map(c=>Math.round(c/top[0]).toString(16).padStart(2,'0')).join(''):'8194aa'
 ctx.putImageData(pixels,0,0)
 let src
 for(let attempt=0;attempt<4;attempt++){
  src=canvas.toDataURL(clear||cut||mode==='logo'?'image/png':'image/jpeg',.92)
  if(src.length<2900000)break
  const copy=document.createElement('canvas')
  copy.width=Math.round(canvas.width*.79);copy.height=Math.round(canvas.height*.79)
  copy.getContext('2d').drawImage(canvas,0,0,copy.width,copy.height)
  canvas.width=copy.width;canvas.height=copy.height;ctx.drawImage(copy,0,0)
 }
 if(src.length>=2900000)throw Error('더 작은 사진을 선택하세요.')
 return {src,color,cut,mode}
}
