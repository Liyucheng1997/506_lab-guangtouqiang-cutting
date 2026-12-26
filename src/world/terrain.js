// 地形、地面材质、草地（草随相机循环铺设，高度由贴图采样）
import * as THREE from 'three'
import { G, patch, SNOW } from '../gfx/materials.js'
import { fbm, smooth, clamp, rng } from '../core/util.js'
const S = 260, N = 260 // 边长（米）、格数
export class Terrain {
  constructor(seed) {
    this.seed = seed; const H = this.H = new Float32Array((N + 1) * (N + 1)), s = seed * 13.7
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = (i / N - .5) * S, z = (j / N - .5) * S, r = Math.hypot(x, z)
      let h = (fbm(x * .022 + s, 1.5, z * .022, 3) - .5) * 7 + (fbm(x * .08, s, z * .08, 2) - .5) * 1.5; h *= smooth(6, 20, r); h += Math.pow(smooth(50, 118, r), 1.6) * 30 * (.45 + fbm(x * .03, s + 9, z * .03, 3)); H[j * (N + 1) + i] = h
    }
    const D = new Uint16Array((N + 1) * (N + 1)); for (let i = 0; i < D.length; i++) D[i] = THREE.DataUtils.toHalfFloat(H[i]); this.tex = new THREE.DataTexture(D, N + 1, N + 1, THREE.RedFormat, THREE.HalfFloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true
    // 遮罩：R=泥土/小路  G=无草
    const c = this.mc = document.createElement('canvas'); c.width = c.height = 1024; const x = this.mx = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); this.mask = new THREE.CanvasTexture(c); this.mask.colorSpace = THREE.NoColorSpace; this.mask.flipY = false
  }
  h(x, z) { const u = clamp((x / S + .5) * N, 0, N - .001), v = clamp((z / S + .5) * N, 0, N - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, H = this.H, w = N + 1; return (H[j * w + i] * (1 - a) + H[j * w + i + 1] * a) * (1 - b) + (H[(j + 1) * w + i] * (1 - a) + H[(j + 1) * w + i + 1] * a) * b }
  n(x, z, o = new THREE.Vector3()) { const e = .6; return o.set(this.h(x - e, z) - this.h(x + e, z), 2 * e, this.h(x, z - e) - this.h(x, z + e)).normalize() }
  blot(x, z, r, a = 1, soft = .5) { const c = this.mx, k = 1024 / 128, X = (x + 64) * k, Y = (z + 64) * k, R = r * k, g = c.createRadialGradient(X, Y, R * (1 - soft), X, Y, R); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); this.mask.needsUpdate = true }
  build(t) {
    const g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, this.h(P.getX(i), P.getZ(i))); g.computeVertexNormals()
    const u = this.u = { tMask: { value: this.mask }, tH: { value: this.tex }, gA: { value: new THREE.Color(t.grassA) }, gB: { value: new THREE.Color(t.grassB) }, gT: { value: new THREE.Color(t.grassTip) }, dA: { value: new THREE.Color(t.dirt || '#5b4029') }, lit: { value: new THREE.Color(t.litter || '#8a5a2a') }, litK: { value: t.litterK ?? .4 }, uCam: { value: new THREE.Vector3() }, uR: { value: 30 } }
    const m = patch(new THREE.MeshStandardMaterial({ roughness: .96, envMapIntensity: .6 }), { key: 'ground', uniforms: u, fpars: 'uniform sampler2D tMask;uniform vec3 gA,gB,gT,dA,lit;uniform float litK;', color: `
{vec2 p=vWPos.xz;float mk=texture2D(tMask,p/128.+.5).r*step(abs(p.x),64.)*step(abs(p.y),64.);float n1=fbm(vec3(p*.11,1.)),n2=vn(vec3(p*1.7,2.)),n3=vn(vec3(p*9.,3.)),n4=vn(vec3(p*34.,4.));
vec3 c=mix(gA,gB,smoothstep(.3,.62,n1));c*=.55+.4*n3+.28*n4;vec3 d=dA*(.55+.5*n2+.35*n4);float peb=smoothstep(.80,.86,vn(vec3(p*6.,9.)));d=mix(d,vec3(.42,.38,.33)*(.6+.6*n4),peb*.7);
float k=smoothstep(.32,.62,mk+(n3-.5)*.42+(n2-.5)*.3);float dt=smoothstep(.60,.72,fbm(vec3(p*.23,20.)))*.55;c=mix(c,d,max(k,dt));
vec2 lp=p*7.;vec2 li=floor(lp);vec2 lf=fract(lp)-.5;float lh=h13(vec3(li,5.));float an=lh*40.;lf=mat2(cos(an),-sin(an),sin(an),cos(an))*(lf+(vec2(h13(vec3(li,6.)),h13(vec3(li,7.)))-.5)*.5);float leaf=smoothstep(.02,-.02,length(lf*vec2(1.,2.1))-.26)*step(1.-litK*(.35+.9*n1),lh);c=mix(c,lit*(.55+.9*h13(vec3(li,8.))),leaf*.9);
diffuseColor.rgb=c;}` + `{float sw=smoothstep(.30,.55,fbm(vec3(vWPos.xz*.35,3.))+uSnow*.62-texture2D(tMask,vWPos.xz/128.+.5).r*.18)*uSnow;vec3 sc=vec3(.82,.88,.98)*(.9+.13*vn(vec3(vWPos.xz*3.,1.)));diffuseColor.rgb=mix(diffuseColor.rgb,sc,sw);}`,
      normal: 'normal=bumpN(normal,vn(vec3(vWPos.xz*7.,3.))*.035+vn(vec3(vWPos.xz*28.,3.))*.012,1.);' })
    const me = new THREE.Mesh(g, m); me.receiveShadow = true; this.group = new THREE.Group(); this.group.add(me)
    // 草
    const bl = new THREE.BufferGeometry(), ps = [], id = [], R = rng(3); for (let b = 0; b < 6; b++) { const a = b / 6 * 6.283 + R() * 1.2, ox = (R() - .5) * .3, oz = (R() - .5) * .3, h = .65 + R() * .5, ln = .18 + R() * .25, w = .0125 + R() * .007, cx = Math.cos(a), sz = Math.sin(a), k = ps.length / 3; for (const [t, ww] of [[0, 1], [.5, .78]]) { const o = ln * t * t; ps.push(ox - sz * w * ww + cx * o, t * h, oz + cx * w * ww + sz * o, ox + sz * w * ww + cx * o, t * h, oz - cx * w * ww + sz * o) } ps.push(ox + cx * ln, h * .95, oz + sz * ln); id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4) }
    bl.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); bl.setAttribute('normal', new THREE.Float32BufferAttribute(ps.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); bl.setIndex(id)
    const MAX = 90000, off = new Float32Array(MAX * 4); const ig = new THREE.InstancedBufferGeometry(); ig.index = bl.index; ig.attributes = { ...bl.attributes }; const rr = rng(11); for (let i = 0; i < MAX; i++) { off[i * 4] = rr(); off[i * 4 + 1] = rr(); off[i * 4 + 2] = rr() * 6.283; off[i * 4 + 3] = rr() } ig.setAttribute('aO', new THREE.InstancedBufferAttribute(off, 4)); ig.instanceCount = MAX; this.max = MAX
    const gm = patch(new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide, envMapIntensity: .5 }), { key: 'grass', noFlip: true, uniforms: u, vpars: 'attribute vec4 aO;uniform sampler2D tH,tMask;uniform vec3 uCam;uniform float uR;varying float vT,vRd;varying vec2 vXZ;', world: `
{float W=uR*2.;vec2 b=mod(aO.xy*W-uCam.xz,W)-uR;vec2 xz=b+uCam.xz;float ca=cos(aO.z),sa=sin(aO.z);float hh=texture2D(tH,(xz/${S}.+.5)*${N}./${N + 1}.+.5/${N + 1}.).r;float mk=texture2D(tMask,xz/128.+.5).r;float cl=vn(vec3(xz*.42,2.));float sc=(.12+.34*cl*cl+.10*aO.w)*GH;sc*=1.-smoothstep(.12,.5,mk+(aO.w-.5)*.3);sc*=1.-smoothstep(uR*.72,uR*.98,length(b));vec3 p=position;p.xz=mat2(ca,sa,-sa,ca)*p.xz*(.75+cl*.7);float t=p.y;vT=t;vRd=aO.w;vXZ=xz;
float w=(vn(vec3(xz*.16-uTime*1.1,uTime*.25))-.35)*.75*uWind+sin(uTime*3.2+xz.x*2.+aO.w*6.)*.05;vec3 q=vec3(p.x,p.y,p.z)*vec3(1.+sc,sc,1.+sc);q.xz+=vec2(.8,.45)*w*t*t*sc*1.5;vec2 away=xz-uPlayer.xz;float ds=length(away);float push=smoothstep(.95,.15,ds);q.xz+=away/max(ds,.05)*push*t*.34;q.y*=1.-push*.62;if(sc<.03)q*=0.;wp0=vec4(xz.x+q.x,hh+q.y-.02,xz.y+q.z,1.);}`.replace('GH', (t.grassH ?? 1).toFixed(2)), fpars: 'varying float vT,vRd;varying vec2 vXZ;uniform vec3 gA,gB,gT;',
      color: `{vec3 c=mix(gA,gB,smoothstep(.3,.62,fbm(vec3(vXZ*.11,1.))));vec3 tp=mix(gT,gT.grb*vec3(1.1,1.,.6),vRd*.22);c=mix(c*.62,mix(c,tp,.75)*(1.05+.35*vRd),smoothstep(0.,1.,vT));diffuseColor.rgb=mix(c,vec3(.86,.92,1.),uSnow*smoothstep(.25,.9,vT)*.85);}`,
      light: `{vec3 V=normalize(vViewPosition);vec3 ls=(viewMatrix*vec4(uSunDir,0.)).xyz;float b=pow(clamp(dot(-V,ls),0.,1.),3.);outgoingLight+=diffuseColor.rgb*uSunCol*b*vT*1.1;}` })
    const gr = this.grass = new THREE.Mesh(ig, gm); gr.frustumCulled = false; gr.receiveShadow = true; gr.visible = (t.grassN ?? 1) > .01; this.gn = t.grassN ?? 1; this.group.add(gr); return this.group
  }
  density(q) { this.grass.geometry.instanceCount = Math.floor(this.max * [.3, .6, 1][q] * this.gn); this.u.uR.value = [20, 25, 30][q] }
  update(cam, fwd) { this.u.uCam.value.set(cam.x + fwd.x * 18, 0, cam.z + fwd.z * 18) }
}
