// 机器人试玩：五天各开一页并行，固定步长快进，不逐帧渲染；检查报错并统计难度
import { open } from './browser.mjs'
const days = process.argv.slice(2).map(Number), { b } = await open(640, 360)
const bot = async d => {
  await api.start(d); manual = true; const g = window.game; let res = null; g.onEnd = r => { res = r }; const t0 = performance.now(); let mr = 0, n = 0, tq = 0, tick = 0, side = 1, last = { x: 0, z: 0 }, stuck = 0, detour = 0; const D = (x, z) => Math.hypot(g.player.pos.x - x, g.player.pos.z - z), P = g.player, F = g.world.forest
  const go = (x, z, near) => { const a = Math.atan2(-(x - P.pos.x), -(z - P.pos.z)); g.yaw = a + (detour > 0 ? side * 1.1 : 0); detour -= 1 / 60; g.input.x = 0; g.input.z = D(x, z) > near ? 1 : 0; g.input.run = P.stam > .35; if (++tick % 30 === 0) { if (g.input.z && Math.hypot(P.pos.x - last.x, P.pos.z - last.z) < .5) { side *= -1; detour = .8 } last = { x: P.pos.x, z: P.pos.z } } return D(x, z) <= near }
  while (n < 60 * 330 && !res && performance.now() - t0 < 20000) { n++; g.input.e = false
    const danger = g.foes.some(f => f.charge > .9 && f.tg === P) || g.bombs.some(q => !q.back && q.T - q.t < .5 && D(q.to.x, q.to.z) < 2.4); if (danger && P.stam > .35 && Math.random() < .12) { g.input.x = side; g.press('roll') }
    const lg = g.logs.filter(l => l.state === 'ground').sort((a, c) => D(a.pos.x, a.pos.z) - D(c.pos.x, c.pos.z))[0]
    if (g.theme.boss) { const s = g.snag; if (go(s.x, s.z + s.r + .9, 1.0) || D(s.x, s.z) < s.r + 1.1) { g.yaw = Math.atan2(-(s.x - P.pos.x), -(s.z - P.pos.z)) + 0; if (P.pos.z > s.z) { const a = 1.9; go(s.x + Math.sin(a) * 1.9, s.z - 1.6, .3) } const t = g.time - g.lastHit; if (!P.act && (t > 1 || Math.abs(t - .56) < .05)) { g.yaw = Math.atan2(-(s.x - P.pos.x), -(s.z - P.pos.z)); g.press('swing') } } }
    else if (g.quota >= g.theme.quota && !g.back.length) { if (!tq) tq = g.time; if (go(3.4 + Math.sin(.55) * 1.2, -1.2 + Math.cos(.55) * 1.2, 2.6)) g.input.e = true }
    else if (g.back.length >= g.cap || (g.back.length && !lg && g.quota + g.back.length >= g.theme.quota)) go(g.world.drop.x, g.world.drop.z, 1.6)
    else if (lg && !g.falling.length) go(lg.pos.x, lg.pos.z, .4)
    else if (!g.falling.length) { const c = F.trees.filter(q => !q.far && q.state === 'up' && q.type !== 'gold' && q.type !== 'oak').sort((a, c) => D(a.x, a.z) - D(c.x, c.z))[0]; if (go(c.x, c.z, c.r + .95)) { const t = g.time - g.lastHit; if (!P.act && (t > 1 || Math.abs(t - .56) < .05)) g.press('swing') } } else g.input.z = 0
    g.update(1 / 60); mr = Math.max(mr, Math.round(g.rage)); if (n % 240 === 0) await new Promise(r => setTimeout(r)) }
  return { 天: d, 结束: g.ended, 赢: g.ended && P.hp > 0, 游戏秒: Math.round(g.time), 最高警戒: mr, 达标秒: Math.round(tq), 剩余: Math.round(g.left), 血: P.hp + '/' + P.max, 木材: g.quota, 钱: g.coins, ...g.stat, 警戒: Math.round(g.rage), 枯木: g.snag ? g.snag.hp.toFixed(1) : '', 每步毫秒: ((performance.now() - t0) / n).toFixed(2) }
}
const r = await Promise.allSettled(days.map(async d => { const p = await b.newPage(); p.on('pageerror', e => console.log('第' + d + '天 报错', e.stack?.slice(0, 400))); await p.addInitScript(() => { Element.prototype.requestPointerLock = () => Promise.resolve() }); await p.goto('http://localhost:5506/'); await p.waitForFunction('window.api', null, { timeout: 40000 }); return p.evaluate(bot, d) }))
for (const x of r) console.log(x.status === 'fulfilled' ? JSON.stringify(x.value) : String(x.reason).slice(0, 500)); await b.close()
