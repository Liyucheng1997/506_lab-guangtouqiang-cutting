// 三种对手的行为
import * as THREE from 'three'
import { audio } from '../audio.js'
import { clamp, damp, dampAng, rand, pick, ease, smooth } from '../core/util.js'
import { rockGeo } from '../world/props.js'
import { mesh, grp } from '../actors/parts.js'
import { stdMat } from '../gfx/materials.js'
import { makePinecone } from '../actors/badger.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0)
class Foe {
  constructor(g, actor, scale) { this.g = g; this.a = actor; this.m = actor.group; this.m.scale.setScalar(this.sc = scale); this.pos = this.m.position; this.yaw = 0; this.t = 0; this.mark = 0; g.root.add(this.m) }
  go(s, d = 0) { this.state = s; this.t = 0; this.d = d }
  face(p, dt, k = 6) { this.yaw = dampAng(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z), k, dt); this.m.rotation.y = this.yaw }
  pan() { return this.g.panOf(this.pos) }
  stars() { this.starT = (this.starT || 0) - 1; if (this.starT < 0) { this.starT = 5; const a = this.g.time * 6; this.g.fx.spark.add(this.pos.clone().add(V(Math.cos(a) * .4, this.headY, Math.sin(a) * .4)), V(0, .1, 0), { size: .22, life: .4, grav: 0, color: '#ffd84a' }) } }
  target() { const g = this.g; if (this.tg && this.tg.dead) this.tg = null; const d = g.decoys.filter(q => !q.dead && Math.hypot(q.pos.x - this.pos.x, q.pos.z - this.pos.z) < 40); return d.length && (this.fool ??= Math.random() < .85) ? d[0] : g.player }
}
export class OwlFoe extends Foe {
  constructor(g, a, i) { super(g, a, 1.35); this.kind = 'owl'; this.name = '咕教官'; this.headY = 1.6; this.beam = g.fx.beam(); this.glint = 0; this.pos.set(rand(-20, 20), 16, i ? -40 : 40); this.shots = 0; this.aim = V(0, 0, 0); this.go('wait', 5 + i * 5) }
  perch() { // 选一棵离玩家不远不近、最好有射界的树
    const { player: P, world: W } = this.g, c = W.forest.trees.filter(q => !q.far && q.state === 'up' && !q.boss && q !== this.tree && !q.owl && q.type !== 'gold' && Math.hypot(q.x, q.z) > 11).map(q => { const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z), top = V(q.x, q.y + q.h + .9, q.z); return { q, s: (d < 13 ? 30 : 0) + Math.abs(d - 23) + (W.block(top, P.chest()) ? 9 : 0) + rand(8) } }).sort((a, b) => a.s - b.s); return c[0]?.q }
  top(q) { return V(q.x + (q.g.top.x) * q.s, q.y + q.h * (q.type === 'pine' ? 1.0 : q.type === 'oak' ? 1.02 : 1.0) - .05, q.z + q.g.top.z * q.s) }
  leave() { if (this.tree) this.tree.owl = null; this.tree = this.perch(); if (!this.tree) { this.go('wait', 3); return } this.tree.owl = this; this.from = this.pos.clone(); this.to = this.top(this.tree); this.dur = clamp(this.from.distanceTo(this.to) / 13, .9, 4); this.fool = null; this.shots = 0; this.a.play('fly'); this.go('fly') }
  knock(how) { if (this.state === 'stun' || this.state === 'fall') return; this.beam.visible = false; if (this.tree) { this.tree.owl = null; this.tree = null } this.vy = 2; this.how = how; this.looted = false; this.a.play('stun'); audio.hoot(this.pan()); this.g.fx.leaves(this.pos, 24, '#a58662', .5); this.go('fall') }
  update(dt) {
    const g = this.g, P = g.player, s = this.state, lv = g.alert; this.t += dt; const L = this.beam; this.a.lk = 0; this.charge = 0
    if (s === 'wait') { if (this.t > this.d) this.leave() }
    else if (s === 'fly') { const u = clamp(this.t / this.dur), e = ease.io(u) * .35 + u * .65; this.pos.lerpVectors(this.from, this.to, e); this.pos.y += Math.sin(u * Math.PI) * 5; this.yaw = dampAng(this.yaw, Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z), 8, dt); this.m.rotation.y = this.yaw; if (u >= 1) { this.a.play('perch'); g.fx.leaves(this.pos, 8, '#7a9a40', .6); this.go('scan', rand(1.6, 3) * (1 - lv * .16)); if (Math.random() < .6) audio.hoot(this.pan()) } }
    else if (s === 'scan') { this.face(P.pos, dt, 3); this.a.headYaw = Math.sin(this.t * 2.2) * .9; this.a.headPitch = .35; if (this.t > this.d && !g.calm) { this.tg = this.target(); this.aim.copy(this.tg.chest()); if (this.shots >= 2 + (lv > 1)) this.leave(); else if (g.world.block(this.eye(), this.aim) && Math.random() < .45) { this.shots++; this.leave() } else { this.dur = 2.05 - lv * .24; this.beep = 0; this.a.play('aim'); this.go('aim') } } }
    else if (s === 'aim') {
      const u = this.t / this.dur, lock = u > .80, tp = this.tg.chest(); if (this.tg.dead) { this.a.play('perch'); this.go('scan', .6) }
      if (!lock) { const lead = tp.clone().addScaledVector(this.tg.vel || V(0, 0, 0), .42 * (.35 + lv * .2)); this.aim.lerp(lead, 1 - Math.exp(-(4 + lv) * dt)) } this.face(this.aim, dt, 12); const e = this.eye(), d = this.aim.clone().sub(e); this.a.aimPitch = -Math.atan2(-d.y, Math.hypot(d.x, d.z)); this.charge = u
      this.beep -= dt; if (this.beep < 0 && this.tg === P) { this.beep = lock ? .055 : .26 - u * .17; audio.lock(u, this.pan()) } const mz = this.a.gun.muzzle.getWorldPosition(V(0, 0, 0)), dir = this.aim.clone().sub(mz).normalize(), far = mz.clone().addScaledVector(dir, 60), b = g.world.block(mz, far); let end = b ? mz.clone().lerp(far, b.t) : far; const gh = g.rayGround(mz, dir); if (gh && gh.distanceTo(mz) < end.distanceTo(mz)) end = gh
      L.set(mz, end, lock ? .032 : .011 + u * .008, lock ? 2.4 : .25 + u * .9); this.a.gun.lens.material.emissiveIntensity = 1 + u * 12; if (Math.random() < .5) g.fx.spark.add(mz, V(0, 0, 0), { size: .3 + u * .9, life: .06, grav: 0, color: '#ff5a30' }); if (Math.random() < .4) g.fx.spark.add(end, V(0, 0, 0), { size: .16 + u * .2, life: .05, grav: 0, color: '#ff4020' })
      if (u >= 1) { L.visible = false; this.a.fire(); audio.shot(this.pan()); g.shoot(mz, dir, this); g.fx.sparks(mz, 10, '#ffd08a', 3); g.fx.puffs(mz, 3, .4, '#fff'); this.shots++; this.burst = (this.burst || 0) + 1; this.a.gun.lens.material.emissiveIntensity = .4; if (lv >= 2 && this.burst % 2 === 1) { this.dur = .85; this.go('aim'); this.dur = .85 } else { this.a.play('perch'); this.go('scan', rand(1.5, 2.8) * (1.2 - lv * .2)) } }
    } else if (s === 'laugh') { this.a.play('laugh'); this.face(P.pos, dt); if (this.t > 1.4) { this.a.play('perch'); this.go('scan', 1.5) } }
    else if (s === 'fall') { this.vy -= 16 * dt; this.pos.y += this.vy * dt; this.m.rotation.z += dt * 5; const h = g.world.terrain.h(this.pos.x, this.pos.z); if (this.pos.y <= h) { this.pos.y = h; this.m.rotation.z = 0; g.fx.puffs(this.pos, 10, 1); audio.crash(this.pan(), .4); g.world.collide(this.pos, .5); this.go('stun', 9) } }
    else if (s === 'stun') { this.stars(); if (this.t > this.d) { this.a.play('fly'); this.leave() } }
    if (s !== 'aim') L.visible = false; this.a.update(dt, {}); this.a.rig.lod(g.camPos.distanceTo(this.pos))
  }
  eye() { return this.pos.clone().add(V(0, 1.1 * this.sc, 0)) }
  gloat() { if (this.state === 'scan') this.go('laugh') }
  dispose() { this.g.fx.remove(this.beam) }
}
export class BadgerFoe extends Foe {
  constructor(g, a, i) {
    super(g, a, 1.2); this.kind = 'badger'; this.name = '獾小炮'; this.headY = 1.4; const m = stdMat({ color: g.theme.snow ? '#c9d2e2' : '#5b4029', pattern: 'leather', rough: 1 }); this.hole = grp(); const G = rockGeo(5, .8); for (let k = 0; k < 9; k++) { const q = k / 9 * 6.283; this.hole.add(mesh(G, m, [Math.cos(q) * .62, .02, Math.sin(q) * .62], [0, k, 0], .26)) } const d = mesh(new THREE.CircleGeometry(.6, 24), new THREE.MeshBasicMaterial({ color: '#120a06' }), [0, .05, 0], [-Math.PI / 2, 0, 0]); d.castShadow = false; this.hole.add(d); g.root.add(this.hole); this.m.visible = this.hole.visible = false; this.pos.set(rand(-20, 20), 0, 20); this.go('under', 7 + i * 6)
  }
  spot() { const { player: P, world: W } = this.g; for (let i = 0; i < 40; i++) { const a = rand(6.283), r = rand(12, 22), x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r; if (Math.hypot(x, z) > 46 || Math.hypot(x, z) < 11) continue; if (W.forest.trees.some(q => q.state === 'up' && Math.hypot(q.x - x, q.z - z) < 1.5) || W.solids.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.2) || W.forest.stumps.some(q => Math.hypot(q.x - x, q.z - z) < 1.3)) continue; return V(x, W.terrain.h(x, z), z) } return null }
  knock(how) { if (this.state === 'stun' || this.state === 'under') return; this.how = how; this.looted = false; this.a.play('stun'); this.a.sq = .35; this.pos.y = this.base; this.go('stun', 9) }
  update(dt) {
    const g = this.g, P = g.player, s = this.state, lv = g.alert; this.t += dt
    if (s === 'under') { if (this.trail && this.t < this.d) { const u = this.t / this.d, p = this.from.clone().lerp(this.to, u); p.y = g.world.terrain.h(p.x, p.z); if (Math.random() < .5) { g.fx.puffs(p, 1, .7); g.fx.chip(p, UP, 1, '#6b4a30') } } if (this.t > this.d && !g.calm) { if (!this.to) this.to = this.spot(); if (this.to) { this.pos.copy(this.to); this.base = this.to.y; this.hole.position.copy(this.to); this.hole.visible = this.m.visible = true; this.to = null; this.fool = null; this.tg = this.target(); g.fx.puffs(this.pos, 12, 1); g.fx.chip(this.pos, UP, 14, '#6b4a30'); this.a.play('idle'); this.shots = 0; this.go('up') } else this.t = this.d - 1 } }
    else if (s === 'up') { const u = clamp(this.t / .55); this.pos.y = this.base - 1.4 * (1 - ease.back(u)); this.face(P.pos, dt, 20); if (u >= 1) { this.pos.y = this.base; this.a.play('load'); this.go('load', 1.0 - lv * .12) } }
    else if (s === 'load') { this.face(this.tg.pos, dt); if (this.t > this.d) { this.a.play('fire'); this.go('fire', .28) } }
    else if (s === 'fire') { if (this.t > this.d) { this.a.fire(); audio.mortar(this.pan()); const mz = this.a.mort.muzzle.getWorldPosition(V(0, 0, 0)); g.fx.puffs(mz, 6, .6, '#e8e0d0'); g.fx.sparks(mz, 8); if (this.tg.dead) this.tg = this.target(); const n = lv >= 3 ? 3 : 1; for (let i = 0; i < n; i++) { const p = this.tg.pos.clone().addScaledVector(this.tg.vel || V(0, 0, 0), .75 * Math.min(1, .4 + lv * .2)); if (i) p.add(V(rand(-3.6, 3.6), 0, rand(-3.6, 3.6))); g.lob(mz, p, this, 1.7 + i * .22) } this.shots++; if (this.shots >= 2 + Math.floor(lv / 2)) { this.a.play('laugh'); this.go('laugh', 1.3) } else { this.a.play('load'); this.go('load', 1.15 - lv * .12) } } }
    else if (s === 'laugh') { this.face(P.pos, dt); if (this.t > this.d) this.go('down') }
    else if (s === 'down') { const u = clamp(this.t / .4); this.pos.y = this.base - 1.5 * ease.in(u); if (u >= 1) { this.m.visible = this.hole.visible = false; this.from = this.pos.clone(); this.to = this.spot(); this.trail = !!this.to; g.fx.puffs(this.hole.position, 8, 1); this.go('under', rand(2.6, 4.4) * (1.15 - lv * .14)) } }
    else if (s === 'stun') { this.stars(); if (this.t > this.d) this.go('down') }
    if (this.m.visible) { this.a.update(dt, {}); this.m.scale.multiplyScalar(this.sc); this.a.rig.lod(g.camPos.distanceTo(this.pos)) }
  }
  gloat() { } dispose() { }
}
export class SquirrelFoe extends Foe {
  constructor(g, a, i) { super(g, a, 1.5); this.kind = 'squirrel'; this.name = '阿顺'; this.headY = 1; this.pos.set(0, 0, 0); this.m.visible = false; this.speed = 0; this.go('hide', 14 + i * 9) }
  knock() { if (this.state === 'stun' || this.state === 'hide') return; this.drop(); this.looted = false; this.a.play('stun'); audio.squeak(this.pan()); this.go('stun', 6) }
  drop() { if (this.log) { const l = this.log; this.log = null; this.g.root.attach(l.mesh); l.pos.copy(this.pos).add(V(0, .8, 0)); l.vel.set(rand(-1, 1), 3, rand(-1, 1)); l.state = 'ground'; l.hold = .5 } }
  run(p, sp, dt) { const d = V(p.x - this.pos.x, 0, p.z - this.pos.z), l = d.length(); if (l < .1) return l; d.divideScalar(l); this.yaw = dampAng(this.yaw, Math.atan2(d.x, d.z), 10, dt); this.pos.x += Math.sin(this.yaw) * sp * dt; this.pos.z += Math.cos(this.yaw) * sp * dt; this.g.world.collide(this.pos, .3); this.pos.y = this.g.world.terrain.h(this.pos.x, this.pos.z); this.m.rotation.y = this.yaw; this.speed = sp; return l }
  update(dt) {
    const g = this.g, P = g.player, s = this.state; this.t += dt; this.speed = 0; const pd = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z)
    if (s === 'hide') { if (this.t > this.d && !g.calm) { const l = g.logs.filter(q => q.state === 'ground' && q.age > 1.2 && Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z) > 2.2); if (l.length) { this.want = pick(l); const a = Math.atan2(this.want.pos.z, this.want.pos.x) + rand(-.6, .6); this.pos.set(Math.cos(a) * 47, 0, Math.sin(a) * 47); this.m.visible = true; this.a.play('idle'); audio.squeak(this.pan()); this.go('come') } else this.t = this.d - 1 } }
    else if (s === 'come') { if (this.want.state !== 'ground') { const l = g.logs.filter(q => q.state === 'ground'); if (l.length) this.want = l[0]; else this.go('flee') } else if (this.run(this.want.pos, 5.4, dt) < .8) { this.log = this.want; this.log.state = 'thief'; this.a.hold.add(this.log.mesh); this.log.mesh.position.set(0, .06, 0); this.log.mesh.rotation.set(0, 0, Math.PI / 2); this.log.mesh.scale.setScalar(.62); audio.squeak(this.pan()); g.say('阿顺顺走了一根木头！', 'warn'); this.go('flee') } }
    else if (s === 'flee') { const r = Math.hypot(this.pos.x, this.pos.z) || 1, w = Math.sin(this.t * 3) * 6, away = V(this.pos.x / r * 60 - this.pos.z / r * w, 0, this.pos.z / r * 60 + this.pos.x / r * w); this.run(away, this.log ? 4.35 : 6, dt); if (Math.hypot(this.pos.x, this.pos.z) > 47.5) { if (this.log) { g.removeLog(this.log); this.log = null; g.stat.stolen++ } this.m.visible = false; this.go('hide', rand(20, 32) - g.alert * 3) } }
    else if (s === 'stun') { this.stars(); if (this.t > this.d) { this.a.play('idle'); this.go('flee') } }
    if (this.m.visible) { this.a.update(dt, { speed: this.speed, carry: !!this.log }); this.a.rig.lod(g.camPos.distanceTo(this.pos)) } this.pd = pd
  }
  gloat() { } dispose() { }
}
