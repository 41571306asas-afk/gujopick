// Light as one GLSL function: room(P, D, b) is the radiance reaching point P from direction D through a cone of spread b.
// Paint, glass and chrome call it, so reflections are parallax-correct and stay sharp at any resolution.
// uEnv: 0 night forecourt, 1 hall, 2 white road, 3 wind tunnel, 4 dark floor seen from above
const T = globalThis.THREE

// Hall layout in metres. The gate is at z = 0; the hall runs towards -z. The number of bays (1 to 7) is set with setBays().
export const HALL = { gate: 0, half: 7.2, eave: 5.0, ridge: 9.4, pitch: 9, first: -1, n: 10, bays: 7, wallX: 10, carX: 3.7, lampY: 6.7, bay0: -14, bayStep: 9, panelW: 8.7, panelH: 9, slats: 24, end: -84, gx: 8.3, gr: 10.5 }
export function setBays(n) { HALL.bays = n; HALL.end = HALL.bay0 - (n - 1) * HALL.bayStep - 16; HALL.n = Math.floor((-HALL.end - 1) / HALL.pitch) + 1; U.uBays.value.set(n - 1, HALL.n - 1) }
export const bayZ = i => HALL.bay0 - i * HALL.bayStep
export const baySide = i => i % 2 ? -1 : 1

export const U = {
  uEnv: { value: 1 }, uTime: { value: 0 }, uMirror: { value: 0 }, uLamp: { value: 1 }, uGate: { value: 0 }, uPower: { value: 1 },
  uWall: { value: Array.from({ length: 7 }, () => new T.Vector4(0, 0, 0, 0)) }, // rgb light of each bay wall, w = open amount
  uBlue: { value: 1 }, uTop: { value: 0 }, uPress: { value: 0 }, uFocus: { value: 1 }, uBays: { value: new T.Vector2(6, 9) },
}

