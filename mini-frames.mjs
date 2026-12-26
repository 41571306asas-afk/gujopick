import sharp from 'sharp'
// Flood only from outside the silhouette, keeping white shirts, eyes and shoes.
export async function splitSheet(input){
 const {data,info:{width:w,height:h}}=await sharp(input,{limitInputPixels:14000000}).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
 if(w<950||h<730||w/h<.91||w/h>1.65)throw Error('grid')
 const n=w*h, bg=new Uint8Array(n),queue=new Int32Array(n)
 let l=0,r=0
 function add(k){
  if(bg[k])return
  let i=k*3
  if(Math.min(data[i],data[i+1],data[i+2])<242)return
  bg[k]=1;queue[r++]=k
 }
 for(let x=0;x<w;x++){add(x);add(n-w+x)}
 for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(l<r){let k=queue[l++];if(k>=w)add(k-w);if(k<n-w)add(k+w);if(k%w)add(k-1);if(k%w!==w-1)add(k+1)}
 if(r<n*.22)throw Error('background')
 function cuts(size,parts,cost){
  const a=[0]
  for(let k=1;k<parts;k++){
   const c=size*k/parts,d=size/parts*.24;let best=Infinity,p
   for(let i=Math.ceil(c-d);i<=c+d;i++){let m=cost(i)+Math.abs(c-i)*.15;if(m<best){best=m;p=i}}
   if(best>size*.065)throw Error('overlap')
   a.push(p)
  }
  return [...a,size]
 }
 let ys=cuts(h,3,y=>{let v=0;for(let x=0;x<w;x++)v+=1-bg[y*w+x];return v})
 const frames=[],layers=[],W=240,H=480
 for(let row=0;row<3;row++){
  const top=ys[row],bottom=ys[row+1]
  const xs=cuts(w,8,x=>{let v=0;for(let y=top;y<bottom;y++)v+=1-bg[y*w+x];return v})
  for(let col=0;col<8;col++){
   let a=w,b=h,c=0,d=0,count=0
   for(let y=top;y<bottom;y++)for(let x=xs[col];x<xs[col+1];x++){
    const k=y*w+x
    if(!bg[k]&&Math.min(...data.subarray(k*3,k*3+3))<220){
     count++;a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)
    }
   }
   if(count<n/350||d-b<h*.17||c-a<w*.036)throw Error('empty frame')
   let width=c-a+1,height=d-b+1,rgba=Buffer.alloc(width*height*4)
   for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
    const k=w*y+x,i=((y-b)*width+x-a)*4
    if(bg[k])continue
    rgba[i]=data[k*3];rgba[i+1]=data[k*3+1];rgba[i+2]=data[k*3+2];rgba[i+3]=255
   }
   const f=await sharp(rgba,{raw:{width,height,channels:4}}).resize(W-8,H-16,{fit:'contain',position:'centre',background:'#0000'}).extend({top:8,bottom:8,left:4,right:4,background:'#0000'}).png().toBuffer()
   frames.push(f);layers.push({input:f,left:col*W,top:row*H})
  }
 }
 const atlas=await sharp({create:{width:8*W,height:3*H,channels:4,background:'#0000'}}).composite(layers).webp({quality:90}).toBuffer()
 return {atlas,frames}
}
