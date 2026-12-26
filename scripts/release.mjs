import fs from 'node:fs'
fs.copyFileSync('dist/index.html', '顺山倒.html'); console.log('已生成 顺山倒.html', (fs.statSync('顺山倒.html').size / 1048576).toFixed(2) + 'MB')