const H = HALL, f = n => n < 0 ? `(${n.toFixed(4)})` : n.toFixed(4)
export const ENV_GLSL = /* glsl */`
uniform int uEnv; uniform float uTime,uMirror,uLamp,uGate,uPower,uTop; uniform vec4 uWall[7]; uniform vec2 uBays;
float strip(float d,float w,float b){b=max(b,1e-3);return smoothstep(w+b,w-b,d)*min(1.,2.*w/b);}
float rect(vec2 p,vec2 h,float b){vec2 q=smoothstep(h+b,h-b,abs(p));return q.x*q.y*min(1.,2.*min(h.x,h.y)/max(b,1e-3));}
// one side of the tunnel: vertical post line at x = half, sloped roof line up to the ridge
vec3 hall(vec3 P,vec3 E,float b){
  vec3 c=vec3(0.); float sx=E.x<0.?-1.:1.;
  // posts
  float t=(${f(H.half)}*sx-P.x)/(abs(E.x)<1e-4?1e-4*sx:E.x); vec3 q=P+E*t; float k=(q.z-${f(H.first)})/${f(H.pitch)}; float dz=abs(k-clamp(floor(k+.5),-uBays.y,0.))*${f(H.pitch)};
  float bb=b*t+.004; float post=strip(dz,.05,bb)*step(0.,t)*smoothstep(${f(H.eave)}+.05+bb,${f(H.eave)}-bb,q.y); 
  // roof: plane y = ridge - s*|x|
  float s=${f((H.ridge - H.eave) / H.half)}; float roof=0.;
  for(int i=0;i<2;i++){ float g=i==0?1.:-1.; float den=E.y+s*g*E.x; float tr=(${f(H.ridge)}-P.y-s*g*P.x)/(abs(den)<1e-4?1e-4:den); vec3 r=P+E*tr; float kr=(r.z-${f(H.first)})/${f(H.pitch)}; float d2=abs(kr-clamp(floor(kr+.5),-uBays.y,0.))*${f(H.pitch)};
    float b2=b*tr+.004; roof+=strip(d2,.05,b2)*step(0.,tr)*step(0.,r.x*g)*smoothstep(${f(H.half)}+b2,${f(H.half)}-b2,abs(r.x)); }
  c+=vec3(10.5,10.4,10.2)*(post+roof)*uPower;
  // hung light panels over every bay: softboxes, brightest in the middle, never a hard white shape on the body
  float ty=(${f(H.lampY)}-P.y)/max(E.y,1e-4); vec3 p=P+E*ty; float kb=clamp(floor((${f(H.bay0)}-p.z)/${f(H.bayStep)}+.5),0.,uBays.x); float side=mod(kb,2.)>.5?-1.:1.;
  float b3=b*ty; vec2 pc=vec2(p.x-side*${f(H.carX - .2)},p.z-(${f(H.bay0)}-kb*${f(H.bayStep)}));
  c+=vec3(6.2,6.15,6.05)*uPower*step(0.,E.y)*(rect(pc,vec2(1.05,2.3),b3+.34)+.62*rect(pc+vec2(side*2.6,0.),vec2(.3,2.9),b3+.22));
  // coloured light walls
  float tw=(${f(H.wallX)}*sx-P.x)/(abs(E.x)<1e-4?1e-4*sx:E.x); vec3 w=P+E*tw; float kw=(${f(H.bay0)}-w.z)/${f(H.bayStep)}; float iw=clamp(floor(kw+.5),0.,uBays.x); vec4 wc=uWall[int(iw)];
  float own=step(abs((mod(iw,2.)>.5?-1.:1.)-sx),.5)*step(0.,tw)*smoothstep(0.,.3,abs(E.x)); float bw=b*tw+.25;
  c+=wc.rgb*wc.w*own*rect(vec2((kw-iw)*${f(H.bayStep)},w.y-${f(H.panelH / 2)}),vec2(${f(H.panelW / 2)},${f(H.panelH / 2)}),bw)*1.15;
  // soft fill on the side opposite each colour wall, only ever seen in reflections
  c+=vec3(1.25,1.22,1.17)*uPower*step(0.,tw)*smoothstep(0.,.3,abs(E.x))*step(.5,abs((mod(iw,2.)>.5?-1.:1.)-sx))*rect(vec2((kw-iw)*${f(H.bayStep)},w.y-2.1),vec2(3.3,1.1),bw+1.1);
  // broad bounce from the lit ceiling: this is what makes a black body readable
  float cs=P.x>0.?1.:-1.; c+=vec3(.42,.41,.395)*uPower*(.1+.9*smoothstep(.1,.95,E.y)*(1.-.35*smoothstep(.75,1.,E.y)))*(1.-.4*smoothstep(-.2,.9,E.x*cs));
  c+=vec3(.8,.785,.75)*uPower*exp(-pow((E.y-.1)/(.17+b),2.)); // light standing at eye level all round, the line that runs along a door
  return c;
}
vec3 forecourt(vec3 P,vec3 E,float b){
  vec3 c=mix(vec3(.012,.022,.042),vec3(.002,.004,.011),smoothstep(0.,.5,E.y));
  float t=(.6-P.z)/(E.z>-1e-4?-1e-4:E.z); vec3 q=P+E*t; float bb=b*t+.06; float on=step(0.,t);
  float ax=abs(q.x),s=${f((H.ridge - H.eave) / H.half)}; float inside=smoothstep(bb,-bb,ax-${f(H.gx)})*smoothstep(bb,-bb,q.y-(${f(H.gr)}-s*ax)); 
  c+=vec3(8.,7.8,7.3)*on*(strip(abs(q.y-(${f(H.gr)}-s*ax))*.84,.09,bb)*step(ax,${f(H.gx)})+strip(abs(ax-${f(H.gx)}),.09,bb)*step(q.y,${f(H.gr)}-s*${f(H.gx)})+strip(abs(q.y-4.4),.05,bb)*step(${f(H.gx)},ax)*step(ax,40.));
  c+=on*inside*mix(vec3(.012),vec3(2.6,2.7,3.),uGate)+on*vec3(.20,.18,.15)*step(${f(H.gx)},ax)*step(q.y,4.1)*smoothstep(-.4,4.1,q.y)*.6;
  c+=vec3(.6,.66,.78)*exp(-pow((E.y-.1)/(.16+b),2.))*step(0.,E.z);
  // photographer's overhead banks, only ever seen in reflections
  float ty=(7.5-P.y)/max(E.y,1e-4); vec2 p=(P+E*ty).xz-P.xz; c+=vec3(1.9,2.,2.2)*step(0.,E.y)*(rect(p-vec2(0.,2.6),vec2(4.6,.7),b*ty+.5)+.7*rect(p+vec2(0.,3.4),vec2(4.6,.5),b*ty+.5));
  return c;
}
vec3 whiteRoad(vec3 P,vec3 E,float b){
  float y=E.y; vec3 c=mix(vec3(.55,.56,.58),vec3(.95,.96,.98),smoothstep(-.05,.45,y));
  c*=1.-.72*smoothstep(.17+b,.02,abs(y-.16)); // dark band at the horizon gives the body its contour
  float ty=(8.-P.y)/max(y,1e-4); vec2 p=(P+E*ty).xz-P.xz; c+=vec3(1.7)*step(0.,y)*rect(p,vec2(1.3,5.),b*ty+.8); return c;
}
vec3 tunnelLight(vec3 P,vec3 E,float b){
  vec3 c=mix(vec3(.012,.03,.075),vec3(.03,.075,.17),smoothstep(-.1,.9,E.y));
  float ty=(6.-P.y)/max(E.y,1e-4); vec3 p=P+E*ty; c+=vec3(5.6,6.2,7.4)*step(0.,E.y)*(rect(p.xz-vec2(2.2,0.),vec2(.55,6.),b*ty+.4)+.6*rect(p.xz-vec2(-1.6,0.),vec2(.4,6.),b*ty+.4))+vec3(.7,.85,1.15)*step(0.,E.x)*smoothstep(.42,.12,abs(E.y-.3));
  float tz=(-15.-P.z)/min(E.z,-1e-4); vec2 g=(P+E*tz).xy; c+=vec3(.5,1.1,2.1)*step(E.z,0.)*smoothstep(6.,1.,length(g-vec2(0.,3.4)))*.7; return c;
}
vec3 fromAbove(vec3 P,vec3 E,float b){
  vec3 lo=vec3(.02,.022,.028),hi=vec3(.62,.6,.57); vec3 c=mix(hi,lo,uTop)*(.5+.5*E.y);
  float ty=(7.-P.y)/max(E.y,1e-4); vec2 p=(P+E*ty).xz-P.xz; c+=mix(vec3(1.5),vec3(1.1,1.15,1.25),uTop)*step(0.,E.y)*(rect(p-vec2(2.3,.6),vec2(.55,4.4),b*ty+.5)+rect(p+vec2(2.6,-.4),vec2(.3,4.4),b*ty+.5)); return c;
}
vec3 room(vec3 P,vec3 D,float b){
  float dn=step(D.y,0.); vec3 E=vec3(D.x,abs(D.y),D.z),Q=vec3(P.x,mix(P.y,-P.y,dn),P.z); float bb=b+dn*.09; vec3 c;
  if(uEnv==1)c=hall(Q,E,bb); else if(uEnv==0)c=forecourt(Q,E,bb); else if(uEnv==2)c=whiteRoad(Q,E,bb); else if(uEnv==3)c=tunnelLight(Q,E,bb); else c=fromAbove(Q,E,bb);
  if(dn>.5){ float fr=uEnv==2?.62:.1+.6*pow(1.-abs(D.y),4.); vec3 base=uEnv==2?vec3(.32,.325,.335):uEnv==4?mix(vec3(.3,.28,.26),vec3(.01),uTop):vec3(.006); c=c*fr+base; c*=smoothstep(-.1,1.1,P.y/max(-D.y,.05)); }
  return c;
}
// diffuse light as a six-axis ambient cube
vec3 ambient(vec3 P,vec3 n){
  vec3 n2=n*n,up,dn,sx,sz;
  if(uEnv==1){ float k=(${f(H.bay0)}-P.z)/${f(H.bayStep)}; float i=clamp(floor(k+.5),0.,uBays.x); float near=1.-min(1.,abs(k-i)*1.3); vec4 w=uWall[int(i)]; float s=mod(i,2.)>.5?-1.:1.; vec3 wl=w.rgb*w.w*near;
    up=vec3(1.02,.985,.93)*uPower+wl*.1; dn=vec3(.05,.047,.043)+wl*.05; sx=vec3(.33,.315,.29)*uPower+wl*.22*step(0.,n.x*s)+wl*.03; sz=vec3(.42,.4,.37)*uPower+wl*.06; }
  else if(uEnv==0){ up=vec3(.98,.99,1.02); dn=vec3(.035); sx=vec3(.36,.37,.4); sz=n.z<0.?vec3(.4,.39,.37)*(1.+uGate*2.4):vec3(.58,.59,.62); }
  else if(uEnv==2){ up=vec3(.98); dn=vec3(.3); sx=vec3(.52); sz=vec3(.56); }
  else if(uEnv==3){ up=vec3(.95,1.05,1.25); dn=vec3(.02,.04,.09); sx=vec3(.5,.58,.76); sz=vec3(.4,.48,.68); }
  else { up=mix(vec3(.95,.93,.9),vec3(.3,.31,.34),uTop); dn=vec3(.05); sx=mix(vec3(.45),vec3(.09),uTop); sz=sx; }
  float low=mix(.62,1.,smoothstep(.05,.95,P.y)); // the dark floor gives nothing back to the lower body
  return 3.14159*((n2.x*sx+n2.z*sz)*low+n2.y*(n.y>0.?up:dn));
}`
