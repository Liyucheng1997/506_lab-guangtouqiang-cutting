// 粒子、弹道、激光、地面标记
import * as THREE from 'three'
import { G, patch } from '../gfx/materials.js'
import { mesh, rbox } from '../actors/parts.js'
const Z = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color()
class Pool {
  constructor(scene, geo, mat, n, bill) { this.n = n; this.i = 0; this.a = Array.from({ length: n }, () => ({ l: 0 })); this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.castShadow = !bill; this.bill = bill; this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aA', this.alpha); for (let k = 0; k < n; k++) { this.m.setMatrixAt(k, Z); this.m.setColorAt(k, C.set('#fff')) } scene.add(this.m) }
  add(p, v, o) { const k = this.i; this.i = (this.i + 1) % this.n; const q = this.a[k]; q.p = p.clone(); q.v = v.clone(); q.l = q.L = o.life || 1; q.s = o.size || .1; q.g = o.grav ?? 9; q.d = o.drag || 0; q.grow = o.grow || 0; q.r = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.w = (Math.random() - .5) * (o.spin ?? 14); q.f = o.flutter || 0; q.al = o.alpha ?? 1; this.m.setColorAt(k, C.set(o.color || '#fff').multiplyScalar(o.bright || 1)); this.m.instanceColor.needsUpdate = true }
  update(dt, T) { let any = false; for (let k = 0; k < this.n; k++) { const q = this.a[k]; if (q.l <= 0) continue; any = true; q.l -= dt; if (q.l <= 0) { this.m.setMatrixAt(k, Z); continue } q.v.y -= q.g * dt; if (q.d) q.v.multiplyScalar(Math.exp(-q.d * dt)); q.p.addScaledVector(q.v, dt); if (q.f) { q.p.x += Math.sin(q.l * 5 + q.r.x) * q.f * dt; q.p.z += Math.cos(q.l * 4 + q.r.y) * q.f * dt } if (!this.bill) { const h = T.h(q.p.x, q.p.z) + .02; if (q.p.y < h) { q.p.y = h; q.v.y *= -.3; q.v.x *= .5; q.v.z *= .5; q.w *= .4 } } q.r.x += q.w * dt; q.r.y += q.w * .7 * dt; const u = q.l / q.L; S.setScalar(q.s * (1 + q.grow * (1 - u)) * (this.bill ? 1 : Math.min(1, u * 4))); M.compose(q.p, Q.setFromEuler(E.set(q.r.x, q.r.y, q.r.z)), S); this.m.setMatrixAt(k, M); this.alpha.setX(k, q.al * Math.min(1, u * 1.6)) } if (any || this.was) { this.m.instanceMatrix.needsUpdate = true; this.alpha.needsUpdate = true } this.was = any }
}
const bmat = add => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: `attribute float aA;varying float vA;varying vec2 vU;varying vec3 vC;void main(){vA=aA;vU=uv-.5;vC=instanceColor;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}`, fragmentShader: add ? 'varying float vA;varying vec2 vU;varying vec3 vC;void main(){float d=length(vU)*2.;float a=pow(max(0.,1.-d),2.)*vA;gl_FragColor=vec4(vC*a*3.,a);}' : 'varying float vA;varying vec2 vU;varying vec3 vC;void main(){float d=length(vU)*2.;float a=smoothstep(1.,.15,d)*vA;gl_FragColor=vec4(vC,a*.7);}' })
const R3 = k => new THREE.Vector3((Math.random() - .5) * k, (Math.random() - .5) * k, (Math.random() - .5) * k)
export class FX {
  constructor(scene, terrain, theme) {
    this.scene = scene; this.T = terrain; const lf = new THREE.PlaneGeometry(1, .55, 2, 1); { const P = lf.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) * (1 - Math.abs(x) * 1.6)); P.setZ(i, Math.abs(x) * .3) } }
    this.chips = new Pool(scene, rbox(1, .28, .6, .08, 1), patch(new THREE.MeshStandardMaterial({ roughness: .8 }), { key: 'chip' }), 260); this.leaf = new Pool(scene, lf, patch(new THREE.MeshStandardMaterial({ side: 2, roughness: .8 }), { key: 'chip' }), 420); this.puff = new Pool(scene, new THREE.PlaneGeometry(1, 1), bmat(false), 200, true); this.spark = new Pool(scene, new THREE.PlaneGeometry(1, 1), bmat(true), 260, true)
    this.beams = []; this.decals = []; this.dust = theme.night ? '#5f6d92' : theme.snow ? '#eef4ff' : theme.id === 2 ? '#c9a878' : '#b9ad8a'; this.ambient(theme)
  }
  ambient(t) { // 飘雪/落叶/花粉/萤火虫：GPU 循环粒子
    const kind = t.snowfall ? 0 : t.fall ? 1 : t.fireflies ? 2 : 3, n = [2600, 420, 240, 380][kind], g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.index = p.index; g.attributes = p.attributes; g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: kind >= 2 ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...G, uC: { value: new THREE.Vector3() }, uGy: { value: 0 } }, defines: { K: kind }, vertexShader: `attribute vec4 aS;uniform float uTime,uWind,uGy;uniform vec3 uC;varying vec2 vU;varying vec4 vS;varying float vF;void main(){vU=uv-.5;vS=aS;vec3 W=vec3(40.,16.,40.);vec3 p=aS.xyz*W;float t=uTime;
#if K==0
p+=vec3(t*1.3+sin(t+aS.w*20.)*.5,-t*(1.6+aS.w),t*.7+cos(t*.8+aS.x*20.)*.5);float s=.035+.04*aS.w;
#elif K==1
p+=vec3(t*1.5+sin(t*1.4+aS.w*20.)*.9,-t*(.9+aS.w*.5),t*.6+cos(t+aS.x*20.)*.9);float s=.15+.09*aS.w;
#elif K==2
p+=vec3(sin(t*.4+aS.w*30.)*2.,sin(t*.7+aS.x*30.)*.7,cos(t*.35+aS.y*30.)*2.);p.y*=.22;float s=.13;
#else
p+=vec3(t*.4+sin(t*.5+aS.w*20.)*.6,sin(t*.4+aS.x*20.)*.6-t*.05,t*.25);float s=.035+.03*aS.w;
#endif
p=mod(p-uC+W*.5,W)-W*.5+uC;p.y=mod(p.y-uGy,W.y)+uGy;vF=smoothstep(20.,14.,length(p.xz-uC.xz));vec4 mv=viewMatrix*vec4(p,1.);vec2 q=position.xy;
#if K==1
float a=t*(1.5+aS.w*2.)+aS.x*9.;q=mat2(cos(a),-sin(a),sin(a),cos(a))*(q*vec2(1.,.55*abs(cos(a*1.3))+.1));
#endif
mv.xy+=q*s;gl_Position=projectionMatrix*mv;}`, fragmentShader: `uniform float uTime;uniform vec3 uSunCol;varying vec2 vU;varying vec4 vS;varying float vF;void main(){float d=length(vU)*2.;
#if K==0
gl_FragColor=vec4(vec3(1.),smoothstep(1.,.2,d)*.85*vF);
#elif K==1
float a=1.-step(.5,abs(vU.x)+abs(vU.y)*1.0);gl_FragColor=vec4(mix(vec3(.85,.35,.05),vec3(.95,.65,.12),vS.x),a*vF);
#elif K==2
float b=pow(max(0.,sin(uTime*1.3+vS.w*40.)),3.);gl_FragColor=vec4(vec3(1.6,2.4,.5)*pow(max(0.,1.-d),2.5)*b*vF*2.2,1.);
#else
gl_FragColor=vec4(uSunCol*pow(max(0.,1.-d),2.)*.55*vF,1.);
#endif
}` }); this.am = new THREE.Mesh(g, m); this.am.frustumCulled = false; this.scene.add(this.am)
  }
  chip(p, dir, n, col = '#e9b56c') { for (let i = 0; i < n; i++) this.chips.add(p, dir.clone().multiplyScalar(1.5 + Math.random() * 3).add(R3(3)).add(new THREE.Vector3(0, 1.8 + Math.random() * 2, 0)), { size: .05 + Math.random() * .08, life: 1.4 + Math.random(), color: col }) }
  leaves(p, n, col, r = 1.6, v = 1) { for (let i = 0; i < n; i++) this.leaf.add(p.clone().add(R3(r * 2)), R3(4 * v).add(new THREE.Vector3(0, 1 * v, 0)), { size: .12 + Math.random() * .13, life: 2.2 + Math.random() * 2, grav: 2.2, drag: 1.8, flutter: 1.2, spin: 7, color: col, bright: .7 + Math.random() * .6 }) }
  puffs(p, n, s = 1, col = this.dust, up = .8) { for (let i = 0; i < n; i++) this.puff.add(p.clone().add(R3(s * .8)), R3(3 * s).setY(Math.random() * up * s + .2), { size: s * (.6 + Math.random() * .8), life: .8 + Math.random() * .8, grav: -.2, drag: 2.6, grow: 1.4, color: col, alpha: .5 }) }
  sparks(p, n, col = '#ffc46a', v = 5, s = .16) { for (let i = 0; i < n; i++) this.spark.add(p, R3(v * 2), { size: s * (.6 + Math.random()), life: .25 + Math.random() * .4, grav: 4, drag: 2, color: col }) }
  splat(p, n = 22) { for (let i = 0; i < n; i++) this.chips.add(p, R3(7).add(new THREE.Vector3(0, 2, 0)), { size: .05 + Math.random() * .07, life: 1.2, color: Math.random() < .5 ? '#a01a4a' : '#d43a6a' }) }
  beam(col = '#ff3018') { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, a: { value: 1 }, uTime: G.uTime }, vertexShader: 'varying float vY;varying vec3 vN,vV;void main(){vY=position.y+.5;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}', fragmentShader: 'varying float vY;varying vec3 vN,vV;uniform vec3 c;uniform float a,uTime;void main(){float f=pow(max(dot(vN,vV),0.),2.);gl_FragColor=vec4(c*f*a*(1.4+.5*sin(vY*160.-uTime*30.))*mix(.5,1.,vY),1.);}' }), b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), m); b.visible = false; b.frustumCulled = false; this.scene.add(b); b.set = (p, q, w, al) => { b.visible = al > .01; const d = q.clone().sub(p), l = d.length(); b.position.copy(p).addScaledVector(d, .5); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); b.scale.set(w, l, w); m.uniforms.a.value = al }; return b }
  decal(kind, size) { // 贴地标记：0 圆圈落点 1 倒向箭头 2 交互圈
    const N = 16, g = new THREE.PlaneGeometry(1, 1, N, N); g.rotateX(-Math.PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { c: { value: new THREE.Color('#ff4a20') }, k: { value: 0 }, a: { value: 1 }, uTime: G.uTime }, defines: { K: kind }, vertexShader: 'varying vec2 vU;void main(){vU=uv-.5;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform vec3 c;uniform float k,a,uTime;void main(){float d=length(vU)*2.;float o=0.;
#if K==0
o=smoothstep(.06,.0,abs(d-.93))+smoothstep(1.,.98,d)*.14+smoothstep(.05,.0,abs(d-.93*(1.-k)))*.9+step(d,.93)*step(.93*(1.-k),d)*.24;float an=atan(vU.y,vU.x);o+=step(.8,d)*step(d,.98)*step(.55,fract(an*3.8197+uTime*.4))*.35;
#elif K==1
float x=vU.x,y=vU.y+.5;float w=.055*(1.+.0*y);float body=smoothstep(w,w-.012,abs(x))*step(.06,y)*step(y,.80);float ht=(1.-y)*.72;float head=smoothstep(ht,ht-.02,abs(x))*step(.80,y)*step(y,1.);o=max(body*(.35+.4*step(.5,fract(y*9.-uTime*1.6))),head*.85);o*=smoothstep(0.,.25,y);
#else
o=smoothstep(.08,.0,abs(d-.85))*.8+smoothstep(.9,.2,d)*.12;
#endif
gl_FragColor=vec4(c*1.6,o*a);}` }); const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.visible = false; e.renderOrder = 3; this.scene.add(e); const b = g.attributes.position.array.slice(); let lk = ''
    e.put = (x, z, sx, sz = sx, yaw = 0) => { e.visible = true; const key = [x, z, sx, sz, yaw].map(v => v.toFixed(2)).join(); if (key === lk) return; lk = key; const P = g.attributes.position, c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < P.count; i++) { const a = b[i * 3] * sx, q = b[i * 3 + 2] * sz, X = x + a * c + q * s, Y = z - a * s + q * c; P.setXYZ(i, X, this.T.h(X, Y) + [.24, .16, .1][kind], Y) } P.needsUpdate = true }; return e
  }
  remove(o) { this.scene.remove(o); o.geometry?.dispose(); o.material?.dispose?.() }
  update(dt, cam) { for (const p of [this.chips, this.leaf, this.puff, this.spark]) p.update(dt, this.T); this.am.material.uniforms.uC.value.copy(cam); this.am.material.uniforms.uGy.value = this.T.h(cam.x, cam.z) - .5 }
  dispose() { for (const p of [this.chips, this.leaf, this.puff, this.spark]) this.scene.remove(p.m); this.scene.remove(this.am) }
}
