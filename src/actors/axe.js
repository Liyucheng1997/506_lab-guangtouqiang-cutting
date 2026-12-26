import * as THREE from 'three'
import { mesh, grp, tube } from './parts.js'
import { stdMat } from '../gfx/materials.js'
// 斧头：手柄沿 +Y，斧刃朝 +X；原点在下方握点
export function makeAxe(color = '#c8452f') {
  const wood = stdMat({ color: '#c08a4e', pattern: 'wood', rough: .55 }), wrap = stdMat({ color: '#5b3420', pattern: 'leather' }), steel = stdMat({ color: '#d5dbe2', metal: .95, rough: .24, pattern: 'metal' }), paint = stdMat({ color, rough: .42, pattern: 'paint', metal: .1 })
  const h = mesh(tube([[-.02, -.16, 0], [.012, -.1, 0], [0, .1, 0], [-.012, .35, 0], [.0, .62, 0]], t => .0215 - .004 * Math.sin(t * 3.1) + (t < .06 ? .009 : 0), 30, 12), wood); h.scale.z = .8
  const grip = mesh(tube([[-.004, -.07, 0], [.004, .0, 0], [0, .1, 0]], .0235, 12, 12), wrap)
  const s = new THREE.Shape(); s.moveTo(-.075, .035); s.lineTo(-.075, -.035); s.lineTo(.02, -.032); s.quadraticCurveTo(.08, -.045, .13, -.105); s.quadraticCurveTo(.168, 0, .13, .095); s.quadraticCurveTo(.08, .045, .02, .034); s.closePath()
  const eg = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 16 }); eg.translate(0, 0, -.015)
  const P = eg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), k = x > .02 ? 1 - (x - .02) / .125 : 1; P.setZ(i, P.getZ(i) * Math.max(k, .03) * 1.25) } eg.computeVertexNormals()
  const eb = eg.clone(), Q = eb.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i); Q.setXYZ(i, x < .085 ? .085 + (x + .08) * .02 : x + .002, Q.getY(i) * 1.01, Q.getZ(i) * 1.12) } eb.computeVertexNormals()
  const head = grp(mesh(eg, paint), mesh(eb, steel)); head.position.y = .57
  const wedge = mesh(new THREE.BoxGeometry(.03, .02, .012), steel, [0, .625, 0]); const g = grp(h, grip, head, wedge); g.head = head; return g
}
