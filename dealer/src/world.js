// The places: forecourt + gate + hall in one continuous space, the white road, the wind tunnel, the view from above.
import { GLYPHS } from './letters.js'
import { HALL as H, U, ENV_GLSL, bayZ, baySide } from './env.js'
const T = globalThis.THREE, PI = Math.PI
export const DISPLAY = '"Archivo Black","Pretendard Variable",Pretendard,"Noto Sans CJK KR",sans-serif'

const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
const ALPHA = 'if(uMirror>.5)gl_FragColor.a=clamp(vW.y*.1,0.,1.)+.02;'
const VS = 'varying vec3 vW;varying vec2 vU;varying vec3 vN;void main(){vU=uv;vec4 w=vec4(position,1.);vN=normal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;vN=mat3(instanceMatrix)*normal;\n#endif\nw=modelMatrix*w;vW=w.xyz;vN=normalize(vN);gl_Position=projectionMatrix*viewMatrix*w;}'
const flat = (frag, u = {}, o = {}) => new T.ShaderMaterial({ uniforms: { uMirror: U.uMirror, uPower: U.uPower, uTime: U.uTime, uGate: U.uGate, ...u }, vertexShader: o.vs || VS, fragmentShader: `uniform float uMirror,uPower,uTime,uGate;varying vec3 vW;varying vec2 vU;varying vec3 vN;${o.pars || ''}void main(){vec3 c;${frag}gl_FragColor=vec4(min(c,vec3(40.)),1.);${OUT}${ALPHA}}`, side: o.side ?? T.FrontSide })

export function label(text, w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h)
  if (draw) draw(x, w, h); else { x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; const sx = 1.14; const bold = /[가-힣]/.test(text) ? '800 ' : ''; let s = h * .74; x.font = `${bold}${s}px ${DISPLAY}`; const m = x.measureText(text).width * sx; s *= Math.min(1, w * .86 / m); x.font = `${bold}${s}px ${DISPLAY}`; x.setTransform(sx, 0, 0, 1, w / 2, h * .53); x.fillText(text, 0, 0) }
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t
}

