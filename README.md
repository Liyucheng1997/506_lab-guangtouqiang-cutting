# 顺山倒！

原创 3D 伐木潜行游戏。

**在线玩：** https://liyucheng1997.github.io/506_lab-guangtouqiang-cutting/

也可以下载后双击 `顺山倒.html` 就能玩（推荐 Chrome / Edge，不用联网）。

胡大斧进山砍树，猫头鹰狙击手“咕教官”、迫击炮手“獾小炮”和偷木头的松鼠“阿顺”不答应。树是木材，也是唯一的掩体。

## 操作
WASD 走动，Shift 快跑，空格翻滚，左键挥斧（圆圈合拢时点是“漂亮”，威力翻倍），右键望远镜，Q 稻草人，E 交互，Esc 暂停。

## 开发
- `npm install`，`npm run dev`，浏览器开 http://localhost:5506
- `npm run build` 打包，并更新 `顺山倒.html` 和 `docs/`（GitHub Pages 从 `docs/` 发布）
- `node scripts/bot.mjs 1 2 3 4 5` 机器人试玩；`node scripts/input.mjs` 键鼠与帧率测试；`node scripts/shots.mjs 输出目录 场景名` 截图（都要先开 dev）
- `/?view=lumber`（owl、badger、squirrel）查看模型，`/?scene=1` 到 `5` 查看场景

模型、动画、贴图、音效和配乐全部由代码生成。标题字体为站酷庆科黄油体（SIL OFL 1.1）。
