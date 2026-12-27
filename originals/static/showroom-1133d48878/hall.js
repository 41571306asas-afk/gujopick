// The 3D hall as a part of the site: give it a sign and up to seven cars, and it builds itself around them. Can be rebuilt at any time.
import { U, HALL as H, bayZ, baySide, setBays } from './env.js'
import { Car, paintState, DIR } from './car.js'
import { Mirror, makeHall, shadowDecal, beam } from './world.js'
import { modelOf, PAINTS } from './schema.js'
const T = globalThis.THREE, { MathUtils: M } = T, rad = Math.PI / 180, touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const sm = (a, b, x) => { x = M.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, ease = x => x * x * x * (x * (x * 6 - 15) + 10), damp = (k, dt) => 1 - Math.exp(-k * dt)
export const VIEWS = [['사선', 38, 5], ['정면', 0, 5], ['측면', 90, 3], ['후면', 180, 7], ['위', 90, 78]]

export class Showroom {
  // section: the tall scrolling block, pin: its sticky screen. on.frame(s, walk) runs with every drawn frame.
  constructor(canvas, section, pin, on) {
    this.c = canvas; this.section = section; this.pin = pin; this.on = on; this.N = 0; this.cars = []; this.items = []; this.st = { s: 0, ss: 0, walk: false, wk: 0, i: 0, dirty: 3, still: 0, slide: null, frames: [], ready: false }; this.orbit = { yaw: 38, pitch: 5, zoom: 1, zt: 1, vy: 0, vp: 0, to: null }
    const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08; gl.autoClear = false; gl.info.autoReset = false
    this.cam = new T.PerspectiveCamera(36, 1, .1, 260); this.mirror = new Mirror(gl); this.Q = { max: Math.min(devicePixelRatio || 1, touch ? 2 : 1.75), mir: touch ? .42 : .55, taps: touch ? 9 : 15, samples: touch ? 0 : 2 }; this.Q.dpr = this.Q.max
    this.q1 = new T.Quaternion(); this.q2 = new T.Quaternion(); this.m = new T.Matrix4(); this.a = new T.Vector3(); this.b = new T.Vector3(); this.up = new T.Vector3(0, 1, 0); this.col = new T.Color(); this.tex = new T.TextureLoader(); this.job = 0; this.active = true
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.st.ready = false; on.lost?.() }); this.#pointer(); this.prev = 0; if (!globalThis.__manual) requestAnimationFrame(t => this.#loop(t))
  }
  get end() { return this.N + 2.2 }
  get nearest() { return modelOf(this.items[this.st.i]?.show.model)?.near || .5 }
  toY(s) { const r = this.section.getBoundingClientRect(); return scrollY + r.top + s / this.end * (r.height - this.HH) }

  // items: [{ id, wall text, show: { model, paint, finish, wall } }]
  async build(items, sign, prog) {
    const job = ++this.job, old = this.hall, oldCars = this.cars; this.st.ready = false; if (this.st.walk) this.leave()
    this.N = items.length; this.items = items; setBays(this.N); let got = 0; const seen = new Set(), want = items.reduce((n, it) => { const d = modelOf(it.show.model).dir; return !d || seen.has(d) ? n : (seen.add(d), n + 5e5) }, 0), tick = n => { got += n; prog?.(Math.min(1, got / want)) }
    const hall = makeHall(items.map(i => i.show.name || i.model), sign || 'SHOWROOM'), cars = []
    await Promise.all(items.map(async (it, i) => {
      const what = modelOf(it.show.model); if (what.photo) return this.#hang(hall.bays[i], it, i, cars)
      const dir = modelOf(it.show.model).dir, meta = await fetch(`${DIR}${dir}/meta.json`).then(r => r.json()), car = cars[i] = new Car(dir, meta), p = PAINTS[it.show.paint] || PAINTS[0], dark = what.cover && p[1] === '#121215', s = paintState(dark ? '#3c3e45' : p[1], dark ? '#2a2b31' : p[2], p[3], p[4], what.cover ? 'cloth' : it.show.finish || 'gloss'); car.cover = !!what.cover; car.paint(s, true); car.paint(s, true)
      const [tex] = await Promise.all([this.#shadow(dir), car.loadFar(tick)]), [hx, hz] = meta.shadow; car.cover = what.cover; hall.bays[i].slot.add(car.group, shadowDecal(tex, hx, hz)); if (what.cover) hall.bays[i].slot.scale.setScalar(.88); else hall.bays[i].slot.add(beam())
      const ob = beam(); ob.material.uniforms.k.value = .16; hall.outside[i].add(car.copy(car.matOut), shadowDecal(tex, hx, hz)); what.cover ? hall.outside[i].scale.setScalar(.84) : hall.outside[i].add(ob); hall.bays[i].u.uCol.value.set(it.show.wall)
      if (/^#f2f3f5$/i.test(it.show.wall)) hall.bays[i].u.uInk.value.setScalar(.015)
    }))
    if (job !== this.job) return false
    for (let i = 0; i < 7; i++) U.uWall.value[i].set(0, 0, 0, 0)
    this.hall = hall; this.cars = cars; oldCars.forEach(c => c.freeNear()); const keep = new Set(cars.map(c => c.farMesh?.geometry)); old?.scene.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); for (const m of [o.material].flat()) { for (const u of Object.values(m?.uniforms || {})) if (u.value?.isCanvasTexture) u.value.dispose(); m?.dispose?.() } })
    this.layout(); await this.gl.compileAsync?.(hall.scene, this.cam); if (job !== this.job) return false; this.st.ready = true; this.st.wk = 0; this.scrolled(); this.st.ss = this.st.s; this.st.dirty = 5; return true
  }
  // a bay without a car: the listing's photo, large, on the turning wall
  async #hang(bay, it, i, cars) {
    const no = () => {}; cars[i] = { photo: true, near: null, farMesh: null, detail: no, freeNear: no, loadNear: async () => {}, u: { uEnv: {} }, meta: { size: [2, 1.5, 4.6] } }
    const im = await new Promise(ok => { const m = new Image(); m.crossOrigin = 'anonymous'; m.onload = () => ok(m); m.onerror = () => ok(null); m.src = it.photo }), u = bay.mesh.material.uniforms; bay.photo = true; bay.u.uCol.value.set(it.show.wall); if (!im) return
    // cropped to 3:2 like the frame
    const c = document.createElement('canvas'), x = c.getContext('2d'), W = 1200, H2 = 800, k = Math.max(W / im.width, H2 / im.height); c.width = W; c.height = H2; x.drawImage(im, (W - im.width * k) / 2, (H2 - im.height * k) / 2, im.width * k, im.height * k)
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; u.tP.value = t; u.uPhoto.value = 1; u.uName = bay.name = { value: new T.Vector2(6, .26) }
    const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = o.height = 1; y.drawImage(c, 0, 0, 1, 1); const [r, g, b] = y.getImageData(0, 0, 1, 1).data; bay.glow = new T.Color(`rgb(${r},${g},${b})`)
  }
  #shadow(dir) { this.shadows ||= new Map(); if (!this.shadows.has(dir)) this.shadows.set(dir, this.tex.loadAsync(`${DIR}${dir}/shadow.png`).catch(e => { this.shadows.delete(dir); throw e })); return this.shadows.get(dir) }
  layout() {
    this.W = innerWidth; this.HH = this.pin.offsetHeight || innerHeight; this.port = innerWidth / innerHeight <= .85 ? 1 : 0; this.gl.setPixelRatio(this.Q.dpr); this.gl.setSize(innerWidth, innerHeight, false); const k = this.Q.dpr * this.Q.mir; this.mirror.size(Math.max(256, this.W * k | 0), Math.max(256, this.HH * k | 0), this.Q.samples)
    if (this.hall) { this.hall.bays.forEach((b, i) => { b.slot.rotation.y = -baySide(i) * (this.port ? .8 : .49) }); this.hall.NAME.value.x = this.port ? .42 : .335; for (const b of this.hall.bays) if (b.name) b.name.value.x = this.port ? .69 : 6 } this.st.dirty = 3; this.scrolled()
  }
  scrolled() { const st = this.st; if (st.walk) return; const r = this.section.getBoundingClientRect(); this.seen = r.bottom > 0 && r.top < innerHeight; st.s = M.clamp(-r.top / Math.max(1, r.height - this.HH), 0, 1) * this.end; st.dirty = Math.max(st.dirty, 2) }

  // ---------- camera ----------
  #bay(i) { const s = baySide(i), z = bayZ(i), x = s * H.carX; if (this.hall.bays[i].photo) return this.port ? { p: [-s * 6.6, 1.5, z + .35], l: [s * H.wallX, 2.75, z], f: 62, ox: 0, oy: .1 } : { p: [-s * 5.6, 1.5, z + 1.5], l: [s * H.wallX, 2.7, z], f: 2 * Math.atan(Math.tan(19 * rad) * Math.max(1, 1.8 / (this.W / this.HH))) / rad, ox: -s * .17, oy: 0 }
    return this.port ? { p: [-s * 6.1, 1.45, z + .5], l: [x, 1.95, z + .12], f: 62, ox: 0, oy: .1 } : { p: [-s * 5.6, 1.35, z + 2.6], l: [x, 1.78, z - .1], f: 2 * Math.atan(Math.tan(18 * rad) * Math.max(1, 1.8 / (this.W / this.HH))) / rad, ox: -s * .17, oy: 0 } }
  #path(s) {
    const port = this.port, N = this.N, e = H.end, K = [[0, port ? { p: [0, 1.75, 34], l: [0, 4.3, 0], f: 58, ox: 0, oy: 0 } : { p: [0, 1.75, 35], l: [0, 4.4, 0], f: 35, ox: 0, oy: .085 }], [1, port ? { p: [0, 4.3, 12], l: [0, 3.6, -14], f: 62, ox: 0, oy: 0 } : { p: [0, 1.75, 15], l: [0, 3.5, -14], f: 40, ox: 0, oy: 0 }], ...(port ? [[1.32, { p: [0, 3.6, 2.5], l: [0, 2.8, -24], f: 63, ox: 0, oy: 0 }]] : []), [1.6, { p: [0, 1.75, -4], l: [0, 2.3, -30], f: port ? 63 : 44, ox: 0, oy: 0 }]]
    for (let i = 0; i < N; i++) K.push([2 + i, this.#bay(i)]); K.push([N + 1.75, { p: [0, 1.8, e + 14], l: [0, 3.8, e], f: port ? 58 : 44, ox: 0, oy: 0 }], [N + 2.2, { p: [0, 2.6, e + 6.5], l: [0, 3.8, e], f: port ? 58 : 44, ox: 0, oy: 0 }])
    let j = 0; while (j < K.length - 2 && s > K[j + 1][0]) j++; const [a, A] = K[j], [b, B] = K[j + 1]; let t = M.clamp((s - a) / (b - a), 0, 1); t = a >= 2 && b <= N + 1 ? ease(M.clamp((t - .28) / .44, 0, 1)) : a >= 1.6 && b === 2 ? sm(0, .8, t) : a >= N + 1 ? sm(.2, 1, t) : t
    const L = (x, y) => x + (y - x) * t, v = (x, y) => x.map((q, i) => L(q, y[i])), P = v(A.p, B.p); let l = v(A.l, B.l)
    if (a >= 1.6) { const dir = o => { const x = o.l[0] - o.p[0], y = o.l[1] - o.p[1], z = o.l[2] - o.p[2], h = Math.hypot(x, z); return [Math.atan2(x, -z), y / h] }, [ya, ea] = dir(A), [yb, eb] = dir(B), y = L(ya, yb), q = L(ea, eb); l = [P[0] + Math.sin(y) * 10, P[1] + q * 10, P[2] - Math.cos(y) * 10] }
    return { p: P, l, f: L(A.f, B.f), ox: L(A.ox, B.ox), oy: L(A.oy, B.oy) }
  }
  #around() {
    const { port, orbit: o } = this, i = this.st.i, s = baySide(i), cx = s * H.carX, cz = bayZ(i), a = this.hall.bays[i].slot.rotation.y + (s > 0 ? -1 : 1) * o.yaw * rad, e = o.pitch * rad, k = this.hall.bays[i].slot.scale.x, size = this.cars[i].meta.size, big = size[2] * k / 4.6 * (this.cars[i].cover && port ? 1.14 : 1), hgt = size[1] * k
    let f = port ? 60 : 31, r = (port ? 8.4 : 7.9) * big * o.zoom; const dx = Math.sin(a) * Math.cos(e), dz = Math.cos(a) * Math.cos(e), want = r, lx = dx > 0 ? (H.wallX - .35 - cx) / Math.max(dx, .01) : (.35 - H.wallX - cx) / Math.min(dx, -.01); r = Math.min(r, lx, (H.ridge + .5 - hgt * .43) / Math.max(Math.sin(e), .01)); f = 2 * Math.atan(Math.tan(f * rad / 2) * want / r) / rad
    return { p: [cx + dx * r, Math.max(.22, hgt * .43 + Math.sin(e) * r), cz + dz * r], l: [cx, hgt * .43, cz], f: Math.min(f, 82), ox: 0, oy: port ? .02 : 0 }
  }
  #aim(o, q) { this.a.set(...o.p); this.b.set(...o.l); return q.setFromRotationMatrix(this.m.lookAt(this.a, this.b, this.up)) }
  #set(A, B, k) {
    const L = (a, b) => a + (b - a) * k, c = this.cam; this.#aim(A, this.q1); c.position.set(...A.p); let { f, ox, oy } = A; if (B && k > 0) { this.#aim(B, this.q2); this.q1.slerp(this.q2, k); c.position.lerp(this.a.set(...B.p), k); f = L(f, B.f); ox = L(ox, B.ox); oy = L(oy, B.oy) }
    c.quaternion.copy(this.q1); c.fov = f; c.aspect = this.W / this.HH; ox || oy ? c.setViewOffset(this.W, this.HH, ox * this.W, oy * this.HH, this.W, this.HH) : c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(true)
  }

  // ---------- frame ----------
  frame(dt) {
    const { st, hall, orbit: b, N, cam, port } = this; if (!st.ready || !(this.seen || st.walk)) return false; let busy = false
    const s0 = st.ss; st.ss += (st.s - st.ss) * damp(calm ? 60 : 7, dt); if (Math.abs(st.s - st.ss) < .0004) st.ss = st.s; if (st.ss !== s0) busy = true; const s = st.ss, w0 = st.wk; st.wk = M.clamp(st.wk + (st.walk ? 1 : -1) * dt / 1.05, 0, 1); if (st.wk !== w0) busy = true
    if (st.walk || st.wk > 0) {
      if (b.to) { b.yaw += (b.to[0] - b.yaw) * damp(4.2, dt); b.pitch += (b.to[1] - b.pitch) * damp(4.2, dt); busy = true; if (Math.abs(b.to[0] - b.yaw) + Math.abs(b.to[1] - b.pitch) < .05) { [b.yaw, b.pitch] = b.to; b.to = null } }
      else if (!this.drag) { b.yaw += b.vy * dt; b.pitch += b.vp * dt; const d = Math.exp(-dt * 2.7); b.vy *= d; b.vp *= d; if (Math.abs(b.vy) < .06) b.vy = 0; if (Math.abs(b.vp) < .06) b.vp = 0; if (b.vy || b.vp) busy = true } else busy = true
      if (b.pitch > 80 || b.pitch < 1) { b.pitch = M.clamp(b.pitch, 1, 80); b.vp = 0 } const z = b.zoom; b.zoom += (b.zt - b.zoom) * damp(9, dt); if (Math.abs(b.zoom - z) > 1e-4) busy = true
    }
    const k = ease(st.wk); this.#set(this.#path(s), st.wk > 0 ? this.#around() : null, k)
    const low = cam.position.y < 5; for (const m of hall.over) m.visible = low; const g = M.clamp((s - .12) / .78, 0, 1); U.uGate.value = g; hall.burst.visible = g > .02 && g < .73; hall.shutter.visible = cam.position.z > -2
    for (let i = 0; i < N; i++) {
      const bay = hall.bays[i], u = bay.u, near = Math.abs(s - 2 - i) < .75 || (st.walk && st.i === i) || (s > 1.45 && s < 2), o0 = u.uOpen.value; u.uOpen.value += M.clamp((near ? 1 : 0) - o0, -dt / 1.5, dt / 1.5); if (u.uOpen.value !== o0) busy = true; const c = u.uCol.value; const g = bay.glow || c; U.uWall.value[i].set(g.r, g.g, g.b, u.uOpen.value)
      const car = this.cars[i], z = bayZ(i), dist = Math.abs(cam.position.z - z); bay.slot.visible = s > .35 && cam.position.z > z - 9 && (dist < 46 || s < 2); car.detail(dist < 13 && s > 1.3); car.u.uEnv.value = 1
      const og = hall.outside[i]; og.visible = cam.position.z > .5; const O = this.cars.filter(c => !c.photo).length, n = this.cars.slice(0, i).filter(c => !c.photo).length, half = O >> 1, gap = Math.min(3.4, 15.7 / O)
      if (port) { og.position.set((n - (O - 1) / 2) * gap, 0, 2.7); og.rotation.y = ((O - 1) / 2 - n) * .035 } else { og.position.set(n < half ? -7 - (half - 1 - n) * 4 : 6.4 + (n - half) * (O > 5 ? 3 : 3.8), 0, 4.6); og.rotation.y = n < half ? .5 : -.5 }
    }
    hall.endU.k.value = sm(N + .6, N + 1.5, s); const hole = hall.frames.material.uniforms.uHole.value; st.wk > 0 ? hole.set(cam.position.x, cam.position.z, 4.4 * k) : (hole.z = 0)
    const at = st.walk ? st.i : Math.round(s - 2); this.cars.forEach((c, i) => { const d = Math.abs(i - at); if (s > .5 && d <= (st.still > 20 ? 1 : 0) && !c.near) { c.onnear ||= () => { st.dirty = 3 }; c.loadNear().catch(() => { c.busy = null }) } else if (d > (touch ? 1 : 2) && c.near) c.freeNear() })
    this.on.frame?.(s, st.wk); if (busy) st.dirty = Math.max(st.dirty, 1); st.busy = busy; if (!busy && st.dirty <= 0) return false; st.dirty--
    const gl = this.gl, r = this.pin.getBoundingClientRect(), y0 = Math.max(0, r.top), y1 = Math.min(innerHeight, r.bottom); if (y1 - y0 < 1) return false
    U.uEnv.value = 1; U.uLamp.value = 1; gl.info.reset(); this.mirror.render(hall.scene, cam, hall.fl.u, this.Q.taps); gl.setViewport(0, innerHeight - r.bottom, this.W, this.HH); gl.setScissor(0, innerHeight - y1, this.W, y1 - y0); gl.setScissorTest(true); gl.setClearColor(0x05070b, 1); gl.clear(); gl.render(hall.scene, cam); gl.setScissorTest(false); return true
  }
  #loop(t) {
    requestAnimationFrame(t => this.#loop(t)); const ms = t - this.prev; this.prev = t; if (document.hidden || !this.active) return; const st = this.st, was = st.busy, d = this.frame(Math.min(ms / 1000, .05)); st.still = st.busy ? 0 : st.still + 1; if (st.still === 21) st.dirty = 1
    if (d && was && st.busy && ms < 300) { const f = st.frames; f.push(ms); if (f.length >= 60) { const md = [...f].sort((x, y) => x - y)[30]; this.fps = 1000 / md; f.length = 0; const q = md > 21 ? Math.max(.75, this.Q.dpr * .86) : md < 12 ? Math.min(this.Q.max, this.Q.dpr * 1.1) : this.Q.dpr; if (Math.abs(q - this.Q.dpr) > .03) { this.Q.dpr = q; this.layout() } } } else if (!st.busy) st.frames.length = 0
  }

  // ---------- walking round one car ----------
  enter(i) { const st = this.st; if (!st.ready || i < 0 || i >= this.N || this.cars[i].photo) return false; st.i = i; Object.assign(this.orbit, { yaw: 38, pitch: 5, zoom: 1, zt: 1, vy: 0, vp: 0, to: null }); st.walk = true; st.s = st.ss = 2 + i; st.dirty = 3; return true }
  leave() { if (!this.st.walk) return; this.st.walk = false; this.st.dirty = 3; this.scrolled() }
  // the page went to another screen: finish the walk back at once, nobody sees it and the loop is about to stop
  rest(on) { this.active = on; if (!on) this.st.wk = this.st.walk ? 1 : 0; else this.st.dirty = 3 }
  view(i) { const [, y, p] = VIEWS[i], b = this.orbit, d = M.euclideanModulo(y - b.yaw + 180, 360) - 180; b.vy = b.vp = 0; b.zt = 1; b.to = [b.yaw + d, p]; this.st.dirty = 2 }
  #pointer() {
    const c = this.c, P = new Map(), b = this.orbit; let last = 0, pinch = 0; const gap = () => { const [p, q] = [...P.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]) }
    c.addEventListener('pointerdown', e => { if (!this.st.walk) return; P.set(e.pointerId, [e.clientX, e.clientY]); this.drag = true; b.vy = b.vp = 0; b.to = null; last = e.timeStamp; if (P.size === 2) pinch = gap(); try { c.setPointerCapture(e.pointerId) } catch {} this.on.touch?.() })
    c.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (P.size > 1) { const g = gap(); if (pinch) b.zt = M.clamp(b.zt * pinch / g, this.nearest, 1.25); pinch = g; this.st.dirty = 2; return }
      const dt = Math.max(.004, (e.timeStamp - last) / 1000), k = 210 / M.clamp(this.W * (this.port ? 1 : .7), 320, 1000), y = dx * k * (baySide(this.st.i) > 0 ? 1 : -1), p = dy * k * .6, m = damp(22, dt); last = e.timeStamp; b.yaw += y; b.pitch += p; b.vy += (y / dt - b.vy) * m; b.vp += (p / dt - b.vp) * m; this.st.dirty = 2 })
    const up = e => { P.delete(e.pointerId); pinch = 0; if (!P.size && this.drag) { this.drag = false; b.vy = M.clamp(b.vy, -300, 300); b.vp = M.clamp(b.vp, -120, 120); if (e.timeStamp - last > 90) b.vy = b.vp = 0; this.st.dirty = 2 } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    c.addEventListener('wheel', e => { if (!this.st.walk) return; e.preventDefault(); b.zt = M.clamp(b.zt * Math.exp(e.deltaY * .0011), this.nearest, 1.25); this.st.dirty = 2 }, { passive: false })
  }
}