// ---------- floor with a mirrored view, blurred by how high the reflected thing stands ----------
export function makeFloor(kind) {
  const u = { tR: { value: null }, tM: { value: new T.Matrix4() }, uRes: { value: new T.Vector2(1, 1) }, uTaps: { value: 14 }, ...U }
  const m = new T.ShaderMaterial({ uniforms: u,
    vertexShader: 'uniform mat4 tM;varying vec4 vM;varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vM=tM*vec4(vW,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;varying vec4 vM;uniform sampler2D tR;uniform vec2 uRes;uniform float uTaps;${ENV_GLSL}
    float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
    void main(){
      vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;
      float n=vn(vW.xz*.35)*.6+vn(vW.xz*1.3+7.)*.4,m=vn(vW.xz*vec2(9.,9.)+3.);
      vec2 uv=vM.xy/vM.w;float asp=uRes.y/uRes.x,px=1./uRes.y;
      // blur radius on screen for something h metres above the floor
      float rough=${kind === 'wind' ? '.055' : 'mix(.042,.075,n)*mix(1.,.32,smoothstep(-1.,1.,vW.z))'};float k=rough/max(dist*.42,1.)*(1.+.25*m);
      float rot=.7;
      // first look up the height under this pixel, then gather with that radius
      float h0=.4*textureLod(tR,uv,2.5).a+.25*textureLod(tR,uv+vec2(0.,k*1.5),4.).a+.2*textureLod(tR,uv+vec2(k*asp,0.),4.).a+.15*textureLod(tR,uv-vec2(k*asp,k),4.5).a;
      float mx=clamp(k*(h0*10.+.08),px*.7,.085);vec4 acc=vec4(0.);float ws=0.;
      for(float i=0.;i<20.;i+=1.){if(i>=uTaps)break;float r=sqrt((i+.35)/uTaps),a=rot+i*2.39996;vec2 o=vec2(cos(a)*asp*.6,sin(a)*1.3)*r*mx;
        vec4 s=textureLod(tR,uv+o,clamp(log2(mx/px*.62),0.,4.8));float hh=max(s.a-.02,0.)*10.,rad=max(k*(hh+.08),px*.7);float w=mix(1.,smoothstep(rad*1.3+px,rad*.7,r*mx),step(.01,s.a))/(1.+.3*dot(s.rgb,vec3(.4)));acc+=vec4(s.rgb,step(.01,s.a))*w;ws+=w;}
      acc/=max(ws,1e-3);
      vec3 sky=${kind === 'wind' ? 'vec3(.012,.03,.07)' : kind === 'dark' ? 'vec3(.006,.007,.010)' : 'mix(vec3(.004,.0065,.012),vec3(.003),step(vW.z,-1.))'};vec3 refl=acc.rgb+sky*(1.-acc.a);
      refl/=1.+.22*max(refl.r,max(refl.g,refl.b));float F=${kind === 'wind' ? '.2+.7' : '.065+.38'}*pow(1.-max(V.y,0.),${kind === 'wind' ? '3.2' : '4.2'});
      ${kind === 'wind' ? 'vec3 c=vec3(.006,.013,.028)*ambient(vW,vec3(0.,1.,0.));' : kind === 'dark' ? 'vec3 c=vec3(.0105,.011,.0135)*(.7+.6*n)*(.35+.65*exp(-dot(vW.xz,vW.xz)*.006));' : `
      vec2 rp=mat2(.819,.574,-.574,.819)*vW.xz;vec2 g=abs(fract(rp/vec2(5.2,5.2)+.5)-.5)*5.2;float joint=.55*smoothstep(.01+dist*.0011,.003,min(g.x,g.y))*smoothstep(20.,4.,dist);
      vec3 c=mix(vec3(.0072,.0068,.0062),vec3(.0095,.0098,.0105),step(-1.,vW.z))*(.72+.56*n)*ambient(vW,vec3(0.,1.,0.));F*=1.-.75*joint;c*=1.-.6*joint;`}
      c+=refl*F*(1.05-.25*n);
      gl_FragColor=vec4(c,1.);${OUT}}` })
  return { mat: m, u }
}
export class Mirror {
  constructor(gl) { this.gl = gl; this.cam = new T.PerspectiveCamera(); this.cam.layers.set(1); this.rt = null; this.bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); this.d = new T.Vector3(); this.up = new T.Vector3() }
  size(w, h, samples) { if (this.rt?.width === w && this.rt.height === h) return; this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples }) }
  render(scene, cam, fu, taps) {
    const m = this.cam, gl = this.gl; cam.getWorldDirection(this.d); m.position.set(cam.position.x, -cam.position.y, cam.position.z); m.up.set(0, -1, 0)
    m.lookAt(m.position.x + this.d.x, m.position.y - this.d.y, m.position.z + this.d.z); m.updateMatrixWorld(true); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
    fu.tM.value.copy(this.bias).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); fu.tR.value = this.rt.texture; fu.uRes.value.set(this.rt.width, this.rt.height); fu.uTaps.value = taps
    U.uMirror.value = 1; gl.setRenderTarget(this.rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, m); gl.setRenderTarget(null); U.uMirror.value = 0
  }
}

// ---------- contact shadow under a car (multiplied onto whatever floor is there) ----------
export function shadowDecal(tex, hx, hz, strength = 1) {
  const m = new T.Mesh(new T.PlaneGeometry(hx * 2, hz * 2).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: { t: { value: tex }, s: { value: strength } }, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float s;varying vec2 v;void main(){float a=texture2D(t,vec2(v.x,1.-v.y)).r;vec2 e=smoothstep(vec2(0.),vec2(.12),v)*smoothstep(vec2(1.),vec2(.88),v);a=mix(1.,pow(a,1.3),e.x*e.y*s);gl_FragColor=vec4(vec3(a),1.);}', transparent: true, depthWrite: false, blending: T.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  m.position.y = .004; m.renderOrder = 1; return m
}
// headlight pool on the floor
export function beam() {
  const m = new T.Mesh(new T.PlaneGeometry(4.6, 8).rotateX(-PI / 2).translate(0, .012, 4), new T.ShaderMaterial({ uniforms: { k: { value: 1 }, L: U.uLamp }, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x*2.-1.,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float k,L;varying vec2 v;void main(){float w=.32+v.y*.55;float a=0.;for(int i=0;i<2;i++){float x=(v.x-(i==0?.3:-.3))/w;a+=exp(-x*x*2.4);}a*=smoothstep(0.,.1,v.y)*pow(1.-v.y,1.7);gl_FragColor=vec4(vec3(.5,.55,.62)*a*k*L*.34,1.);}', transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  m.position.z = 2.1; m.renderOrder = 1; return m
}

const M4 = new T.Matrix4(), Q = new T.Quaternion(), E3 = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3()
const inst = (geo, mat, list) => { const m = new T.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, sx, sy, sz, rz = 0, ry = 0], i) => m.setMatrixAt(i, M4.compose(P3.set(x, y, z), Q.setFromEuler(E3.set(0, ry, rz)), S3.set(sx, sy, sz)))); m.frustumCulled = false; m.layers.enable(1); return m }
const BOX = new T.BoxGeometry(1, 1, 1)

// soft bloom: a ribbon per tube, turned to the camera in the vertex shader
function bloom(list, width, color, u = {}, cut = '') {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3])
  const A = [], B = []; for (const [x, y, z, sx, sy, sz, rz = 0] of list) { const v = sx > 1 && sx > sy, L = (v ? sx : sy) / 2, dx = v ? Math.cos(rz) * L : -Math.sin(rz) * L, dy = v ? Math.sin(rz) * L : Math.cos(rz) * L; A.push(x - dx, y - dy, z); B.push(x + dx, y + dy, z) }
  g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(A), 3)); g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(B), 3)); g.instanceCount = list.length
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uPower: U.uPower, w: { value: width }, col: { value: new T.Color(...color) }, ...u }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'attribute vec3 a,b;uniform float w;varying vec3 v;varying vec3 vW;varying float vL;void main(){vec3 d=b-a;float L=length(d);d/=L;float y=position.y*(L+2.*w)-w;vec3 p=a+d*y;vec3 s=normalize(cross(d,cameraPosition-p)+vec3(1e-5));p+=s*position.x*w;v=vec3(position.x*w,y,L);vW=p;vL=w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec3 v,vW;varying float vL;uniform vec3 col;uniform float uPower;${cut ? 'uniform vec3 uHole;' : ''}void main(){${cut}float e=max(max(-v.y,v.y-v.z),0.);float r=length(vec2(v.x,e))/vL;float k=pow(max(0.,1.-r),3.);gl_FragColor=vec4(col*k*uPower,1.);${OUT}}` })); m.frustumCulled = false; m.renderOrder = 4; return m
}

