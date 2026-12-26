// 树木：树干（可砍出缺口）+ 叶簇；未砍的实例化绘制，被砍的换成独立网格
import * as THREE from 'three'
import { G, patch, canvasTex, stdMat } from '../gfx/materials.js'
import { rng, noise3, smooth, clamp, lerp } from '../core/util.js'
import { mergeGeometries, mesh, grp } from '../actors/parts.js'
export const SPEC = {
  pine: { name: '青松', H: 11, R: .27, hp: 5, logs: 4, value: 8, bark: 0, wood: '#d9a866' },
  birch: { name: '白桦', H: 9, R: .19, hp: 3, logs: 3, value: 10, bark: 1, wood: '#ecd3a0' },
  oak: { name: '老橡', H: 8.6, R: .42, hp: 9, logs: 6, value: 14, bark: 2, wood: '#b9793f' },
  gold: { name: '金丝楠', H: 9.5, R: .30, hp: 11, logs: 4, value: 45, bark: 3, wood: '#f0b83c' },
  snag: { name: '雷劈枯木', H: 15, R: .95, hp: 170, logs: 12, value: 30, bark: 4, wood: '#8c6a48' }
}
export const CUT = .8
const NOP = { uNotch: { value: new THREE.Vector4(0, 1, 0, CUT) }, uCut: { value: -9 }, uGlow: { value: 0 } }
const SEE = `{vec3 a=cameraPosition,b=uPlayer+vec3(0.,1.15,0.),ab=b-a;float L=length(ab);float t=dot(vWPos-a,ab)/(L*L);if(t<.93){float dd=length(vWPos-a-ab*max(t,0.));float rr=mix(.55,SR,clamp(t,0.,1.));float k=smoothstep(rr*.55,rr,dd);float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(k<dz)discard;}}`
const WIND = (k) => `{float hgt=clamp((wp0.y-TREEY)*.09,0.,1.);float w1=sin(uTime*1.1+wp0.x*.13+wp0.z*.11)*.6+sin(uTime*2.3+wp0.x*.4+wp0.z*.31)*.25;wp0.xz+=vec2(.8,.5)*w1*hgt*hgt*.42*uWind;${k ? 'float fl=vn(vec3(wp0.xz*1.3,uTime*1.6)+wp0.y)-.5;wp0.xyz+=vec3(fl,fl*.7,-fl)*.16*uWind;' : ''}}`.replace('TREEY', '0.')
export function barkMat(kind, u = NOP) {
  const B = [`float r=vn(q3(2.2,1.2,1.));float cr=abs(vn(q3(5.5,1.5,2.)+vn(q3(9.,5.,5.))*.55)-.5)*2.;float cy=abs(vn(q3(3.,4.6,8.)+vn(q3(8.,8.,3.))*.5)-.5)*2.;float pl=smoothstep(.04,.38,cr)*(.55+.45*smoothstep(.0,.22,cy));c=mix(vec3(.13,.075,.05),mix(vec3(.37,.215,.135),vec3(.52,.30,.18),r),pl);h=pl;c*=.78+.44*vn(p*34.);c=mix(c,vec3(.27,.31,.13),smoothstep(.62,.8,vn(p*3.1))*smoothstep(2.2,.1,p.y)*.6);`,
    `float l=smoothstep(.60,.70,vn(q3(1.5,15.,3.)))*smoothstep(.42,.62,vn(q3(2.2,2.,7.)));c=mix(vec3(.84,.81,.74),vec3(.10,.08,.07),l);c*=.86+.2*vn(q3(2.,40.,1.));float b=smoothstep(.85,.1,p.y);c=mix(c,vec3(.17,.13,.11),b*smoothstep(.35,.6,vn(p*vec3(9.,5.,9.))+b*.3));h=1.-l;`,
    `float pl=abs(vn(q3(5.,1.9,1.)+vn(q3(9.,4.,3.))*.5)-.5)*2.;pl=smoothstep(.0,.42,pl);c=mix(vec3(.10,.075,.055),vec3(.36,.28,.20),pl);c=mix(c,vec3(.22,.30,.10),smoothstep(.52,.75,vn(p*2.6))*smoothstep(3.,.2,p.y)*.75);h=pl;c*=.8+.4*vn(p*26.);`,
    `float pl=smoothstep(.0,.4,abs(vn(q3(4.5,1.8,1.))-.5)*2.);c=mix(vec3(.42,.20,.03),vec3(1.0,.66,.17),pl);h=pl;`,
    `float pl=smoothstep(.0,.5,abs(vn(q3(5.,.9,1.)+vn(q3(8.,3.,3.))*.5)-.5)*2.);c=mix(vec3(.07,.065,.065),vec3(.46,.42,.38),pl);float br=smoothstep(.55,.66,vn(p*vec3(1.4,.5,1.4)));c=mix(c,vec3(.06,.05,.05),br);h=pl;`][kind]
  return patch(new THREE.MeshStandardMaterial({ roughness: kind === 3 ? .45 : .92, metalness: kind === 3 ? .45 : 0, envMapIntensity: .7 }), {
    key: 'bark' + kind, uniforms: { ...NOP, ...u }, vpars: 'attribute float aR;uniform vec4 uNotch;varying float vN,vAng;varying vec2 vAx;', world: WIND(0),
    vert: `{vec2 d=normalize(position.xz+vec2(.0001));vAng=atan(d.y,d.x);vAx=d;float s=dot(d,uNotch.xy);float m=(1.-smoothstep(0.,.26,abs(position.y-uNotch.w)))*smoothstep(-.35,.75,s)*step(position.y,3.);float dep=min(m*uNotch.z,1.72);vN=dep;transformed.xz-=uNotch.xy*dep*aR*smoothstep(.0,.06,dep);}`,
    fpars: 'uniform float uCut,uGlow;varying float vN,vAng;varying vec2 vAx;\n#define q3(k,ky,o) vec3(ax.x*(k),p.y*(ky)+(o)*7.,ax.y*(k))\n', color: SEE.replace('SR', '.8') + `if(vBind.y<uCut)discard;float bh=0.;{vec3 p=vBind;vec2 ax=normalize(vAx);vec3 c=vec3(.3);float h=1.;${B}bh=h;float wd=smoothstep(.05,.13,vN);vec3 w=mix(vec3(.98,.70,.36),vec3(.80,.46,.2),vn(p*vec3(12.,70.,12.))*.7);c=mix(c,w,wd);bh=mix(bh,vn(p*vec3(20.,90.,20.)),wd);diffuseColor.rgb=c*(.72+.28*smoothstep(0.,.9,vBind.y));
vec3 wn=(vec4(normalize(vNormal),0.)*viewMatrix).xyz;float sw=smoothstep(.15,.5,dot(wn,normalize(vec3(.6,.55,.3)))+vn(p*vec3(6.,3.,6.))*.4-.25)*uSnow*(1.-wd);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,1.),sw*.85);}`,
    normal: 'normal=bumpN(normal,bh*.028,1.);', light: 'outgoingLight+=vec3(1.,.62,.2)*uGlow*(.35+.65*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));'
  })
}
// —— 叶簇贴图（2×2 图集）——
let ATLAS
function atlas() {
  if (ATLAS) return ATLAS; const R = rng(7)
  const leaf = (x, X, Y, l, w, a, L, lob) => { x.save(); x.translate(X, Y); x.rotate(a); const g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, `hsl(0 0% ${L * .72}%)`); g.addColorStop(1, `hsl(0 0% ${L}%)`); x.fillStyle = g; x.beginPath(); if (lob) { x.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const t = i / 12, r = w * Math.sin(Math.PI * Math.min(1, t * .93 + .07)) * (i % 2 ? 1.25 : .72); x.lineTo(l * t, -r) } for (let i = 12; i >= 0; i--) { const t = i / 12, r = w * Math.sin(Math.PI * Math.min(1, t * .93 + .07)) * (i % 2 ? 1.25 : .72); x.lineTo(l * t, r) } } else { x.moveTo(0, 0); x.quadraticCurveTo(l * .35, -w * 1.5, l, 0); x.quadraticCurveTo(l * .35, w * 1.5, 0, 0) } x.fill(); x.strokeStyle = `hsla(0 0% ${L * 1.25}% / .6)`; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .92, 0); x.stroke(); x.restore() }
  ATLAS = canvasTex(1024, 1024, (x) => {
    const Z = 512, cell = (cx, cy, fn) => { x.save(); x.beginPath(); x.rect(cx * Z, cy * Z, Z, Z); x.clip(); x.translate(cx * Z + Z / 2, cy * Z + Z / 2); fn(); x.restore() }
    const clump = (n, l, w, lob, rad) => () => { for (let i = 0; i < n; i++) { const t = i / n, a = R() * 6.283, r = (1 - t * .85) * rad * Math.sqrt(R()), X = Math.cos(a) * r, Y = Math.sin(a) * r; leaf(x, X, Y, l * (.7 + R() * .5), w * (.8 + R() * .4), a + (R() - .5) * 2.0, 44 + t * 42 + R() * 12, lob) } }
    cell(0, 0, clump(190, 60, 15, 0, 190)); cell(1, 0, clump(135, 86, 21, 1, 172))
    cell(0, 1, () => { // 松枝：横向主枝 + 针叶
      const tw = (X, Y, a, len, d) => { x.strokeStyle = 'hsl(0 0% 34%)'; x.lineWidth = 5 - d * 1.6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * len, Y + Math.sin(a) * len); x.stroke(); const n = len / 1.9; for (let i = 0; i < n; i++) { const t = i / n, px = X + Math.cos(a) * len * t, py = Y + Math.sin(a) * len * t; for (const s of [-1, 1]) { const na = a + s * (.55 + R() * .6), nl = (20 + R() * 15) * (1 - t * .35), g = 40 + t * 26 + R() * 26; x.strokeStyle = `hsl(0 0% ${g}%)`; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); x.stroke() } } }
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) tw(-240 + i * 50, 0, s * (.62 + R() * .25), (185 - i * 15) * (.85 + R() * .25), 1); tw(-252, 0, 0, 470, 0)
    })
    cell(1, 1, clump(70, 100, 17, 0, 95))
  }); ATLAS.generateMipmaps = true; return ATLAS
}
const fmat = {}
export function leafMat(key = 'leaf', o = {}) {
  if (fmat[key]) return fmat[key]; const map = atlas(), P = { map, alphaTest: .42, side: THREE.DoubleSide }
  const m = patch(new THREE.MeshStandardMaterial({ ...P, roughness: .72, vertexColors: true, envMapIntensity: .55 }), {
    key: 'leaf', noFlip: true, uniforms: { uGlow: { value: o.glow || 0 } }, world: WIND(1), fpars: 'uniform float uGlow;', color: `{vec2 dx=dFdx(vMapUv*1024.),dy=dFdy(vMapUv*1024.);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));diffuseColor.a*=1.+lod*.28;}` + SEE.replace('SR', '1.5') + `
diffuseColor.rgb*=.86+.3*vn(vWPos*1.1);{vec3 wn=(vec4(normalize(vNormal),0.)*viewMatrix).xyz;float sw=smoothstep(.1,.55,wn.y+vn(vWPos*2.6)*.5-.2)*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.91,1.)*(.55+.55*diffuseColor.g/max(max(diffuseColor.r,diffuseColor.b),.05)),sw*.9);}`,
    light: `{vec3 V=normalize(vViewPosition);vec3 ls=(viewMatrix*vec4(uSunDir,0.)).xyz;float b=pow(clamp(dot(-V,ls)*.55+.45,0.,1.),2.5);float w=clamp(dot(normal,ls)*.5+.5,0.,1.);outgoingLight+=diffuseColor.rgb*(uSunCol*(b*.8+w*.22)*(.35+.65*vColor.g)+uRim*.16);outgoingLight+=diffuseColor.rgb*uGlow*(.8+.5*sin(uTime*2.+vWPos.y));}`
  })
  m.depthMat = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, ...P }), { key: 'leafD', depth: true, world: WIND(1) }); return fmat[key] = m
}
// 卡片收集器
class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = [] }
  // 中心、右向量、上向量（半长）、图集格、法线函数、颜色亮度；seg>1 时沿右向下垂
  add(c, r, u, cell, nf, col, seg = 1, droop = 0) {
    const k = this.p.length / 3, U = cell[0] * .5, W = .5 - cell[1] * .5, q = new THREE.Vector3()
    for (let i = 0; i <= seg; i++) for (let j = 0; j < 2; j++) { const s = i / seg * 2 - 1, t = j * 2 - 1; q.copy(c).addScaledVector(r, s).addScaledVector(u, t); q.y -= droop * (i / seg) ** 2; this.p.push(q.x, q.y, q.z); const n = nf(q); this.n.push(n.x, n.y, n.z); this.u.push(U + (i / seg) * .5, W + j * .5); const b = typeof col === 'function' ? col(q) : col; this.c.push(b, b, b) }
    for (let i = 0; i < seg; i++) { const a = k + i * 2; this.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z)
function limbGeo(a, b, ra, rb, bend, seg = 6, rad = 7) { // 枝条
  const m = a.clone().lerp(b, .5).add(bend), c = new THREE.QuadraticBezierCurve3(a, m, b), g = new THREE.TubeGeometry(c, seg, 1, rad), P = g.attributes.position, R = new Float32Array(P.count)
  for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), r = lerp(ra, rb, i / seg); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; P.setXYZ(k, o.x + (P.getX(k) - o.x) * r, o.y + (P.getY(k) - o.y) * r, o.z + (P.getZ(k) - o.z) * r); R[k] = 0 } } g.computeVertexNormals(); g.deleteAttribute('uv'); g.setAttribute('aR', new THREE.BufferAttribute(R, 1)); return g
}
function trunkGeo(H, R, sd, o = {}) {
  const ys = [-.35, -.1, .05, .18, .3]; for (let y = .42; y < 1.2; y += .04) ys.push(y); for (let y = 1.35; y < H; y += H * .055) ys.push(y); ys.push(H)
  const n = o.seg || 22, p = [], r_ = [], id = [], bx = o.bend ?? .25
  const rad = (y, a) => { const t = clamp(y / H), base = R * (1 - (o.taper ?? .82) * Math.pow(t, 1.05)); const fl = Math.exp(-Math.max(y, 0) * (3.4 / (R * 3 + .4))) * R * (o.flare ?? .85) * (.45 + .55 * Math.pow(Math.abs(Math.sin(a * 2.5 + sd)), 1.6)); const nz = (noise3(Math.cos(a) * 2.2 + sd, y * 1.1, Math.sin(a) * 2.2) - .5) * R * .3 + (noise3(Math.cos(a) * 7 + sd, y * 1.6, Math.sin(a) * 7) - .5) * R * .16; return Math.max(base + fl + nz * (1 - t * .6), .012) }
  for (const y of ys) { const t = clamp(y / H), cx = Math.sin(t * 2.6 + sd) * bx * t, cz = Math.cos(t * 2.1 + sd * 2) * bx * t - Math.cos(sd * 2) * 0; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = rad(y, i === n ? 0 : a); p.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); r_.push(R) } }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; id.push(a, b, a + 1, a + 1, b, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r_, 1)); g.setIndex(id); g.computeVertexNormals()
  const N = g.attributes.normal; for (let j = 0; j < ys.length; j++) { const a = j * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z); N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l) }
  g.at = y => { const t = clamp(y / H); return V(Math.sin(t * 2.6 + sd) * bx * t, y, Math.cos(t * 2.1 + sd * 2) * bx * t) }; return g
}
const CACHE = {}
export function treeGeo(type, v = 0) {
  const key = type + v; if (CACHE[key]) return CACHE[key]; const S = SPEC[type], R = rng(v * 97 + type.length * 31 + S.H * 7), { H } = S, C = new Cards(), parts = []; const T = trunkGeo(H * (type === 'oak' ? .8 : .97), S.R, v * 1.7 + 1, { seg: type === 'snag' ? 34 : 22, taper: type === 'snag' ? .62 : type === 'oak' ? .7 : .86, bend: type === 'birch' ? .5 : type === 'oak' ? .4 : .22, flare: type === 'birch' ? .5 : type === 'snag' ? 1.1 : .85 }); parts.push(T)
  if (type === 'pine') {
    const y0 = 2.5 + v * .35, tiers = 13; for (let k = 0; k < tiers; k++) { const t = k / (tiers - 1), y = lerp(y0, H - .55, Math.pow(t, .92)), L = lerp(2.35, .42, Math.pow(t, .8)) * (.9 + R() * .25), n = Math.round(lerp(9, 5, t)), a0 = R() * 6.28
      for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (R() - .5) * .35, l = L * (.78 + R() * .38), d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x), o = T.at(y + (R() - .5) * .25), up = lerp(-.12, .42, t), dir = V(d.x, up, d.z).normalize(), c = o.clone().addScaledVector(dir, l * .5), ax = T.at(y - .5)
        const nf = q => V(q.x - ax.x, (q.y - ax.y) * .9 + .75, q.z - ax.z).normalize(), col = q => clamp(.34 + .72 * Math.hypot(q.x - o.x, q.z - o.z) / L) * lerp(.8, 1.08, t)
        const roll = (R() - .5) * .5, u = s.clone().multiplyScalar(l * .37).add(V(0, roll * l * .3, 0)); C.add(c, dir.clone().multiplyScalar(l * .55), u, [0, 1], nf, col, 3, l * .30); if (i % 2 === 0) C.add(c.clone().add(V(0, .04, 0)), dir.clone().multiplyScalar(l * .52), V(0, l * .22, 0).addScaledVector(s, .06), [0, 1], nf, q => col(q) * .9, 3, l * .30) }
      if (k % 2 === 0 && k < 9) for (let i = 0; i < 3; i++) { const a = R() * 6.28, o = T.at(y); parts.push(limbGeo(o, o.clone().add(V(Math.cos(a) * L * .6, -.08, Math.sin(a) * L * .6)), .035, .008, V(0, .06, 0), 4, 5)) } }
    for (let i = 0; i < 4; i++) { const a = i * 1.57, o = T.at(H - .3); C.add(o.clone().add(V(0, .25, 0)), V(0, .55, 0), V(Math.cos(a) * .22, 0, Math.sin(a) * .22), [0, 1], q => V(Math.cos(a), .8, Math.sin(a)).normalize(), 1.1) }
    for (let i = 0; i < 6; i++) { const y = 1.4 + R() * 1.4, a = R() * 6.28, o = T.at(y); parts.push(limbGeo(o, o.clone().add(V(Math.cos(a) * .5, .02, Math.sin(a) * .5)), .028, .008, V(0, -.03, 0), 3, 5)) }
  } else if (type === 'snag') {
    for (let i = 0; i < 9; i++) { const y = 4.5 + i * 1.05, a = i * 2.4 + R(), o = T.at(y), l = 3.4 - i * .22, e = o.clone().add(V(Math.cos(a) * l, 1.2 + R(), Math.sin(a) * l)); parts.push(limbGeo(o, e, .3 - i * .022, .05, V(0, -.5 + R() * .4, 0), 9, 9)); for (let j = 0; j < 3; j++) { const q = o.clone().lerp(e, .45 + j * .2), b = a + (R() - .5) * 2; parts.push(limbGeo(q, q.clone().add(V(Math.cos(b) * 1.1, .5 + R() * .7, Math.sin(b) * 1.1)), .07, .012, V(0, .1, 0), 5, 6)) } }
  } else {
    const birch = type === 'birch', cen = V(0, H * (birch ? .66 : .68), 0).add(T.at(H * .6).setY(0)), bl = [], nb = birch ? 9 : 12
    for (let i = 0; i < nb; i++) { const a = i * 2.39996 + R() * .5, t = i / (nb - 1); if (birch) bl.push([T.at(H * lerp(.40, .95, t)).add(V(Math.cos(a) * lerp(1.05, .2, t), 0, Math.sin(a) * lerp(1.05, .2, t))), lerp(1.12, .72, t)]); else { const rr = i < 7 ? 1.95 : i < 11 ? 1.05 : 0; bl.push([cen.clone().add(V(Math.cos(a) * rr, i < 7 ? -.55 + R() * .5 : i < 11 ? .95 + R() * .3 : 1.65, Math.sin(a) * rr)), i < 7 ? 1.35 : 1.25]) } }
    for (const [c, r] of bl) { const y = clamp(c.y - (birch ? 1.1 : 1.5), 1.9, H * .74), o = T.at(y); parts.push(limbGeo(o, c, birch ? .05 : .13, .015, V(0, birch ? .1 : -.25, 0), 6, 7)) }
    for (const [c, r] of bl) { const n = Math.round((birch ? 34 : 46) * r * r * .8); for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - z * z), d = V(Math.cos(a) * q, z, Math.sin(a) * q); if (d.y < -.72) continue; const p = c.clone().addScaledVector(d, r * (.72 + R() * .33)), sz = (birch ? .52 : .62) * (.8 + R() * .5)
        const rd = V(R() - .5, R() - .5, R() - .5).normalize(), nn = d.clone().multiplyScalar(.75).add(rd).normalize(), rx = V(0, 1, 0).cross(nn).normalize(), uy = nn.clone().cross(rx), ro = R() * 6.28, r2 = rx.clone().multiplyScalar(Math.cos(ro)).addScaledVector(uy, Math.sin(ro)), u2 = uy.multiplyScalar(Math.cos(ro)).addScaledVector(rx, -Math.sin(ro))
        const ao = clamp(.42 + .36 * (p.y - cen.y + 1.6) / 3 + .32 * clamp(p.distanceTo(cen) / (birch ? 2.4 : 2.9))), nrm = d.clone().multiplyScalar(.6).add(p.clone().sub(cen).normalize().multiplyScalar(.75)).add(V(0, .22, 0)).normalize(); C.add(p, r2.multiplyScalar(sz), u2.multiplyScalar(sz), birch ? [0, 0] : [1, 0], () => nrm, ao * (.88 + R() * .24)) } }
  }
  for (const g of parts) { g.deleteAttribute('uv') } const trunk = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)), leaf = C.p.length ? C.geo() : null
  // 树桩：同样的根部轮廓 + 年轮截面
  const cut = CUT, sg = trunkGeo(H * (type === 'oak' ? .8 : .97), S.R, v * 1.7 + 1, { seg: type === 'snag' ? 34 : 22, taper: type === 'snag' ? .62 : type === 'oak' ? .7 : .86, bend: type === 'birch' ? .5 : type === 'oak' ? .4 : .22, flare: type === 'birch' ? .5 : type === 'snag' ? 1.1 : .85 })
  return CACHE[key] = { trunk, leaf, stump: sg, top: T.at(H * .9), at: T.at, H, R: S.R }
}
let RING; export const ringTex = () => RING || (RING = canvasTex(256, 256, (x, w) => { x.fillStyle = '#e6bd80'; x.fillRect(0, 0, w, w); const R = rng(5); for (let r = 126; r > 2; r -= 5 + R() * 5) { x.strokeStyle = `rgba(${120 + R() * 40},${70 + R() * 25},30,${.35 + R() * .4})`; x.lineWidth = 1.5 + R() * 2.4; x.beginPath(); for (let a = 0; a <= 6.4; a += .15) { const q = r + Math.sin(a * 3 + 1) * 2.5 + Math.sin(a * 7) * 1.2; x.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q) } x.stroke() } for (let i = 0; i < 7; i++) { const a = R() * 6.28; x.strokeStyle = 'rgba(90,50,20,.55)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 95 * R(), 128 + Math.sin(a) * 95 * R()); x.stroke() } }))
const ringM = {}; export const ringMat = c => ringM[c] || (ringM[c] = stdMat({ map: ringTex(), color: new THREE.Color(c).lerp(new THREE.Color('#fff'), .25), rough: .8, rim: .4 }))
const logG = {}; export function makeLog(type, len = .95) {
  const S = SPEC[type], r = type === 'snag' ? .2 : .115 + S.R * .16; if (!logG[type]) { const g = new THREE.CylinderGeometry(r, r * 1.04, len, 16, 4, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + (noise3(Math.cos(a) * 3, P.getY(i) * 4, Math.sin(a) * 3) - .5) * .18; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); P.setY(i, P.getY(i)) } g.setAttribute('aR', new THREE.Float32BufferAttribute(new Float32Array(P.count), 1)); g.computeVertexNormals(); const c1 = new THREE.CircleGeometry(r * 1.02, 18); c1.rotateX(-Math.PI / 2); c1.translate(0, len / 2 - .004, 0); const c2 = new THREE.CircleGeometry(r * 1.05, 18); c2.rotateX(Math.PI / 2); c2.translate(0, -len / 2 + .004, 0); logG[type] = [g, mergeGeometries([c1, c2]), barkMat(S.bark), r] }
  const [g, c, m] = logG[type], o = grp(mesh(g, m), mesh(c, ringMat(S.wood))); o.r = r; o.type = type; o.value = S.value; return o
}

export class Forest {
  constructor(scene, terrain) { this.scene = scene; this.terrain = terrain; this.trees = []; this.stumps = []; this.group = new THREE.Group(); scene.add(this.group); this.inst = [] }
  build(t, seed, avoid) {
    this.theme = t; const R = rng(seed * 31 + 5), mix = t.mix, tot = Object.values(mix).reduce((a, b) => a + b, 0), roll = () => { let r = R() * tot; for (const k in mix) if ((r -= mix[k]) < 0) return k; return 'pine' }
    const put = (type, x, z, far) => { const s = (far ? .95 : .9) + R() * .28, T = { type, v: R.int(0, 1), x, z, y: this.terrain.h(x, z) - .04, s, yaw: R() * 6.283, far, hp: SPEC[type].hp, max: SPEC[type].hp, r: SPEC[type].R * s, h: SPEC[type].H * s, state: 'up', tint: R() }; this.trees.push(T); return T }
    let tries = 0, n = 0; const goal = t.trees || 120; if (t.boss) { const b = put('snag', 0, -26); b.s = 1; b.r = SPEC.snag.R; b.h = SPEC.snag.H; b.boss = true }
    while (n < goal && tries++ < 6000) { const a = R() * 6.283, r = Math.sqrt(lerp(.045, 1, R())) * 47, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < 10.5 || avoid(x, z)) continue; const ty = roll(); if (this.trees.some(q => Math.hypot(q.x - x, q.z - z) < (q.boss ? 9 : 2.9 + (ty === 'oak' ? 1 : 0)))) continue; if (vnoise(x * .06 + seed, z * .06) < .3) continue; put(ty, x, z); n++ }
    for (let i = 0; i < (t.gold ?? 2); i++) { const c = this.trees.filter(q => !q.far && !q.boss && Math.hypot(q.x, q.z) > 24), q = c[R.int(0, c.length - 1)]; if (q) { q.type = 'gold'; q.hp = q.max = SPEC.gold.hp; q.r = SPEC.gold.R * q.s; q.h = SPEC.gold.H * q.s } }
    tries = 0; n = 0; while (n < 420 && tries++ < 9000) { const a = R() * 6.283, r = 51 + Math.pow(R(), 1.3) * 52, x = Math.cos(a) * r, z = Math.sin(a) * r; if (this.trees.some(q => q.far && Math.hypot(q.x - x, q.z - z) < 2.5)) continue; put(R() < .3 && t.farMix ? roll() : t.farMix || 'pine', x, z, true); n++ }
    const by = {}; for (const q of this.trees) (by[q.type + q.v + (q.far ? 'f' : '')] ||= []).push(q); const M = new THREE.Matrix4(), c = new THREE.Color(), c2 = new THREE.Color()
    for (const k in by) { const L = by[k], q0 = L[0], g = treeGeo(q0.type, q0.v), tr = new THREE.InstancedMesh(g.trunk, this.bark(q0.type), L.length), lf = g.leaf && new THREE.InstancedMesh(g.leaf, this.leafM(q0.type), L.length); for (const m of [tr, lf]) if (m) { m.castShadow = !q0.far; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); this.inst.push(m) } if (lf) lf.customDepthMaterial = lf.material.depthMat
      L.forEach((q, i) => { q.tr = tr; q.lf = lf; q.i = i; q.g = g; this.mat(q, M); tr.setMatrixAt(i, M); if (lf) { lf.setMatrixAt(i, M); q.col = this.color(q.type, q.tint).clone(); lf.setColorAt(i, q.col) } }) }
  }
  bark(type) { return this['b' + type] || (this['b' + type] = barkMat(SPEC[type].bark, type === 'gold' ? { uGlow: { value: .16 } } : NOP)) }
  leafM(type) { return leafMat(type === 'gold' ? 'leafg' : 'leaf', { glow: type === 'gold' ? .5 : 0 }) }
  color(type, k) { const a = this.theme.leaf[type] || ['#d9a21c', '#ffd54a'], c = new THREE.Color(a[0]).lerp(new THREE.Color(a[1]), k); if (a[2] && k > .72) c.lerp(new THREE.Color(a[2]), (k - .72) / .28); return c }
  mat(q, M) { return M.compose(V(q.x, q.y, q.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), q.yaw), V(q.s, q.s, q.s)) }
  near(x, z, r, f) { const o = []; for (const q of this.trees) if (!q.far && q.state === 'up' && Math.hypot(q.x - x, q.z - z) < r + q.r && (!f || f(q))) o.push(q); return o }
  activate(q) { // 换成独立网格，才能砍缺口/倒下
    if (q.mesh) return q.mesh; const Z = new THREE.Matrix4().makeScale(0, 0, 0); q.tr.setMatrixAt(q.i, Z); q.tr.instanceMatrix.needsUpdate = true; if (q.lf) { q.lf.setMatrixAt(q.i, Z); q.lf.instanceMatrix.needsUpdate = true }
    q.u = { uNotch: { value: new THREE.Vector4(0, 1, 0, CUT) }, uCut: { value: -9 }, uGlow: { value: q.type === 'gold' ? .16 : 0 } }; const g = new THREE.Group(), m = barkMat(SPEC[q.type].bark, q.u), tm = mesh(q.g.trunk, m); tm.frustumCulled = false; g.add(tm); let lm = null
    if (q.g.leaf) { lm = new THREE.InstancedMesh(q.g.leaf, this.leafM(q.type), 1); lm.setMatrixAt(0, new THREE.Matrix4()); lm.setColorAt(0, q.col); lm.castShadow = lm.receiveShadow = true; lm.customDepthMaterial = lm.material.depthMat; lm.frustumCulled = false; g.add(lm) }
    g.position.set(q.x, q.y, q.z); g.rotation.y = q.yaw; g.scale.setScalar(q.s); this.group.add(g); q.mesh = g; q.tm = tm; q.lm = lm; q.wob = 0; return g
  }
  notch(q, dx, dz, k) { this.activate(q); const c = Math.cos(q.yaw), s = Math.sin(q.yaw); q.u.uNotch.value.set(dx * c - dz * s, dx * s + dz * c, k, CUT) }
  stump(q) { // 倒下时留下树桩
    const S = SPEC[q.type], u = { uNotch: { value: q.u.uNotch.value.clone() }, uCut: { value: -9 }, uGlow: { value: 0 } }, geo = q.g.stump.clone(), P = geo.attributes.position, idx = geo.index.array, keep = []; for (let i = 0; i < P.count; i++) if (P.getY(i) > CUT) P.setY(i, CUT + (noise3(P.getX(i) * 14, 3, P.getZ(i) * 14) - .4) * .05); for (let i = 0; i < idx.length; i += 3) if (P.getY(idx[i]) < CUT + .06 || P.getY(idx[i + 1]) < CUT + .06) keep.push(idx[i], idx[i + 1], idx[i + 2]); geo.setIndex(keep.slice(0, keep.length)); u.uNotch.value.z = 0
    const rr = S.R * 1.0, cap = new THREE.CircleGeometry(rr * 1.08, 28); cap.rotateX(-Math.PI / 2); const cp = cap.attributes.position; for (let i = 0; i < cp.count; i++) cp.setY(i, (noise3(cp.getX(i) * 18, 9, cp.getZ(i) * 18) - .5) * .045); cap.computeVertexNormals()
    const o = q.g.at(CUT), g = grp(mesh(cutTop(geo), barkMat(S.bark, u)), mesh(cap, ringMat(S.wood), [o.x, CUT + .004, o.z])); g.position.copy(q.mesh.position); g.rotation.y = q.yaw; g.scale.setScalar(q.s); this.group.add(g); const st = { x: q.x, z: q.z, y: q.y, r: q.r, mesh: g, type: q.type, top: q.y + CUT * q.s }; this.stumps.push(st)
    const c2 = mesh(cap, ringMat(S.wood), [o.x, CUT + .006, o.z]); c2.rotation.x = Math.PI; q.tm.parent.add(c2); q.u.uCut.value = CUT; q.u.uNotch.value.z = 0; return st
  }
  dispose() { this.scene.remove(this.group); for (const m of this.inst) m.dispose?.() }
}
function cutTop(g) { const P = g.attributes.position; g = g.toNonIndexed(); const p = g.attributes.position; const out = [], names = ['position', 'normal', 'aR']; for (let i = 0; i < p.count; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) <= CUT + .06 && Math.min(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < CUT - .001) out.push(i); const n = new THREE.BufferGeometry(); for (const k of names) { const a = g.attributes[k], s = a.itemSize, arr = new Float32Array(out.length * 3 * s); out.forEach((i, j) => { for (let q = 0; q < 3 * s; q++) arr[j * 3 * s + q] = a.array[i * s + q] }); n.setAttribute(k, new THREE.BufferAttribute(arr, s)) } return n }
const vnoise = (x, z) => noise3(x, 4.2, z)
