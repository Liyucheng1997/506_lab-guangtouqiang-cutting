// 主角：胡大斧 —— 敦实的大胡子伐木工（原创角色）
import * as THREE from 'three'
import { Sculpt } from '../gfx/sdf.js'
import { Rig } from '../gfx/rig.js'
import { stdMat } from '../gfx/materials.js'
import { mesh, grp, rbox, cyl, tube, eye } from './parts.js'
import { makeAxe } from './axe.js'
import { noise3, damp, clamp, lerp, smooth, ease } from '../core/util.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const SKIN = '#e9a47c', HAIR = '#6b341a', HAIR2 = '#a4582c'

export function buildLumber() {
  const rig = new Rig({
    hips: [null, [0, .60, 0]], spine: ['hips', [0, .76, 0]], chest: ['spine', [0, .96, 0]], neck: ['chest', [0, 1.22, 0]], head: ['neck', [0, 1.29, .01]], jaw: ['head', [0, 1.37, .12]], pom: ['head', [0, 1.80, -.03]],
    armU_L: ['chest', [.255, 1.13, 0]], armL_L: ['armU_L', [.43, .95, -.01]], hand_L: ['armL_L', [.585, .775, .02]],
    armU_R: ['chest', [-.255, 1.13, 0]], armL_R: ['armU_R', [-.43, .95, -.01]], hand_R: ['armL_R', [-.585, .775, .02]],
    legU_L: ['hips', [.135, .56, 0]], legL_L: ['legU_L', [.15, .325, .015]], foot_L: ['legL_L', [.155, .10, -.01]],
    legU_R: ['hips', [-.135, .56, 0]], legL_R: ['legU_R', [-.15, .325, .015]], foot_R: ['legL_R', [-.155, .10, -.01]]
  })
  const fold = (f, a) => (x, y, z) => (noise3(x * f, y * f * 1.6, z * f) - .5) * a
  // 身体
  const shirt = new Sculpt(rig, { voxel: .0135, k: .07, color: '#c03626', disp: fold(13, .022) })
  shirt.ball('chest', [0, 1.02, -.005], [.265, .2, .195]).ball('spine', [0, .83, .035], [.275, .2, .245], { k: .1 }).ball('chest', [0, 1.1, -.05], [.2, .13, .13])
  shirt.mirror((s, L) => {
    shirt.ball('chest', [s * .19, 1.12, -.005], .105).cap('armU_' + L, [s * .25, 1.125, 0], [s * .43, .95, -.01], .098, .082, { k: .06 }).cap('armL_' + L, [s * .43, .95, -.01], [s * .545, .823, .012], .083, .068, { k: .03 })
    shirt.cap('armL_' + L, [s * .53, .84, .01], [s * .556, .81, .014], .079, .079, { k: .008, color: '#a92c1f' })
  })
  shirt.ring('chest', [0, 1.225, .012], .095, .03, { sx: 1.15, k: .02, color: '#a92c1f' })
  const pants = new Sculpt(rig, { voxel: .0135, k: .06, color: '#6b5a3c', disp: fold(15, .02) })
  pants.ball('hips', [0, .635, .005], [.268, .165, .232]).ball('spine', [0, .70, .02], [.272, .06, .238], { k: .05 })
  pants.mirror((s, L) => { pants.cap('legU_' + L, [s * .135, .56, 0], [s * .15, .33, .012], .138, .108).cap('legL_' + L, [s * .15, .33, .012], [s * .155, .215, 0], .108, .102).cap('legL_' + L, [s * .155, .215, 0], [s * .155, .195, 0], .112, .112, { k: .01, color: '#5a4a30' }).box('legL_' + L, [s * .152, .345, .112], [.05, .045, .012], .012, { k: .01, color: '#83704b', rot: [-.05, s * .1, 0] }) })
  const sus = new Sculpt(rig, { voxel: .009, color: '#4b2a18' })
  sus.shell(shirt, 'chest', [0, .93, 0], [.3, .3, .3], .012, .008, (x, y, z) => { const w = z > 0 ? .125 + (y - .95) * .12 : .07 + Math.abs(y - .9) * .25; return Math.max(Math.abs(Math.abs(x) - w) - .023, .70 - y) })
  const belt = new Sculpt(rig, { voxel: .009, color: '#3a2013' })
  belt.shell(pants, 'hips', [0, .72, 0], [.32, .07, .3], .012, .009, (x, y, z) => Math.max(Math.abs(y - .715) - .024, Math.abs(x) - .3)); belt.weightsFrom = { weights: (x, y, z, W) => { W.fill(0); W[rig.index.spine] = .7; W[rig.index.hips] = .5 } }
  // 靴子、手套
  const boots = new Sculpt(rig, { voxel: .0115, k: .045, color: '#a5622b', disp: fold(24, .008) }), soles = new Sculpt(rig, { voxel: .0095, k: .02, color: '#33211a' }), gloves = new Sculpt(rig, { voxel: .0095, k: .018, color: '#d99a45' })
  boots.mirror((s, L) => {
    const f = 'foot_' + L, x = s * .155
    boots.cap('legL_' + L, [x, .215, 0], [x, .13, -.005], .094, .088).ball(f, [x, .085, -.02], [.088, .075, .1]).ball(f, [x + s * .006, .08, .125], [.098, .072, .115], { k: .06 }).cap(f, [x, .13, .04], [x, .1, .1], .06, .06)
    soles.ball(f, [x + s * .006, .03, .12], [.108, .06, .125]).ball(f, [x, .03, -.03], [.096, .06, .108], { k: .06 }).box(f, [x, -.03, .05], [.3, .03, .4], .0, { op: 'sub', k: .004 }).box(f, [x, .098, .05], [.3, .05, .4], .0, { op: 'sub', k: .008 })
    boots.ball(f, [x + s * .006, .085, .17], [.094, .068, .085], { k: .008, color: '#7c4218' })
    const h = 'hand_' + L, X = s * .605, Y = .752
    gloves.cap('armL_' + L, [s * .56, .805, .014], [s * .585, .778, .018], .062, .056, { color: '#8a4f22' }).ball(h, [X, Y, .02], [.056, .058, .062], { k: .03 })
    for (let i = 0; i < 4; i++) { const z = -.032 + i * .031, r = .0205 - Math.abs(i - 1.5) * .0012; gloves.path(h, [[X + s * .03, Y - .025, z], [X + s * .03, Y - .068, z], [X - s * .012, Y - .085, z], [X - s * .036, Y - .06, z]], [r, r, r, r * .92], { k: .008 }) }
    gloves.path(h, [[X - s * .02, Y + .005, .062], [X - s * .045, Y - .025, .074], [X - s * .03, Y - .062, .066]], [.024, .023, .02], { k: .014 })
  })
  // 头部
  const head = new Sculpt(rig, { voxel: .0095, k: .05, color: SKIN })
  head.ball('head', [0, 1.475, .0], [.185, .195, .185]).ball('head', [0, 1.39, .04], [.165, .13, .155]).cap('neck', [0, 1.2, -.01], [0, 1.33, .0], .1, .1)
  head.mirror((s) => {
    head.ball('head', [s * .098, 1.425, .135], [.07, .06, .055], { color: '#ee8d6c', ck: .03 }).ball('head', [s * .19, 1.455, .005], [.028, .05, .036], { k: .02, color: '#e5906c' })
    head.ball('head', [s * .206, 1.455, .012], [.014, .028, .02], { op: 'sub', k: .012 }).ball('head', [s * .074, 1.492, .178], [.05, .052, .045], { op: 'sub', k: .02 })
  })
  head.cap('head', [-.09, 1.545, .15], [.09, 1.545, .15], .03, .03, { k: .035 }).cap('head', [0, 1.515, .175], [0, 1.45, .215], .022, .036, { k: .025 }).ball('head', [0, 1.44, .222], [.06, .052, .056], { k: .018, color: '#e8785a', ck: .02 })
  head.mirror(s => head.ball('head', [s * .045, 1.43, .2], [.03, .028, .032], { k: .015, color: '#e8785a' }))
  // 胡子（带毛发层）
  const beard = new Sculpt(rig, { voxel: .012, k: .05, color: HAIR, fur: 1, soft: .05 })
  beard.ball('jaw', [0, 1.315, .115], [.17, .1, .12]).ball('jaw', [0, 1.225, .14], [.145, .12, .095], { color: HAIR2, ck: .08, k: .07 }).ball('jaw', [0, 1.125, .15], [.085, .1, .06], { color: '#b8683a', ck: .07, k: .06 })
  beard.mirror(s => beard.cap('head', [s * .178, 1.47, .035], [s * .15, 1.34, .075], .028, .06).cap('head', [s * .15, 1.36, .07], [s * .1, 1.31, .13], .055, .06))
  const stache = new Sculpt(rig, { voxel: .009, k: .02, color: HAIR2, fur: 1 })
  stache.mirror(s => stache.path('head', [[s * .012, 1.395, .238], [s * .07, 1.38, .225], [s * .135, 1.352, .175], [s * .175, 1.372, .135]], [.03, .036, .026, .01], { k: .03 }))
  const brow = new Sculpt(rig, { voxel: .008, k: .02, color: HAIR, fur: 1 }) // 独立挂接到眉骨节点，便于表情
  const hairB = new Sculpt(rig, { voxel: .012, k: .04, color: HAIR, fur: 1 }); hairB.ball('head', [0, 1.44, -.09], [.175, .13, .11])
  // 帽子
  const hat = new Sculpt(rig, { voxel: .011, k: .03, color: '#1f8a86', disp: fold(10, .012) })
  hat.ball('head', [0, 1.62, -.015], [.205, .165, .205]).ball('head', [0, 1.71, -.03], [.12, .1, .12], { k: .07 })
  const brim = new Sculpt(rig, { voxel: .010, k: .02, color: '#efe2c4' }); brim.cap('head', [0, 1.585, -.005], [0, 1.6, -.007], .02, .02)
  brim.prims.length = 0; brim.ring('head', [0, 1.592, -.004], .182, .036, { sy: 1.25 })
  const pom = new Sculpt(rig, { voxel: .012, color: '#f4e8cd', fur: 1 }); pom.ball('pom', [0, 1.845, -.035], .062)

  const all = [shirt, pants, boots, gloves, head, beard, hat, brim, stache], add = (s, m) => { const g = s.build({ occluders: all.filter(a => a !== s) }); rig.skin(g, m); return g }
  const vc = (p, r = .85, o = {}) => stdMat({ vc: true, pattern: p, rough: r, ...o })
  add(shirt, vc('plaid', .92)); add(pants, vc('canvas', .9)); add(sus, vc('leather', .55)); add(belt, vc('leather', .5)); add(boots, vc('leather', .55)); add(soles, vc('leather', .8)); add(gloves, vc('leather', .7)); add(head, vc('skin', .52)); add(hat, vc('knit', .95)); add(brim, vc('knit', .95))
  const fb = (s, o) => { const g = add(s, vc('none', .95)); rig.fur(g, o); return g }
  fb(beard, { len: .05, dens: 105, comb: [0, -1.3, .1], curl: .7, shells: 22 }); fb(stache, { len: .026, dens: 125, comb: [0, -.8, .2], curl: .4, shells: 14 }); fb(hairB, { len: .03, dens: 105, comb: [0, -1, -.1], shells: 12 }); fb(pom, { len: .05, dens: 100, comb: [0, -.2, 0], curl: 1, shells: 18 })
  // 眼睛
  const eyes = [1, -1].map(s => { const e = eye(.045, { iris: '#3d2413', iris2: '#7a4d28', pupil: .15, size: .33, lid: '#dc9470' }); e.rotation.y = s * .16; rig.attach('head', e, [s * .073, 1.49, .148]); return e })
  // 眉毛
  const bs = new Sculpt(null, { voxel: .007, k: .02, color: HAIR, fur: 1 }); bs.path('x', [[-.045, -.006, 0], [0, .008, .008], [.042, -.004, 0]], [.013, .018, .012]); const bg = bs.build()
  const brows = [1, -1].map(s => { const g = new THREE.Group(); g.add(mesh(bg, vc('none', .95))); rig.attach('head', g, [s * .078, 1.557, .182], [0, s * .3, s * -.12]); g.rest = g.position.clone(); return g })
  const mouth = mesh(new THREE.SphereGeometry(1, 20, 14), stdMat({ color: '#3b0f0c', rough: .5 }), null, null, [.04, .008, .02]); rig.attach('head', mouth, [0, 1.345, .225]); mouth.visible = false
  // 腰带扣、背带扣
  const brass = stdMat({ color: '#d9a441', metal: .95, rough: .28, pattern: 'metal' })
  rig.attach('spine', grp(mesh(rbox(.085, .06, .018, .008), brass), mesh(rbox(.055, .034, .022, .004), stdMat({ color: '#3a2013' }))), [0, .715, .265], [-.02, 0, 0])
  for (const s of [1, -1]) { rig.attach('spine', mesh(rbox(.05, .04, .014, .006), brass), [s * .10, .76, .278], [.1, s * .25, 0]) }
  // 背架（装木头）
  const wood = stdMat({ color: '#a8713d', pattern: 'wood', rough: .7 }), rope = stdMat({ color: '#d8bd85', pattern: 'canvas' })
  const pack = grp(); for (const s of [1, -1]) pack.add(mesh(tube([[s * .15, .02, .02], [s * .155, .25, -.01], [s * .16, .5, -.03]], .016, 12, 8), wood), mesh(tube([[s * .15, .04, .01], [s * .152, .035, -.13], [s * .152, .07, -.2]], .014, 10, 8), wood))
  for (const y of [.09, .27, .43]) pack.add(mesh(cyl(.012, .012, .33, 10), wood, [0, y, .0 - y * .04], [0, 0, Math.PI / 2])); pack.add(mesh(cyl(.013, .013, .33, 10), wood, [0, .036, -.15], [0, 0, Math.PI / 2]), mesh(rbox(.26, .3, .04, .015), rope, [0, .27, .03]))
  rig.attach('chest', pack, [0, .78, -.225]); const load = new THREE.Group(); load.position.set(0, .05, -.1); pack.add(load)
  const axe = makeAxe(); rig.group.add(axe)
  return new Lumber(rig, { eyes, brows, mouth, axe, load, pack })
}