export function makeHall(names, brand = 'GUJOPICK') {
  const scene = new T.Scene(), slope = Math.atan2(H.ridge - H.eave, H.half), len = Math.hypot(H.ridge - H.eave, H.half)
  const add = (...m) => { for (const x of m) { x.layers.enable(1); scene.add(x) } }
  // sky: deep blue behind the building
  const sky = new T.Mesh(new T.SphereGeometry(120, 24, 12), flat('float y=normalize(vW-vec3(0.,0.,0.)).y;c=mix(vec3(.004,.0135,.025),vec3(.004,.0085,.0165),smoothstep(0.,.42,y));', {}, { side: T.BackSide })); sky.layers.enable(1); add(sky)
  // floor
  const fl = makeFloor('hall'), floor = new T.Mesh(new T.PlaneGeometry(90, 150).rotateX(-PI / 2).translate(0, 0, -25), fl.mat); scene.add(floor)

  // LED frames
  const hole = { uHole: { value: new T.Vector3() } }, HP = 'uniform vec3 uHole;', led = flat('if(distance(vW.xz,uHole.xy)<uHole.z&&vW.y<4.7)discard;c=vec3(10.5,10.4,10.2)*uPower;', hole, { pars: HP }), tubes = []
  for (let k = 0; k < H.n; k++) { const z = H.first - k * H.pitch
    if (k) for (const s of [-1, 1]) tubes.push([s * H.half, H.eave / 2, z, .055, H.eave, .055])
    for (const dz of [0, -H.pitch / 2]) for (const s of [-1, 1]) if (k || dz) { const w = dz ? .5 : 1; tubes.push([s * H.half * w / 2, H.ridge - (H.ridge - H.eave) * w / 2, z + dz, .055, len * w, .055, s * (PI / 2 - slope)]) } }
  const frames = inst(BOX, led, tubes)
  // dark shell, structure behind the light lines
  const clip = `if(cameraPosition.z>.62){vec3 g=mix(cameraPosition,vW,(cameraPosition.z-.6)/(cameraPosition.z-vW.z));if(abs(g.x)>${(H.gx - .4).toFixed(2)}||g.y>${(H.gr - .5).toFixed(2)}-${((H.ridge - H.eave) / H.half).toFixed(4)}*abs(g.x))discard;}` // seen from outside, the inside shows only through the gate
  const dark = flat(`${clip}float r=.5+.5*sin(vW.z*9.);vec3 n=normalize(vN);float k=exp(-abs(fract((vW.z+1.)/${H.pitch.toFixed(1)}+.5)-.5)*${H.pitch.toFixed(1)}*.8);float rb=smoothstep(.1,.2,abs(fract(vW.z*2.2)-.5));c=vec3(.021,.0195,.018)*(.75+.25*rb)*(1.2-.08*vW.y)+vec3(.07,.068,.064)*k*uPower*.55;`, {}, { side: T.DoubleSide })
  const shell = []; const zc = (H.end - 1) / 2, zl = -H.end
  for (const s of [-1, 1]) shell.push([s * (H.wallX + .25), H.ridge / 2 + .6, zc, .1, H.ridge + 1.2, zl])
  shell.push([0, H.ridge + 1.2, zc, H.wallX * 2 + 1.2, .1, zl])
  const walls = inst(BOX, dark, shell); add(walls)
  const post = []; for (let k = 1; k < H.n; k++) for (const s of [-1, 1]) post.push([s * (H.half + .16), H.eave / 2, H.first - k * H.pitch, .22, H.eave, .26])
  const halo = bloom(tubes, .36, [.21, .205, .2], hole, 'if(distance(vW.xz,uHole.xy)<uHole.z&&vW.y<4.7)discard;'); scene.add(halo)
  const posts = inst(BOX, flat('if(distance(vW.xz,uHole.xy)<uHole.z)discard;c=vec3(.012,.0115,.011);', hole, { pars: HP }), post); add(frames, posts)
  // bays recessed walls next to the colour panel
  // hung light panels
  const pan = [], rod = []; for (let i = 0; i < H.bays; i++) { const s = baySide(i), z = bayZ(i); const x = s * (H.carX - .2); pan.push([x, H.lampY, z, 2.1, .07, 4.6], [x - s * 2.6, H.lampY, z, .6, .07, 5.8]); for (const dz of [-2, 2]) rod.push([x, H.lampY + 1.5, z + dz, .02, 3, .02]) }
  const panels = inst(BOX, flat('c=vN.y<-.5?vec3(6.6,6.7,6.9)*uPower:vec3(.015);'), pan); const rods = inst(BOX, flat('c=vec3(.01);'), rod); add(panels, rods)

  // colour walls made of turning slats: dark on one side, a slice of the car's name on the other
  const N = H.slats, tex = names.map(n => label(n, 1024, 448)), bays = [], NAME = { value: new T.Vector2(.42, .423) }
  const slatVS = `attribute float aI;uniform float uOpen,uSide;varying vec3 vW;varying vec2 vU;varying vec3 vN;varying float vF;
    void main(){float d=aI/${N.toFixed(1)};float o=clamp(uOpen*1.9-d*.9,0.,1.);o=o*o*(3.-2.*o);float a=(1.-o)*3.14159;float c=cos(a),s=sin(a);vec3 p=position;p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);p.x+=(aI+.5)*${(H.panelW / N).toFixed(4)}-${(H.panelW / 2).toFixed(3)};
    vF=step(.5,normal.z);vN=vec3(c*normal.x-s*normal.z,normal.y,s*normal.x+c*normal.z);vU=vec2((aI+uv.x)/${N.toFixed(1)},uv.y);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
  const sg = new T.InstancedBufferGeometry(); const sb = new T.BoxGeometry(H.panelW / N * 1.014, H.panelH, .03); sg.index = sb.index; sg.attributes = { ...sb.attributes }; sg.setAttribute('aI', new T.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1)); sg.instanceCount = N
  for (let i = 0; i < H.bays; i++) {
    const u = { uOpen: { value: 0 }, uCol: { value: new T.Color() }, uInk: { value: new T.Color(1, 1, 1) }, uStripe: { value: 0 }, tN: { value: tex[i] }, uName: NAME, tP: { value: tex[i] }, uPhoto: { value: 0 } }
    const m = new T.Mesh(sg, flat(`vec2 fw=fwidth(vU)*vec2(${(H.panelW / 7.7).toFixed(4)},${(H.panelH / 5.133).toFixed(4)})+1e-5;${clip}if(vF>.5){float y=vU.y;float ink=texture2D(tN,clamp(vec2(vU.x,(y-uName.x)/uName.y),.002,.998)).r;
      float glow=.1+.92*exp(-pow((vU.x-.5)*2.1,2.))*mix(1.05,.4,smoothstep(.0,1.,y));vec3 k=uCol;float st=step(.5,fract((vU.x+vU.y*.45)*5.));k=mix(k,mix(vec3(.02),k,st),uStripe);
      vec2 g=abs(fract(vec2(vU.x*5.,vU.y*3.))-.5);float jl=smoothstep(.492,.4975,max(g.x,g.y));c=mix(k*glow*(1.-.35*jl),uInk*1.7,ink);vec2 ph=vec2((vU.x-.5)*${(H.panelW / 7.7).toFixed(4)}+.5,(vU.y*${H.panelH.toFixed(1)}-.75)/5.133);vec3 im=texture2D(tP,clamp(ph,.002,.998)).rgb;vec2 e=clamp(ph/fw+.5,0.,1.)*clamp((1.-ph)/fw+.5,0.,1.),o=vec2(.012,.018),e2=clamp((ph+o)/fw+.5,0.,1.)*clamp((1.+o-ph)/fw+.5,0.,1.);c=mix(c,vec3(1.5),e2.x*e2.y*uPhoto);c=mix(c,im*1.75,e.x*e.y*uPhoto);}
      else c=vec3(.013,.0125,.012)*(1.+.6*vU.y);`, u, { vs: slatVS, pars: 'varying float vF;uniform vec3 uCol,uInk;uniform float uStripe,uPhoto;uniform vec2 uName;uniform sampler2D tN,tP;' }))
    m.frustumCulled = false; const s = baySide(i); m.position.set(s * H.wallX, H.panelH / 2, bayZ(i)); m.rotation.y = -s * PI / 2; add(m); bays.push({ u, mesh: m, slot: new T.Group() })
    const slot = bays[i].slot; slot.position.set(s * H.carX, 0, bayZ(i)); slot.rotation.y = -s * .49; scene.add(slot)
  }
  // the end wall is a bright screen: the way out to the white road
  const endU = { k: { value: 0 } }, end = new T.Mesh(new T.PlaneGeometry(H.wallX * 2 + .6, H.ridge + 1.2), flat('c=vec3(.93,.94,.95)*k;', endU, { pars: 'uniform float k;' })); end.position.set(0, H.ridge / 2 + .6, H.end); add(end)

  // ---- gate and forecourt ----
  const gx = H.gx, WH = 3.8, s0 = (H.ridge - H.eave) / H.half, gr = H.gr, ge = gr - s0 * gx, gl = Math.hypot(gx, gx * s0)
  const gateLed = flat('c=vec3(8.4,8.,7.4);'), edge = [], solid = []
  for (const s of [-1, 1]) {
    edge.push([s * gx, ge / 2, .62, .1, ge, .1], [s * gx / 2, gr - s0 * gx / 2, .62, .1, gl, .1, s * (PI / 2 - slope)], [s * (gx - .75), ge / 2 - .1, .3, .05, ge - .2, .05], [s * (gx - .75) / 2, gr - .72 - s0 * (gx - .75) / 2, .3, .05, gl - .8, .05, s * (PI / 2 - slope)], [s * (gx + 16), WH, .5, 32, .09, .09])
    solid.push([s * (gx - .32), ge / 2, .1, .64, ge, 1], [s * gx / 2, gr - .3 - s0 * gx / 2, .1, .6, gl + .1, 1, s * (PI / 2 - slope)])
  }
  scene.add(bloom(edge.filter((_, i) => i % 5 < 2 || i % 5 === 4), .62, [.2, .19, .17])); add(inst(BOX, gateLed, edge), inst(BOX, flat('c=vec3(.03,.028,.026)*(vN.z>.5?1.:.5);'), solid))
  const wing = new T.PlaneGeometry(32, WH); for (const s of [-1, 1]) { const m = new T.Mesh(wing, flat('float x=vU.x*15.;float mu=step(.035,abs(fract(x)-.5)*2.);float g=smoothstep(0.,1.,vU.y);c=vec3(.235,.215,.185)*(.1+.95*g*g)*mix(.06,1.,step(.03,min(fract(x),1.-fract(x))))*step(.05,vU.y)*(1.+uGate*.4);c+=vec3(.5,.45,.38)*exp(-(1.-vU.y)*26.);')); m.position.set(s * (gx + 16), WH / 2, .2); add(m) }
  // shutter: tall slats that turn, then slide to the sides
  const SN = 46, SW = (gx - .64) * 2 / SN, shU = { uGateT: { value: label(brand, 1024, 168) } }
  const shVS = `attribute float aI;uniform float uGate;varying vec3 vW;varying vec2 vU;varying vec3 vN;varying float vX;
    void main(){float x0=(aI+.5)/${SN.toFixed(1)}*2.-1.;float d=abs(x0);float t=clamp(uGate*2.2-(1.-d)*.35,0.,1.);t=t*t*(3.-2.*t);float sl=clamp(uGate*2.-.95,0.,1.);sl=sl*sl*(3.-2.*sl);
    float a=t*1.5708;float c=cos(a),s=sin(a);float W=${(gx - .64).toFixed(3)};float x=x0*W;float top=${(gr - .66).toFixed(3)}-${s0.toFixed(4)}*abs(x);vec3 p=position;p.y=(p.y+.5)*top;p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);
    float to=sign(x0)*(W-.05-(1.-d)*1.05);float X=mix(x,to,sl);p.x+=X;float nt=${(gr - .66).toFixed(3)}-${s0.toFixed(4)}*abs(X);p.y=min(p.y,nt);vX=t;vN=vec3(c*normal.x-s*normal.z,normal.y,s*normal.x+c*normal.z);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;
    vU=vec2((aI+uv.x)/${SN.toFixed(1)},vW.y);gl_Position=projectionMatrix*viewMatrix*w;}`
  const shg = new T.InstancedBufferGeometry(), sb2 = new T.BoxGeometry(SW * 1.006, 1, .06); shg.index = sb2.index; shg.attributes = { ...sb2.attributes }; shg.setAttribute('aI', new T.InstancedBufferAttribute(Float32Array.from({ length: SN }, (_, i) => i), 1)); shg.instanceCount = SN
  const shutter = new T.Mesh(shg, flat(`float ln=smoothstep(.0,.06,min(fract(vU.x*${SN}.),1.-fract(vU.x*${SN}.)));c=vec3(.0105,.0115,.015)*(.55+.45*ln);float ink=texture2D(uGateT,clamp(vec2((vU.x-.5)/.82+.5,(vU.y-3.75)/${((gx - .64) * 2 * .82 * 168 / 1024).toFixed(3)}+.5),.002,.998)).r;c+=vec3(1.9)*ink*step(.2,vN.z+vX*.4)*(1.-smoothstep(.5,1.,vX));c+=vec3(.5,.52,.58)*abs(vN.x)*vX*(1.-smoothstep(.75,1.,uGate))*1.2;`, shU, { vs: shVS, pars: 'varying float vX;uniform sampler2D uGateT;' })); shutter.frustumCulled = false; shutter.position.z = .05; add(shutter)
  // white light behind the turning shutter, gone once inside
  const burst = new T.Mesh(new T.PlaneGeometry(gx * 2 - 1.2, gr), new T.ShaderMaterial({ uniforms: { uGate: U.uGate, uMirror: U.uMirror }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;varying vec3 vW;void main(){v=uv;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uGate,uMirror;varying vec2 v;varying vec3 vW;void main(){float roof=${(gr - .66).toFixed(3)}-${s0.toFixed(4)}*abs(vW.x);if(vW.y>roof)discard;float a=1.-smoothstep(.42,.72,uGate);gl_FragColor=vec4(vec3(.86,.92,1.05)*(1.05+.7*exp(-pow((v.x-.5)*3.,2.))),a);${OUT}${ALPHA}}` })); burst.position.set(0, gr / 2, -.35); burst.layers.enable(1); burst.renderOrder = 1; scene.add(burst)

  // forecourt line-up
  const outside = [], X = [-15.2, -10.9, -6.7, 6.7, 10.7, 14.6, 18.4]
  for (let i = 0; i < H.bays; i++) { const g = new T.Group(); g.position.set(X[i], 0, 4.4); g.rotation.y = X[i] < 0 ? .55 : -.55; scene.add(g); outside.push(g) }
  return { scene, fl, bays, outside, endU, NAME, burst, shutter, frames, posts, over: [frames, halo, panels, rods], tex, shU }
}

