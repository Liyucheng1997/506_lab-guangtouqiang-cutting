// 獾小炮：地道里钻来钻去的迫击炮手（原创角色）
import * as THREE from 'three'
import { Sculpt } from '../gfx/sdf.js'
import { Rig } from '../gfx/rig.js'
import { stdMat } from '../gfx/materials.js'
import { mesh, grp, rbox, cyl, tube, eye } from './parts.js'
import { damp, lerp, smooth } from '../core/util.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o))
export function makePinecone(s = 1) {
  const g = grp(), core = stdMat({ color: '#5a3418', pattern: 'leather' }), sc = new THREE.SphereGeometry(.02, 8, 6); sc.scale(1, .45, 1.2); const n = 74, im = new THREE.InstancedMesh(sc, stdMat({ color: '#a4672f', rough: .7 }), n), o = new THREE.Object3D()
  for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996, r = Math.sin(Math.PI * Math.pow(t * .94 + .05, .75)) * .058; o.position.set(Math.cos(a) * r, .085 - t * .17, Math.sin(a) * r); o.rotation.set(0, -a + Math.PI / 2, 0); o.rotateX(-.55 + t * .3); o.scale.setScalar(.7 + .5 * Math.sin(Math.PI * t)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color().setHSL(.07, .55, .5 + (i % 5) * .05)) } im.castShadow = true
  g.add(mesh(new THREE.SphereGeometry(.05, 14, 10), core, null, null, [1, 1.6, 1]), im); g.scale.setScalar(s); return g
}
export function buildBadger() {
  const rig = new Rig({
    hips: [null, [0, .30, 0]], chest: ['hips', [0, .52, .0]], head: ['chest', [0, .78, .04]], jaw: ['head', [0, .80, .12]], tail: ['hips', [0, .26, -.2]],
    armU_L: ['chest', [.21, .67, 0]], armL_L: ['armU_L', [.31, .50, .0]], hand_L: ['armL_L', [.36, .33, .04]], armU_R: ['chest', [-.21, .67, 0]], armL_R: ['armU_R', [-.31, .50, .0]], hand_R: ['armL_R', [-.36, .33, .04]],
    legU_L: ['hips', [.125, .27, 0]], legL_L: ['legU_L', [.14, .15, .02]], foot_L: ['legL_L', [.145, .05, 0]], legU_R: ['hips', [-.125, .27, 0]], legL_R: ['legU_R', [-.14, .15, .02]], foot_R: ['legL_R', [-.145, .05, 0]]
  })
  const G1 = '#77736e', DK = '#262326', WH = '#efe9de'
  const body = new Sculpt(rig, { voxel: .0135, k: .08, color: G1, fur: 1, soft: .05 })
  body.ball('hips', [0, .34, 0], [.255, .19, .225]).ball('chest', [0, .55, -.005], [.235, .2, .19], { k: .12 }).ball('chest', [0, .68, .0], [.17, .11, .14])
  body.ball('hips', [0, .42, .2], [.14, .22, .1], { op: 'paint', color: '#4a4547', ck: .035, fur: .8 })
  body.mirror((s, L) => { body.cap('armU_' + L, [s * .2, .67, 0], [s * .31, .50, 0], .092, .076, { color: '#4b474a', ck: .04 }).cap('armL_' + L, [s * .31, .5, 0], [s * .355, .345, .035], .078, .064, { color: DK, ck: .04 }).cap('legU_' + L, [s * .125, .27, 0], [s * .14, .15, .02], .115, .09, { color: '#3a3638', ck: .03 }).cap('legL_' + L, [s * .14, .15, .02], [s * .145, .07, .0], .09, .075, { color: DK }) })
  body.path('tail', [[0, .27, -.19], [0, .27, -.31]], [.07, .035], { color: '#d8d0c2' })
  const VEST = (x, y, z) => Math.max(y - .72 + Math.abs(x) * .1, .39 - y, z > 0 ? .055 + (.72 - y) * .12 - Math.abs(x) : -1, .078 - Math.hypot(Math.abs(x) - .275, (y - .6) * .85))
  body._push('chest', [0, 0, 0], 2, (x, y, z) => VEST(x, y, z) + .012, { op: 'paint', color: '#4a4547', ck: .008, fur: 0 })
  const paws = new Sculpt(rig, { voxel: .0085, k: .022, color: '#2b2628' }); paws.mirror((s, L) => {
    const h = 'hand_' + L, X = s * .368; paws.ball(h, [X, .30, .048], [.05, .058, .05]); for (let i = 0; i < 4; i++) { const z = .012 + i * .025; paws.cap(h, [X + s * .008, .27, z], [X + s * .004, .238, z + .004], .017, .016, { k: .01 }).cap(h, [X + s * .004, .236, z + .004], [X - s * .012, .196, z + .012], .0105, .003, { k: .003, color: '#d9cdb2' }) }
    const f = 'foot_' + L, x = s * .145; paws.ball(f, [x, .045, .04], [.075, .045, .115]); for (let i = -1; i < 2; i++) paws.ball(f, [x + i * .042, .036, .135], [.024, .028, .03]).cap(f, [x + i * .044, .034, .155], [x + i * .048, .012, .192], .011, .003, { k: .003, color: '#d9cdb2' })
  })
  const head = new Sculpt(rig, { voxel: .0095, k: .05, color: WH, fur: 1 })
  head.ball('head', [0, .915, .02], [.195, .165, .175]).ball('head', [0, .865, .05], [.2, .11, .14], { k: .06 }).cap('head', [0, .88, .12], [0, .85, .255], .098, .058, { k: .06, fur: .5 }); head.mirror(s => { head.ball('head', [s * .165, 1.035, -.02], [.048, .052, .03], { k: .02, color: DK }).ball('head', [s * .172, 1.055, -.008], [.028, .03, .02], { op: 'paint', color: WH, ck: .008, fur: .7 }) })
  head.mirror(s => { head._push('head', [0, .9, 0], .4, (x, y, z) => { const c = .092 + .0 * z - smooth(.12, .28, z) * .05 + smooth(0, .16, y) * .02, w = .036 - .014 * smooth(.08, .26, z); return Math.max(Math.abs(x - s * c) - w, .02 - (y + .1 + z * -.06), -y - .06) }, { op: 'paint', color: DK, ck: .01, fur: undefined }); head.ball('head', [s * .085, .925, .19], [.042, .043, .035], { op: 'sub', k: .015 }) })
  head.ball('head', [0, .93, -.2], [.2, .2, .13], { op: 'paint', color: G1, ck: .04, fur: 1 })
  const jaw = new Sculpt(rig, { voxel: .009, k: .02, color: WH, fur: .5 }); jaw.cap('jaw', [0, .80, .1], [0, .795, .215], .06, .04)
  const nose = new Sculpt(rig, { voxel: .007, k: .02, color: '#1c1718' }); nose.ball('head', [0, .872, .308], [.04, .03, .026]); nose.mirror(s => nose.ball('head', [s * .02, .864, .33], [.009, .008, .012], { op: 'sub', k: .006 }))
  const vest = new Sculpt(rig, { voxel: .010, color: '#d9772b' }); vest.shell(body, 'chest', [0, .55, 0], [.3, .24, .27], .017, .009, VEST)
  const all = [body, paws, head, nose, jaw, vest], vc = (p, r = .9, o = {}) => stdMat({ vc: true, pattern: p, rough: r, ...o }), add = (s, m) => { const g = s.build({ occluders: all.filter(a => a !== s) }); rig.skin(g, m); return g }
  rig.fur(add(body, vc('none')), { len: .03, dens: 90, comb: [0, -1.1, -.2], shells: 15 }); add(paws, vc('leather', .6)); rig.fur(add(head, vc('none')), { len: .026, dens: 100, comb: [0, -.35, -1.2], shells: 15 }); rig.fur(add(jaw, vc('none')), { len: .024, dens: 100, comb: [0, -.4, -1], shells: 9 }); add(nose, stdMat({ vc: true, rough: .25, clear: .8 })); add(vest, vc('canvas', .85, { side: THREE.DoubleSide }))
  const eyes = [1, -1].map(s => { const e = eye(.036, { iris: '#4a2a14', iris2: '#a0622a', pupil: .17, size: .36, lid: '#2a2628' }); e.rotation.y = s * .22; rig.attach('head', e, [s * .084, .925, .163]); return e })
  // 护目镜、弹药带
  const brass = stdMat({ color: '#c99a45', metal: .9, rough: .3, pattern: 'metal' }), lth = stdMat({ color: '#5a331c', pattern: 'leather', rough: .6 }), gog = grp(); for (const s of [1, -1]) gog.add(mesh(cyl(.058, .066, .045, 24), lth, [s * .072, 0, 0], [Math.PI / 2, 0, s * -.25]), mesh(new THREE.TorusGeometry(.056, .010, 10, 28), brass, [s * .075, 0, .024], [0, s * .25, 0]), mesh(new THREE.SphereGeometry(.054, 20, 10, 0, 7, 0, 1.2), new THREE.MeshPhysicalMaterial({ color: '#f3a23a', roughness: .06, metalness: .2, clearcoat: 1, envMapIntensity: 1.6 }), [s * .073, 0, .004], [Math.PI / 2, 0, 0], [1, .55, 1])); gog.add(mesh(rbox(.04, .02, .02, .006), brass, [0, 0, .02])); rig.attach('head', gog, [0, 1.035, .125], [-.62, 0, 0])
  const strap = mesh(new THREE.TorusGeometry(.192, .014, 8, 40), lth, null, null, [1.0, 1, 1]); strap.scale.set(1, .92, 1.6); rig.attach('head', strap, [0, .985, .0], [Math.PI / 2 - .33, 0, 0])
  for (let i = 0; i < 5; i++) { const u = i / 4, x = lerp(.13, -.15, u), y = lerp(.69, .44, u); rig.attach('chest', makePinecone(.52), [x, y, .215 + .035 * Math.sin(u * 3)], [.2, 0, -.7]) } rig.attach('chest', mesh(tube([[.19, .74, .02], [.13, .69, .195], [0, .56, .245], [-.15, .44, .225], [-.24, .38, .06]], .017, 24, 8), lth), [0, 0, 0]).position.sub(V(0, 0, 0))
  // 木筒迫击炮
  const bark = stdMat({ color: '#7a4f2c', pattern: 'wood', rough: .85 }), mort = grp(), prof = [[.09, 0], [.115, .03], [.108, .2], [.112, .42], [.125, .47], [.122, .49], [.092, .49], [.088, .1], [0, .09]].map(a => new THREE.Vector2(...a)); mort.add(mesh(new THREE.LatheGeometry(prof, 28), bark)); for (const y of [.09, .27, .41]) mort.add(mesh(new THREE.TorusGeometry(.114, .012, 8, 30), brass, [0, y, 0], [Math.PI / 2, 0, 0])); const stub = mesh(cyl(.022, .03, .1, 10), bark, [.13, .3, 0], [0, 0, -1]); mort.add(stub, mesh(new THREE.SphereGeometry(.03, 12, 8), stdMat({ color: '#7da343' }), [.175, .335, 0], null, [1.4, .4, 1])); mort.muzzle = new THREE.Object3D(); mort.muzzle.position.y = .52; mort.add(mort.muzzle); rig.group.add(mort)
  return new Badger(rig, { eyes, mort })
}
class Badger {
  constructor(rig, o) { this.rig = rig; Object.assign(this, o); this.group = rig.group; this.t = Math.random() * 9; this.state = 'idle'; this.p = {}; this.kick = 0; this.blink = 1; this.headYaw = 0; this.sq = 1; this.phase = 0 }
  play(s) { this.state = s }
  fire() { this.kick = 1 }
  update(dt, st = {}) {
    const B = this.rig.b, p = this.p, s = this.state; this.t += dt; const t = this.t; this.kick = damp(this.kick, 0, 7, dt); const sp = st.speed || 0; this.phase += dt * (sp > .2 ? 12 : 0); const S = Math.sin(this.phase), w = sp > .2 ? 1 : 0
    const T = { hy: Math.sin(t * 2.2) * .005, lean: .06, hp: 0, hyaw: this.headYaw + Math.sin(t * .7) * .2, hz: 0, mx: .0, my: .02, mz: .36, mr: .42, aL: [.12, .42, .33], aR: [-.12, .42, .33], open: 1, tilt: .3, jaw: .1, low: .2 }
    if (s === 'load') Object.assign(T, { lean: -.05, aL: [.1, .75 + Math.sin(t * 9) * .02, .42], aR: [-.15, .3, .3], hp: .15, jaw: .3 })
    if (s === 'fire') Object.assign(T, { lean: .28, hy: -.05, aL: [.2, .95, .1], aR: [-.2, .95, .1], hp: .35, open: .15, jaw: .5, tilt: -.2 })
    if (s === 'stun') Object.assign(T, { lean: -.35, hy: -.16, hz: Math.sin(t * 5) * .3, hp: Math.cos(t * 5) * .15, aL: [.48, .2, .1], aR: [-.48, .2, .1], open: .4, tilt: -.4, jaw: .5, mr: 1.5, mx: .5, my: .1 })
    if (s === 'laugh') Object.assign(T, { lean: -.18 + Math.sin(t * 17) * .06, hp: -.25, aL: [.2, .42, .3], aR: [-.2, .42, .3], open: .3, low: .7, jaw: .7, tilt: -.1 })
    if (s === 'sit') Object.assign(T, { hyaw: Math.sin(t * .7) * .5, aL: [.12, .5, .34], aR: [-.12, .5, .34], open: .8, low: .6, tilt: 0, jaw: .15 + .15 * Math.sin(t * 6), mx: -.6, mz: -.1, mr: .1 })
    for (const k in T) if (Array.isArray(T[k])) { p[k] = p[k] || T[k].slice(); T[k].forEach((v, i) => p[k][i] = damp(p[k][i], v, 14, dt)) } else p[k] = damp(p[k] ?? T[k], T[k], 11, dt)
    B.hips.position.y = .30 + p.hy + Math.abs(S) * .03 * w; B.hips.rotation.set(p.lean * .5, 0, w * S * .08); B.chest.rotation.set(p.lean * .6 + Math.sin(t * 2.2) * .015, w * S * .12, 0); B.head.rotation.set(p.hp - p.lean, p.hyaw, p.hz, 'YXZ'); B.jaw.rotation.x = p.jaw * .5; B.tail.rotation.set(0, Math.sin(t * 5) * .3, 0); this.group.updateMatrixWorld(true)
    for (const [d, L] of [[1, 'L'], [-1, 'R']]) { const a = S * d; this.rig.limb('legU_' + L, 'legL_' + L, 'foot_' + L, s === 'stun' ? V(d * .19, .06, .24) : V(d * .15, .05 + w * Math.max(0, Math.cos(this.phase) * d) * .08, w * a * .13), V(d * .4, 0, 1), Q(s === 'stun' ? -.8 : 0, d * .25, 0)); const h = p['a' + L]; this.rig.limb('armU_' + L, 'armL_' + L, 'hand_' + L, V(...h), V(d, -.4, -.5), s === 'fire' ? Q(-2.6, 0, d * -.7) : Q(-1.1, 0, d * -.3)) }
    this.mort.position.set(p.mx, p.my - this.kick * .05, p.mz - this.kick * .06); this.mort.rotation.set(p.mr - this.kick * .12, 0, 0); this.mort.scale.set(1 + this.kick * .18, 1 - this.kick * .18, 1 + this.kick * .18)
    this.blink -= dt; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3; const o = p.open * (this.blink < .1 ? 0 : 1); this.eyes.forEach((e, i) => { e.set(o, (i ? 1 : -1) * p.tilt, p.low); e.look(0, 0) })
    this.sq = damp(this.sq, 1, 5, dt); this.group.scale.set(1 + (1 - this.sq) * .6, this.sq, 1 + (1 - this.sq) * .6)
  }
}