const lp = (o, k, dt, tgt) => { for (const n in tgt) { if (Array.isArray(tgt[n])) { const a = o[n] || (o[n] = tgt[n].slice()); for (let i = 0; i < a.length; i++) a[i] = damp(a[i], tgt[n][i], k, dt) } else o[n] = damp(o[n] ?? tgt[n], tgt[n], k, dt) } }
const FWD = V(0, 0, 1), eul = new THREE.Euler(), Q = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o))

class Lumber {
  constructor(rig, parts) { this.rig = rig; Object.assign(this, parts); this.group = rig.group; this.p = {}; this.phase = 0; this.t = 0; this.blink = 2; this.speed = 0; this.act = null; this.at = 0; this.mood = 'calm'; this.lookYaw = 0; this.lookPitch = 0; this.pomV = V(0, 0, 0); this.pomX = V(0, 0, 0); this.carry = 0; this.twist = 0 }
  play(act, dur = 1, o = {}) { this.act = act; this.at = 0; this.ad = dur; this.ao = o }
  stop() { this.act = null }
  get swingT() { return this.act === 'chop' ? this.at / this.ad : -1 }
  update(dt, st = {}) {
    const { rig, p } = this, B = rig.b; this.t += dt; const t = this.t
    const sp = st.speed ?? this.speed, run = clamp(sp / 4.6), moving = sp > .25
    if (this.act) { this.at += dt; if (this.at >= this.ad) { if (this.ao.loop) this.at -= this.ad; else this.act = null } }
    this.phase += dt * (moving ? 5.6 + sp * 1.35 : 0); const ph = this.phase, s = Math.sin(ph), c = Math.cos(ph), br = Math.sin(t * 2.1)
    // —— 基础姿态 ——
    const w = this.w = damp(this.w || 0, moving ? 1 : 0, 12, dt), heavy = clamp(this.carry / 8)
    let hipY = -.012 + br * .004 - w * (.02 - Math.abs(c) * .055 * (.5 + run * .6)) - heavy * .025, hipR = [w * .1 * run, w * s * .13, w * c * .05], hipX = w * c * .022
    let sp_ = [w * (.1 + .13 * run) + br * .012 + heavy * .2, -w * s * .16, -w * c * .05], ch = [w * .06 + br * .015 + heavy * .1, -w * s * .17, 0], hd = [-w * .16 * run - heavy * .24 - this.lookPitch * .5, this.lookYaw, -w * c * .03]
    const stride = .19 + run * .23, lift = .1 + run * .15
    const foot = (side, pp) => { const S = Math.sin(pp), Cc = Math.cos(pp), up = Math.max(0, Cc); return { p: V(side * lerp(.165, .11, w), .10 + w * up * lift, -.01 + w * S * stride + (1 - w) * (side > 0 ? .06 : -.05)), r: w * (up * .5 * -S + (S > 0 ? -.28 * S * run : -.45 * S)) , y: side * lerp(.3, .08, w) } }
    let fL = foot(1, ph), fR = foot(-1, ph + Math.PI)
    // 斧头默认：右手提着、搭在身侧；手柄朝前上方
    let axP = V(-.36 + w * .0, .73 + w * Math.abs(c) * .03, .13 - w * s * .16), axQ = Q(.95 - w * .2 * s, .15, .25), gripR = .0, gripL = null, handL = V(.40 - w * .02, .74 + w * (.16 * run + Math.max(0, s) * .09), .06 + w * s * .27)
    let open = 1, bt = 0, by = 0, mo = 0, lowlid = .15, hLp = null
    if (moving) lowlid = .3
    const a = this.act, u = a ? this.at / this.ad : 0, W = (i, o) => smooth(0, i, u) * (1 - smooth(1 - o, 1, u))
    const mix = (k, A, Bv) => A.lerp(Bv, k)
    if (a === 'chop') { // 横劈：蓄力→爆发→回弹
      const e = u < .4 ? ease.out(u / .4) : u < .54 ? 1 - ease.in((u - .4) / .14) * 2.0 : u < .72 ? -1 + .1 * Math.sin((u - .54) * 40) * (1 - (u - .54) / .18) : -1 * (1 - smooth(.72, 1, u)), k = smooth(0, .12, u) * (1 - smooth(.86, 1, u)) // e: 1 蓄力 / -1 命中
      const dir = this.ao.flip ? -1 : 1, tw = e * .8 * k
      hipR[1] += -tw * .55 * dir; sp_[1] += -tw * .55 * dir; ch[1] += -tw * .8 * dir; sp_[0] += (e < 0 ? .22 : -.03) * k; hd[1] += tw * 1.1 * dir; hipY -= (.045 + (e < 0 ? .03 : 0)) * k; hd[0] -= .1 * k
      fL.p.lerp(V(.21, .1, .16), k); fR.p.lerp(V(-.21, .1, -.14), k); fL.y = .3; fR.y = -.6 * k
      // 斧头绕身体扫一个弧
      const ang = lerp(-1, 1, (1 - e) / 2) * 1.25 + (-.3), th = -ang * dir // e=1 → 右后，e=-1 → 前方
      const yaw = e > 0 ? lerp(.15, 2.25, e) : lerp(.15, -.1, -e)
      const y = e > 0 ? lerp(.88, 1.16, e) : lerp(.88, .86, -e)
      const d = V(-Math.sin(yaw) * dir, e > 0 ? .5 * e : .02, Math.cos(yaw)).normalize(), hub = V(-Math.sin(yaw * .75) * .3 * dir, y, .1 + Math.cos(yaw * .75) * .3)
      const edge = V(Math.cos(yaw) * dir, 0, Math.sin(yaw)).addScaledVector(d, -V(Math.cos(yaw) * dir, 0, Math.sin(yaw)).dot(d)).normalize() // 刃朝挥动方向
      const m = new THREE.Matrix4().makeBasis(edge, d, V(0, 0, 0).crossVectors(edge, d)), qq = Q(0, 0, 0).setFromRotationMatrix(m)
      axP = mix(k, axP, hub); axQ = axQ.slerp(qq, k); gripL = k > .2 ? .17 : null; if (dir < 0) { gripR = .17 * k; gripL = k > .2 ? 0 : null }
      open = e > 0 ? .75 : .45; by = -.012; bt = .32; mo = e < 0 ? .6 : 0; lowlid = .5
    } else if (a === 'roll') {
      const k = smooth(0, .15, u) * (1 - smooth(.85, 1, u)); hipY -= .27 * k; sp_[0] += .75 * k; ch[0] += .55 * k; hd[0] += .6 * k
      fL.p.lerp(V(.13, .36 - .27 * k, .2), k); fR.p.lerp(V(-.13, .3 - .24 * k, .16), k); handL.lerp(V(.24, .62, .3), k); axP.lerp(V(-.22, .6, .28), k); axQ.slerp(Q(1.5, 1.2, 0), k)
      open = .5; lowlid = .5
    } else if (a === 'hit') {
      const k = W(.08, .35), z = Math.sin(this.at * 34) * (1 - u); sp_[0] -= .42 * k; ch[0] -= .3 * k; hd[0] -= .35 * k; hd[2] += z * .25; sp_[2] += z * .1; handL.lerp(V(.62, 1.22 + z * .1, .2), k); axP.lerp(V(-.6, 1.12, .16), k); hipY -= .06 * k; mo = 1 * k; open = 1.25; by = .03 * k; bt = -.4 * k
    } else if (a === 'down') { // 被放倒、头晕
      const k = smooth(0, .1, u) * (1 - smooth(.88, 1, u)); hipY -= .43 * k; hipR[0] -= .35 * k; sp_[0] += .3 * k; hd[2] += Math.sin(t * 5) * .22 * k; hd[0] += Math.cos(t * 5) * .16 * k; fL.p.lerp(V(.2, .09, .5), k); fR.p.lerp(V(-.22, .09, .46), k); fL.r = fR.r = -.7 * k; handL.lerp(V(.42, .13, -.2), k); axP.lerp(V(-.46, .16, .05), k); axQ.slerp(Q(1.5, .8, 0), k); open = .35; mo = .5; bt = -.3
    } else if (a === 'cheer') {
      const k = W(.12, .15), j = Math.abs(Math.sin(this.at * 7.5)); hipY += (.17 * j - .02) * k; const lf = .17 * j * k; fL.p.y += lf; fR.p.y += lf; handL.lerp(V(.42, 1.75 + .05 * j, .1), k); axP.lerp(V(-.42, 1.62 + .05 * j, .1), k); axQ.slerp(Q(0, 0, .25 + .12 * Math.sin(this.at * 7.5)), k); hd[0] -= .22 * k; ch[0] -= .12 * k; mo = 1 * k; by = .02; open = 1.05; lowlid = .5
    } else if (a === 'shout') { // 拢手喊“顺山倒”
      const k = W(.14, .15); handL.lerp(V(.13, 1.38, .33), k); ch[0] -= .2 * k; hd[0] -= .22 * k; sp_[0] -= .1 * k; mo = 1.15 * k * (.75 + .25 * Math.sin(this.at * 16)); open = lerp(1, .3, k); by = .02 * k; hLp = 1; hipY += .015 * Math.sin(this.at * 20) * k
    } else if (a === 'plant' || a === 'pick') {
      const k = W(.2, .2), z = Math.sin(this.at * 14); hipY -= .27 * k; sp_[0] += .52 * k; ch[0] += .22 * k; hd[0] -= .22 * k; fL.p.lerp(V(.17, .1, .2), k); fR.p.lerp(V(-.16, .1, -.2), k); handL.lerp(V(.1, .22 + z * .05, .5), k); axP.lerp(V(-.3, .42, .2), k); open = .7
    } else if (a === 'idle2') { // 主菜单：斧头扛肩
      const k = 1; handL.lerp(V(.36, .74, .2), k); axP.set(-.27, .92, .22); axQ = Q(-.72, 0, .42); hd[1] += Math.sin(t * .7) * .28; hd[2] += Math.sin(t * .9) * .04; hipR[2] += Math.sin(t * .7) * .03; fL.p.set(.2, .1, .09); fR.p.set(-.17, .1, -.05); fL.y = .45; by = .006 * Math.sin(t * 1.3); mo = 0; open = 1.02; lowlid = .3
    } else if (a === 'sit') {
      hipY -= .2; fL.p.set(.19, .1, .46); fR.p.set(-.19, .1, .43); sp_[0] += .08; handL.set(.25, .66, .4); axP.set(-.55, .2, .1); axQ = Q(1.45, .3, 0); gripR = -9; hd[1] += Math.sin(t * .8) * .3; ch[0] += Math.sin(t * 2.4) * .03; lowlid = .6; open = .8; mo = .25 + .25 * Math.sin(t * 5)
    }
    // 平滑
    lp(p, a === 'chop' || a === 'roll' ? 34 : 17, dt, { hipY, hipX, hipR, sp_, ch, hd }); const kk = a === 'chop' || a === 'roll' ? 40 : 18
    p.axP = (p.axP || axP.clone()).lerp(axP, 1 - Math.exp(-kk * dt)); p.axQ = (p.axQ || axQ.clone()).slerp(axQ, 1 - Math.exp(-kk * dt)); p.hL = (p.hL || handL.clone()).lerp(handL, 1 - Math.exp(-kk * dt))
    for (const [n, f] of [['fL', fL], ['fR', fR]]) { const o = p[n] || (p[n] = { p: f.p.clone(), r: f.r, y: f.y }); o.p.lerp(f.p, 1 - Math.exp(-26 * dt)); o.r = damp(o.r, f.r, 22, dt); o.y = damp(o.y, f.y, 14, dt) }
    B.hips.position.set(p.hipX, .60 + p.hipY, 0); const E = (b, r) => b.rotation.set(r[0], r[1], r[2], 'YXZ'); E(B.hips, p.hipR); E(B.spine, p.sp_); E(B.chest, p.ch)
    B.neck.rotation.set(p.hd[0] * .3, p.hd[1] * .35, p.hd[2] * .3); B.head.rotation.set(p.hd[0] * .7, p.hd[1] * .65, p.hd[2] * .7); this.group.updateMatrixWorld(true)
    rig.limb('legU_L', 'legL_L', 'foot_L', p.fL.p, V(.25, 0, 1), Q(p.fL.r, p.fL.y, 0)); rig.limb('legU_R', 'legL_R', 'foot_R', p.fR.p, V(-.25, 0, 1), Q(p.fR.r, p.fR.y, 0))
    // 斧头与双手
    const ax = this.axe; ax.position.copy(p.axP); ax.quaternion.copy(p.axQ); const up = V(0, 1, 0).applyQuaternion(p.axQ), g = this._g = damp(this._g || 0, gripL ? 1 : 0, 26, dt)
    const wrist = (at, s) => { const h = p.axP.clone().addScaledVector(up, at); const sh = rig.modelPos('armU_' + (s > 0 ? 'L' : 'R')), f = h.clone().sub(sh).normalize(); // 手腕：手柄穿过掌心 z 轴
      const z = up.clone().multiplyScalar(1), y = f.clone().negate().addScaledVector(z, f.dot(z)).normalize(), x = V(0, 0, 0).crossVectors(y, z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return { q, p: h.addScaledVector(V(s * .02, -.067, 0).applyQuaternion(q), -1) } }
    const pole = s => V(s * .75, -.55, -.7)
    if (gripR > -5) { const R = wrist(gripR, -1); rig.limb('armU_R', 'armL_R', 'hand_R', R.p, pole(-1), R.q) } else rig.limb('armU_R', 'armL_R', 'hand_R', V(-.22, .66, .4), pole(-1), Q(-1.2, 0, 0))
    const hq = hLp ? Q(-1.9, -.5, 0) : Q(-w * .5, 0, -.25); let tp = p.hL.clone(); if (g > .02) { const L = wrist(gripL ?? .17, 1); tp.lerp(L.p, g); hq.slerp(L.q, g) } rig.limb('armU_L', 'armL_L', 'hand_L', tp, pole(1), hq)
    // 表情
    this.blink -= dt; if (this.blink < 0) this.blink = 2 + Math.random() * 3; const bl = this.blink < .12 ? .0 : 1
    if (this.mood === 'alert') { open = Math.max(open, 1.15); by += .012; bt -= .1 } else if (this.mood === 'happy') { lowlid = .6; mo = Math.max(mo, .3); by += .006 } else if (this.mood === 'angry') { bt += .35; by -= .008 }
    this.eo = damp(this.eo ?? 1, open * bl, 30, dt); this.mo = damp(this.mo || 0, mo, 22, dt); this.bt = damp(this.bt || 0, bt, 16, dt); this.by = damp(this.by || 0, by, 16, dt)
    this.eyes.forEach((e, i) => { e.set(this.eo, (i ? 1 : -1) * this.bt * .4, lowlid); e.look(clamp(this.lookYaw * .5, -.4, .4) + Math.sin(t * .6) * .08, clamp(this.lookPitch * .4, -.3, .3)) })
    this.brows.forEach((b, i) => { b.position.copy(b.rest); b.position.y += this.by; b.rotation.z = (i ? 1 : -1) * (.12 + this.bt) })
    this.mouth.visible = this.mo > .08; this.mouth.scale.set(.042 + .006 * this.mo, .006 + .036 * this.mo, .022); B.jaw.rotation.x = this.mo * .2; B.jaw.position.y = B.jaw.userData.rest.y - this.mo * .028
    // 毛球惯性
    this.group.updateMatrixWorld(true); const wp = new THREE.Vector3().setFromMatrixPosition(B.head.matrixWorld); if (!this.lp) this.lp = wp.clone(); const vel = wp.clone().sub(this.lp).divideScalar(Math.max(dt, .001)); this.lp.copy(wp); if (vel.length() > 30) vel.set(0, 0, 0)
    const lv = vel.applyQuaternion(this.group.getWorldQuaternion(new THREE.Quaternion()).invert()); this.pomV.addScaledVector(this.pomX, -160 * dt).multiplyScalar(Math.exp(-7 * dt)).addScaledVector(lv, -1.6 * dt * 10); this.pomX.addScaledVector(this.pomV, dt); this.pomX.clampLength(0, .55); B.pom.rotation.set(this.pomX.z, 0, -this.pomX.x)
    this.load.rotation.set(-this.pomX.z * .12, 0, this.pomX.x * .1)
  }
}
