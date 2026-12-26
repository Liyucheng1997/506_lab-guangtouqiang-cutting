// 关卡场景组装
import * as THREE from 'three'
import { Terrain } from './terrain.js'
import { Forest } from './trees.js'
import * as P from './props.js'
import { rng, noise3, segDist2D } from '../core/util.js'
export class World {
  constructor(stage, t, seed) {
    this.stage = stage; this.t = t; const g = this.group = new THREE.Group(); stage.scene.add(g); const R = rng(seed + 77), T = this.terrain = new Terrain(seed); this.solids = []
    const paths = [[.4, 40], [2.5, 38], [4.5, 42]].map(([a, l], k) => { const pts = []; for (let r = 5; r < l; r += 1.2) { const b = a + (noise3(r * .06, k * 9, seed) - .5) * 1.5; pts.push([Math.cos(b) * r, Math.sin(b) * r]) } return pts }); T.blot(0, 0, 9.5, 1, .45); for (const p of paths) for (const [x, z] of p) T.blot(x, z, 1.5 + R() * .5, .55, .8)
    const onPath = (x, z, d) => paths.some(p => p.some(q => Math.hypot(q[0] - x, q[1] - z) < d)); this.paths = paths
    g.add(T.build(t)); const rk = []; for (let i = 0, n = 0; n < 46 && i < 900; i++) { const a = R() * 6.28, r = 12 + Math.sqrt(R()) * 40, x = Math.cos(a) * r, z = Math.sin(a) * r; if (onPath(x, z, 2.2) || (t.boss && Math.hypot(x, z + 26) < 8)) continue; const s = n < 13 ? 1.0 + R() * .75 : .22 + R() * .35; if (s > .9 && rk.some(q => Math.hypot(q.x - x, q.z - z) < 5)) continue; rk.push({ x, z, s }); if (s > .9) this.solids.push({ x, z, r: s * .92, h: s * .95, rock: true }); n++ } g.add(P.rocks(R, T, rk))
    this.forest = new Forest(stage.scene, T); this.forest.build(t, seed, (x, z) => onPath(x, z, 1.7) || rk.some(q => q.s > .9 && Math.hypot(q.x - x, q.z - z) < q.s + 1.2))
    // 营地
    const tr = this.truck = P.truck(); tr.position.set(3.4, 0, -1.2); tr.rotation.y = .55; g.add(tr); for (const k of [-2, -.9, .3, 1.4, 2.4]) { const c = Math.cos(.55), s = Math.sin(.55); this.solids.push({ x: 3.4 + s * k, z: -1.2 + c * k, r: .98, h: 2 }) } this.drop = new THREE.Vector3(3.4 - Math.sin(.55) * 3.9, 0, -1.2 - Math.cos(.55) * 3.9)
    const cb = this.cabin = P.cabin(t.night); cb.position.set(-5.2, 0, -2.6); cb.rotation.y = .95; g.add(cb); for (const [a, b] of [[-1.4, -1], [0, -1], [1.4, -1], [-1.4, .8], [0, .8], [1.4, .8]]) { const c = Math.cos(.95), s = Math.sin(.95); this.solids.push({ x: -5.2 + a * c + b * s, z: -2.6 - a * s + b * c, r: 1.25, h: 3.5 }) }
    this.fire = P.campfire(); this.fire.position.set(-.6, 0, 3.6); g.add(this.fire); this.solids.push({ x: -.6, z: 3.6, r: .62, h: .4 }); const sg = P.signpost('收木处'); sg.position.set(this.drop.x + 1.3, 0, this.drop.z - .1); sg.rotation.y = -.5 + Math.PI * .9; g.add(sg)
    const fc = t.snow ? '#7a7a4a' : t.night ? '#3f7a55' : t.id === 2 ? '#a8862c' : '#5f9a34'; g.add(P.ferns(R, T, Math.floor(260 * (t.ferns || 1)), fc, (x, z) => onPath(x, z, 1.4))); if (t.flowers) g.add(P.flowers(R, T, Math.floor(620 * t.flowers), (x, z) => onPath(x, z, 1)))
    this.mush = []; for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(), r = 20 + R() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r, m = P.mushroom(); m.position.set(x, T.h(x, z), z); g.add(m); this.mush.push({ x, z, mesh: m }) }
    T.density(stage.quality); stage.onQuality = q => T.density(q)
  }
  // 视线：返回首个遮挡物（树干/岩石/卡车），用于狙击判定
  block(a, b, pad = .12) {
    let best = null, bt = 1; const dy = b.y - a.y, len = Math.hypot(b.x - a.x, b.z - a.z); const test = (o, r, h, y0) => { const [d, t] = segDist2D(o.x, o.z, a.x, a.z, b.x, b.z); if (d < r + pad && t < bt && t * len > .9 && (1 - t) * len > .25) { const y = a.y + dy * t; if (y < y0 + h) { bt = t; best = o } } }
    for (const q of this.forest.trees) if (!q.far && q.state === 'up') test(q, q.r, q.h * .75, q.y); for (const s of this.solids) test(s, s.r, s.h, this.terrain.h(s.x, s.z)); return best ? { o: best, t: bt } : null
  }
  collide(p, r) { // 圆柱推开
    const push = (x, z, R) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m } }
    for (const q of this.forest.trees) if (q.state === 'up' && Math.abs(q.x - p.x) < 2 && Math.abs(q.z - p.z) < 2) push(q.x, q.z, q.r); for (const s of this.solids) push(s.x, s.z, s.r); for (const s of this.forest.stumps) if (!s.sap) push(s.x, s.z, s.r * .8); const d = Math.hypot(p.x, p.z); if (d > 49) { p.x *= 49 / d; p.z *= 49 / d }
  }
  dispose() { this.stage.scene.remove(this.group); this.forest.dispose(); const dg = o => { o.geometry?.dispose?.() }; this.group.traverse(dg) }
}
