// 开发用：场景查看  /?scene=1&x=&z=&yaw=&pitch=
import * as THREE from 'three'
import { Stage } from './gfx/renderer.js'
import { DAYS } from './world/themes.js'
import { World } from './world/world.js'
import { G } from './gfx/materials.js'
export async function scenery(q) {
  const st = new Stage(); document.body.append(st.r.domElement); const t = DAYS[+q.get('scene') - 1]; st.theme(t); const t0 = performance.now(), w = new World(st, t, t.id * 101); console.log('world ms', Math.round(performance.now() - t0)); const x = +(q.get('x') || 0), z = +(q.get('z') || 14), yaw = +(q.get('yaw') || 0), pt = +(q.get('pitch') || -.02), h = +(q.get('h') || 2.2); st.cam.position.set(x, w.terrain.h(x, z) + h, z); st.cam.rotation.set(pt, yaw, 0, 'YXZ'); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(st.cam.quaternion), fo = st.cam.position.clone().addScaledVector(f, 20); G.uPlayer.value.set(999, 0, 0)
  if (q.get('chop')) { const T = w.forest.trees.filter(a => !a.far).sort((a, b) => Math.hypot(a.x - fo.x, a.z - fo.z) - Math.hypot(b.x - fo.x, b.z - fo.z))[0]; w.forest.notch(T, 0, 1, +q.get('chop')); console.log(T.type, T.x, T.z); st.cam.position.set(T.x + 1.2, T.y + 1.5, T.z + 3); st.cam.lookAt(T.x, T.y + .9, T.z) }
  let n = 0, last = performance.now(), ft = []; const loop = () => { const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; G.uTime.value += dt; w.terrain.update(st.cam.position, f); st.render(dt, fo); ft.push(now); if (++n === 12) { window.ready = true } if (n === 90) console.log('fps', Math.round(60000 / (ft[89] - ft[29])), 'tris', st.r.info.render.triangles, 'pr', st.r.getPixelRatio()); requestAnimationFrame(loop) }; loop()
}
