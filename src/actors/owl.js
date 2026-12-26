// 咕教官：戴护林帽的猫头鹰狙击手（原创角色），用竹管橡果枪
import * as THREE from 'three'
import { Sculpt } from '../gfx/sdf.js'
import { Rig } from '../gfx/rig.js'
import { stdMat } from '../gfx/materials.js'
import { mesh, grp, rbox, cyl, tube, eye, mergeGeometries } from './parts.js'
import { damp, clamp, lerp, smooth, ease } from '../core/util.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o)), C = new THREE.Color(), C2 = new THREE.Color()

// 单根羽毛：根部在原点，沿 -Y 生长，带羽轴隆起和条纹
export function feather(len, w, base, bar, o = {}) {
  const nx = 6, ny = 14, g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position, col = new Float32Array(P.count * 3)
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) * 2, t = .5 - P.getY(i), prof = Math.pow(Math.sin(Math.min(1, t * 1.02 + .04) * Math.PI * .5), .6) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 7))) * (.55 + .45 * t)
    P.setXYZ(i, u * w * prof * .5, -t * len, (1 - u * u) * w * .1 - t * t * len * (o.curve ?? .12) - Math.abs(u) * .004)
    const band = smooth(.35, .6, Math.sin(t * (o.bars ?? 5) * Math.PI * 2 - .5) * .5 + .5) * smooth(.1, .3, t); C.set(base).lerp(C2.set(bar), band * .85 + (t > .93 ? .3 : 0)).multiplyScalar((.62 + .38 * t) * (Math.abs(u) < .1 ? 1.25 : 1)); C.toArray(col, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g
}
export function skinTo(g, bone, p, r) { // 刚性绑定到单根骨骼
  g.applyMatrix4(new THREE.Matrix4().compose(V(...p), Q(...r, 'ZYX'), V(1, 1, 1))); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1 } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g
}
export function makeAcornRifle() {
  const wood = stdMat({ color: '#8a5228', pattern: 'wood', rough: .5 }), bam = stdMat({ color: '#8f8a35', pattern: 'wood', rough: .4 }), brass = stdMat({ color: '#d8a340', metal: .95, rough: .25, pattern: 'metal' }), dark = stdMat({ color: '#2d2521', rough: .5, metal: .4 }), g = grp()
  g.add(mesh(tube([[0, -.075, -.3], [0, -.055, -.2], [0, -.02, -.08], [0, 0, .06], [0, 0, .3]], t => t < .3 ? .05 - t * .06 : .033 - .012 * smooth(.7, 1, t), 30, 12), wood))
  g.add(mesh(tube([[0, .035, -.02], [0, .035, .62]], t => .021 + .005 * Math.pow(Math.abs(Math.cos(t * Math.PI * 4)), 24), 60, 14), bam)); const mz = mesh(cyl(.033, .026, .07, 16), brass, [0, .035, .64], [Math.PI / 2, 0, 0]); g.add(mz, mesh(cyl(.019, .019, .075, 12), dark, [0, .035, .643], [Math.PI / 2, 0, 0]))
  for (const z of [.08, .27]) g.add(mesh(new THREE.TorusGeometry(.036, .006, 8, 20), stdMat({ color: '#cfae6c', pattern: 'canvas' }), [0, .02, z], null, [1, 1.25, 1.6]))
  const sc = grp(mesh(cyl(.021, .021, .2, 16), brass, null, [Math.PI / 2, 0, 0]), mesh(cyl(.034, .023, .06, 18), brass, [0, 0, .12], [Math.PI / 2, 0, 0]), mesh(cyl(.026, .021, .04, 18), brass, [0, 0, -.11], [Math.PI / 2, 0, 0])); g.lens = mesh(new THREE.CircleGeometry(.03, 20), new THREE.MeshStandardMaterial({ color: '#200', emissive: '#ff3018', emissiveIntensity: .4, roughness: .1 }), [0, 0, .151]); sc.add(g.lens, mesh(rbox(.014, .04, .03, .004), dark, [0, -.03, .04]), mesh(rbox(.014, .04, .03, .004), dark, [0, -.03, -.05])); sc.position.set(0, .108, .03); g.add(sc)
  const ac = grp(mesh(new THREE.SphereGeometry(.034, 16, 12), stdMat({ color: '#b06a2a', rough: .35 }), [0, -.03, 0], null, [1, 1.25, 1]), mesh(new THREE.SphereGeometry(.039, 16, 8, 0, 7, 0, 1.7), stdMat({ color: '#6b4524', pattern: 'canvas' }), [0, -.02, 0])); ac.position.set(0, .115, -.12); ac.rotation.z = Math.PI; g.add(ac, mesh(new THREE.TorusGeometry(.025, .005, 8, 16), dark, [0, -.045, -.02], [0, Math.PI / 2, 0]))
  g.muzzle = new THREE.Object3D(); g.muzzle.position.set(0, .035, .7); g.add(g.muzzle); return g
}
export function buildOwl() {
  const rig = new Rig({
    body: [null, [0, .30, 0]], chest: ['body', [0, .55, 0]], head: ['chest', [0, .86, .01]], tail: ['body', [0, .26, -.2]],
    wingU_L: ['chest', [.23, .78, -.01]], wingL_L: ['wingU_L', [.31, .57, -.02]], wingT_L: ['wingL_L', [.33, .37, 0]], wingU_R: ['chest', [-.23, .78, -.01]], wingL_R: ['wingU_R', [-.31, .57, -.02]], wingT_R: ['wingL_R', [-.33, .37, 0]],
    legU_L: ['body', [.105, .24, .02]], legL_L: ['legU_L', [.11, .14, .035]], foot_L: ['legL_L', [.112, .035, .02]], legU_R: ['body', [-.105, .24, .02]], legL_R: ['legU_R', [-.11, .14, .035]], foot_R: ['legL_R', [-.112, .035, .02]]
  }), I = rig.index
  const body = new Sculpt(rig, { voxel: .0135, k: .08, color: '#7d6249', fur: 1, soft: .05 })
  body.ball('body', [0, .40, 0], [.245, .25, .22]).ball('chest', [0, .62, .0], [.24, .24, .205], { k: .12 }).ball('chest', [0, .5, .07], [.2, .26, .17], { k: .05 })
  body.ball('chest', [0, .5, .19], [.175, .3, .12], { op: 'paint', color: '#ecdcb8', ck: .03, fur: 1 }); body.mirror((s, L) => { body.cap('legU_' + L, [s * .105, .24, .02], [s * .11, .13, .035], .095, .05, { color: '#d9c49b' }) })
  for (let r = 0; r < 5; r++) for (let i = -2; i <= 2; i++) { const x = (i + (r % 2) * .5) * .066, y = .66 - r * .075; body.ball('chest', [x, y, .205 - Math.abs(x) * .4], [.016, .022, .06], { op: 'paint', color: '#7a5a3a', ck: .006, fur: 1 }) }
  const head = new Sculpt(rig, { voxel: .012, k: .05, color: '#83674c', fur: 1 })
  head.ball('head', [0, 1.02, 0], [.255, .2, .2]).ball('head', [0, .93, .02], [.225, .12, .185])
  head.mirror(s => { head.ball('head', [s * .098, 1.015, .125], [.125, .135, .075], { k: .025, color: '#f1e3c4', fur: .55 }).ball('head', [s * .1, 1.02, .2], [.075, .078, .05], { op: 'sub', k: .02 }); head.ball('head', [s * .1, 1.02, .17], [.088, .092, .09], { op: 'paint', color: '#8c5e34', ck: .012, fur: .1 }); head.path('head', [[s * .16, 1.13, .02], [s * .225, 1.235, -.01], [s * .262, 1.315, -.03]], [.055, .036, .009], { k: .04, color: '#5b4430' }) })
  head.cap('head', [0, 1.09, .175], [0, 1.0, .19], .025, .02, { color: '#5b4430', fur: .6 })
  const beak = new Sculpt(rig, { voxel: .0075, k: .02, color: '#e6a531' }); beak.path('head', [[0, .99, .19], [0, .955, .235], [0, .915, .228]], [.036, .028, .008]); beak.ball('head', [0, .925, .195], [.024, .016, .024], { color: '#b87a1c' })
  const feet = new Sculpt(rig, { voxel: .0075, k: .015, color: '#e0992f' }); feet.mirror((s, L) => { const f = 'foot_' + L, x = s * .112; feet.cap('legL_' + L, [x, .13, .035], [x, .045, .02], .024, .026); for (const a of [-.55, 0, .55, Math.PI]) { const l = a > 3 ? .07 : .115, dx = Math.sin(a), dz = Math.cos(a); feet.path(f, [[x, .04, .02], [x + dx * l * .55, .042, .02 + dz * l * .55], [x + dx * l, .02, .02 + dz * l]], [.024, .021, .017]).cap(f, [x + dx * l, .024, .02 + dz * l], [x + dx * (l + .035), .008, .02 + dz * (l + .035)], .012, .003, { k: .004, color: '#2c241f' }) } })
  // 翅膀“手臂”
  const arm = new Sculpt(rig, { voxel: .012, k: .05, color: '#6d543d', fur: 1 }); arm.mirror((s, L) => { arm.cap('wingU_' + L, [s * .22, .79, -.01], [s * .31, .57, -.02], .068, .056).cap('wingL_' + L, [s * .31, .57, -.02], [s * .33, .37, 0], .056, .05).ball('wingT_' + L, [s * .335, .335, .005], [.048, .06, .05]) })
  const all = [body, head, beak, feet, arm], vc = (p, r = .9, o = {}) => stdMat({ vc: true, pattern: p, rough: r, ...o }), add = (s, m) => { const g = s.build({ occluders: all.filter(a => a !== s) }); rig.skin(g, m); return g }
  rig.fur(add(body, vc('none')), { len: .038, dens: 82, comb: [0, -1.3, 0], thin: 1.12, shells: 16 }); rig.fur(add(head, vc('none')), { len: .034, dens: 88, comb: [0, -.7, -.9], thin: 1.1, shells: 16 }); rig.fur(add(arm, vc('none')), { len: .03, dens: 80, comb: [0, -1.3, -.3], thin: 1.15, shells: 10 }); add(beak, vc('none', .35)); add(feet, vc('leather', .6))
  // 飞羽
  const fs = [], F = (len, w, b, k, bone, p, r, o) => fs.push(skinTo(feather(len, w, b, k, o), I[bone], p, r))
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    for (let i = 0; i < 7; i++) F(.36 - Math.abs(i - 2) * .02, .085, '#a58662', '#4a3626', 'wingT_' + L, [s * (.34 + .006 * i), .34 + i * .006, .035 - i * .017], [.05 + i * .13, s * 1.35, 0], { bars: 4 })
    for (let i = 0; i < 6; i++) F(.30 - i * .012, .09, '#9b7c5a', '#4a3626', 'wingL_' + L, [s * .338, .39 + i * .036, -.03 - i * .006], [.72 + i * .05, s * 1.4, 0], { bars: 4 })
    for (let i = 0; i < 6; i++) F(.18, .085, '#8a6c4e', '#5a432f', i < 3 ? 'wingL_' + L : 'wingU_' + L, [s * (.36 - Math.max(0, i - 2) * .018), .42 + i * .058, .012], [.5, s * 1.35, 0], { bars: 2.5 })
    for (let i = 0; i < 5; i++) F(.15, .08, '#7a5e44', '#54402d', 'wingU_' + L, [s * (.345 - i * .016), .56 + i * .048, .02], [.4, s * 1.2, 0], { bars: 2 })
  }
  for (let i = -3; i <= 3; i++) F(.34 - Math.abs(i) * .012, .1, '#9b7c5a', '#46331f', 'tail', [i * .026, .27, -.19 - Math.abs(i) * -.004], [.75, 0, i * .13], { bars: 5, curve: .05 })
  rig.skin(mergeGeometries(fs), vc('none', .8, { side: THREE.DoubleSide, rim: 1.2 }))
  const eyes = [1, -1].map(s => { const e = eye(.066, { iris: '#d06a10', iris2: '#ffc93a', pupil: .13, size: .42, sclera: '#3a2412', lid: '#6d543d' }); e.rotation.y = s * .16; rig.attach('head', e, [s * .098, 1.02, .147]); return e })
  // 护林帽、红领巾、哨子、单片镜
  const felt = stdMat({ color: '#50613a', pattern: 'canvas', rough: .95 }), hat = grp(), bp = []; for (let i = 0; i <= 10; i++) bp.push(new THREE.Vector2(.13 + i * .0155, .0 + Math.pow(i / 10, 2.2) * .02 - (i === 10 ? .004 : 0))); for (let i = 10; i >= 0; i--) bp.push(new THREE.Vector2(.13 + i * .0155, -.012 + Math.pow(i / 10, 2.2) * .02))
  const cr = [[.0, .15], [.03, .152], [.06, .148], [.092, .13], [.122, .09], [.137, .03], [.143, .008], [.15, .0]].map(([r, y]) => new THREE.Vector2(r, y)), cg = new THREE.LatheGeometry(cr, 48), cpos = cg.attributes.position; for (let i = 0; i < cpos.count; i++) { const x = cpos.getX(i), y = cpos.getY(i), z = cpos.getZ(i), a = Math.atan2(z, x), d = smooth(.07, .13, y) * .2 * Math.pow(Math.abs(Math.cos(a * 2)), 3); cpos.setXYZ(i, x * (1 - d), y, z * (1 - d)) } cg.computeVertexNormals()
  felt.side = THREE.DoubleSide; hat.add(mesh(new THREE.LatheGeometry(bp, 48), felt), mesh(cg, felt), mesh(cyl(.146, .15, .032, 40, true), stdMat({ color: '#6b3a1e', pattern: 'leather', side: 2 }), [0, .016, 0]))
  const gold = stdMat({ color: '#e5b04a', metal: .9, rough: .25 }); hat.add(grp(mesh(new THREE.SphereGeometry(.018, 14, 10), gold, [0, -.004, 0], null, [1, 1.3, .7]), mesh(new THREE.SphereGeometry(.021, 14, 8, 0, 7, 0, 1.6), gold, [0, .004, 0], null, [1, .9, .8])).translateY(.045).translateZ(.147)); rig.attach('head', hat, [0, 1.185, -.005], [-.07, 0, .06])
  const sc = new Sculpt(rig, { voxel: .009, k: .02, color: '#c5342b', disp: (x, y, z) => Math.sin(Math.atan2(x, z) * 9 + y * 60) * .004 }); sc.ring('chest', [0, .835, .012], .19, .034, { sy: 1, sz: .95 }).ball('chest', [0, .80, .205], [.034, .03, .026]).cap('chest', [.01, .79, .21], [.055, .70, .235], .016, .032).cap('chest', [-.01, .79, .21], [-.06, .715, .23], .016, .03); add(sc, vc('canvas', .95))
  rig.attach('chest', grp(mesh(cyl(.02, .02, .03, 16), gold, [0, 0, 0], [0, 0, Math.PI / 2]), mesh(rbox(.018, .014, .035, .003), gold, [0, .012, .025])), [.0, .69, .262])
  const mono = grp(mesh(new THREE.TorusGeometry(.074, .009, 12, 36), gold), mesh(new THREE.CircleGeometry(.072, 28), new THREE.MeshPhysicalMaterial({ color: '#dff', transparent: true, opacity: .16, roughness: .03, envMapIntensity: 3, depthWrite: false }))); mono.children[1].castShadow = false; mono.children[1].userData.noShadow = true; rig.attach('head', mono, [-.103, 1.02, .213], [0, -.16, 0])
  const gun = makeAcornRifle(); rig.group.add(gun)
  return new Owl(rig, { eyes, gun, hat })
}
class Owl {
  constructor(rig, o) { this.rig = rig; Object.assign(this, o); this.group = rig.group; this.t = Math.random() * 9; this.state = 'perch'; this.headYaw = 0; this.headPitch = 0; this.aimPitch = 0; this.kick = 0; this.p = {}; this.blink = 1 }
  play(s) { this.state = s; this.st = 0 }
  fire() { this.kick = 1 }
  update(dt, st = {}) {
    const B = this.rig.b, p = this.p; this.t += dt; const t = this.t, s = this.state; this.kick = damp(this.kick, 0, 9, dt)
    const T = { lean: .05 + Math.sin(t * 2) * .012, y: Math.sin(t * 2) * .004, hy: this.headYaw, hp: this.headPitch, hz: Math.sin(t * .8) * .08, fl: 0, open: 1, tilt: .35, low: .2, leg: 0, tail: Math.sin(t * 1.3) * .06, gx: -.2, gy: .5, gz: .2, gp: -.55, gyaw: -.5, hold: 1, body: 0 }
    if (s === 'aim') Object.assign(T, { lean: .16, hz: -.16, hp: this.aimPitch * .8, hy: .06, open: .72, tilt: .5, gx: -.07, gy: .80, gz: .2 - this.kick * .12, gp: this.aimPitch - this.kick * .35, gyaw: 0 })
    if (s === 'fly') Object.assign(T, { lean: .75, hp: -.7, fl: 1, hold: 0, leg: 1, tail: .5, gx: 0, gy: .25, gz: .12, gp: .1, gyaw: Math.PI / 2, tilt: .25 })
    if (s === 'stun') Object.assign(T, { lean: -.55, y: -.2, hz: Math.sin(t * 5) * .3, hp: .1, hy: Math.sin(t * 2.6) * .5, open: .45, tilt: -.3, hold: 0, leg: .6, gx: -.55, gy: .08, gz: .2, gp: 0, gyaw: 1, body: 1 })
    if (s === 'laugh') Object.assign(T, { lean: -.12 + Math.sin(t * 18) * .07, hp: -.3, y: Math.abs(Math.sin(t * 9)) * .04, open: .4, low: .7, tilt: -.1 })
    if (s === 'sit') Object.assign(T, { hy: Math.sin(t * .6) * .7, open: .8, low: .6, tilt: 0, hold: 0, gx: -.6, gy: .1, gz: 0, gp: -1.2, gyaw: .4 })
    for (const k in T) p[k] = damp(p[k] ?? T[k], T[k], k === 'gz' || k === 'gp' ? 22 : 9, dt)
    B.body.position.y = .30 + p.y; B.body.rotation.set(p.lean * .6, 0, 0); B.chest.rotation.set(p.lean * .4, 0, 0); B.head.rotation.set(p.hp - p.lean * .8, p.hy, p.hz, 'YXZ'); B.tail.rotation.x = p.tail - p.lean * .3
    for (const [S, L] of [[1, 'L'], [-1, 'R']]) { const l = p.leg; B['legU_' + L].rotation.x = -p.lean * .6 * (1 - l) + l * (s === 'stun' ? -1.1 : .7); B['legL_' + L].rotation.x = l * .4; B['foot_' + L].rotation.x = l * .6 }
    const G = this.gun; G.position.set(p.gx, p.gy, p.gz); G.rotation.set(-p.gp, p.gyaw, 0, 'YXZ'); this.group.updateMatrixWorld(true)
    if (p.hold > .5) { for (const n of ['L', 'R']) { B['wingL_' + n].scale.setScalar(1); B['wingT_' + n].scale.setScalar(1) } const q = G.quaternion, at = (x, y, z) => V(x, y, z).applyQuaternion(q).add(G.position); this.rig.limb('wingU_R', 'wingL_R', 'wingT_R', at(-.06, .0, -.06), V(-1, -.3, -.4), Q(-.9, .3, -.5)); this.rig.limb('wingU_L', 'wingL_L', 'wingT_L', at(.07, .0, .22), V(1, -.4, -.2), Q(-1.0, -.4, .6)) }
    else {
      const f = p.fl, flap = Math.sin(t * 12.5), flap2 = Math.sin(t * 12.5 - .9), a = lerp(s === 'stun' ? .9 + Math.sin(t * 4) * .08 : .16, 1.45 + flap * .75, f), b = f * (.12 + flap2 * .45)
      const set = (n, S) => { B['wingU_' + n].quaternion.slerp(Q(-.0, f * S * -.1, S * a), .5); B['wingL_' + n].quaternion.slerp(Q(0, 0, S * b), .5); B['wingT_' + n].quaternion.slerp(Q(0, 0, S * b * .8), .5) }; set('L', 1); set('R', -1); { const k = 1 + f * .42; for (const n of ['L', 'R']) { B['wingL_' + n].scale.setScalar(k); B['wingT_' + n].scale.setScalar(1 + f * .15) } } B.body.position.y -= f * flap * .05
    }
    this.blink -= dt; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3; const o = p.open * (this.blink < .1 ? 0 : 1); this.eyes.forEach((e, i) => { e.set(i && s === 'aim' ? 1.1 : o, (i ? 1 : -1) * p.tilt, p.low); e.look(0, -.1) }); this.gun.visible = s !== 'fly' || true
  }
}
