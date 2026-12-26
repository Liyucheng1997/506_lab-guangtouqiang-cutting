// 阿顺：专门顺走木头的松鼠（原创角色）
import * as THREE from 'three'
import { Sculpt } from '../gfx/sdf.js'
import { Rig } from '../gfx/rig.js'
import { stdMat } from '../gfx/materials.js'
import { mesh, grp, cyl, eye } from './parts.js'
import { damp } from '../core/util.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o))
export function buildSquirrel() {
  const rig = new Rig({
    hips: [null, [0, .17, 0]], chest: ['hips', [0, .29, .01]], head: ['chest', [0, .42, .03]], t1: ['hips', [0, .13, -.11]], t2: ['t1', [0, .25, -.2]], t3: ['t2', [0, .42, -.23]], t4: ['t3', [0, .57, -.17]],
    armU_L: ['chest', [.085, .35, .02]], armL_L: ['armU_L', [.13, .27, .03]], hand_L: ['armL_L', [.14, .19, .07]], armU_R: ['chest', [-.085, .35, .02]], armL_R: ['armU_R', [-.13, .27, .03]], hand_R: ['armL_R', [-.14, .19, .07]],
    legU_L: ['hips', [.075, .15, .0]], legL_L: ['legU_L', [.1, .09, .05]], foot_L: ['legL_L', [.095, .025, .01]], legU_R: ['hips', [-.075, .15, 0]], legL_R: ['legU_R', [-.1, .09, .05]], foot_R: ['legL_R', [-.095, .025, .01]]
  })
  const A = '#b8562a', W = '#f6e6cb', D = '#5e2712', b = new Sculpt(rig, { voxel: .0075, k: .045, color: A, fur: 1, soft: .025 })
  b.ball('hips', [0, .18, 0], [.115, .11, .115]).ball('chest', [0, .31, .015], [.09, .095, .08], { k: .06 }).ball('hips', [0, .23, .1], [.075, .14, .06], { op: 'paint', color: W, ck: .015, fur: 1 })
  b.mirror((s, L) => { b.cap('armU_' + L, [s * .08, .35, .02], [s * .128, .27, .03], .036, .028, { k: .03 }).cap('armL_' + L, [s * .128, .27, .03], [s * .14, .195, .067], .028, .022, { k: .02 }).ball('legU_' + L, [s * .088, .12, .02], [.055, .07, .075], { k: .03 }).ball('hand_' + L, [s * .141, .18, .074], .025, { k: .01, color: D, fur: .15 }).cap('foot_' + L, [s * .095, .022, -.01], [s * .1, .02, .11], .025, .028, { k: .015, color: D, fur: .15 }) })
  const h = new Sculpt(rig, { voxel: .0065, k: .035, color: A, fur: 1 }); h.ball('head', [0, .5, .03], [.115, .1, .1]).ball('head', [0, .465, .1], [.055, .043, .05], { color: W, ck: .012, fur: .5 })
  h.mirror(s => { h.ball('head', [s * .06, .462, .075], [.052, .043, .045], { color: W, ck: .015, fur: .7 }).path('head', [[s * .065, .57, .0], [s * .085, .64, -.01], [s * .095, .69, -.02]], [.034, .026, .005], { k: .02, color: D }).ball('head', [s * .083, .625, .018], [.015, .034, .014], { op: 'paint', color: '#e9a58a', ck: .006, fur: .1 }).ball('head', [s * .055, .515, .13], [.032, .034, .024], { op: 'sub', k: .01 }) })
  const tl = new Sculpt(rig, { voxel: .012, k: .06, color: A, fur: 1, soft: .06 }); tl.path(['t1', 't2', 't3', 't4'], [[0, .14, -.1], [0, .25, -.2], [0, .42, -.23], [0, .56, -.185], [0, .58, -.10]], [.045, .085, .115, .095, .045]); tl.ball('t4', [0, .62, -.12], [.13, .1, .13], { op: 'paint', color: '#f0c893', ck: .05, fur: 1 })
  const m = new Sculpt(rig, { voxel: .0065, color: '#2c4a78' }); m.shell(h, 'head', [0, .515, .04], [.14, .045, .13], .017, .006, (x, y, z) => Math.max(Math.abs(y - .515) - .036, .041 - Math.hypot(Math.abs(x) - .06, y - .515) + (z < 0 ? -1 : 0)))
  const all = [b, h, tl], vc = (p, r = .9, o = {}) => stdMat({ vc: true, pattern: p, rough: r, ...o }), add = (s, mt) => { const g = s.build({ occluders: all.filter(a => a !== s) }); rig.skin(g, mt); return g }
  rig.fur(add(b, vc('none')), { len: .02, dens: 150, comb: [0, -1, 0], shells: 12 }); rig.fur(add(h, vc('none')), { len: .016, dens: 160, comb: [0, -.4, -1], shells: 12 }); rig.fur(add(tl, vc('none')), { len: .09, dens: 75, comb: [0, .9, -.4], shells: 20, curl: .5 }); add(m, vc('canvas', .9, { side: 2 }))
  const eyes = [1, -1].map(s => { const e = eye(.031, { iris: '#1d110b', iris2: '#4a2a18', pupil: .2, size: .5, lid: '#2c4a78' }); e.rotation.y = s * .3; rig.attach('head', e, [s * .053, .515, .098]); return e })
  rig.attach('head', mesh(new THREE.SphereGeometry(.013, 12, 8), stdMat({ color: '#3a1a14', rough: .3, clear: .8 }), null, null, [1.2, .8, .8]), [0, .485, .152]); rig.attach('head', mesh(new THREE.BoxGeometry(.016, .018, .006), stdMat({ color: '#fffbe8', rough: .3 })), [0, .447, .142])
  const hold = new THREE.Group(); rig.group.add(hold); hold.position.set(0, .62, .06); return new Squirrel(rig, { eyes, hold })
}
class Squirrel {
  constructor(rig, o) { this.rig = rig; Object.assign(this, o); this.group = rig.group; this.t = Math.random() * 9; this.ph = 0; this.state = 'idle'; this.blink = 1; this.lift = 0 }
  play(s) { this.state = s }
  update(dt, st = {}) {
    const B = this.rig.b, s = this.state; this.t += dt; const t = this.t, sp = st.speed || 0, w = sp > .2 ? 1 : 0; this.ph += dt * w * 15; const S = Math.sin(this.ph), hop = Math.max(0, S); this.lift = damp(this.lift, st.carry ? 1 : 0, 12, dt); const st2 = s === 'stun' ? 1 : 0
    this.group.children[0].position.y = .17 + hop * .07 * w - st2 * .05; B.hips.rotation.set(w * (.35 + S * .25) * (1 - this.lift * .6) - st2 * .6, 0, 0); B.chest.rotation.set(-w * .1, Math.sin(t * 1.7) * .1 * (1 - w), 0); B.head.rotation.set(-w * .3 * (1 - this.lift) - this.lift * .3, (1 - w) * Math.sin(t * 2.3) * .5, st2 * Math.sin(t * 6) * .4)
    B.t1.rotation.x = -.1 + Math.sin(t * 3) * .06 - w * .5; B.t2.rotation.x = Math.sin(t * 3 - .6) * .1 - w * S * .16; B.t3.rotation.x = Math.sin(t * 3 - 1.2) * .13 - w * S * .2; B.t4.rotation.x = Math.sin(t * 3 - 1.8) * .16; this.group.updateMatrixWorld(true)
    for (const [d, L] of [[1, 'L'], [-1, 'R']]) { this.rig.limb('legU_' + L, 'legL_' + L, 'foot_' + L, V(d * .095, .025 + hop * .06 * w + st2 * .02, .01 + w * S * .11 + st2 * .12), V(d * .5, .2, 1), Q(w * -S * .5 - st2 * .9, d * .2, 0)); const c = this.lift; this.rig.limb('armU_' + L, 'armL_' + L, 'hand_' + L, V(d * (.05 + .06 * c), .29 + .32 * c, .13 - .07 * c + w * S * .05 * (1 - c)), V(d, -.4, -.3), Q(-1.2 - c * 1.4, 0, 0)) }
    this.blink -= dt; if (this.blink < 0) this.blink = 1 + Math.random() * 3; const o = this.blink < .1 ? 0 : st2 ? .4 : 1; this.eyes.forEach((e, i) => { e.set(o, 0, .1); e.look(0, 0) }); this.hold.position.y = .62 + hop * .07 * w
  }
}
