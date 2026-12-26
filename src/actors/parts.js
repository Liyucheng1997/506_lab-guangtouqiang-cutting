import * as THREE from 'three'
import { stdMat, eyeMat } from '../gfx/materials.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export { RoundedBoxGeometry, mergeGeometries }
export const mesh = (g, m, p, r, s) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.castShadow = o.receiveShadow = true; return o }
export const grp = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g }
export const rbox = (w, h, d, r = .02, s = 3) => new RoundedBoxGeometry(w, h, d, s, r)
export const cyl = (a, b, h, n = 20, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open)
export const tube = (pts, r, seg = 24, n = 10, taper) => {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, n), P = g.attributes.position, f = c.computeFrenetFrames(seg)
  for (let i = 0; i <= seg; i++) { const ce = c.getPointAt(i / seg), R = typeof r === 'function' ? r(i / seg) : r; for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; P.setXYZ(k, ce.x + (P.getX(k) - ce.x) * R, ce.y + (P.getY(k) - ce.y) * R, ce.z + (P.getZ(k) - ce.z) * R) } }
  g.computeVertexNormals(); return g
}
export function eye(r, o = {}) { // 眼球 + 高光 + 上下眼皮（绕 X 轴开合）
  const g = new THREE.Group(), sg = new THREE.SphereGeometry(r, 32, 24); sg.rotateX(Math.PI / 2)
  g.ball = mesh(sg, eyeMat(o)); g.ball.castShadow = false
  const hl = mesh(new THREE.SphereGeometry(r * .15, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), [r * .32, r * .36, r * .86]); hl.userData.noShadow = true; hl.castShadow = false
  const lid = new THREE.SphereGeometry(r * 1.09, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lm = stdMat({ color: o.lid || '#e6a57e', rough: .6, side: THREE.DoubleSide })
  g.up = mesh(lid, lm); g.lo = mesh(lid, lm, null, null); g.add(g.ball, hl, g.up, g.lo); g.hl = hl
  g.set = (open, tilt = 0, low = .15) => { g.up.rotation.set(-.55 - .62 * open + (1 - open) * 1.05, 0, tilt); g.lo.rotation.set(Math.PI + .72 - low * 1.1 + (1 - open) * -.15, 0, 0) }
  g.look = (x, y) => { g.ball.rotation.set(-y, x, 0) }
  g.set(1); return g
}