// ---------- white road ----------
export function makeRace(names, colors) {
  const scene = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(190, 24, 12), flat('c=vec3(.93,.935,.945)*(1.+.12*clamp(vW.y/90.,0.,1.));', {}, { side: T.BackSide })); scene.add(dome)
  const LANE = 2.95, W = LANE * 7, x = i => (i - 3) * LANE
  const text = label('', 2048, 256, (c, w, h) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; names.forEach((n, i) => { let s = h * .62; c.font = `${s}px ${DISPLAY}`; const k = Math.min(1, w / 7 * .94 / c.measureText(n).width); c.font = `${s * k}px ${DISPLAY}`; c.fillText(n, (i + .5) * w / 7, h * .54) }) })
  const tu = { t: { value: text }, uT: { value: Array(7).fill(-99) }, uC: { value: colors }, uK: { value: Array(7).fill(0) } }
  const road = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: tu, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform sampler2D t;uniform float uT[7];uniform vec3 uC[7];uniform float uK[7];
    void main(){vec3 c=vec3(.66,.67,.69);float x=w.x/${LANE.toFixed(2)}+3.5;float dist=length(cameraPosition-w);float on=step(0.,x)*step(x,7.);
      c=mix(c,vec3(.78,.785,.8),1.-on*.55);
      float fx=min(fract(x),1.-fract(x))*${LANE.toFixed(2)},aa=fwidth(w.x)*.75+.002;float ln=smoothstep(.05+aa,.05-aa*.5,fx)*step(-.02,x)*step(x,7.02);bool edge=x<.05||x>6.95;float dash=edge?1.:smoothstep(.42,.44,abs(fract(w.z/7.)-.5)*2.);c=mix(c,vec3(1.),ln*dash);
      float sl=smoothstep(.14+aa,.14-aa*.5,abs(w.z-3.1));c=mix(c,vec3(.03),sl*on);
      vec2 q=vec2(x/7.,1.-(w.z-3.8)/2.9);c=mix(c,vec3(.03),texture2D(t,clamp(q,.002,.998)).r*on);
      if(on>.5){int i=int(clamp(floor(x),0.,6.));float z1=uT[i];float s=smoothstep(.92,.88,abs(fract(x)-.5)*${LANE.toFixed(2)})*step(w.z,z1)*smoothstep(z1-120.*uK[i]-.5,z1-120.*uK[i],w.z)*step(.001,uK[i]);c=mix(c,uC[i],s);}
      float f=1.-exp(-pow(max(length(w.xz-vec2(0.,8.))-22.,0.)*.03,1.6));c=mix(c,vec3(.93,.935,.945),f);gl_FragColor=vec4(c,1.);${OUT}}` })); scene.add(road)
  const slots = names.map((_, i) => { const g = new T.Group(); g.position.x = x(i); scene.add(g); return g })
  return { scene, slots, tu, LANE, W }
}

// ---------- wind tunnel ----------
export function makeWind() {
  const scene = new T.Scene(); scene.background = new T.Color(.004, .010, .024)
  const fl = makeFloor('wind'), floor = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-PI / 2), fl.mat); scene.add(floor)
  const back = new T.Mesh(new T.PlaneGeometry(90, 26), flat('float r=length((vW.yz-vec2(3.4,-7.))*vec2(1.,.8));c=mix(vec3(.012,.034,.085),vec3(.0025,.006,.016),smoothstep(1.,15.,r));')); back.rotation.y = PI / 2; back.position.set(-14, 8, 0); back.layers.enable(1); scene.add(back)
  // fan
  const fan = new T.Group(); fan.position.set(-5.5, 3.9, -12); fan.rotation.y = .5
  const blue = flat('vec3 n=normalize(vN);float l=.32+.68*max(0.,dot(n,normalize(vec3(.4,.6,.7))));c=mix(vec3(.006,.016,.04),vec3(.05,.13,.30),l)*(.7+.3*l);', {}, { side: T.DoubleSide }), ring = new T.Mesh(new T.TorusGeometry(4.4, .52, 20, 72), blue), hub = new T.Mesh(new T.SphereGeometry(.95, 28, 18), blue), rot = new T.Group(); hub.scale.z = .7
  const bl = new T.PlaneGeometry(.95, 3.1, 1, 8); { const p = bl.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.55, x = p.getX(i), a = .95 - y * .2; p.setXYZ(i, x * Math.cos(a) * (.55 + y * .28), y + .75, x * Math.sin(a) + Math.sin(y * .8) * .12) } bl.computeVertexNormals() }
  for (let i = 0; i < 11; i++) { const b = new T.Mesh(bl, blue); b.rotation.z = i / 11 * PI * 2; b.layers.enable(1); rot.add(b) }
  ;[ring, hub].forEach(m => m.layers.enable(1)); fan.add(ring, rot, hub); scene.add(fan)
  const mark = new T.Mesh(new T.RingGeometry(4.3, 4.33, 96).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x5f86c9, transparent: true, opacity: .55, depthWrite: false })); mark.position.y = .006; scene.add(mark)
  // air: lines displaced by the height field measured on the real mesh
  const LN = 190, SEG = 96, lu = { uTime: U.uTime, uK: { value: 1 }, uSteer: { value: new T.Vector2(0, 9) }, tH: { value: null }, uSize: { value: new T.Vector3(2, 1.3, 4.6) } }
  const g = new T.BufferGeometry(), n = LN * SEG * 2, a = new Float32Array(n * 4); let o = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let l = 0; l < LN; l++) { const near = l < 130, x = near ? (rnd() * 2 - 1) * 1.45 : (rnd() * 2 - 1) * 5, y = near ? .06 + Math.pow(rnd(), 1.5) * 1.7 : .2 + rnd() * 3.6, ph = rnd(); for (let s = 0; s < SEG; s++) for (const e of [0, 1]) { a.set([(s + e) / SEG, x, y, ph], o); o += 4 } }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new T.BufferAttribute(a, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(), 50)
  const lines = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: lu, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 a;uniform float uTime;uniform sampler2D tH;uniform vec3 uSize;uniform vec2 uSteer;varying float vA,vS;
      float hf(vec2 p){vec2 q=vec2(p.x/uSize.x+.5,p.y/uSize.z+.5);vec2 e=smoothstep(vec2(-.03),vec2(.05),q)*smoothstep(vec2(1.03),vec2(.95),q);return texture2D(tH,clamp(q,.01,.99)).r*e.x*e.y;}
      void main(){float z=9.-a.x*19.;float x=a.y,y=a.z;
        float h=0.,w=0.;for(int i=-3;i<=4;i++){float d=float(i)*.2;float k=exp(-d*d*1.6);h+=hf(vec2(x,z-d*(1.+.3*step(0.,d))))*k;w+=k;}h/=w;
        float over=smoothstep(h*1.45+.25,h*.5,y);float ny=max(y,mix(y,h*1.03+.045+y*.16,smoothstep(0.,.25,h)*step(y,h*1.5+.2)));ny=mix(ny,y+(h)*.35*exp(-max(y-h,0.)*1.4),step(h*1.5+.2,y));
        float side=smoothstep(uSize.x*.36,uSize.x*.52,abs(x))*smoothstep(uSize.x*.95,uSize.x*.5,abs(x));float in1=smoothstep(uSize.z*.56,uSize.z*.3,abs(z));x+=sign(x)*side*in1*.34;
        float wake=smoothstep(-uSize.z*.5,-uSize.z*.5-3.,z)*step(abs(a.y),uSize.x*.6);ny+=sin(z*2.6+uTime*5.+a.w*20.)*.09*wake;x+=cos(z*2.1+uTime*4.+a.w*31.)*.11*wake;
        vec2 dl=vec2(x-uSteer.x,ny-uSteer.y);float push=exp(-dot(dl,dl)*1.2);ny+=push*dl.y*.9;x+=push*dl.x*.6;
        float run=fract(a.x*1.4+a.w-uTime*(.34+.2*a.w));vA=smoothstep(0.,.55,run)*smoothstep(1.,.9,run)*smoothstep(0.,.06,a.x)*smoothstep(1.,.8,a.x);vS=smoothstep(.08,.5,abs(ny-a.z)+side*in1*.5);
        gl_Position=projectionMatrix*viewMatrix*vec4(x,ny,z,1.);}`,
    fragmentShader: 'uniform float uK;varying float vA,vS;void main(){gl_FragColor=vec4(mix(vec3(.05,.105,.21),vec3(.5,.7,.98),vS)*vA*uK*(.32+.75*vS),1.);}' })); lines.frustumCulled = false; lines.renderOrder = 6; lines.layers.enable(1); scene.add(lines)
  const slot = new T.Group(); scene.add(slot)
  return { scene, fl, rot, lu, slot, setHeights(m) { const d = m.heights, h = d.length, w = d[0].length, f = new Uint8Array(w * h); d.forEach((r, j) => r.forEach((v, i) => f[j * w + i] = Math.min(255, v))); const fl32 = new Float32Array(w * h); f.forEach((v, i) => fl32[i] = v / 100); lu.tH.value?.dispose(); const t = new T.DataTexture(fl32, w, h, T.RedFormat, T.FloatType); const half = new Uint16Array(w * h); fl32.forEach((v, i) => half[i] = T.DataUtils.toHalfFloat(v)); const t2 = new T.DataTexture(half, w, h, T.RedFormat, T.HalfFloatType); t.dispose(); t2.minFilter = t2.magFilter = T.LinearFilter; t2.needsUpdate = true; lu.tH.value = t2; lu.uSize.value.set(...m.size) } }
}

