// FORGE studio. Metres, +Z towards the front of the SUV.
function studio(T,host){
const PI=Math.PI,V=T.Vector3,scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.035,55)
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
const canvas=renderer.domElement
canvas.setAttribute('aria-label','지바겐 3D 시공 시연')
const group=(par,x=0,y=0,z=0)=>{let o=new T.Group();par.add(o);o.position.set(x,y,z);return o}
function mesh(par,g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(x,y,z);par.add(o);return o}
function box(p,m,x,y,z,w,h,d,r=0){
 const g=new T.BoxGeometry(w,h,d,...(r?[6,6,6]:[1,1,1]))
 if(r){
 r=Math.min(w/2,h/2,d/2,r)
 const a=g.attributes.position,n=g.attributes.normal,b=new V(w/2-r,h/2-r,d/2-r),lo=b.clone().negate()
 for(let i=0;i<a.count;i++){
 const v=new V().fromBufferAttribute(a,i),q=v.clone().clamp(lo,b),k=v.sub(q).normalize()
 n.setXYZ(i,k.x,k.y,k.z);q.addScaledVector(k,r);a.setXYZ(i,q.x,q.y,q.z)
 }}
 return mesh(p,g,m,x,y,z)
}
function circle(p,m,x,y,z,r,d,s=48){let o=mesh(p,new T.CylinderGeometry(r,r,d,s),m,x,y,z);o.rotation.x=PI/2;return o}
function ring(p,m,x,y,z,r,t){return mesh(p,new T.TorusGeometry(r,t,8,56),m,x,y,z)}
function texture(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,side:T.DoubleSide})
const room=group(scene),dark=flat(0x0b0c0e),steel=flat(0x303238),warm=flat(0xffcb92),white=flat(0xffffff)
const wall=texture(1024,384,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 ;['#080a0d','#282323','#0b0b0d','#231f1d'].forEach((v,i)=>g.addColorStop(i/3,v));c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<w;i+=8){c.fillStyle='#0008';c.fillRect(i,0,3,h)}
 for(let i=64;i<w;i+=256){let l=c.createRadialGradient(i,40,0,i,40,145);l.addColorStop(0,'#ffac6488');l.addColorStop(1,'#f5822800');c.fillStyle=l;c.fillRect(i-145,0,290,200);c.fillStyle='#ffdbb0';c.fillRect(i-15,38,30,2)}
 for(let i=0;i<18;i++){c.fillStyle='#050609';c.fillRect(190,65+i*17,640,15);c.fillStyle='#303236';c.fillRect(190,65+i*17,640,1)}
})
const windowTex=texture(1024,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);['#15141b','#875348','#fff3c2','#ff8029','#1c1517'].forEach((v,i)=>g.addColorStop(i/4,v));c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<85;i++){let b=255+Math.sin(i*27)*54;c.fillStyle='#1e1921';c.fillRect(i*13,b,14,512-b);c.fillStyle='#ffc693';for(let j=0;j<7;j++)if(Math.sin(i+j*5)>.35)c.fillRect(i*13+3,b+5+j*10,4,2)}
 for(let i=0;i<w;i+=128){c.fillStyle='#090a0b';c.fillRect(i,0,8,h)}
 for(let i=0;i<h;i+=166)c.fillRect(0,i,w,6)
})
const ceiling=texture(2048,2048,(c,w,h)=>{
 c.fillStyle='#111316';c.fillRect(0,0,w,h);c.strokeStyle='white';c.lineWidth=9;c.shadowColor='white';c.shadowBlur=17
 for(let j=-1;j<13;j++)for(let i=-1;i<12;i++){c.beginPath();for(let k=0;k<6;k++){let a=k*PI/3;c.lineTo(i*186+124*Math.cos(a),215*(j+(i%2)*.5)+124*Math.sin(a))}c.closePath();c.stroke()}
})
const sky=flat(0xaaaaaa,windowTex),roof=flat(0xffffff,ceiling)
box(room,flat(0xffffff,wall),0,2,-5,14,4,.1)
for(let s of [-1,1]){
 box(room,sky,s*6.9,2,2,.1,4,14)
 box(room,dark,s*5.7,2,-3.8,.52,4,.52)
 box(room,warm,s*5.42,2,-3.51,.04,3.7,.04)
}
box(room,sky,0,2,9,14,4,.1)
box(room,roof,0,3.23,2,14,.04,14)
const floorT=texture(1024,1024,(c,w,h)=>{
 c.fillStyle='#aaa8a6';c.fillRect(0,0,w,h)
 for(let i=0;i<75000;i++){c.fillStyle=i%2?'#fff1':'#0001';c.fillRect(Math.random()*w,Math.random()*h,2,2)}
 for(let i=0;i<w;i+=128){c.fillStyle='#0003';c.fillRect(0,i,w,1);c.fillRect(i,0,1,h)}
})
const floor=new T.MeshPhongMaterial({map:floorT,color:0x838282,shininess:9})
box(room,floor,0,-.06,2,14,.1,14)
scene.background=new T.Color(0x18191b)
scene.add(new T.HemisphereLight(0xffffff,0x877663,1.45))
const sun=new T.DirectionalLight(0xffebd8,2.25);sun.position.set(-5,7,4);scene.add(sun)
let probe=new T.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter}),cube=new T.CubeCamera(.1,35,probe)
cube.position.set(0,1.35,0);cube.update(renderer,scene)
const mat=(color,reflectivity=.15,shininess=70)=>new T.MeshPhongMaterial({color,envMap:probe.texture,reflectivity,combine:T.MixOperation,shininess,specular:0x252525})
const paint=mat(0x1e2227,.22),glass=mat(0x060a0f,.39),rubber=mat(0x101013,.012,5),trim=mat(0x090a0b,.07),black=mat(0x050608,.015),alloy=mat(0x65666a,.38),chrome=mat(0xb5b5b2,.34),red=mat(0xc61d12),led=flat(0xf1ffff),amber=flat(0xffac39)
const wipe={value:-3},suds={value:0}
paint.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{wipe,suds})
 shader.vertexShader='varying vec3 local;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocal=position;')
 shader.fragmentShader='uniform float wipe,suds; varying vec3 local;\n'+shader.fragmentShader.replace('#include <envmap_fragment>',`
 vec3 D=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float edge=local.x+.36*local.z-wipe;
 float gloss=1.-smoothstep(-.035,.035,edge);
 vec3 reflected=textureCube(envMap,D,3.6*(1.-gloss)).rgb;
 outgoingLight=mix(outgoingLight,reflected,.08+.38*gloss);
 vec3 cell=floor(local*140.);
 float noise=fract(sin(dot(cell,vec3(4.31,71.7,97.2)))*4453.);
 float u=local.x*67.+local.z*59.;
 float run=sin(u*1.41)+sin(u*.264)+sin(u*2.42);
 float drip=sin(u*.09+local.y*5.)*.14+.093*run;
 float foam=smoothstep(-.12,.28,suds*1.82-2.08+local.y*.49+drip-.12*noise+.1*sin(local.y*27.+u*.11));
 foam*=smoothstep(.05,.52,suds);
 outgoingLight=mix(outgoingLight,vec3(.6+.24*noise),foam);
 outgoingLight+=vec3(.55,1.,1.)*(exp(-abs(edge)*70.)+0.3*exp(-abs(edge)*9.));
 `)
}
glass.onBeforeCompile=paint.onBeforeCompile;
const car=group(scene),body=group(car),wheels=[]
box(body,black,0,.62,0,1.62,.54,4.23,.065)
box(body,paint,0,1.094,0,1.84,.32,4.53,.075)
box(body,paint,0,.737,.02,1.84,.61,1.96,.05)
box(body,paint,0,1.496,-.712,1.796,.77,3.055,.065)
box(body,paint,0,1.9,-.71,1.835,.095,3.14,.046)
box(body,trim,0,1.86,-.71,1.86,.027,3.18,.01)
box(body,paint,0,1.295,1.56,1.47,.155,1.44,.055)
box(body,paint,0,1.378,1.55,1.16,.038,1.17,.018)
box(body,trim,0,1.592,.965,1.73,.573,.082,.04).rotation.x=-.29
box(body,glass,0,1.595,.991,1.655,.502,.055,.025).rotation.x=-.29
for(let s of [-1,1]){
 box(body,paint,.854*s,1.596,.935,.086,.57,.11,.036).rotation.x=-.29
 box(body,black,.395*s,1.37,1.078,.69,.021,.023).rotation.z=.066
 for(let [z,d] of [[.436,.916],[-.584,1.01],[-1.642,.934]]){
 box(body,trim,s*.9,1.563,z,.04,.586,d,.019)
 box(body,glass,s*.914,1.563,z,.029,.516,d-.07,.014)
 }
 box(body,trim,.921*s,1.021,-.012,.032,.066,4.39,.015)
 box(body,alloy,.94*s,1.022,-.01,.008,.01,4.37)
 for(let z of [-.985,-.043,.945]){
 box(body,black,.922*s,.855,z,.009,.791,.012)
 for(let y of [.68,1.15])box(body,paint,.941*s,y,z,.04,.072,.086,.013)
 }
 for(let z of [-.78,.12])box(body,trim,.948*s,1.168,z,.053,.05,.195,.018)
 box(body,alloy,.944*s,.343,0,.173,.065,1.978,.025)
 box(body,black,.98*s,.344,0,.113,.022,1.97)
 box(body,trim,s*.99,1.36,.76,.215,.06,.077,.025)
 box(body,paint,s*1.089,1.442,.733,.248,.153,.163,.053)
 box(body,led,s*1.105,1.436,.815,.189,.013,.007)
 box(body,paint,.829*s,1.245,1.638,.28,.12,1.184,.04)
 box(body,black,.813*s,1.32,2.028,.159,.048,.233,.022)
 box(body,amber,.813*s,1.35,2.028,.128,.041,.211,.02)
 box(body,paint,.89*s,.736,-2.089,.102,.53,.342,.047)
 box(body,trim,.881*s,.414,-2.15,.19,.168,.359,.039)
 for(let z of [-1.43,1.43]){
 let arch=new T.Shape()
 arch.absarc(0,0,.562,0,PI,false);arch.absarc(0,0,.458,PI,0,true);arch.closePath()
 let o=mesh(body,new T.ExtrudeGeometry(arch,{depth:.19,bevelThickness:.015,bevelSize:.014,bevelSegments:2,curveSegments:24}),paint,s*.84,.436,z);o.rotation.y=s*PI/2
 let pivot=group(car,s*.894,.426,z);pivot.rotation.y=s*PI/2
 let wheel=group(pivot);wheels.push([wheel,s])
 circle(wheel,rubber,0,0,0,.416,.266)
 ring(wheel,rubber,0,0,.105,.387,.039)
 circle(wheel,black,0,0,.134,.326,.013)
 circle(wheel,alloy,0,0,.145,.246,.018)
 ring(wheel,alloy,0,0,.166,.315,.012)
 ring(wheel,trim,0,0,.17,.292,.016)
 box(pivot,red,-.192,.023,.162,.068,.19,.03,.014)
 for(let k=0;k<14;k++){let a=k*PI/7
 let spoke=box(wheel,trim,.179*Math.cos(a),.179*Math.sin(a),.182,.24,.033,.026);spoke.rotation.z=a+.105
 let line=box(wheel,alloy,.185*Math.cos(a),.185*Math.sin(a),.196,.21,.007,.004);line.rotation.z=a+.105
 }
 circle(wheel,trim,0,0,.191,.078,.047);ring(wheel,chrome,0,0,.217,.039,.003)
 }
}
box(body,paint,0,.605,2.125,1.94,.386,.401,.071)
box(body,trim,0,.403,2.147,1.95,.086,.395,.035)
box(body,black,0,.608,2.322,1.06,.25,.034,.016)
box(body,black,0,1.024,2.278,1.09,.507,.068,.034)
for(let i=-7;i<=7;i++){
 let x=i*.067
 box(body,alloy,x,1.022,2.319,.025,.439,.039,.011)
 box(body,chrome,x-.006,1.022,2.339,.005,.416,.003)
 box(body,trim,x,.607,2.346,.016,.219,.018)
}
for(let s of [-1,1]){
 box(body,black,s*.763,.6,2.317,.321,.246,.033,.016)
 for(let i=-1;i<=1;i++)box(body,alloy,s*.763,.6+i*.06,2.344,.302,.014,.029)
 let x=s*.727
 box(body,paint,x,1.032,2.252,.401,.486,.095,.045)
 circle(body,trim,x,1.051,2.301,.194,.06)
 ring(body,alloy,x,1.051,2.336,.183,.009)
 circle(body,glass,x,1.051,2.339,.164,.016)
 ring(body,led,x,1.051,2.35,.147,.013)
 ring(body,chrome,x,1.051,2.351,.08,.005)
 circle(body,black,x,1.051,2.354,.063,.015)
 box(body,white,x,1.06,2.364,.143,.015,.006)
}
circle(body,trim,0,1.033,2.357,.169,.059);ring(body,chrome,0,1.033,2.391,.149,.009)
for(let k=0;k<3;k++){let a=k*PI*2/3
let shape=new T.Shape();shape.moveTo(-.019,-.008);shape.lineTo(0,.153);shape.lineTo(.019,-.008);shape.closePath()
mesh(body,new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false}),chrome,0,1.033,2.394).rotation.z=a}
// Batch rigid parts by material, preserving wheel pivots and paint coordinates.
function batch(parent){
 parent.updateWorldMatrix(true,true)
 const inv=parent.matrixWorld.clone().invert(),groups=new Map()
 parent.traverse(o=>{
 if(!o.isMesh)return
 let g=o.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 if(!groups.has(o.material))groups.set(o.material,{position:[],normal:[],index:[]})
 let data=groups.get(o.material),n=data.position.length/3
 for(let k of ['position','normal'])for(let x of g.attributes[k].array)data[k].push(x)
 if(g.index)for(let j of g.index.array)data.index.push(n+j)
 else for(let i=0;i<g.attributes.position.count;i++)data.index.push(i+n)
 })
 parent.clear()
 for(let [m,d] of groups){
 let g=new T.BufferGeometry();for(let k of ['position','normal'])g.setAttribute(k,new T.Float32BufferAttribute(d[k],3))
 g.setIndex(d.index);mesh(parent,g,m,0,0,0)
 }
}
batch(body);for(let [wheel] of wheels)batch(wheel)
const blur=texture(256,256,(c,w,h)=>{let g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'white');g.addColorStop(.53,'#ffffffdc');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,w,h)})
for(let s of [-1,1]){
 let bulb=new T.Sprite(new T.SpriteMaterial({map:blur,color:0xc4f3ff,blending:T.AdditiveBlending,opacity:.24,depthWrite:false}))
 bulb.position.set(s*.727,1.05,2.43);bulb.scale.set(.63,.63,1);car.add(bulb)
}
function shadow(x,z,w,h){mesh(car,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:blur,color:0x000000,transparent:true,opacity:.94,depthWrite:false}),x,.002,z).rotation.x=-PI/2}
shadow(0,0,3.9,6.9);for(let s of [-1,1])for(let z of [-1.43,1.43])shadow(s*.9,z,.95,1.1)
let mist=new T.BufferGeometry(),points=new Float32Array(1100*3)
mist.setAttribute('position',new T.BufferAttribute(points,3))
let spray=new T.Points(mist,new T.PointsMaterial({color:0xffffff,size:.035,transparent:true,opacity:.7,depthWrite:false,map:blur}))
spray.frustumCulled=false;car.add(spray)
const clamp=x=>Math.max(0,Math.min(x,1))
let aspect,oldLight=-1
function resize(){
 let w=host.clientWidth,h=host.clientHeight
 aspect=w/h;camera.aspect=aspect;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(2300000/(w*h))));renderer.setSize(w,h,false)
}
function render(t,drag=0){
 function ease(a,b){let k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
 const drive=ease(6.1,9.5),close=ease(9.7,12.1),out=ease(12.35,15.6),wash=ease(1,2.75)-ease(3.1,4.7)
 car.position.z=1.63*drive-.55
 for(let [wheel,s] of wheels)wheel.rotation.z=s*drive*1.63/.426
 suds.value=wash;wipe.value=-2.52+5.04*ease(4.7,6.35)
 spray.visible=wash>0
 if(spray.visible){
 for(let i=0;i<1100;i++){
 let f=(i*.618+t*1.64)%1
 points[3*i]=1.7*Math.cos(2.75*t)*(1-f)+Math.sin(8*i)*f
 points[3*i+1]=2.9-f*(1.3+.78*Math.cos(i*77)+.55*f)
 points[3*i+2]=3.2-f*(1.72+Math.sin(i*3)*.93)
 }mist.attributes.position.needsUpdate=true;spray.material.opacity=.9*wash
 }
 let sunset=ease(11.95,14.6)
 sky.color.setRGB(.68+sunset*3.7,.69+sunset,.76+sunset*.34)
 roof.color.setRGB(1,1-sunset*.34,1-sunset*.55)
 sun.color.setRGB(1,.92-sunset*.48,.85-sunset*.7)
 floor.color.setRGB(.55+sunset*.44,.56-sunset*.28,.57-sunset*.44)
 if(Math.abs(oldLight-sunset)>.21||sunset!==oldLight&&(sunset===1||sunset===0)){
 car.visible=false;cube.update(renderer,scene);car.visible=true;oldLight=sunset
 }
 const yaw=.68-.15*ease(0,5.8)-.53*drive+.25*close+.45*out+drag*(1-close+out)
 const mobile=Math.min(.65,Math.max(0,1.63/aspect-1))
 const dist=6.58+.64*(1-ease(0,5.9))-3.25*drive-2.8*close+5.85*out+mobile*(3.45-2.12*drive-1.21*close+3.28*out)
 const focus=drive*1.66+.47*close-2.13*out
 camera.position.set(Math.sin(yaw)*dist,1.36+.18*ease(0,5.8)-.18*drive+.235*close-.31*out,car.position.z+focus+Math.cos(yaw)*dist)
 if(Math.abs(camera.position.x)>6.65)camera.position.x=Math.sign(camera.position.x)*6.65
 camera.lookAt(0,.94+.13*drive+.291*close-.46*out,car.position.z+focus)
 renderer.render(scene,camera)
}
resize();render(0);host.append(canvas)
return {resize,render,canvas}
}
