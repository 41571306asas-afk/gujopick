// Car files -> two draw calls per car (body + glass). One material covers paint, metal, rubber, lamps and textured parts.
import { U, ENV_GLSL } from './env.js'
const T = globalThis.THREE
export const DIR = new URL('/dealer/cars/', import.meta.url).href

async function bytes(url, on) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status)
  const rd = r.body?.getReader(); if (!rd) { const b = await r.arrayBuffer(); on?.(b.byteLength); return new Uint8Array(b) }
  const p = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; p.push(value); n += value.length; on?.(value.length) }
  const u = new Uint8Array(n); let o = 0; for (const x of p) { u.set(x, o); o += x.length } return u
}
const dec = new TextDecoder()
// the mesh is gzip inside JSON, because static hosts may refuse unknown binary types
async function mesh(url, on) {
  const b = atob(JSON.parse(dec.decode(await bytes(url, on))).gzip), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i)
  return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
function decode(u) {
  const dv = new DataView(u.buffer, u.byteOffset, u.length), hl = dv.getUint32(0, true), h = JSON.parse(dec.decode(u.subarray(4, 4 + hl))), n = h.nv, F = {}; let o = 4 + hl
  for (const [k, bits] of h.fields) { const B = bits / 8, out = new Int32Array(n), sh = 32 - bits; let v = 0
    for (let i = 0; i < n; i++) { let z = 0; for (let b = 0; b < B; b++) z |= u[o + b * n + i] << (8 * b); v += (z >>> 1) ^ -(z & 1); out[i] = v } // running sum, wrapped below
    const m = bits === 24 ? 0xffffff : (1 << bits) - 1; for (let i = 0; i < n; i++) { const w = out[i] & m; out[i] = bits === 24 ? (w << sh) >> sh : w } F[k] = out; o += B * n }
  const idx = n > 65535 ? new Uint32Array(h.ni) : new Uint16Array(h.ni); let hw = 0
  for (let i = 0; i < h.ni; i++) { const v = hw - (u[o + i] | u[o + h.ni + i] << 8 | u[o + 2 * h.ni + i] << 16); idx[i] = v; if (v === hw) hw++ }
  const pos = new Float32Array(n * 3), nor = new Int16Array(n * 4), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), [W, H, L] = h.size
  for (let i = 0; i < n; i++) {
    pos[i * 3] = F.x[i] / 65535 * W - W / 2; pos[i * 3 + 1] = F.y[i] / 65535 * H; pos[i * 3 + 2] = F.z[i] / 65535 * L - L / 2
    let x = F.u[i] / 32767.5 - 1, y = F.v[i] / 32767.5 - 1, z = 1 - Math.abs(x) - Math.abs(y); const t = Math.max(-z, 0); x += x >= 0 ? -t : t; y += y >= 0 ? -t : t; const q = 32767 / Math.hypot(x, y, z)
    nor[i * 4] = x * q; nor[i * 4 + 1] = y * q; nor[i * 4 + 2] = z * q
    col[i * 4] = F.r[i]; col[i * 4 + 1] = F.g[i]; col[i * 4 + 2] = F.b[i]; col[i * 4 + 3] = F.w[i]
    mat[i * 4] = F.R[i]; mat[i * 4 + 1] = F.M[i]; mat[i * 4 + 2] = F.o[i]; mat[i * 4 + 3] = F.k[i] * 32 + (F.l ? (F.l[i] === 255 ? 31 : F.l[i]) : 31)
  }
  let uv = null; if (F.s) { uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = F.s[i] / 4096; uv[i * 2 + 1] = F.t[i] / 4096 } }
  return { h, pos, nor, col, mat, uv, idx }
}
function geometry(d) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(d.nor, 4, true))
  g.setAttribute('acol', new T.BufferAttribute(d.col, 4, true)); g.setAttribute('amat', new T.BufferAttribute(d.mat, 4))
  g.setAttribute('auv', new T.BufferAttribute(d.uv || new Float32Array(d.h.nv * 2), 2)); g.setIndex(new T.BufferAttribute(d.idx, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, .7, 0), 3.4)
  const free = function () { this.array = null }; if (d.idx.length > 3e5) for (const k in g.attributes) g.attributes[k].onUpload(free); return g
}
const BLANK = (() => { const t = new T.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.needsUpdate = true; return t })()
async function layers(url, n) {
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url }), c = document.createElement('canvas'), S = im.width; c.width = c.height = S
  const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(S * S * 4 * n)
  for (let k = 0; k < n; k++) { x.clearRect(0, 0, S, S); x.drawImage(im, 0, -k * S); out.set(x.getImageData(0, 0, S, S).data, k * S * S * 4) }
  const t = new T.DataArrayTexture(out, S, S, n); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.source.data.data = null }; return t
}

