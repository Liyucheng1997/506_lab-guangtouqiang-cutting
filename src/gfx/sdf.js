// 雕刻建模：用一组平滑融合的距离场图元“捏”出形体，再提取网格、自动蒙皮、烘焙环境遮蔽
import * as THREE from 'three'
import { clamp } from '../core/util.js'
const C = new THREE.Color()
const rgb = c => { C.set(c); return [C.r, C.g, C.b] }
const len = Math.hypot

export class Sculpt {
  constructor(rig, opt = {}) {
    this.rig = rig; this.prims = []; this.voxel = opt.voxel || .016; this.soft = opt.soft || .035
    this.disp = opt.disp || null; this.k = opt.k ?? .03; this.color = opt.color || '#ffffff'; this.fur = opt.fur ?? 0
    this.d = 0; this.r = this.g = this.b = 1; this.f = 0
  }
  _push(bone, c, R, fn, o = {}) {
    let dist = fn
    if (o.rot) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).transpose().elements
      dist = (x, y, z) => fn(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z)
    }
    this.prims.push({ bone: this.rig ? this.rig.index[bone] ?? 0 : 0, c, R, fn: dist, k: o.k ?? this.k, col: rgb(o.color || this.color), fur: o.fur ?? this.fur, op: o.op || 'add', ck: o.ck ?? .012 })
    return this
  }
  ball(bone, c, r, o) {
    if (typeof r === 'number') return this._push(bone, c, r, (x, y, z) => len(x, y, z) - r, o)
    const [a, b, e] = r
    return this._push(bone, c, Math.max(a, b, e), (x, y, z) => {
      const k0 = len(x / a, y / b, z / e), k1 = len(x / (a * a), y / (b * b), z / (e * e))
      return k1 < 1e-6 ? -Math.min(a, b, e) : k0 * (k0 - 1) / k1
    }, o)
  }
  cap(bone, a, b, ra, rb = ra, o) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz || 1e-9
    return this._push(bone, a, Math.sqrt(L) + Math.max(ra, rb), (x, y, z) => {
      const t = clamp((x * bx + y * by + z * bz) / L)
      return len(x - bx * t, y - by * t, z - bz * t) - (ra + (rb - ra) * t)
    }, o)
  }
  // 多段平滑管
  path(bone, pts, rs, o) { for (let i = 0; i < pts.length - 1; i++) this.cap(Array.isArray(bone) ? bone[i] : bone, pts[i], pts[i + 1], rs[i] ?? rs, rs[i + 1] ?? rs[i] ?? rs, o); return this }
  box(bone, c, h, r = .01, o) {
    return this._push(bone, c, len(...h) + r, (x, y, z) => {
      const X = Math.abs(x) - h[0] + r, Y = Math.abs(y) - h[1] + r, Z = Math.abs(z) - h[2] + r
      return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r
    }, o)
  }
  ring(bone, c, R, r, o = {}) {
    const sy = o.sy || 1, sx = o.sx || 1, sz = o.sz || 1
    return this._push(bone, c, R * Math.max(sx, sz) + r * sy, (x, y, z) => len(len(x / sx, z / sz) - R, y / sy) - r, o)
  }
  // 贴着另一个雕刻体的薄层（背带、腰带）
  shell(other, bone, c, R, off, th, mask, o) {
    this.weightsFrom = other
    return this._push(bone, [0, 0, 0], 99, (x, y, z) => { const m = mask(x, y, z); if (m > .05) return m; other.eval(x, y, z); return Math.max(Math.abs(other.d - off) - th, m) }, { k: .004, ...o }), this.bounds = { c, R }, this
  }
  mirror(fn) { fn(1, 'L'); fn(-1, 'R'); return this }
  eval(x, y, z, wantCol) {
    let d = 1e3, r = 1, g = 1, b = 1, f = 0
    for (const p of this.prims) {
      const X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2]
      if (p.R < 50 && p.op !== 'add' && len(X, Y, Z) - p.R > p.k + p.ck) continue
      if (p.R < 50 && len(X, Y, Z) - p.R * 1.05 > Math.max(d, 0) + p.k + .02 && d < 900) continue
      const e = p.fn(X, Y, Z)
      if (p.op === 'add') {
        if (d > 900) { d = e; if (wantCol) { [r, g, b] = p.col; f = p.fur } continue }
        const h = clamp(.5 + .5 * (d - e) / Math.max(p.k, 1e-5))
        const nd = d + (e - d) * h - p.k * h * (1 - h)
        if (wantCol) { const c = clamp(.5 + .5 * (d - e) / Math.max(Math.min(p.k, p.ck * 2), 1e-4)); r += (p.col[0] - r) * c; g += (p.col[1] - g) * c; b += (p.col[2] - b) * c; f += (p.fur - f) * h }
        d = nd
      } else if (p.op === 'sub') {
        const h = clamp(.5 - .5 * (d + e) / Math.max(p.k, 1e-5)); d = d + (-e - d) * h + p.k * h * (1 - h)
        if (wantCol && p.paint !== false && h > .5) { r += (p.col[0] - r) * h * .0 }
      } else if (p.op === 'paint' && wantCol) {
        const c = clamp(.5 - e / (2 * p.ck)); const s = c * c * (3 - 2 * c)
        r += (p.col[0] - r) * s; g += (p.col[1] - g) * s; b += (p.col[2] - b) * s; if (p.fur !== undefined) f += (p.fur - f) * s
      }
    }
    if (this.disp) d += this.disp(x, y, z)
    this.d = d; if (wantCol) { this.r = r; this.g = g; this.b = b; this.f = f }
    return d
  }
  weights(x, y, z, W) {
    if (this.weightsFrom) return this.weightsFrom.weights(x, y, z, W)
    W.fill(0); let m = 1e9; const D = this._D || (this._D = new Float32Array(this.prims.length))
    this.prims.forEach((p, i) => { if (p.op !== 'add') return; D[i] = p.fn(x - p.c[0], y - p.c[1], z - p.c[2]); if (D[i] < m) m = D[i] })
    this.prims.forEach((p, i) => { if (p.op === 'add') W[p.bone] = Math.max(W[p.bone], Math.exp(-(D[i] - m) / this.soft)) })
  }
  build({ occluders = [], ao = .9 } = {}) {
    const v = this.voxel; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    if (this.bounds) { const { c, R } = this.bounds; for (let i = 0; i < 3; i++) { lo[i] = c[i] - R[i]; hi[i] = c[i] + R[i] } }
    else for (const p of this.prims) if (p.op === 'add') for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.c[i] - p.R); hi[i] = Math.max(hi[i], p.c[i] + p.R) }
    lo = lo.map(a => a - v * 3); const n = hi.map((a, i) => Math.ceil((a + v * 3 - lo[i]) / v) + 1), [nx, ny, nz] = n
    const F = new Float32Array(nx * ny * nz).fill(1), B = 5, diag = B * v * .5 * 1.7321
    for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
      const h = B * v / 2, d = this.eval(lo[0] + bx * v + h, lo[1] + by * v + h, lo[2] + bz * v + h)
      const far = Math.abs(d) > diag * 1.7 + v * 2, sg = d > 0 ? 1 : -1
      for (let z = bz; z < Math.min(bz + B, nz); z++) for (let y = by; y < Math.min(by + B, ny); y++) for (let x = bx; x < Math.min(bx + B, nx); x++)
        F[x + nx * (y + ny * z)] = far ? sg : this.eval(lo[0] + x * v, lo[1] + y * v, lo[2] + z * v)
    }
    // surface nets
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], at = (x, y, z) => x + nx * (y + ny * z)
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c8 = new Float32Array(8)
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      let mask = 0
      for (let i = 0; i < 8; i++) { c8[i] = F[at(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; if (c8[i] < 0) mask |= 1 << i }
      if (mask === 0 || mask === 255) continue
      let sx = 0, sy = 0, sz = 0, c = 0
      for (const [a, b] of E) { const A = c8[a], Bv = c8[b]; if ((A < 0) === (Bv < 0)) continue; const t = A / (A - Bv); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++ }
      id[at(x, y, z)] = P.length / 3; P.push(lo[0] + (x + sx / c) * v, lo[1] + (y + sy / c) * v, lo[2] + (z + sz / c) * v)
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c) }
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const s = F[at(x, y, z)] < 0
      if (s !== F[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], s)
      if (s !== F[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], s)
      if (s !== F[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], s)
    }
    const N = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), fur = new Float32Array(N)
    const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), nb = this.rig ? this.rig.list.length : 1, W = new Float32Array(nb), e = v * .6, occ = [this, ...occluders]
    for (let i = 0; i < N; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a, b, c, l
      for (let it = 0; it < 2; it++) {
        a = this.eval(x + e, y, z) - this.eval(x - e, y, z); b = this.eval(x, y + e, z) - this.eval(x, y - e, z); c = this.eval(x, y, z + e) - this.eval(x, y, z - e)
        l = len(a, b, c) || 1; a /= l; b /= l; c /= l
        if (it === 0) { const d = clamp(this.eval(x, y, z), -v, v) * .8; x -= a * d; y -= b * d; z -= c * d }
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor[i * 3] = a; nor[i * 3 + 1] = b; nor[i * 3 + 2] = c
      this.eval(x, y, z, true); let { r, g, b: bl, f } = this
      let o = 0, w = 1
      for (let j = 1; j <= 5; j++) { const h = .028 * j; let d = 1e3; for (const s of occ) d = Math.min(d, s.eval(x + a * h, y + b * h, z + c * h)); o += clamp(h - d, 0, h) * w; w *= .75 }
      const k = 1 - clamp(o * 5.5 * ao, 0, .82), kk = k * .35 + .65
      col[i * 3] = r * k * (kk * .1 + .9) + r * r * (1 - k) * .25; col[i * 3 + 1] = g * k; col[i * 3 + 2] = bl * k
      fur[i] = f
      this.weights(x, y, z, W)
      let sum = 0
      for (let q = 0; q < 4; q++) { let m = -1, mv = .015; for (let j = 0; j < nb; j++) if (W[j] > mv) { mv = W[j]; m = j } if (m < 0) break; si[i * 4 + q] = m; sw[i * 4 + q] = mv; sum += mv; W[m] = 0 }
      for (let q = 0; q < 4; q++) sw[i * 4 + q] /= sum || 1
    }
    const G = new THREE.BufferGeometry()
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setAttribute('aFur', new THREE.BufferAttribute(fur, 1))
    if (this.rig) { G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)) }
    G.setIndex(I); return G
  }
}

// 毛发层：把底层网格复制成多层外壳
export function furGeometry(geo, n) {
  const src = geo.attributes, N = src.position.count, idx = geo.index.array, fur = src.aFur.array, G = new THREE.BufferGeometry()
  const keep = []; for (let i = 0; i < idx.length; i += 3) if (fur[idx[i]] > .04 || fur[idx[i + 1]] > .04 || fur[idx[i + 2]] > .04) keep.push(idx[i], idx[i + 1], idx[i + 2])
  for (const k of ['position', 'normal', 'color', 'aFur', 'skinIndex', 'skinWeight']) {
    const a = src[k]; if (!a) continue
    const arr = new a.array.constructor(a.array.length * n); for (let i = 0; i < n; i++) arr.set(a.array, i * a.array.length)
    G.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize))
  }
  const sh = new Float32Array(N * n), I = new Uint32Array(keep.length * n)
  for (let i = 0; i < n; i++) { sh.fill((i + 1) / n, i * N, (i + 1) * N); for (let j = 0; j < keep.length; j++) I[i * keep.length + j] = keep[j] + i * N }
  G.setAttribute('aShell', new THREE.BufferAttribute(sh, 1)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G
}
