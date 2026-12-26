// 开发用：模型查看页  /?view=lumber&act=chop&u=.3&yaw=0
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { G } from './gfx/materials.js'
export async function viewer(q) {
  const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement)
  const s = new THREE.Scene(); s.background = new THREE.Color('#9fb4a8'); const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .55
  const L = new THREE.DirectionalLight('#ffe6c0', 3.2); L.position.set(2.5, 4, 3); G.uSunDir.value.copy(L.position).normalize(); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); L.shadow.normalBias = .02; s.add(L)
  const fl = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshStandardMaterial({ color: '#7c8f63' })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl)
  const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .05, 100), d = +(q.get('d') || 4.6), y = +(q.get('y') || .95), yaw = +(q.get('yaw') || .5), pt = +(q.get('pitch') || .1)
  cam.position.set(Math.sin(yaw) * d * Math.cos(pt), y + Math.sin(pt) * d, Math.cos(yaw) * d * Math.cos(pt)); const oc = new OrbitControls(cam, r.domElement); oc.target.set(0, y, 0); oc.update()
  const t0 = performance.now(), name = q.get('view'), mod = await { lumber: () => import('./actors/lumber.js').then(m => m.buildLumber()), owl: () => import('./actors/owl.js').then(m => m.buildOwl()), badger: () => import('./actors/badger.js').then(m => m.buildBadger()), squirrel: () => import('./actors/squirrel.js').then(m => m.buildSquirrel()) }[name]()
  console.log('build ms', performance.now() - t0); s.add(mod.group); window.actor = mod
  const act = q.get('act'), u = q.get('u'), st = { speed: +(q.get('speed') || 0) }
  if (act) mod.play(act, 1, { loop: true }); for (let i = 0; i < 60; i++) { if (u && act) mod.at = +u; mod.update(1 / 60, st) }
  const n = +(q.get('n') || 0); for (let i = 0; i < n; i++) mod.update(1 / 60, st)
  let last = performance.now(); const live = !q.get('freeze'); const f = () => { const now = performance.now(); if (live) { if (u && act) mod.at = +u; mod.update(Math.min(.05, (now - last) / 1000), st) } last = now; oc.update(); r.render(s, cam); window.ready = true; requestAnimationFrame(f) }; f()
}