const VPARS = `attribute vec4 acol,amat;attribute vec2 auv;varying vec4 vC,vM;varying vec2 vT;varying vec3 vW,vO;uniform vec4 uAxle;uniform vec2 uSpin;uniform mat4 uCarInv;
vec2 r2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\n`
const wheel = v => `if(acol.a>.1){bool rr=acol.a>.75;vec2 ax=rr?uAxle.zw:uAxle.xy;float an=rr?uSpin.y:uSpin.x;${v}}`
export const FINISH = { gloss: [.02, .34, 1, 1, 1], satin: [.36, .42, .85, .5, .9], matte: [.6, .6, .5, .2, .4], cloth: [.55, .75, 0, 0, .22] } // coat roughness, base roughness, metallic, flake, coat

export function carMaterial(shared) {
  const m = new T.MeshPhysicalMaterial({ side: T.DoubleSide, clearcoat: 1, clearcoatRoughness: .02, roughness: .4, metalness: 0 })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, shared)
    s.vertexShader = VPARS + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${wheel('objectNormal.yz=r2(objectNormal.yz,an);')}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvC=acol;vM=amat;vT=auv;vO=position;${wheel('transformed.yz=r2(transformed.yz-ax,an)+ax;')}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vC,vM;varying vec2 vT;varying vec3 vW,vO;${ENV_GLSL}
      uniform highp sampler2DArray uLayers;uniform vec3 pA,pB,pEdgeA,pEdgeB;uniform vec4 pFinA,pFinB;uniform vec2 pCoat;uniform float pWipe,uFade,uPress,uDim;
      vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
      vec4 fin;float coat,sweep,cls,occ,turn;vec3 texel;
      void main() {
      cls=floor(vM.w/32.+.001);float lay=vM.w-cls*32.;occ=vM.z/255.;if(cls==1.)occ=.22+.78*occ;
      if(uFade<1.){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n>uFade)discard;}`)
      .replace('#include <color_fragment>', `
        texel=vC.rgb*vC.rgb*(vC.rgb*.305306011+.682171111)+vC.rgb*.012522878; // sRGB to linear
        vec2 tgx=dFdx(vT),tgy=dFdy(vT);if(lay<30.5){vec4 tx=textureGrad(uLayers,vec3(vT,lay),tgx,tgy);if(tx.a<.45)discard;texel*=tx.rgb;}
        float wx=vO.z*-1.+vO.y*.35-pWipe,wm=smoothstep(.02,-.02,wx);sweep=cls==1.?exp(-abs(wx)*24.):0.;fin=mix(pFinA,pFinB,wm);coat=mix(pCoat.x,pCoat.y,wm);
        float nv0=saturate(abs(dot(normalize(vNormal),normalize(vViewPosition))));
        if(cls==1.){diffuseColor.rgb=mix(mix(pEdgeA,pEdgeB,wm),mix(pA,pB,wm),pow(nv0,.42));}
        else if(cls==2.)diffuseColor.rgb=vec3(.004,.0045,.005);
        else if(cls==4.)diffuseColor.rgb=vec3(.2,.002,.002);
        else if(cls==5.)diffuseColor.rgb=vec3(.7,.72,.75);
        else diffuseColor.rgb=texel;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=cls==1.?fin.y:cls==2.?.03:cls==4.?.12:cls==5.?.2:vM.x/255.;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cls==1.?fin.z:cls==2.||cls==4.||cls==5.?0.:vM.y/255.;')
      // some meshes have winding that disagrees with their normals, so the visible side is taken from the geometry itself
      .replace('#include <normal_fragment_begin>', `float faceDirection=1.;vec3 normal=normalize(vNormal);{vec3 gn=cross(dFdx(vViewPosition),dFdy(vViewPosition));if(dot(gn,vViewPosition)<0.)gn=-gn;if(dot(normal,gn)<0.)normal=-normal;
        vec3 vd=normalize(vViewPosition);float nd=dot(normal,vd);if(nd<.02)normal=normalize(normal+vd*(.02-nd));}vec3 nonPerturbedNormal=normal;vec3 tn=max(abs(dFdx(normal)),abs(dFdy(normal)));turn=min(length(tn)*1.1,.5);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float pxo=max(length(dFdx(vO)),length(dFdy(vO)));if(cls==1.){vec3 q=vO*520.;float fw=pxo*520.;float fd=fin.w*saturate(1.25-fw*.8);
          vec3 q2=vO*190.;float fw2=pxo*190.;float fd2=fin.w*saturate(1.25-fw2*.9)*.5;
          vec3 fl=(h33(floor(q))-.5)*fd*.2+(h33(floor(q2)+7.)-.5)*fd2*.1;normal=normalize(normal+(viewMatrix*vec4(fl,0.)).xyz);}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat=cls==1.?coat:cls==4.?.8:0.;material.clearcoatRoughness=cls==1.?fin.x:.03;material.roughness=max(roughnessFactor,.0525);
        if(cls==1.){material.specularColor=vec3(0.);material.specularColorBlended=diffuseColor.rgb*metalnessFactor;material.specularF90=.12;} // the lacquer is the only white reflection; pigment under it only tints`)
      // every light is analytic, so instead of a mip level the reflected cone is widened by how much the normal turns inside one pixel
      .replace('#include <lights_fragment_maps>', `{
        vec3 wV=inverseTransformDirection(geometryViewDir,viewMatrix),wN=inverseTransformDirection(geometryNormal,viewMatrix),wR=reflect(-wV,wN),cN=inverseTransformDirection(geometryClearcoatNormal,viewMatrix);
        iblIrradiance+=ambient(vW,wN);float r2_=material.roughness*material.roughness,c2=material.clearcoatRoughness*material.clearcoatRoughness;
        radiance+=room(vW,normalize(mix(wR,wN,r2_*.7)),r2_*1.15+turn+.002);
        if(cls==1.||cls==4.)clearcoatRadiance+=room(vW,reflect(-wV,cN),c2*1.15+turn+.006);
      }`)
      .replace('#include <aomap_fragment>', `{
        reflectedLight.indirectDiffuse*=mix(occ,1.,.04);float so=saturate(occ*1.7-.04);so*=mix(so,1.,.4);
        reflectedLight.indirectSpecular*=so;clearcoatSpecularIndirect*=so;
        float front=step(0.,vO.z);
        if(cls==5.)totalEmissiveRadiance+=mix(vec3(.85,.0,.0),vec3(5.6,6.2,6.9),front)*uLamp;
        if(cls==4.){float rib=.5+.5*cos(vO.y*175.);totalEmissiveRadiance+=vec3(.42,.0,.004)*(.12+.88*uLamp)*mix(.3+.9*rib*rib,.75,saturate(pxo*60.));} // ribbed light guide
        if(cls==6.){float lum=dot(texel,vec3(.3,.5,.2));float red=saturate((texel.r-max(texel.g,texel.b)*2.)*6.);
          totalEmissiveRadiance+=vec3(.85,.94,1.)*smoothstep(.17,.6,lum)*6.5*front*uLamp+vec3(.95,.0,.0)*red*uLamp;}
        totalEmissiveRadiance+=vec3(3.)*sweep*saturate(occ*2.);
      }`)
      .replace('#include <opaque_fragment>', `
        if(uPress>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix);float hd=wn.z;float su=saturate(wn.y*.9+abs(wn.x)*.5-abs(hd)*.4);vec3 pc=mix(vec3(.55,.6,.68),vec3(.95,.12,.16),smoothstep(.25,.95,hd));pc=mix(pc,vec3(.08,.28,1.),smoothstep(.45,1.,su)*(1.-smoothstep(.2,.6,hd)));
          float ln=smoothstep(.02,.0,abs(fract(vO.y*9.)-.5)-.47);float pm=smoothstep(-.03,.03,vO.z-(2.9-uPress*5.8));outgoingLight=mix(outgoingLight,pc*(.35+.8*occ)*(.45+.55*saturate(wn.y*.6+.6))+.1*ln,pm*.92)+vec3(1.2,1.6,2.2)*exp(-abs(vO.z-(2.9-uPress*5.8))*22.)*step(uPress,.995);}
        outgoingLight*=uDim;
        #include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uMirror>.5)gl_FragColor=vec4(clamp(gl_FragColor.rgb,0.,20.),clamp(vW.y*.1,0.,1.)+.02);')
  }
  m.customProgramCacheKey = () => 'car'; return m
}
export function glassMaterial(shared) {
  return new T.ShaderMaterial({
    uniforms: { ...U, ...shared }, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 amat;varying float k;varying vec3 vW,vN;void main(){k=floor(amat.w/32.+.001);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying float k;varying vec3 vW,vN;uniform float uFade,uDim;${ENV_GLSL}
      void main(){if(uFade<1.){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n>uFade)discard;}
      vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 tn=max(abs(dFdx(N)),abs(dFdy(N)));float turn=min(length(tn)*1.1,.5);float nv=clamp(dot(N,V),0.,1.),F=.045+.955*pow(1.-nv,5.);
      float tint=k>2.5?.1:.74;gl_FragColor=vec4((room(vW,reflect(-V,N),.004+turn)*F*.9+vec3(.0015,.002,.0025)*tint)*uDim,mix(tint,1.,F));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  })
}

export function paintState(hex, edge, metal, flake, finish) {
  const F = FINISH[finish]; return { col: new T.Color(hex), edge: new T.Color(edge), fin: new T.Vector4(F[0], F[1], metal * F[2], flake * F[3]), coat: F[4] }
}
const far = new Map() // two cars of the same model share one distance mesh
// One physical car: shared uniforms, a far mesh always resident and a near mesh loaded on demand.
export class Car {
  constructor(i, meta) {
    this.i = i; this.meta = meta; const [f, r] = meta.wheels
    this.u = { uAxle: { value: new T.Vector4(f[0], f[1], r[0], r[1]) }, uSpin: { value: new T.Vector2() }, uLayers: { value: BLANK }, uFade: { value: 1 }, uDim: { value: 1 }, uPress: { value: 0 }, uLamp: { value: 1 }, uEnv: { value: 1 },
      pA: { value: new T.Color() }, pB: { value: new T.Color() }, pEdgeA: { value: new T.Color() }, pEdgeB: { value: new T.Color() }, pFinA: { value: new T.Vector4() }, pFinB: { value: new T.Vector4() }, pCoat: { value: new T.Vector2(1, 1) }, pWipe: { value: 9 } }
    this.mat = carMaterial(this.u); this.gmat = glassMaterial(this.u); this.wipe = 1
    this.matOut = carMaterial({ ...this.u, uEnv: { value: 0 }, uDim: { value: 1 }, uSpin: { value: new T.Vector2() } })
    this.group = new T.Group(); this.near = null; this.farMesh = null; this.busy = null
  }
  async loadFar(on) { const k = this.i, g = await (far.get(k) || far.set(k, mesh(`${DIR}${k}/far.json`, on).then(u => geometry(decode(u))).catch(e => { far.delete(k); throw e })).get(k)); this.farMesh = new T.Mesh(g, this.mat); this.farMesh.layers.enable(1); this.group.add(this.farMesh) }
  loadNear() {
    return this.busy ||= (async () => {
      const d = decode(await mesh(`${DIR}${this.i}/near.json`)); const tex = d.h.layers ? await layers(`${DIR}${this.i}/tex.webp`, d.h.layers) : null
      if (this.drop) { this.drop = false; this.busy = null; tex?.dispose(); return }
      const g = geometry(d); g.addGroup(0, d.h.opaque, 0); g.addGroup(d.h.opaque, d.h.ni - d.h.opaque, 1)
      if (tex) this.u.uLayers.value = tex; this.tex = tex
      this.near = new T.Mesh(g, [this.mat, this.gmat]); this.near.renderOrder = 2; this.near.visible = false; this.group.add(this.near); this.onnear?.()
    })()
  }
  // the same geometry standing somewhere else
  copy(mat = this.mat) { const m = new T.Mesh(this.farMesh.geometry, mat); m.layers.enable(1); return m }
  copyNear() { const m = new T.Mesh(this.near.geometry, [this.mat, this.gmat]); m.renderOrder = 2; return m }
  freeNear() { if (!this.near) { if (this.busy) this.drop = true; return } this.near.removeFromParent(); this.near.geometry.dispose(); this.tex?.dispose(); this.u.uLayers.value = BLANK; this.near = this.tex = this.busy = null; this.detail(false) }
  // near mesh for the main view; the mirror pass always uses the far mesh (layer 1)
  detail(on) { const n = on && this.near; if (this.near) this.near.visible = !!n; if (!this.farMesh) return; n ? this.farMesh.layers.set(1) : (this.farMesh.layers.set(0), this.farMesh.layers.enable(1)) }
  paint(s, now) { const u = this.u; u.pA.value.copy(u.pB.value); u.pEdgeA.value.copy(u.pEdgeB.value); u.pFinA.value.copy(u.pFinB.value); u.pCoat.value.x = u.pCoat.value.y; u.pB.value.copy(s.col); u.pEdgeB.value.copy(s.edge); u.pFinB.value.copy(s.fin); u.pCoat.value.y = s.coat; this.wipe = now ? 1 : 0; u.pWipe.value = now ? 9 : -3.2 }
  tick(dt) { if (this.wipe >= 1) return false; this.wipe = Math.min(1, this.wipe + dt / 1.1); const e = this.wipe * this.wipe * (3 - 2 * this.wipe); this.u.pWipe.value = this.wipe >= 1 ? 9 : -3.2 + 6.8 * e; return true }
}