// ---------- all seven from above ----------
export function makeTop() {
  const scene = new T.Scene(), u = { uTop: U.uTop, uSel: { value: new T.Vector3(0, 0, 0) }, uPort: { value: 0 }, uGap: { value: 3.1 } }
  const floor = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform float uTop,uGap;uniform vec3 uSel;void main(){vec3 c=mix(vec3(.80,.72,.67),vec3(.0065,.0072,.0095),uTop);float x=w.x/uGap;float aa=fwidth(w.x);float ln=smoothstep(.045+aa,.045,abs(fract(x)-.5)*uGap)*step(abs(x),3.55)*step(-3.1,w.z)*step(w.z,2.9);float cap=smoothstep(.05+aa,.05,abs(w.z-2.9))*smoothstep(.34,.3,abs(fract(x)-.5)*uGap)*step(abs(x),3.65);c=mix(c,mix(vec3(.52,.47,.44),vec3(.09,.095,.11),uTop),max(ln,cap));
      vec2 d=w.xz-uSel.xz;float a=max(0.,d.y-1.9);float cone=0.;for(int i=0;i<2;i++){float ox=(i==0?.68:-.68);float e=(d.x-ox*(1.+a*.12))/(.32+a*.2);cone+=exp(-e*e)*step(0.,d.y-1.9)*exp(-a*.26);}float bk=exp(-dot(d-vec2(0.,-2.6),d-vec2(0.,-2.6))*.8);c+=uTop*uSel.y*(vec3(.36,.35,.31)*cone+vec3(.5,.01,.015)*bk);gl_FragColor=vec4(c,1.);${OUT}}` })); scene.add(floor)
  const slots = Array.from({ length: 7 }, (_, i) => { const g = new T.Group(); scene.add(g); return g })
  return { scene, u, slots }
}

// ---------- drive: standing letters that a car can knock over ----------
export function makeDrive() {
  const scene = new T.Scene(), fl = makeFloor('dark'), floor = new T.Mesh(new T.PlaneGeometry(120, 120).rotateX(-PI / 2), fl.mat); scene.add(floor)
  const back = new T.Mesh(new T.PlaneGeometry(110, 26), flat('float r=.72+.28*smoothstep(.08,.3,abs(fract(vW.x*1.15)-.5));float d=length((vW.xy-vec2(0.,1.))*vec2(.55,1.));c=vec3(.020,.0215,.026)*r*(.25+1.1*exp(-d*d*.012));')); back.position.set(0, 13, -17); back.layers.enable(1); scene.add(back)
  const mat = new T.ShaderMaterial({ uniforms: { uMirror: U.uMirror, uA: { value: new T.Color('#1f63d8') } }, side: T.DoubleSide, vertexShader: 'varying vec3 n,o,vW;void main(){n=normalize(mat3(modelMatrix)*normal);o=vec3(position.xy,normal.z);vW=(modelMatrix*vec4(position,1.)).xyz;o.x=position.z;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `uniform float uMirror;uniform vec3 uA;varying vec3 n,o,vW;void main(){vec3 k=vec3(.62,.63,.66);if(abs(o.z)<.5){float b=o.x/.62+.5;k=b>.62?vec3(.66):b>.34?uA:vec3(.66);}vec3 N=normalize(n);float l=.16+.62*max(0.,dot(N,normalize(vec3(-.35,.75,.62))))+.22*max(0.,N.y)+.14*max(0.,N.z);l*=.55+.45*smoothstep(0.,1.1,vW.y);gl_FragColor=vec4(k*l,1.);${OUT}${ALPHA}}` })
  const letters = [...'GUJOPICK'].map(ch => { const g = GLYPHS[ch], sp = new T.ShapePath(); for (const c of g.c) for (const [op, ...a] of c) op === 'M' ? sp.moveTo(...a) : op === 'L' ? sp.lineTo(...a) : op === 'Q' ? sp.quadraticCurveTo(...a) : sp.bezierCurveTo(...a)
    const geo = new T.ExtrudeGeometry(sp.toShapes(), { depth: .62, bevelEnabled: true, bevelThickness: .018, bevelSize: .012, bevelSegments: 2, curveSegments: 10 }); geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -.31); const m = new T.Mesh(geo, mat); m.layers.enable(1); m.matrixAutoUpdate = false; scene.add(m); return { m, w: b.max.x - b.min.x, x: 0, z: 0, a: 0, w0: 0, dir: 0, vx: 0, vz: 0, yaw: 0, spin: 0, down: false } })
  // tyre ribbon
  const NR = 260, rg = new T.BufferGeometry(), rp = new Float32Array(NR * 4 * 3), rv = new Float32Array(NR * 4 * 2), ri = []; for (let i = 0; i < NR - 1; i++) for (const k of [0, 2]) { const a = i * 4 + k, b = a + 4; ri.push(a, a + 1, b, b, a + 1, b + 1) }
  rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('v', new T.BufferAttribute(rv, 2)); rg.setIndex(ri); const ru = { cA: { value: new T.Color() }, cB: { value: new T.Color('#e9ecf2') } }
  const ribbon = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: ru, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute vec2 v;varying vec2 q;void main(){q=v;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 cA,cB;varying vec2 q;void main(){gl_FragColor=vec4(mix(cA,cB,q.x)*.8,q.y);${OUT}}` })); ribbon.frustumCulled = false; ribbon.renderOrder = 1; scene.add(ribbon)
  const mk = new T.BufferGeometry(), mp = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 1.25, z = sz * 2.7, t = .09, L = .7; const q = (a, b, c, d) => mp.push(a, 0, b, c, 0, b, c, 0, d, a, 0, b, c, 0, d, a, 0, d); q(x, z, x - sx * L, z - sz * t); q(x, z, x - sx * t, z - sz * L) } mk.setAttribute('position', new T.BufferAttribute(new Float32Array(mp), 3)); const mark = new T.Mesh(mk, new T.MeshBasicMaterial({ color: 0xdfe3ea, side: T.DoubleSide, transparent: true, depthWrite: false })); mark.position.y = .015; mark.renderOrder = 1; scene.add(mark)
  const slot = new T.Group(); scene.add(slot); const M = new T.Matrix4(), R = new T.Matrix4(), ax = new T.Vector3(), hist = []
  const D = { x: -14, z: 6, th: 1.4, v: 0, spin: 0, tx: 0, tz: 4.6, go: false }
  function reset(port) { const rows = port ? [[0, 1, 2, 3], [4, 5, 6, 7]] : [[0, 1, 2, 3, 4, 5, 6, 7]], sc = port ? 1.66 : 1.6; D.sc = sc; rows.forEach((r, j) => { const tw = r.reduce((s, i) => s + letters[i].w * sc + .16, -.16); let x = -tw / 2; for (const i of r) { const l = letters[i]; Object.assign(l, { x: x + l.w * sc / 2, z: port ? (j ? 1.2 : -3.4) : 0, a: 0, w0: 0, vx: 0, vz: 0, yaw: 0, spin: 0, down: false }); x += l.w * sc + .16 } }) ; pose() }
  function home(port) { Object.assign(D, { x: port ? -5.5 : -13, z: port ? 6.5 : 5.5, th: PI / 2, v: 0, tx: 0, tz: port ? 5.4 : 4.4, go: false }); hist.length = 0 }
  function pose() { for (const l of letters) { ax.set(Math.cos(l.dir), 0, -Math.sin(l.dir)); const s = D.sc, half = .31 * s; // tip over the bottom edge that lies in the push direction
      const ex = Math.sin(l.dir) * half * Math.min(1, l.a * 3), ez = Math.cos(l.dir) * half * Math.min(1, l.a * 3); M.makeTranslation(l.x + ex, 0, l.z + ez).multiply(R.makeRotationAxis(ax, l.a)).multiply(R.makeTranslation(-ex, 0, -ez)).multiply(R.makeRotationY(l.yaw)).multiply(R.makeScale(s, s, s)); l.m.matrix.copy(M); l.m.matrixWorldNeedsUpdate = true } }
  function push(l, dir, sp) { if (l.a > .02) return; l.dir = dir; l.w0 = .5 + sp * .16; l.a = .03; l.vx = Math.sin(dir) * sp * .38; l.vz = Math.cos(dir) * sp * .38 }
  function step(dt, half, R0) { // returns true while anything moves
    let busy = false; const s = D.sc
    if (D.go || Math.abs(D.v) > .02) { const dx = D.tx - D.x, dz = D.tz - D.z, d = Math.hypot(dx, dz); let e = Math.atan2(dx, dz) - D.th; e = Math.atan2(Math.sin(e), Math.cos(e)); const want = !D.go || d < .7 ? 0 : Math.min(9, 1.6 + d * 1.5) * (1 - .62 * Math.min(1, Math.abs(e) / 1.6)); D.v += Math.max(-14 * dt, Math.min(7.5 * dt, want - D.v)); D.th += Math.max(-1, Math.min(1, e * 2.2)) * Math.max(0, D.v) / 3.6 * dt; D.x += Math.sin(D.th) * D.v * dt; D.z += Math.cos(D.th) * D.v * dt; D.spin += D.v * dt / R0; if (d < .7 && D.v < .3) { D.go = false; D.v = 0 } busy = true
      const h = hist[hist.length - 1], rx = D.x - Math.sin(D.th) * half * .62, rz = D.z - Math.cos(D.th) * half * .62; if (!h || Math.hypot(h[0] - rx, h[1] - rz) > .12) { hist.push([rx, rz, D.th]); if (hist.length > NR) hist.shift() } }
    const c = Math.cos(D.th), sn = Math.sin(D.th)
    for (const l of letters) { const rx = l.x - D.x, rz = l.z - D.z, f = rx * sn + rz * c, r = rx * c - rz * sn, hw = l.a > 1.2 ? .95 : l.w * s * .5
      if (D.v > .3 && Math.abs(f) < half + (l.a > 1.2 ? 1 : .35) && Math.abs(r) < 1 + hw * (l.a > 1.2 ? .8 : Math.abs(c) + .15)) { if (l.a < .02) push(l, D.th + Math.max(-.7, Math.min(.7, r * .35)), D.v); else if (l.a > 1.3) { const o = r < 0 ? -1 : 1; l.vx += (sn * D.v * .5 + c * o * 2.2) * dt * 6; l.vz += (c * D.v * .5 - sn * o * 2.2) * dt * 6; l.spin += o * dt * 3 } }
      if (l.a > .02 && !l.down) { l.w0 += Math.sin(l.a) * 7.2 * dt; l.a += l.w0 * dt; busy = true; if (l.a >= PI / 2) { l.a = PI / 2; if (l.w0 > 1.1) l.w0 *= -.22; else { l.w0 = 0; l.down = true } } for (const q of letters) if (q !== l && q.a < .02 && l.a > .75) { const qx = q.x - l.x, qz = q.z - l.z, fw = qx * Math.sin(l.dir) + qz * Math.cos(l.dir), sd = Math.abs(qx * Math.cos(l.dir) - qz * Math.sin(l.dir)); if (fw > 0 && fw < s * Math.sin(l.a) + .3 && sd < (q.w + l.w) * s * .36) push(q, l.dir, 3) } }
      if (Math.abs(l.vx) + Math.abs(l.vz) > .01) { l.x += l.vx * dt; l.z += l.vz * dt; const k = Math.exp(-dt * (l.a > 1.3 ? 3.2 : 2)); l.vx *= k; l.vz *= k; l.yaw += l.spin * dt * (l.a > 1.3 ? 1 : 0); l.spin *= k; busy = true } }
    if (busy) pose(); slot.position.set(D.x, 0, D.z); slot.rotation.y = D.th; mark.visible = D.go || D.x < -5; mark.position.x = D.tx; mark.position.z = D.tz
    if (busy || !rg.done) { const n = hist.length; for (let i = 0; i < NR; i++) { const h = hist[Math.min(i, n - 1)] || [0, -99, 0], cx = Math.cos(h[2]), sx = -Math.sin(h[2]); for (let j = 0; j < 4; j++) { const o = [-.34, -.02, .02, .34][j], k = i * 4 + j; rp[k * 3] = h[0] + cx * o; rp[k * 3 + 1] = .008; rp[k * 3 + 2] = h[1] + sx * o; rv[k * 2] = j < 2 ? 0 : 1; rv[k * 2 + 1] = i >= n - 1 ? 0 : Math.min(1, i / 40) * .95 } } rg.attributes.position.needsUpdate = rg.attributes.v.needsUpdate = true; rg.done = true }
    return busy }
  return { scene, fl, slot, D, letters, reset, home, step, ru, count: () => letters.filter(l => l.a > 1).length }
}
