// 打包后：根目录放一份双击即玩的成品，docs/ 放一份给 GitHub Pages
import fs from 'node:fs'
fs.copyFileSync('dist/index.html', '顺山倒.html'); fs.mkdirSync('docs', { recursive: true }); fs.copyFileSync('dist/index.html', 'docs/index.html'); fs.writeFileSync('docs/.nojekyll', '')
console.log('已生成 顺山倒.html 和 docs/index.html', (fs.statSync('顺山倒.html').size / 1048576).toFixed(2) + 'MB')
