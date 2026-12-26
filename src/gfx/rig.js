// 骨骼、逆向运动学、部件挂接
import * as THREE from 'three'
import { furGeometry } from './sdf.js'
import { stdMat, furMat } from './materials.js'
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion()
const t1 = v(), t2 = v(), t3 = v(), t4 = v(), t5 = v(), q1 = q(), q2 = q(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4()
function basis(m, dir, pole) { // 以 dir 为主轴、pole 为参考的正交基
  t3.copy(dir).normalize(); t4.crossVectors(t3, pole); if (t4.lengthSq() < 1e-8) t4.set(1, 0, 0); t4.normalize(); t5.crossVectors(t4, t3); return m.makeBasis(t3, t4, t5)
}
export class Rig {
  constructor(def) { // def: {name:[parent,[x,y,z]]}，绑定姿势下所有骨骼朝向均为单位旋转
    this.index = {}; this.list = []; this.b = {}; this.bind = {}; this.group = new THREE.Group(); this.fx = []
    for (const [name, [parent, p]] of Object.entries(def)) {
      const b = new THREE.Bone(); b.name = name; this.index[name] = this.list.length; this.list.push(b); this.b[name] = b; this.bind[name] = v().fromArray(p)
      const pp = parent ? this.bind[parent] : v(); b.position.copy(this.bind[name]).sub(pp); b.userData.rest = b.position.clone();
      (parent ? this.b[parent] : this.group).add(b)
    }
    this.group.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.list)
  }
  skin(geo, mat, o = {}) {
    const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = o.shadow !== false; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); m.bind(this.skeleton, new THREE.Matrix4()); return m
  }
  fur(geo, o) { // 近处多层、远处少层
    const mk = (n, len) => { const m = this.skin(furGeometry(geo, n), furMat({ ...o, len }), { shadow: false }); m.customDepthMaterial = undefined; return m }
    const hi = mk(o.shells || 18, o.len || .04), lo = mk(5, (o.len || .04) * .9); lo.visible = false; this.fx.push([hi, lo]); return hi
  }
  lod(dist) { for (const [h, l] of this.fx) { h.visible = dist < 14; l.visible = !h.visible } }
  attach(bone, obj, p, r) { // p 为绑定空间坐标
    this.b[bone].add(obj); if (p) obj.position.fromArray(p).sub(this.bind[bone]); if (r) obj.rotation.set(...r)
    obj.traverse(o => { if (o.isMesh) { o.castShadow = o.userData.noShadow ? false : true; o.receiveShadow = true } }); return obj
  }
  rest() { for (const b of this.list) { b.quaternion.identity(); b.position.copy(b.userData.rest); b.scale.set(1, 1, 1) } }
  // 两段肢体 IK：target/pole 为模型空间坐标/方向，endQ 可选末端朝向（模型空间）
  limb(up, lo, end, target, pole, endQ) {
    const B = this.b, U = B[up], L = B[lo], E = B[end]; this._mw(U.parent, m2); const pq = q1.setFromRotationMatrix(m2).clone(), S = t1.copy(U.position).applyMatrix4(m2).clone()
    const a = L.position.length(), b = E.position.length(), D = t2.copy(target).sub(S).clone(); let d = D.length(); const mx = (a + b) * .999; if (d > mx) { D.multiplyScalar(mx / d); d = mx } if (d < Math.abs(a - b) + .01) d = Math.abs(a - b) + .01
    const dir = D.normalize(), ca = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca)
    const pn = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), elbow = S.clone().addScaledVector(dir, a * ca).addScaledVector(pn, a * sa), tip = S.clone().addScaledVector(dir, d)
    const bp = U.userData.pole || (U.userData.pole = v().set(0, 0, up.startsWith('leg') ? 1 : -1))
    const wU = this._aim(L.position, bp, elbow.clone().sub(S), pn), wL = this._aim(E.position, bp, tip.clone().sub(elbow), pn)
    U.quaternion.copy(pq).invert().multiply(wU); L.quaternion.copy(wU).invert().multiply(wL)
    if (endQ) E.quaternion.copy(wL).invert().multiply(endQ)
  }
  _aim(bd, bp, d, p) { const A = basis(m1, bd, bp).clone(), Bm = basis(new THREE.Matrix4(), d, p); return q().setFromRotationMatrix(Bm.multiply(A.transpose())) }
  _mw(node, out) { out.identity(); while (node && node !== this.group) { node.updateMatrix(); out.premultiply(node.matrix); node = node.parent } return out }
  modelPos(bone, off) { this._mw(this.b[bone], m2); return (off ? off.clone() : v()).applyMatrix4(m2) }
  modelMat(bone) { return this._mw(this.b[bone], new THREE.Matrix4()) }
}
export { stdMat }
