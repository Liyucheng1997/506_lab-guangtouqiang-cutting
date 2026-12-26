// 测试用无头浏览器：指针锁定换成模拟，绝不影响真实鼠标；强制静音
import { chromium } from 'playwright-core'
const stub = () => {
  let el = null; const fire = () => setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')))
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => el })
  Element.prototype.requestPointerLock = function () { el = this; fire(); return Promise.resolve() }
  Document.prototype.exitPointerLock = function () { if (el) { el = null; fire() } }
}
export async function open(w = 1280, h = 720) {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } })
  await p.addInitScript(stub); p.on('console', m => { const t = m.text(); if (!/\[vite\]/.test(t)) console.log('[' + m.type() + ']', t.slice(0, 900)) }); p.on('pageerror', e => console.log('PAGEERR', e.stack?.slice(0, 700))); return { b, p }
}
