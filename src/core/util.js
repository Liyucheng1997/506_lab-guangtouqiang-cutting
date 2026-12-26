import * as THREE from 'three'
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt))
export const TAU = Math.PI * 2
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d }
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt))
export function rng(seed) {
  let s = seed >>> 0
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => Math.floor(f.range(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.sign = () => f() < .5 ? -1 : 1
  return f
}
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a)
export const pick = a => a[Math.floor(Math.random() * a.length)]
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 }
export function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w)
  const L = (a, b, t) => a + (b - a) * t
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
    L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w)
}
export const fbm = (x, y, z, o = 4) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); n += a; a *= .5; x *= 2.03; y *= 2.03; z *= 2.03 } return s / n }
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
// 点到线段的水平距离，返回 [距离, 参数t]
export function segDist2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-6, t = clamp(((px - ax) * dx + (pz - az) * dz) / l)
  return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t]
}
export const ease = {
  out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375 }
}
