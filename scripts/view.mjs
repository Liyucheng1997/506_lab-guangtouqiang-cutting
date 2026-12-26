// 用法: node scripts/view.mjs 输出目录 宽 高 查询串...   多个视图并行截图，页面一报错立即退出
import { open } from './browser.mjs'
const [out, w, h, ...qs] = process.argv.slice(2), { b, p } = await open(+w, +h)
const shot = async (q, i) => {
  const page = i ? await b.newPage({ viewport: { width: +w, height: +h } }) : p
  let bad; const failed = new Promise((_, no) => { bad = no }); failed.catch(() => {})
  page.on('pageerror', e => bad(new Error('页面报错: ' + e.message))); page.on('response', r => { if (r.status() >= 500) r.text().then(t => bad(new Error(r.url() + '\n' + (t.match(/"message":"(.*?)(?<!\\)"/)?.[1] || t).slice(0, 700))), () => {}) })
  await page.goto('http://localhost:5506/?' + q)
  await Promise.race([page.waitForFunction('window.ready', null, { timeout: 20000 }), failed]); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/v${i}.png` })
}
try { await Promise.all(qs.map(shot)) } catch (e) { console.log(String(e.message).slice(0, 900)); process.exitCode = 1 } finally { await b.close() }
